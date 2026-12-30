import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildOutputs,restoreGallery} from './retention.mjs'

const temp=mkdtempSync(join(tmpdir(),'btr-retention-'))
const base=join(temp,'_build')
const production=['pages','viewers','github-redirects']
const history=name=>join(base,'.history',name)
const previous=name=>join(history(name),'previous')
const read=(dir,name)=>readFileSync(join(dir,name,'version.txt'),'utf8')
const generate=(names,version)=>buildOutputs(base,names,async stage=>{
  for(const name of names) writeFileSync(join(stage,name,'version.txt'),version)
})
function checkBuild(current,prior) {
  for(const name of production) {
    assert.equal(read(base,name),current)
    if(prior) assert.equal(read(previous('pages'),name),prior)
  }
  const versions=readdirSync(base,{recursive:true}).filter(file=>file.endsWith('version.txt'))
  assert.equal(versions.length,production.length*(prior?2:1))
}

try {
  await generate(production,'one')
  checkBuild('one')
  await generate(production,'two')
  checkBuild('two','one')
  await assert.rejects(buildOutputs(base,production,async stage=>{
    writeFileSync(join(stage,'pages','version.txt'),'partial')
    assert.equal(read(base,'pages'),'two')
    throw Error('redirect verification failed')
  }),/redirect verification failed/)
  checkBuild('two','one')
  mkdirSync(join(base,'pages/life'))
  writeFileSync(join(base,'pages/life/still.webp'),'local')
  await generate(production,'three')
  checkBuild('three','two')
  assert(!existsSync(join(base,'pages/life')))
  assert(!existsSync(join(previous('pages'),'pages/life')))
  const still=join(history('pages'),'gallery/still.webp')
  writeFileSync(still,'new evidence')
  assert.throws(()=>restoreGallery(base),/modified gallery/)
  assert.equal(readFileSync(still,'utf8'),'new evidence')
  writeFileSync(still,'local')
  restoreGallery(base)
  assert.equal(readFileSync(join(base,'pages/life/still.webp'),'utf8'),'local')
  writeFileSync(join(base,'viewers/version.txt'),'local edit')
  await assert.rejects(generate(production,'four'),/modified build output/)
  assert.equal(read(base,'viewers'),'local edit')
  assert.equal(readFileSync(join(base,'pages/life/still.webp'),'utf8'),'local')
  writeFileSync(join(base,'viewers/version.txt'),'three')
  checkBuild('three','two')

  const preview='preview-hall',other='preview-hall-previous'
  mkdirSync(join(base,preview))
  writeFileSync(join(base,preview,'version.txt'),'legacy')
  await generate([other],'independent')
  for(const version of ['a','b','c']) await generate([preview],version)
  assert.equal(read(base,preview),'c')
  assert.equal(read(previous(preview),preview),'b')
  assert.equal(read(join(history(preview),'unverified'),preview),'legacy')
  assert.equal(read(base,other),'independent')

  // An interrupted promotion and an unverifiable rollback both need review.
  const interrupted=join(history(other),'switch')
  mkdirSync(interrupted)
  writeFileSync(join(interrupted,'record'),'pending')
  await assert.rejects(async()=>generate([other],'replacement'))
  assert.equal(readFileSync(join(interrupted,'record'),'utf8'),'pending')
  assert.equal(read(base,other),'independent')
  rmSync(join(history(preview),'state.json'))
  await assert.rejects(async()=>generate([preview],'d'))
  assert.equal(read(base,preview),'c')
  assert.equal(read(previous(preview),preview),'b')

  // A collision halfway through migration must undo moves already made.
  const manual='preview-manual',occupied=join(history(manual),'unverified')
  mkdirSync(occupied,{recursive:true})
  mkdirSync(join(base,manual))
  writeFileSync(join(base,manual,'version.txt'),'original')
  await assert.rejects(async()=>generate([manual],'replacement'))
  assert.equal(read(base,manual),'original')
  assert.deepEqual(readdirSync(occupied),[])

  writeFileSync(join(previous('pages'),'viewers','version.txt'),'new')
  await assert.rejects(async()=>generate(production,'four'))
  for(const name of production) {
    assert.equal(read(base,name),'three')
    assert.equal(read(previous('pages'),name),name==='viewers'?'new':'two')
  }

  const outside=join(temp,'outside')
  mkdirSync(outside)
  writeFileSync(join(outside,'version.txt'),'safe')
  for(const name of ['../outside','a/b','a\\b','.history']) {
    await assert.rejects(async()=>generate([name],'unsafe'))
  }
  const link=join(base,'preview-linked')
  try {
    symlinkSync(outside,link,process.platform==='win32'?'junction':'dir')
  } catch(error) {
    if(!['EPERM','EACCES','ENOSYS'].includes(error.code)) throw error
    console.warn('Directory links unavailable, skipping link check')
  }
  if(existsSync(link)) {
    await assert.rejects(generate(['preview-linked'],'unsafe'))
    const linkedBase=join(temp,'linked')
    mkdirSync(join(linkedBase,'pages'),{recursive:true})
    symlinkSync(outside,join(linkedBase,'pages/life'),process.platform==='win32'?'junction':'dir')
    assert.throws(()=>restoreGallery(linkedBase),/local directory/)
  }
  assert.equal(read(temp,'outside'),'safe')
  console.log('Build rotation, failure recovery, preview isolation and output protection passed')
} finally {
  rmSync(temp,{recursive:true,force:true})
}
