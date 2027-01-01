import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import {entranceFor} from './entrances.mjs'
import {passage} from './passage.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url)),input=join(root,'scripts/wards'),og=join(root,'castles/ogmore/threejs'),source=join(og,'src')
const require=createRequire(join(og,'package.json')),T=require('three'),{build}=require('esbuild')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})
const bundle=await build({
  stdin:{contents:"export {construct} from './fabric.js';export {restoration} from './restoration.js';export {scene} from '@og/model.js';export {sweepWalls} from '../orbit-clearance.js'",resolveDir:input},
  alias:{'@og':source},platform:'node',format:'cjs',bundle:true,write:false,nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'constructors',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
    api.onLoad({filter:/broken-crowns\.js$/},()=>({contents:'export function brokenCrowns(){return ()=>{}}'}))
  }}]
})
const warn=console.warn
console.warn=(...args)=>{if(!/^THREE.Material: parameter '(?:normalMap|map)' has value of undefined/.test(args[0]))warn(...args)}
// Only skip childless meshes entirely above the reveal's clipping height
// in the present. Exercise repeated comparisons and intermediate gate poses.
const world=([x,north,h])=>new T.Vector3(x,h,-north)
let count=0,total=0,tris=0,lowest=Infinity
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const lib={}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(
    lib,require,{body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})},()=>{})
  const {construct,scene,restoration}=lib.exports
  const slide=construct(site),model=scene.children.filter(o=>o.isMesh)
  const bounds=new T.Box3()
  for(const m of model){
    m.geometry.computeBoundingBox()
    bounds.union(m.geometry.boundingBox)
  }
  const threshold=Math.min(-1,bounds.min.y-.1)
  const era=restoration(site,scene,model,()=>{},true,false)
  const sweep=lib.exports.sweepWalls(era.walls,era.standingWall)
  const path=passage(site)
  const at=t=>world(path.pose(t/10).eye)
  for(let i=0;i<10;i++)assert(!sweep(at(i),at(i+1)),id+' passage obstructed')
  if(id==='dinefwr'){
    // At the entrance a single 42 px drag used to carry the eye right
    // through the outer wall. In the ruin that wall is below eye height.
    const eye=world(site.entrance.eye),focus=world(site.entrance.look)
    const turn=px=>eye.clone().sub(focus).applyAxisAngle(new T.Vector3(0,1,0),-2*Math.PI*px/600).add(focus)
    assert(!sweep(eye,turn(28)))
    for(const px of [35,42]){
      const end=turn(px)
      assert(sweep(eye,end))
      const ray=new T.Raycaster(eye,end.clone().sub(eye).normalize(),0,eye.distanceTo(end)+.23)
      assert.equal(ray.intersectObjects(era.walls,false).length,0,'Camera inside the wall')
    }
    assert(sweep.enclosed(turn(35),eye),'Raised curtain should surround the uncorrected eye')
    assert(!sweep.enclosed(turn(42),eye),'An eye already beyond the wall should stay there')
    era.reset(true)
    assert(!sweep.enclosed(turn(35),eye))
    assert(!sweep(eye,turn(42)),'Hidden curtain obstructs the present day')
    era.reset()
  }
  const removed=model.filter(m=>m.customDepthMaterial&&![0,1,11,12,13,14,19,20,21].includes(m.material.surfaceId))
  const expected=model.map(m=>m.visible)
  for(const t of [0,0,1e-6,.37,.58,1,.34,0,1,0,1]){
    era.compare(t,t===0||t===1)
    for(let i=0;i<model.length;i++)assert.equal(model[i].visible,expected[i]&&(t!==0||!removed.includes(model[i])),id+' reveal '+t)
  }
  era.reset(true)
  const p=new T.Vector3()
  for(const f of [0,.25,.5,.75,1]){
    slide(f)
    scene.updateMatrixWorld(true)
    for(const o of removed){
      assert.equal(o.children.length,0,id+' dependent surfaces')
      if(f!==0&&!o.userData.option)continue
      const pos=o.geometry.attributes.position
      let minimum=Infinity
      for(let i=0;i<pos.count;i++)minimum=Math.min(minimum,p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).y)
      assert.ok(minimum>threshold,id+' geometry below lower limit '+o.userData.option+' '+minimum+' <= '+threshold)
      lowest=Math.min(lowest,minimum-threshold)
    }
  }
  const n=removed.length

  total+=n;count++
  tris+=removed.reduce((s,o)=>s+o.geometry.index.count/3,0)
}
console.warn=warn
assert.equal(count,ruins.filter(r=>r.preview?.endsWith('/Explore.html')).length)
assert.ok(count>0)
assert.ok(total>0&&lowest>0)
console.log(count,'sites,',total,'hidden fittings,',tris,'triangles,',lowest.toFixed(3),'m minimum clearance.')
