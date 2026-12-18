import * as T from 'three'
import {axis,plan} from './model.js'
import {surfaceHeight} from './land.js'

// Each shape uses a single instanced draw for the entire household. The
// figures share the scene's sun, shadows, water reflections and pause clock.
export function household(scene){
 const [bridge]=axis(plan.bridge)
 const wool=new T.MeshStandardMaterial({roughness:1,flatShading:true})
 function batch(geometry){
  const mesh=new T.InstancedMesh(geometry,wool,96)
  mesh.name='Household'
  mesh.userData.option='household'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  return mesh
 }
 const round=batch(new T.SphereGeometry(.5,8,6))
 const cloth=batch(new T.CylinderGeometry(.37,.5,1,9))
 const local=new T.Object3D(),root=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color()
 function part(mesh,color,x,y,z,w,h,d,pitch=0,roll=0){
  local.position.set(x,y,z)
  local.scale.set(w,h,d)
  local.rotation.set(pitch,0,roll)
  local.updateMatrix()
  if(!mesh.instanceColor||mesh.instanceColor.version===0)mesh.setColorAt(mesh.count,tint.setHex(color))
  mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(root.matrix,local.matrix))
 }
 function place(x,n,heading,scale,bob=0){
  root.position.set(x,surfaceHeight(x,n)+bob,-n)
  root.rotation.y=heading
  root.scale.setScalar(scale)
  root.updateMatrix()
 }
 function walker(t,x,n,a,b,coat,hood,scale,guard=false){
  // An oval gives a continuous change of bearing at the ends of the path.
  const phase=t*.33,dx=a*Math.cos(phase),dz=b*Math.sin(phase)
  const stride=Math.sin(t*5.28)*Math.min(1,Math.hypot(dx,dz)*.32)
  if(guard){
   // Stay on the fixed planks outside the sweep of the lifting span.
   root.position.copy(bridge.pt(-4.4,-.81,9.245-1.4*.113))
   root.rotation.y=bridge.a-.9+.17*Math.sin(t*.83)
   root.scale.setScalar(scale)
   root.updateMatrix()
   part(cloth,0x674326,.26,1.04,0,.047,2.08,.047)
   part(round,0x585b58,.26,2.16,0,.08,.23,.08)
  }else place(x+a*Math.sin(phase),n+b*Math.cos(phase),Math.atan2(dx,dz),scale,.022*stride*stride)
  const leather=0x51362b,skin=0xb77f60
  for(const s of [-1,1]){
   const step=s*.28*stride
   part(round,0x675444,s*.1,.42,step/2,.145,.82,.15,-step*1.2)
   part(round,leather,s*.1,.06,step+.046,.15,.13,.28)
   part(round,coat,s*.23,1.12,-step*.48,.16,.6,.16,step*.96,s*.1)
   part(round,skin,s*.25,.83,-step,.108,.16,.11)
  }
  part(cloth,coat,0,.79,0,.57,.51,.44)
  part(cloth,coat,0,1.18,0,.49,.51,.36)
  part(cloth,leather,0,1,0,.5,.064,.4)
  part(round,hood,0,1.38,-.02,.59,.23,.46)
  part(round,hood,0,1.575,-.027,.34,.41,.36)
  part(round,skin,0,1.55,.097,.23,.28,.19)
  part(round,hood,0,1.673,.04,.32,.18,.32)
 }
 function sheep(x,n,angle,t,scale){
  place(x,n,angle,scale)
  const fleece=0xbeb492,dark=0x514134
  const dip=.5+.5*Math.sin(t*.79+Math.sin(t*.47))
  for(const s of [-1,1]){
   for(const k of [-1,1])part(cloth,dark,.14*s,.22,.28*k,.082,.46,.09)
   part(round,dark,s*.15,.70-.47*dip,.54,.19,.08,.085,0,s*.3)
  }
  part(round,fleece,0,.54,0,.58,.56,1.09)
  part(round,fleece,0,.61-.19*dip,.41,.42,.37,.54,.4+dip)
  part(round,dark,0,.62-.47*dip,.59,.225,.265,.38,.4+dip*.45)
  part(round,fleece,0,.51,-.49,.13,.28,.13,-.3)
 }
 return t=>{
  round.count=cloth.count=0
  walker(t,0,0,0,0,0x87553b,0x6b6651,1,true)
  walker(t,3.8,6,1.24,4.15,0x854534,0x5a3327,1)
  walker(t+7,4.1,18.2,1.8,.82,0x596454,0xc0ac89,.95)
  walker(t+11,-18.5,-21.8,2.3,1.3,0x906a3b,0x4e4a3c,1.02)
  sheep(-25,-17,.6,t,1)
  sheep(-27,-18,1.9,t+2,.91)
  sheep(-26,-15,-.8,t+5,.87)
  for(const m of [round,cloth]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor.version===0)m.instanceColor.needsUpdate=true
  }
 }
}
