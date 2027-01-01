import {spawnSync} from 'node:child_process'
import {existsSync,lstatSync,mkdirSync,cpSync,readdirSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {root,records} from './content.mjs'
import {publish,linkGuides,verifyRecords} from './publish.mjs'
import {publishTourInfo} from './tour-info.mjs'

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
  run('scripts/check-three.mjs')
  run('scripts/community/policy.mjs')
  await verifyRecords(items)
  run('scripts/community/test.mjs')
  run('scripts/community/details-test.mjs')
  run('scripts/heritage/test.mjs')
  run('scripts/heritage/contours-test.mjs')
  run('scripts/orbit-clearance-test.mjs')
  run('scripts/wards/track-relief-test.mjs')
  run('scripts/wards/clouds-test.mjs')
  run('scripts/wards/stone-test.mjs')
  run('tools/stone-weather.mjs',[],join(root,'castles/ogmore/threejs'))
  run('castles/coity/threejs/tools/relief-test.mjs')
  run('castles/newcastle/threejs/tools/check-mortar.mjs')
  run('castles/ogmore/threejs/tools/turf-margin-test.mjs')
  run('castles/newcastle/threejs/tools/tour-path-test.mjs')
  run('scripts/heritage/tour/listen-test.mjs')
  run('scripts/narration/player-test.mjs')
  run('scripts/narration/chapters-test.mjs')
  run('scripts/wards/listen-test.mjs')
  run('scripts/narration/catalogue.mjs')
  run('scripts/households/test.mjs')
  run('scripts/living/cloth-contact-test.mjs')
  run('scripts/living/sleeve-cloth-test.mjs')
  run('scripts/living/seated-cloth-test.mjs')
  run('scripts/living/cloth-test.mjs')
  run('scripts/living/portrait-test.mjs')
  for(const name of ['wheel','ground-relief','heath','cloud-light'])
    run('scripts/wards/'+name+'-test.mjs')
}
export function outputDir(name) {
  const base=join(root,'_build'),out=join(base,name)
  mkdirSync(base,{recursive:true})
  assert(lstatSync(base).isDirectory(),'Expected a local _build directory')
  if(existsSync(out)) {
    assert(lstatSync(out).isDirectory(),'Linked output not supported')
    // Keep pre-existing files intact. This also prevents stale files shipping.
    const old=join(base,name+'-previous-'+Date.now())
    renameSync(out,old)
    console.log('Previous output saved at',old)
  }
  mkdirSync(out,{recursive:true})
  return out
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
  const output=outputDir('pages'),built=outputDir('viewers')
  const env={BTR_STAGING:built}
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
  run('scripts/wards/build.mjs')
  run('scripts/readers/build.mjs')
  await linkGuides(output)
  await publish(items,output)
  await publishTourInfo(items,output)
  run('scripts/households/test.mjs',['--built'])
  run('scripts/cloudflare/check.mjs')
  run('scripts/cloudflare/verify.mjs',['--local'])
  outputDir('github-redirects')
  run('scripts/cloudflare/github-redirects.mjs')
  run('scripts/cloudflare/github-redirects-test.mjs')
  console.log('Staged site at',output)
}
