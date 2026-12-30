import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const stat=path=>lstatSync(path,{throwIfNoEntry:false})
function directory(path) {
  const info=stat(path)
  if(info) assert(info.isDirectory(),'Expected a local directory: '+path)
  return !!info
}

function cleanup(path,committed) {
  try {
    rmSync(path,{recursive:true,force:true,maxRetries:3,retryDelay:100})
  } catch(error) {
    if(!committed) throw error
    console.warn('Build succeeded. Review leftover files at',path,error.message)
  }
}

// The optional local gallery adds stills after a site build. Park them outside
// the publication tree on rebuild, then return them only on explicit preview.
export function restoreGallery(base) {
  const pages=join(base,'pages'),store=join(base,'.history'),history=join(store,'pages')
  const target=join(pages,'life'),parked=join(history,'gallery')
  if(!directory(base) || !directory(pages)) return
  const exists=directory(target)
  if(!directory(store) || !directory(history) || !directory(parked)) return
  assert(!exists && !stat(join(history,'switch')),'Review the local gallery before continuing')
  const state=join(history,'state.json')
  assert(stat(state)?.isFile() && JSON.parse(readFileSync(state,'utf8')).gallery===fingerprint(parked),
    'Review modified gallery: '+parked)
  renameSync(parked,target)
}

// Only retire a tree we can still identify as the exact output of a successful
// run. Include filenames, empty directories and contents, never follow links.
function fingerprint(base,names=readdirSync(base).sort()) {
  const hash=createHash('sha256')
  function visit(path,relative) {
    const info=lstatSync(path)
    assert(info.isFile()||info.isDirectory(),'Unexpected link or special file: '+path)
    hash.update(JSON.stringify([relative,info.isDirectory()?'dir':info.size]))
    if(info.isFile()) hash.update(readFileSync(path))
    else for(const name of readdirSync(path).sort()) visit(join(path,name),relative+'/'+name)
  }
  for(const name of names) visit(join(base,name),name)
  return hash.digest('hex')
}

function promote(base,history,stage,names) {
  const previous=join(history,'previous'),state=join(history,'state.json')
  const swap=join(history,'switch')
  const next=fingerprint(stage,names)
  // Only the short promotion uses an exclusive directory. If interrupted here,
  // leave it for inspection instead of guessing which generation to remove.
  mkdirSync(swap)
  const undo=[]
  function move(from,to) {
    assert(!stat(to),'Occupied build destination: '+to)
    renameSync(from,to)
    undo.push(()=>renameSync(to,from))
  }
  try {
    const current=names.filter(name=>directory(join(base,name)))
    const managed=stat(state)
    if(managed) assert(managed.isFile(),'Expected a local build record')
    const saved=managed?JSON.parse(readFileSync(state,'utf8')):null
    const havePrevious=directory(previous)
    if(havePrevious) {
      assert(saved?.previous && readdirSync(previous).length===names.length &&
        fingerprint(previous,names)===saved.previous,'Review modified rollback output: '+previous)
    }
    let gallery=saved?.gallery
    const local=join(base,'pages/life')
    if(managed && names[0]==='pages' && current.includes('pages') && directory(local)) {
      gallery=fingerprint(local)
      move(local,join(history,'gallery'))
    }
    if(managed && current.length) {
      assert(current.length===names.length && fingerprint(base,names)===saved.current,
        'Review modified build output before replacing it: '+current.join(', '))
    }
    const rotate=managed && current.length>0
    const prior=havePrevious?saved.previous:null
    const record={current:next,previous:rotate?saved.current:prior,gallery}
    writeFileSync(join(swap,'record'),JSON.stringify(record))
    if(rotate && havePrevious) move(previous,join(swap,'expired'))
    if(current.length) {
      const old=join(swap,'old')
      mkdirSync(old)
      for(const name of current) move(join(base,name),join(old,name))
      // A pre-policy build may contain hand-authored work or a failed build.
      move(old,managed?previous:join(history,'unverified'))
    }
    for(const name of names) move(join(stage,name),join(base,name))
    renameSync(join(swap,'record'),state)
  } catch(error) {
    // An unsuccessful rollback deliberately leaves switch/ intact.
    for(const restore of undo.reverse()) restore()
    cleanup(swap,false)
    throw error
  }
  // The only old data here is the verified, superseded rollback copy.
  cleanup(swap,true)
}

export async function buildOutputs(base,names,generate) {
  assert(names.length && new Set(names).size===names.length &&
    names.every(name=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)),'Invalid output names')
  const store=join(base,'.history'),history=join(store,names[0])
  for(const dir of [base,store,history]) if(!directory(dir)) mkdirSync(dir)
  assert(!stat(join(history,'switch')),'Review in-progress or interrupted promotion in '+history)
  const stage=mkdtempSync(join(history,'build-'))
  let committed=false
  try {
    for(const name of names) mkdirSync(join(stage,name))
    await generate(stage)
    promote(base,history,stage,names)
    committed=true
  } finally {
    cleanup(stage,committed)
  }
  return join(base,names[0])
}
