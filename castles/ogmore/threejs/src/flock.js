import * as T from 'three'
import {surfaceHeight} from './land.js'

const {sin,cos,PI}=Math
const tau=2*PI
export const ewe={x:-25,n:-17,yaw:.6}
const soft=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
// One shared head transform. The approaching hand, the detailed animal
// and the distant stand-in all follow the same nuzzle.
export function nuzzle(t){
 const u=t%25
 return soft(u,3.95,4.37)*(1-soft(u,4.72,5.23))
}
export function crown(t){
 const press=nuzzle(t)
 const head=new T.Vector3(0,.818+.044*press,.58+.052*press)
 const tilt=new T.Euler(-.095-.095*press,-.218*press,.045*sin(1.18*t),'YXZ')
 const stroke=.048*cos((t%25-4)*5.74)
 const point=new T.Vector3(stroke,.075+.104*Math.sqrt(1-(stroke/.142)**2)+.017,-.034)
 point.applyEuler(tilt).add(head).applyAxisAngle(new T.Vector3(0,1,0),ewe.yaw)
 return point.add(new T.Vector3(ewe.x,surfaceHeight(ewe.x,ewe.n),-ewe.n))
}
const wool=0xd2c7ae,warm=0xb6a388,sock=0x674e3c,dark=0x34251f
// Fleece, fleece shadow and the face are vertex colours. Make one indexed
// surface per articulated part and instance it across all three sheep.
function shape(){
 const pts=[],colours=[],triangles=[]
 const colour=new T.Color()
 function oval(x,y,z,w,h,d,tint,rough=0,pitch=0,roll=0){
  const rows=rough?24:9,cols=rows*2
  const rotation=new T.Euler(pitch,0,roll)
  const v=new T.Vector3()
  for(let i=0;i<=rows;i++){
   const a=PI*(i/rows-.5)
   for(let j=0;j<cols;j++){
    const b=tau*j/cols
    const u=cos(a)*sin(b),q=sin(a),r=cos(a)*cos(b)
    const lock=sin(14*u+4*r+cos(9*q))*cos(17*q+4*u)*sin(19*r+3*q)
    const curl=.8*lock+.36*cos(24*u-11*r)*sin(25*q-6*r)
    const k=1+rough*.059*curl
    v.set(w*u*k,h*q*k,d*r*k).applyEuler(rotation)
    const n=pts.length/3,m=j===cols-1?n+1-cols:n+1
    pts.push(x+v.x,y+v.y,z+v.z)
    const shade=.88+.115*q+rough*(.185*curl+.08*q+.037*sin(7*r+3*u))
    colour.setHex(tint).multiplyScalar(shade)
    colours.push(colour.r,colour.g,colour.b)
    if(i)triangles.push(n-cols,m-cols,m,n-cols,m,n)
   }
  }
 }
 function complete(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
 }
 return {oval,complete}
}

export function flock(){
 const group=new T.Group()
 const material=new T.MeshStandardMaterial({roughness:.96,vertexColors:true})
 const meshes=[]
 function batch(name,geometry,total){
  const mesh=new T.InstancedMesh(geometry.complete(),material,total)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  meshes.push(mesh)
  group.add(mesh)
  return mesh
 }
 const torso=shape(),limb=shape(),skull=shape(),ruff=shape()
 torso.oval(0,0,0,.259,.262,.503,wool,1)
 torso.oval(0,.022,-.245,.24,.246,.287,wool,1)
 torso.oval(0,.026,.26,.225,.243,.25,wool,1)
 torso.oval(0,-.043,-.512,.079,.155,.064,warm,.65,-.29)
 // Legs extend from the hoof centre up to the belly.
 limb.oval(0,.374,0,.086,.19,.094,warm,.55)
 limb.oval(0,.245,0,.049,.154,.054,sock)
 limb.oval(0,.12,.009,.034,.112,.036,sock,0,-.07)
 limb.oval(0,.215,0,.046,.052,.05,sock)
 for(const s of [-1,1])limb.oval(.019*s,.032,.024,.023,.034,.055,dark)
 ruff.oval(0,0,0,.159,.148,.267,wool,.9)
 skull.oval(0,0,0,.119,.137,.158,sock)
 skull.oval(0,.075,-.034,.142,.104,.137,wool,.8)
 skull.oval(0,-.028,.086,.092,.09,.149,0x735542,0,.34)
 skull.oval(0,-.093,.183,.066,.051,.061,dark)
 for(const s of [-1,1]){
  skull.oval(.029*s,-.089,.233,.013,.01,.008,0x130f0d)
  skull.oval(.165*s,.06,-.032,.101,.038,.047,0x74513c,0,0,s*.255)
  skull.oval(.18*s,.064,.002,.066,.021,.013,0x976d56,0,0,s*.255)
  skull.oval(.089*s,.02,.083,.032,.027,.031,0x493126)
  skull.oval(.102*s,.023,.1,.017,.015,.019,0x160f0d)
  skull.oval(.11*s,.03,.114,.004,.004,.004,0xdcd2bc)
 }
 const bodies=batch('Fleece',torso,3),legs=batch('Hooves',limb,12)
 const heads=batch('Muzzles',skull,3),necks=batch('Ruffs',ruff,3)
 const local=new T.Object3D(),world=new T.Matrix4(),point=new T.Vector3()
 const start=new T.Vector3(0,.55,.29),end=new T.Vector3(),axis=new T.Vector3(0,0,1)
 const dir=new T.Vector3()
 const put=(mesh,i,root)=>{
  local.updateMatrix()
  mesh.setMatrixAt(i,world.multiplyMatrices(root.matrix,local.matrix))
 }
 function pose(i,root,t,dip,attention){
  const tone=[1,.83,.93][i]
  const y=.54+.005*sin(1.65*t)
  local.position.set(0,y,0)
  local.rotation.set(0,0,0)
  local.scale.set(1+.009*sin(t*1.65),1,1)
  bodies.setColorAt(i,colour.setScalar(tone))
  put(bodies,i,root)
  for(let j=0;j<4;j++){
   const x=j%2?.146:-.146,z=(j<2?.292:-.305)+.026*sin(i*5+j*9)
   point.set(x,0,z).applyMatrix4(root.matrix)
   const base=(surfaceHeight(point.x,-point.z)-root.position.y)/root.scale.y
   local.position.set(x,base,z)
   local.scale.set(1,(y-base)/.54,1)
   put(legs,4*i+j,root)
  }
  const press=i===0?nuzzle(t):0
  const swivel=(.23*sin(t*.88)+.065*cos(t*1.71))*(1-attention)
  const yaw=swivel-.218*press
  const pitch=-.095*press+.135+.666*dip-.23*attention+.036*sin(7*t)*dip
  end.set(.34*sin(swivel),.742-.494*dip+.076*attention+.044*press,.31+(.27+.081*dip)*cos(swivel)+.052*press)
  point.copy(end).applyMatrix4(root.matrix)
  const ground=(surfaceHeight(point.x,-point.z)-root.position.y)/root.scale.y
  end.y+=ground*dip
  local.position.copy(end)
  local.rotation.set(pitch,yaw,.045*sin(1.18*t),'YXZ')
  local.scale.setScalar(1)
  put(heads,i,root)
  local.position.lerpVectors(start,end,.48)
  dir.subVectors(end,start)
  local.scale.set(1,1,(dir.length()+.116)/.534)
  local.quaternion.setFromUnitVectors(axis,dir.normalize())
  put(necks,i,root)
  if(i===2){
   for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
   bodies.instanceColor.needsUpdate=true
  }
 }
 const colour=new T.Color()
 return {group,pose}
}
