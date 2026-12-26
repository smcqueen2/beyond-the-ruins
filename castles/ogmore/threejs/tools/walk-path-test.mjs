// Drive the real routes against the built geometry without a browser or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const bundle=buildSync({stdin:{contents:`
 export {walkRoute,walkStop} from './src/walk.js'
 export {height,groundMesh} from './src/land.js'
 export {V,tex,scene,flush} from './src/model.js'
 export {castle} from './src/castle.js'
 export * as lodging from './src/lodging.js'
 export {dressYard} from './src/yard.js'
 export {drawbridge} from './src/drawbridge.js'
 export {walkerPath,sentry} from './src/patrols.js'
 export {observers} from './src/onlookers.js'
`,resolveDir:process.cwd()},bundle:true,platform:'node',packages:'external',write:false})
const mod={}
new Function('module','require',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {walkRoute,walkStop,height,groundMesh,V,tex,scene,flush,castle,lodging,
 dressYard,drawbridge,walkerPath,sentry,observers}=mod.exports
const patrols=[sentry,walkerPath,...observers].map(({frame,end})=>
 new T.Line3(V(frame.x,frame.y,0),V(end.x,end.y,0)))
patrols.push(new T.Line3(V(-21.4,-22.7,0),V(-24.25,-18.06,0)))

const stops='entrance ward hall cellar south defences turret stones'.split(' ')
assert.deepEqual(walkStop('ruins',height),walkStop('entrance',height))
assert.equal(walkRoute('entrance','stones',height),null)
const samples=[],cells=new Map(),visits=[]
let maxSpeed=0,maxTurn=0,minPatrol=Infinity
const key=(x,z)=>x+1024*z
for(let i=0;i<stops.length-1;i++)for(const reverse of [0,1]){
 const from=stops[i+reverse],to=stops[i+1-reverse]
 const {seconds,bridge,sample}=walkRoute(from,to,height)
 assert.equal(bridge,i===0||i===4)
 assert.deepEqual(sample(0),walkStop(from,height))
 assert.deepEqual(sample(seconds),walkStop(to,height))
 visits.push({from,to,seconds:+seconds.toFixed(2)})
 let previous
 const frames=Math.ceil(seconds*40)
 for(let j=0;j<=frames;j++){
  const {eye,aim,fov}=sample(j*seconds/frames)
  const p=V(...eye),look=V(...aim).sub(p).normalize()
  assert.ok(Number.isFinite(p.length())&&look.lengthSq()>.99&&fov>=45&&fov<=80)
  if(previous){
   maxSpeed=Math.max(maxSpeed,p.distanceTo(previous.p)*frames/seconds)
   maxTurn=Math.max(maxTurn,T.MathUtils.radToDeg(look.angleTo(previous.look))*frames/seconds)
  }
  previous={p,look}
  const flat=V(eye[0],eye[1],0)
  for(const line of patrols)minPatrol=Math.min(minPatrol,
   flat.distanceTo(line.closestPointToPoint(flat,true,new T.Vector3())))
  if(j%3)continue
  const mark={from,to,p,foot:-Infinity}
  samples.push(mark)
  const cell=key(Math.floor(p.x),Math.floor(p.z))
  if(!cells.has(cell))cells.set(cell,[])
  cells.get(cell).push(mark)
 }
}
assert.ok(maxSpeed<2.1,'Camera discontinuity')
assert.ok(maxTurn<115,'Abrupt turn')
assert.ok(minPatrol>1,'Walk intersects a resident patrol')

for(const name of ['leafy_grass-Diffuse','medieval_wood-Diffuse','medieval_wood-nor_gl','rock_pitted_mossy-Diffuse'])tex[name]=new T.Texture()
castle({turning:true,entry:lodging})
flush()
const ground=new T.Mesh(groundMesh(),new T.MeshBasicMaterial({map:tex['leafy_grass-Diffuse']}))
scene.add(ground)
lodging.levelEntrance(scene)
dressYard(scene)
drawbridge(scene)(0)
scene.updateMatrixWorld(true)

// Index the walk, not the whole castle. Check support and clearance at
// intervals of about 11 cm, including the actual deck and gate paving.
const ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
const triangle=new T.Triangle(),point=new T.Vector3(),body=new T.Vector3()
const {a,b,c}=triangle
let clearance=Infinity,worst
for(const mesh of scene.children){
 if(mesh.isInstancedMesh)continue // overhead awning rails and chains
 const {index,attributes:{position}}=mesh.geometry
 const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld)
 for(let i=0;i<(index?.count??position.count);i+=3){
  vertex(a,i);vertex(b,i+1);vertex(c,i+2)
  const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y)
  if(lo>11.2||hi<4.3)continue
  const left=Math.min(a.x,b.x,c.x)-.3,right=Math.max(a.x,b.x,c.x)+.3
  const near=Math.min(a.z,b.z,c.z)-.3,far=Math.max(a.z,b.z,c.z)+.3
  if(right< -52||left>7||far< -11||near>50)continue
  for(let x=Math.floor(left);x<=right;x++)for(let z=Math.floor(near);z<=far;z++){
   const marks=cells.get(key(x,z))
   if(!marks)continue
   for(const mark of marks){
    const {p}=mark
    if(p.x<left||p.x>right||p.z<near||p.z>far||lo>p.y+.3||hi<p.y-2)continue
    // Give the foot some width so a ray cannot fall between two planks.
    for(const dx of [0,-.045,.045]){
     ray.origin.copy(p).x+=dx
     if(ray.intersectTriangle(a,b,c,false,point))mark.foot=Math.max(mark.foot,point.y)
    }
    if(hi<p.y-1.45)continue
    for(const offset of [0,.38,.76,1.14]){
     body.copy(p).y-=offset
     triangle.closestPointToPoint(body,point)
     const gap=body.distanceTo(point)
     if(gap<clearance){
      clearance=gap
      worst={mark,object:mesh.name||mesh.userData.option||mesh.material.surfaceId}
     }
    }
   }
  }
 }
}
const heights=samples.map(({p,foot})=>p.y-foot)
const minEye=Math.min(...heights),maxEye=Math.max(...heights)
console.table(visits)
console.log({samples:samples.length,maxSpeed,maxTurn,minPatrol,clearance,minEye,maxEye})
assert.ok(clearance>.22,'Walk obstructed '+JSON.stringify(worst))
assert.ok(minEye>1.34&&maxEye<1.9,'Walk leaves surface '+JSON.stringify(
 samples.find(({foot,p})=>p.y-foot<=1.34||p.y-foot>=1.9)))
