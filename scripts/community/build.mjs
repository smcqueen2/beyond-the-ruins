import {spawnSync} from 'node:child_process'
import {lstatSync,mkdirSync,cpSync,readdirSync} from 'node:fs'
import {basename,join} from 'node:path'
import assert from 'node:assert/strict'
import {root,records} from './content.mjs'
import {publish,linkGuides,verifyRecords} from './publish.mjs'
import {buildOutputs} from './retention.mjs'

export function run(file,args=[],cwd=root,env={}) {
  console.log('→',file,...args)
  const result=spawnSync(process.execPath,[file,...args],{cwd,env:{...process.env,...env},stdio:'inherit',windowsHide:true})
  if(result.error) throw result.error
  if(result.status!==0) throw Error(file+' exited '+result.status)
}
export function setup(){
  for(const prefix of ['castles/ogmore/threejs','castles/coity/threejs']) {
    run(process.env.npm_execpath,['ci','--prefix',prefix,'--ignore-scripts','--no-audit','--no-fund'])
  }
}
export async function check(items=records()) {
  run('scripts/check-catalogue.mjs')
  run('scripts/check-rights.mjs')
  run('scripts/community/policy.mjs')
  await verifyRecords(items)
  run('scripts/community/test.mjs')
  run('scripts/community/retention-test.mjs')
  run('scripts/heritage/test.mjs')
}
export function copy(target,file,source=file) {
  cpSync(join(root,source),join(target,file),{recursive:true,filter:src=>{
    if(src===join(root,'assets','ward-runtime')) return false
    assert(!lstatSync(src).isSymbolicLink(),'Refusing linked file '+src)
    return true
  }})
}
export function shell(out) {
  for(const f of ['index.html','about.html','credits.html','ruin.html','assets']) copy(out,f)
  copy(out,'404.html','scripts/cloudflare/404.html')
  copy(out,'_headers','scripts/cloudflare/headers.txt')
}
export async function build() {
  const items=records()
  await check(items)
  const output=await buildOutputs(join(root,'_build'),['pages','viewers','github-redirects'],
    stage=>stageSite(items,stage))
  console.log('Staged site at',output)
}
async function stageSite(items,stage) {
  const output=join(stage,'pages')
  const env={BTR_STAGING:join(stage,'viewers'),BTR_BUILD_STAGE:basename(stage),PAGES_DIR:output}
  for (const id of ['ogmore','coity','newcastle']) {
    const folder=join(root,'castles',id,'threejs')
    mkdirSync(join(folder,'work'),{recursive:true})
    run('build.mjs',[],folder,env)
  }
  for(const name of ['relief','tenby','chepstow','outcrops','reflection-view','tower','coursing','arch-courses','broken-crowns','plinths','banks','roofs','restoration','daylight','bake'])
    run('scripts/wards/'+name+'-test.mjs')
  run('scripts/wards/lighting-report.mjs',['--check'])
  shell(output)
  const og='castles/ogmore/threejs/',co='castles/coity/threejs/'
  for(const f of ['Review.html','Motion.html','THREE-LICENSE.txt','Performance.md','South-range.md','Rollout.md','reports',
     ...readdirSync(join(root,og,'review')).filter(f=>f.endsWith('.webp')||['motion','south','finish','household','realism'].includes(f)).map(f=>'review/'+f)])
    copy(output,og+f)
  for(const f of ['Review.html','README.md','Photorealism-plan.md','THREE-LICENSE.txt','review','src','bake/daylight.json','tools/capture-baseline.mjs'])
    copy(output,co+f)
  for(const f of ['castles/coity/README.md','castles/coity/evidence','castles/newcastle/threejs/THREE-LICENSE.txt']) copy(output,f)
  run('scripts/stage-viewers.mjs',[],root,env)
  run('scripts/wards/build.mjs',[],root,env)
  run('scripts/readers/build.mjs',[],root,env)
  await linkGuides(output)
  await publish(items,output)
  run('scripts/cloudflare/check.mjs',[],root,env)
  run('scripts/cloudflare/verify.mjs',['--local'],root,env)
  run('scripts/cloudflare/github-redirects.mjs',[],root,env)
  run('scripts/cloudflare/github-redirects-test.mjs',[],root,env)
}
