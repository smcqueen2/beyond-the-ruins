import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,existsSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {root,records,siteRecord,parseGuide,routesFor,checkID} from './content.mjs'
import {publish} from './publish.mjs'
import {staticOnly,workflow} from './policy.mjs'
import {hash, key} from '../wards/bake-key.mjs'
import {history} from '../wards/history.mjs'
import {pathToFileURL} from 'node:url'

for(const input of ['..','a/b','abc\\xyz','NUL','null?.','con',null]) assert.throws(()=>checkID(input))
for(const path of ['functions/x.js','a/_worker.js','wrangler.toml','.dev.vars','bad.env/foo.key','_routes.json'])
  assert(!staticOnly(path))
const ci=readFileSync(join(root,'.github/workflows/catalogue.yml'),'utf8')
for (const bad of ['\npull_request_target:','\n  contents: write','\n- uses: actions/checkout@v6','\n  runs-on: self-hosted','\n  env: ${{ secrets.PROD }}'])
  assert.throws(()=>workflow('catalogue.yml',ci+bad))
const temp=mkdtempSync(join(tmpdir(),'btr-contributor-'))
const json=(path,value)=>writeFileSync(path,JSON.stringify(value))
try {
  const base=join(temp,'sites'),output=join(temp,'release')
  const examples=records(join(root,'examples'),{draft:true})
  const stages=['planned','researching','in-progress','ready']
  const sample=examples[0]
  for(const status of stages) {
    const folder=join(base,status)
    mkdirSync(folder,{recursive:true})
    json(join(folder,'site.json'),{...sample.site,id:status,status,location:null,draft:false,
      confidence:[{feature:'Walls',level:'inferred',basis:'Teaching model',sources:[{label:'Reference',url:'https://github.com/smcqueen2/beyond-the-ruins'}]}]})
    if(status==='in-progress'||status==='ready') cpSync(join(sample.dir,'scene.json'),join(folder,'scene.json'))
    if(status==='researching'||status==='ready') cpSync(join(sample.dir,'guide.md'),join(folder,'guide.md'))
  }
  const set=records(base)
  assert.equal(routesFor(set.map(s=>s.entry)).length,4+set.length)
  await publish(set,output)
  const staged=runInNewContext(readFileSync(join(output,'assets/ruins.js'),'utf8')+';catalogue.ruins',{}, {timeout:1000})
  for(const {site:{id}} of set) {
    const r=staged.find(s=>s.id===id)
    assert.equal(!!r.guide,['researching','ready'].includes(id))
    assert.equal(!!r.preview,['in-progress','ready'].includes(id))
    assert.equal(!!r.destination,id==='ready')
    if(r.guide) assert(existsSync(join(output,r.guide)))
    if(r.preview) assert(existsSync(join(output,r.preview)))
  }
  const record=join(base,'planned/site.json'),good=JSON.parse(readFileSync(record))
  for(const fields of [{id:'ogmore'},{significance:'Explain why this site matters.'},{visit:'javascript:void(0)'},{draft:true},{location:{lat:123,lng:5}},{status:'ready'},{confidence:[]},{preview:'/outside'},{image:{path:'../photo.jpg'}}]){
    json(record,{...good,...fields})
    assert.throws(()=>siteRecord(join(base,'planned')))
  }
  const chapter='## first | Example\n\nBody\n\n- [Evidence](https://github.com/)\n'
  assert.throws(()=>parseGuide(chapter+chapter))
  assert.throws(()=>parseGuide(chapter.replace('https:','data:')))
  const written=join(base,'researching','guide.md')
  writeFileSync(written,chapter.replace('Body','<em>example</em>'))
  await publish([siteRecord(join(base,'researching'))],output)
  assert(readFileSync(join(output,'sites/researching/Guide.html'),'utf8').includes('&lt;em&gt;example&lt;/em&gt;'))
  const original=await key('harlech')
  assert.equal(original,JSON.parse(readFileSync(join(root,'castles/harlech/threejs/bake/bounce.json'))).source)
  const scene=join(temp,'scene.mjs')
  const historyFile=join(temp,'guide.md')
  cpSync(join(root,'castles/harlech/scene.mjs'),scene)
  cpSync(join(root,'castles/harlech/guide.md'),historyFile)
  const first=history(pathToFileURL(scene))
  writeFileSync(historyFile,readFileSync(historyFile,'utf8') + '\nA test correction to the final stop.\n')
  assert.notDeepEqual(history(pathToFileURL(scene)),first)
  assert.equal(await key('harlech',scene),original)
  writeFileSync(scene,readFileSync(scene,'utf8') + '\n// Changed scene input\n')
  assert.notEqual(await key('harlech',scene),original)
  console.log('Mixed stages, credits, source validation, escaping, hosting policy and lighting invalidation passed')
} finally {
  rmSync(temp,{recursive:true,force:true})
}
