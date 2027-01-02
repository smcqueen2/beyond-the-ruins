import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
import {entranceFor} from './entrances.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url)),input=join(root,'scripts/wards'),og=join(root,'castles/ogmore/threejs'),source=join(og,'src')
const require=createRequire(join(og,'package.json')),T=require('three'),{build}=require('esbuild')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})
const bundle=await build({
  stdin:{contents:"export {construct} from './fabric.js';export {buildingWorks} from '../../castles/llanblethian/works.js';export {wardWindows} from './windows.js';export {restoration} from './restoration.js';export {scene} from '@og/model.js'",resolveDir:input},
  alias:{'@og':source},platform:'node',format:'cjs',bundle:true,write:false,nodePaths:[join(og,'node_modules')],external:['three'],
  plugins:[{name:'constructors',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
    api.onLoad({filter:/architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
    api.onLoad({filter:/broken-crowns\.js$/},()=>({contents:'export function brokenCrowns(){return ()=>{}}'}))
  }}]
})
// Number of triangles in the new fitting, including stepped heads.
// A site absent from this list must not acquire any extra sheets.
const glass={
  candleston:20,'carreg-cennen':188,chepstow:296,cilgerran:180,denbigh:316,
  dinefwr:80,dolforwyn:120,dolwyddelan:6,flint:2,grosmont:386,harlech:406,
  kidwelly:204,laugharne:960,montgomery:8,raglan:2526,rhuddlan:260,'white-castle':70
}
function checkWindows(site,scene,model,wardWindows){
  const {id}=site,sky=new T.Object3D()
  sky.name='Sky'
  sky.material={uniforms:{panorama:{value:new T.Texture()}}}
  scene.add(sky)
  const section=[new T.Plane()]
  for(const m of model)m.material.clippingPlanes=section
  const windows=wardWindows(site,scene,model.filter(m=>!m.userData.option))
  assert.equal(windows.length,id in glass?1:0,id)
  if(!windows.length)return
  const [mesh]=windows,{geometry:g,material:m}=mesh
  assert.equal(m.clippingPlanes,section)
  assert.equal(m.side,T.DoubleSide)
  assert.ok(m.transparent&&!m.depthWrite&&m.forceSinglePass&&!mesh.castShadow)
  assert.equal(g.index.count/3,glass[id],id)
  assert.ok(g.boundingBox.min.y>0)
  for(const {array} of Object.values(g.attributes))assert.ok(array.every(Number.isFinite),id)
  // Probe across the pane and beside it. Local east, north, up.
  function ray(expected,x,y,z,east,north){
    const r=new T.Raycaster(new T.Vector3(x,z,-y),new T.Vector3(east,0,-north),0,2)
    assert.equal(r.intersectObject(mesh).length>0,expected,[id,x,y,z].join(' '))
  }
  if(id==='harlech'){
    for(const y of [-5.5,0,5.5]){
      for(const h of [9.4,16.3])ray(true,10,y+.34,h,1,0)
      for(const h of [8.4,15.3])ray(false,10,y+.34,h,1,0)
    }
    ray(false,10,2.92,7.1,1,0) // stair door
  }
  if(id==='candleston'){
    ray(true,10,-5.7,4.2,1,0)
    ray(false,10,.92,1.4,1,0) // passage
    ray(false,15.96,-16,1.1,0,1) // cellar
  }
  if(id==='montgomery'){
    for(const x of [-1.96,-.63,.63,1.96])ray(true,x+.12,41,7,0,-1)
    ray(false,0,41,7,0,-1)
  }
  if(id==='carreg-cennen'){
    ray(true,3,-14.5,13.9,-1,0)
    ray(false,3,-14.6,10.12,-1,0) // lower slit
  }
  if(id==='flint')for(const degrees of [20,78,159,240,322]){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    ray(degrees===20,33+12*c,-36+12*s,6.4,-c,-s)
    ray(false,33+12*c,-36+12*s,1.6,-c,-s)
  }
  if(id==='chepstow'){
    // Three upper panes on the river side. Spacing comes from the
    // simplified ten-bay tower, irrespective of the tower's bearing.
    const a=16*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    for(let j=0;j<10;j++){
      const x=18-(j+.5)*3.6
      for(const height of [24.8,25.36]){
        ray(height>25&&[1,4,8].includes(j),-21+x*c+8*s,2.2-x*s+8*c,height,-s,-c)
      }
    }
  }
  if(id==='raglan'){
    // Sample a paired opening and a lower cross-slit, on the same facet.
    const a=49*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const b=(24+30-49)*Math.PI/180,u=Math.cos(b),v=Math.sin(b)
    const x=36.2*c-12.35*s+9*u-2.26*v,y=-36.2*s-12.35*c+9*v+2.26*u
    ray(true,x,y,11.1,-u,-v)
    ray(false,x,y,2.1,-u,-v)
  }
  if(id==='white-castle'){
    const a=125*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    for(const x of [-2.55,0,2.55])for(const height of [1.35,3.5]){
      ray(x!==0,7.15+x*c+2.8*s,-36.65+x*s-2.8*c,height,-s,c)
    }
  }
  model.push(mesh)
}
const warn=console.warn
console.warn=(...args)=>{if(!/^THREE.Material: parameter '(?:normalMap|map)' has value of undefined/.test(args[0]))warn(...args)}
// Only skip childless meshes entirely above the reveal's clipping height
// in the present. Exercise repeated comparisons and intermediate gate poses.
let count=0,total=0,tris=0,lowest=Infinity
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const lib={}
  new Function('module','require','document','cancelAnimationFrame',bundle.outputFiles[0].text)(
    lib,require,{body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})},()=>{})
  const {construct,scene,restoration}=lib.exports
  const slide=construct(site)
  if(id==='llanblethian'){
    lib.exports.buildingWorks(site)
    const works=scene.children.filter(m=>m.userData.option==='building-works')
    assert.deepEqual(site.views.slice(-2).map(v=>v[0]),['building-yard','lodging'])
    assert.ok(works.length>0&&works.length<=4,'Batch temporary works by material')
    for(const mesh of works){
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    }
  }
  const model=scene.children.filter(o=>o.isMesh)
  checkWindows(site,scene,model,lib.exports.wardWindows)
  const bounds=new T.Box3()
  for(const m of model){
    m.geometry.computeBoundingBox()
    bounds.union(m.geometry.boundingBox)
  }
  const threshold=Math.min(-1,bounds.min.y-.1)
  const era=restoration(site,scene,model,()=>{},true,false)
  const removed=model.filter(m=>m.customDepthMaterial&&![0,1,11,12,13,14,19,20,21].includes(m.material.surfaceId))
  const expected=model.map(m=>m.visible)
  for(const t of [0,0,1e-6,.37,.58,1,.34,0,1,0,1]){
    era.compare(t,t===0||t===1)
    for(let i=0;i<model.length;i++)assert.equal(model[i].visible,expected[i]&&(t!==0||!removed.includes(model[i])),id+' reveal '+t)
  }
  era.reset(true)
  assert.ok(model.every(m=>m.userData.option!=='building-works'||!m.visible),'Modern yard must be clear')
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
