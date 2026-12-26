// Drive the real guide camera against the built geometry without a browser or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const bundle=buildSync({stdin:{contents:`
 export {walkRoute,walkStop} from './src/walk.js'
 export {height,groundMesh} from './src/land.js'
 export {datum} from './src/river.js'
 export {default as rig} from './src/rig.json'
 export {V,tex,scene,flush} from './src/model.js'
 export {castle} from './src/castle.js'
 export * as lodging from './src/lodging.js'
 export {dressYard} from './src/yard.js'
 export {drawbridge} from './src/drawbridge.js'
`,resolveDir:process.cwd()},bundle:true,platform:'node',packages:'external',write:false})
const mod={}
new Function('module','require',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {walkRoute,walkStop,height,groundMesh,V,tex,scene,flush,castle,lodging,
 dressYard,drawbridge,datum,rig}=mod.exports

const stops='entrance ward hall cellar south defences turret stones'.split(' ')
assert.deepEqual(walkStop('ruins',height),walkStop('entrance',height))
assert.equal(walkRoute('entrance','stones',height),null)
const cells=new Map(),visits={},failures=[]
const key=(x,z)=>x+1024*z
const round=v=>+v.toFixed(2)
const hz=60,maxSpeed=11
let airborne=0,margin=0
const bounds=new T.Box3()
for(const aspect of [390/844,16/9,844/390]){
 // Bound the entire near plane even while frameTour widens and offsets
 // the view above the reading pane. A sphere also protects during a pan.
 const portrait=aspect<1
 const halfHeight=rig.clips[0]*Math.tan(T.MathUtils.degToRad(86/2))*(portrait?1.38:1)
 const radius=Math.hypot(rig.clips[0],halfHeight*aspect,halfHeight*(portrait?1.26:1))
 // Pad by half a frame of travel so a thin wall cannot slip between checks.
 margin=Math.max(margin,radius+maxSpeed/(2*hz))
 for(let i=0;i<stops.length-1;i++)for(const reverse of [0,1]){
  const from=stops[i+reverse],to=stops[i+1-reverse]
  const {seconds,bridge,sample}=walkRoute(from,to,height,aspect)
  const route=from+' → '+to,leg=route+' ('+round(aspect)+')'
  if(!reverse){
   const back=walkRoute(to,from,height,aspect)
   assert.equal(back.seconds,seconds)
   for(const fraction of [.125,.25,.5,.75,.875]){
    assert.deepEqual(back.sample((1-fraction)*seconds),sample(fraction*seconds),leg+' should retrace the same shot')
   }
  }
  assert.equal(typeof bridge,'boolean',leg)
  assert.ok(seconds>=5&&seconds<=15,leg+' duration '+seconds)
  assert.deepEqual(sample(0),walkStop(from,height,aspect),leg)
  assert.deepEqual(sample(seconds),walkStop(to,height,aspect),leg)
  const frames=Math.ceil(seconds*hz),dt=seconds/frames
  const peak={speed:0,turn:0,accel:0,panAccel:0,zoom:0}
  let prev,velocity,rotation
  for(let j=0;j<=frames;j++){
   const t=j===frames?seconds:j*dt
   const {eye,aim,fov}=sample(t)
   const p=V(...eye),look=V(...aim).sub(p).normalize()
   const aboveLand=p.y-height(p.x,-p.z)
   assert.ok(Number.isFinite(p.length())&&look.lengthSq()>.99&&fov>=35&&fov<=86,leg+' invalid pose at '+t)
   // The renderer clamps these heights, which would add an unintended bump.
   assert.ok(aboveLand>=.75&&p.y-datum>=.41,leg+' clipped by ground or water at '+t+' '+eye)
   if(j===0||j===frames)assert.ok(look.y<Math.sin(Math.PI*.084),leg+' would snap into the orbit pitch limit')
   airborne=Math.max(airborne,aboveLand)
   if(prev){
    const v=p.clone().sub(prev.p).divideScalar(dt)
    const w=prev.look.clone().cross(look).multiplyScalar(T.MathUtils.RAD2DEG/dt)
    const speed=v.length(),turn=T.MathUtils.radToDeg(look.angleTo(prev.look))/dt
    peak.speed=Math.max(peak.speed,speed)
    peak.turn=Math.max(peak.turn,turn)
    peak.zoom=Math.max(peak.zoom,Math.abs(fov-prev.fov)/dt)
    if(velocity){
     peak.accel=Math.max(peak.accel,v.distanceTo(velocity)/dt)
     peak.panAccel=Math.max(peak.panAccel,w.distanceTo(rotation)/dt)
    }
    if((j===1||j===frames)&&(speed>.2||turn>2))failures.push(leg+' starts or ends abruptly at '+round(t)+'s')
    velocity=v;rotation=w
   }
   prev={p,look,fov}
   bounds.expandByPoint(p)
   const cell=key(Math.floor(p.x),Math.floor(p.z))
   if(!cells.has(cell))cells.set(cell,[])
   cells.get(cell).push({leg,t,p})
  }
  if(peak.speed>maxSpeed||peak.turn>80||peak.accel>16||peak.panAccel>145||peak.zoom>14)
   failures.push(leg+' abrupt camera motion')
  const row=visits[route]??={seconds}
  for(const [k,v] of Object.entries(peak))row[k]=Math.max(row[k]??0,round(v))
 }
}
console.table(visits)
assert.ok(airborne>8,'Guide no longer rises above the castle grounds')

for(const name of ['leafy_grass-Diffuse','medieval_wood-Diffuse','medieval_wood-nor_gl','rock_pitted_mossy-Diffuse'])tex[name]=new T.Texture()
castle({turning:true,entry:lodging})
flush()
const ground=new T.Mesh(groundMesh(),new T.MeshBasicMaterial({map:tex['leafy_grass-Diffuse']}))
scene.add(ground)
lodging.levelEntrance(scene)
dressYard(scene)
drawbridge(scene)(0)
scene.updateMatrixWorld(true)

// Index the flight paths, then test their 3D envelopes against the actual
// walls, roofs, furnishings, bridge (including instanced chains) and terrain.
const triangle=new T.Triangle(),point=new T.Vector3(),matrix=new T.Matrix4()
const {a,b,c}=triangle
const search=Math.max(.6,margin)
let clearance=Infinity,worst
const {min,max}=bounds.expandByScalar(search)
function check(mesh){
 const {index,attributes:{position}}=mesh.geometry
 const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix)
 for(let i=0;i<(index?.count??position.count);i+=3){
  vertex(a,i);vertex(b,i+1);vertex(c,i+2)
  const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y)
  if(lo>max.y||hi<min.y)continue
  const left=Math.min(a.x,b.x,c.x)-search,right=Math.max(a.x,b.x,c.x)+search
  const near=Math.min(a.z,b.z,c.z)-search,far=Math.max(a.z,b.z,c.z)+search
  if(right<min.x||left>max.x||far<min.z||near>max.z)continue
  for(let x=Math.floor(left);x<=right;x++)for(let z=Math.floor(near);z<=far;z++){
   const marks=cells.get(key(x,z))
   if(!marks)continue
   for(const {p,leg,t} of marks){
    if(p.x<left||p.x>right||p.z<near||p.z>far||lo>p.y+search||hi<p.y-search)continue
    triangle.closestPointToPoint(p,point)
    const gap=p.distanceTo(point)
    if(gap<clearance){
     clearance=gap
     worst={leg,t:round(t),eye:[p.x,-p.z,p.y].map(round),object:mesh.name||mesh.userData.option||mesh.material.surfaceId}
    }
   }
  }
 }
}
scene.traverse(mesh=>{
 if(!mesh.isMesh)return
 if(!mesh.isInstancedMesh){matrix.copy(mesh.matrixWorld);check(mesh);return}
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix)
  matrix.premultiply(mesh.matrixWorld)
  check(mesh)
 }
})
console.log({airborne:round(airborne),margin:round(margin),clearance:clearance>search?'>='+search:round(clearance),worst})
assert.ok(clearance>margin,'Camera near plane obstructed '+JSON.stringify(worst))
assert.deepEqual(failures,[])
