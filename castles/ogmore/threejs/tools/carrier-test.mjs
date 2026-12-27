// Seat the detailed carrier's hands on the hoop and the rotating apple.
// Use the production joints and measure skinned vertices, in actor space.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=await build({stdin:{contents:`
 export {fitCarrier} from './src/carrier.js'
 export {fitResident} from './src/residents.js'
 export {household} from './src/household.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {fitCarrier,fitResident,household}=mod.exports
const bytes=readFileSync('assets/carrier.glb')
const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
const rig=fitResident(scene,'carrier'),body=scene.getObjectByName('Garment')
fitCarrier(scene,rig)
const pose=household(new T.Scene(),[]),apple=rig.basket.getObjectByName('Apple')
apple.material.side=T.DoubleSide
const ray=new T.Raycaster(),p=new T.Vector3(),q=p.clone()
const get=k=>body.skeleton.getBoneByName(k)
const inverse=new T.Matrix4()
const sides=['L','R'].map((k,i)=>{
 const palm=get('Hand'+k),ids=[],skin=body.geometry.attributes.skinIndex
 for(let n=0;n<skin.count;n++)if(body.skeleton.bones[skin.getX(n)]===palm)ids.push(n)
 return {palm,ids,upper:get('Upper'+k),lower:get('Lower'+k),x:i?.207:-.207,last:new T.Quaternion()}
})
// Include the skirt caps. Some triangles span the full width of the hem.
const panel=new Set([get('Skirt'),get('Hem')])
const ids=body.geometry.index.array,skin=body.geometry.attributes.skinIndex
const points=new Map(),edges=[]
for(let i=0;i<ids.length;i+=3){
 if(!panel.has(body.skeleton.bones[skin.getX(ids[i])]))continue
 for(let j=0;j<3;j++){
  const n=ids[i+j],m=ids[i+(j+1)%3]
  if(!points.has(n))points.set(n,new T.Vector3())
  if(n<m)edges.push([n,m])
 }
}
assert.ok(edges.length>300)
let count=0,depth=0,speed=0,clearance=1
const hold=Array(5).fill(-Infinity)
for(let i=0;i<=840;i++){
 const t=i/60
 pose(t,0,null,id=>id==='carrier'?rig:null)
 scene.updateMatrixWorld(true)
 body.skeleton.update()
 if(i%6===0){
  for(const [n,v] of points)body.getVertexPosition(n,v).sub(rig.basket.position)
  for(const [n,m] of edges){
   const a=points.get(n),b=points.get(m)
   if(Math.max(a.z,b.z)<-.22)continue
   for(let u=0;u<=4;u++){
    p.lerpVectors(a,b,u/4)
    if(p.y<0||p.y>.322)continue
    const radius=.144+.062*(p.y/.31)**.72+.013
    clearance=Math.min(clearance,Math.hypot(p.x,p.z/.91)-radius)
   }
  }
 }
 apple.getWorldPosition(ray.ray.origin)
 for(const {palm,ids,upper,lower,x,last} of sides){
  if(i)speed=Math.max(speed,last.angleTo(palm.quaternion)*60)
  last.copy(palm.quaternion)
  p.set(x,1.09,0).applyMatrix4(lower.matrix)
  q.set(x,1.39,0).applyMatrix4(upper.matrix)
  assert.ok(Math.abs(p.distanceTo(q)-.252676)<1e-6,'upper arm stretched')
  q.set(x,.813,0).applyMatrix4(palm.matrix)
  assert.ok(Math.abs(p.distanceTo(q)-.240157)<1e-6,'forearm stretched')
  if(i%3)continue
  inverse.copy(lower.matrixWorld).invert()
  for(const n of ids){
   if(body.geometry.attributes.position.getY(n)<.829)continue
   body.getVertexPosition(n,p).applyMatrix4(inverse)
   assert.ok(p.y>.816&&Math.hypot(p.x-x,p.z)<.038,'exposed wrist seam')
  }
  const lift=x>0&&t>=5.32&&t<=6.98
  if(!lift&&x>0&&t>4.56&&t<7.79)continue
  let gap=Infinity
  // The palm occupies 6 x 14 vertices. Test each 9 x 8 finger sweep
  // and the shorter opposing thumb against the actual rotating mesh.
  const pads=Array(5).fill(Infinity)
  for(const [j,n] of ids.entries()){
   body.getVertexPosition(n,p)
   if(lift){
    p.sub(ray.ray.origin)
    const dist=p.length()
    if(dist>.06)continue
    ray.ray.direction.copy(p).normalize()
    const hit=ray.intersectObject(apple)[0]
    if(hit){
     gap=Math.min(gap,dist-hit.distance)
     const k=Math.floor((j-84)/72)
     if(k>=0)pads[k]=Math.min(pads[k],dist-hit.distance)
    }
   }else{
    p.sub(rig.basket.position)
    gap=Math.min(gap,Math.hypot(Math.hypot(p.x,p.z/.91)-.208,p.y-.309))
   }
  }
  if(lift){
   pads.forEach((d,j)=>hold[j]=Math.max(hold[j],d))
   count++
   assert.ok(gap>-.0035&&gap<.001,'grip at '+t+' seconds, '+gap+' m from apple')
   depth=Math.max(depth,-gap)
  }else assert.ok(gap>.005&&gap<.013,'rim at '+t)
 }
}
assert.ok(count>30&&speed<2.5)
assert.ok(clearance>.002&&clearance<.02,'cloth against wicker')
assert.ok(hold[0]<.007&&hold.slice(1).every(d=>d<.003),'detached finger or thumb')
console.log({count,depth,speed,clearance,hold})
