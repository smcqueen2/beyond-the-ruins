import * as T from 'three'
import {sheepCoat} from './fleece.js'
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
const wool=0xc7bba1,warm=0xab936d,sock=0x514036,dark=0x29201c
// Profile rings share normals at the back of the UV seam. Their local UVs
// follow the part through the neck stretch, breathing and grazing poses.
function shape(){
 const pts=[],colours=[],triangles=[],uv=[],pile=[],seams=[]
 const colour=new T.Color()
 function rings(rows,cols,turns,length,point,flip=false){
  const base=pts.length/3
  for(let i=0;i<=rows;i++){
   const t=i/rows
   for(let j=0;j<=cols;j++){
    const b=tau*j/cols
    const [x,y,z,tint,shade,coat]=point(t,sin(b),cos(b))
    const n=pts.length/3
    pts.push(x,y,z)
    colour.setHex(tint).multiplyScalar(shade)
    colours.push(colour.r,colour.g,colour.b)
    pile.push(coat)
    uv.push(turns*j/cols,length*t)
    if(i&&j){
     const m=n-cols-1
     if(flip)triangles.push(m-1,n,n-1,m-1,m,n)
     else triangles.push(m-1,n-1,n,m-1,n,m)
    }
   }
   const start=base+i*(cols+1)
   seams.push([start,start+cols])
  }
 }
 function oval(x,y,z,w,h,d,tint,coat=0,pitch=0,roll=0,yaw=0){
  const thick=coat>=.45,rows=thick?22:10,cols=2*rows
  const rotation=new T.Euler(pitch,yaw,roll),v=new T.Vector3()
  rings(rows,cols,Math.max(1,Math.round(Math.PI*(w+d)/.35)),h*8,(t,s,c)=>{
   const a=PI*(t-.5),u=cos(a)*s,q=sin(a),r=cos(a)*c
   const lock=sin(14*u+4*r+cos(9*q))*cos(17*q+4*u)*sin(19*r+3*q)
   const k=1+(thick?.056*coat*lock:0)
   v.set(w*u*k,h*q*k,d*r*k).applyEuler(rotation)
   return [x+v.x,y+v.y,z+v.z,tint,.89+.13*q+(thick?.19*lock:0),coat]
  },true)
 }
 // Rings along the spine. The shoulders and haunches rise through one
 // wool surface, keeping the outline unbroken when seen from the side.
 function body(){
  rings(54,64,5,3.6,(t,s,c)=>{
   const r=sin((t-.5)*PI),z=r*.538
   const width=Math.pow(Math.max(0,1-r**4),.48)
   const fold=.53*sin(33*s+8*c+sin(17*r))*cos(28*r+13*c)+
      .33*sin(51*c+7*s+26*r)*cos(43*r+4*s)+.25*cos(52*s-17*c+43*r)
   const k=width*(1+.048*fold)
   const rump=Math.exp(-((r+.58)**2)/.076),chest=Math.exp(-((r-.52)**2)/.11)
   const x=.248*s*k*(1+.086*rump-.068*r-.067*c)
   const y=.261*c*k+.026*rump+.041*chest+.012*r
   const shade=.81+.23*c+.205*fold+.055*sin(7*s+5*r)
   return [x,y,z,wool,shade,1]
  })
 }
 function profile(sections,tint,coat){
  rings(sections.length-1,48,2,1.4,(t,s,c)=>{
   const [z,y,width,height,shade]=sections[Math.round(t*(sections.length-1))]
   const blaze=soft(c,.45,.96)*(1-soft(z,.075,.165))
   return [s*width,y+c*height,z,tint,shade*(.86+.19*c+.44*blaze),coat]
  })
 }
 function ear(side){
  // A folded pinna, cupped towards the nose and tapered at both ends.
  rings(16,20,1,.7,(t,s,c)=>{
   const k=Math.pow(Math.max(0,sin(PI*t)),.62)
   const x=side*(.074+.199*t)
   const y=.057+.059*t-.078*t*t+k*.043*s
   const z=-.03-.062*t+.036*k*s*s+.016*c*k
   const lining=c>0&&Math.abs(s)<.76&&t>.21&&t<.83
   return [x,y,z,lining?0x9f7460:0x4a372a,lining?.45+.4*t+.24*s:.86+.28*s,.27]
  },side<0)
 }
 function complete(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('pile',new T.Float32BufferAttribute(pile,1))
  g.setIndex(triangles)
  g.computeVertexNormals()
  const normals=g.attributes.normal,v=new T.Vector3(),w=v.clone()
  for(const [a,b] of seams){
   v.fromBufferAttribute(normals,a).add(w.fromBufferAttribute(normals,b)).normalize()
   for(const i of [a,b])normals.setXYZ(i,v.x,v.y,v.z)
  }
  return g
 }
 return {oval,body,profile,ear,complete}
}

export function flock(){
 const group=new T.Group()
 const material=sheepCoat()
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
 torso.body()
 torso.oval(0,-.048,-.51,.061,.155,.057,warm,.79,-.29)
 // Lean shanks, a pastern above the cleft, and a dark horn edge.
 limb.oval(0,.416,0,.092,.195,.119,warm,.72)
 limb.oval(0,.279,-.004,.046,.131,.048,sock,.17,.13)
 limb.oval(0,.204,-.014,.039,.043,.041,0x43332a,.22)
 limb.oval(0,.125,-.008,.026,.101,.027,sock,.15,-.065)
 limb.oval(0,.069,.003,.034,.036,.034,0x3c2b22,.15)
 for(const s of [-1,1])limb.oval(.018*s,.027,.024,.017,.028,.049,dark,-.22,.08)
 ruff.oval(0,0,0,.16,.164,.267,wool,1)
 // A single tapered cheek and nasal bridge. The lower lip sits just
 // below the upper pad, giving the jaw its own silhouette in profile.
 skull.profile([
  [-.145,.01,0,0,.56],[-.106,.006,.094,.095,.72],[-.052,0,.116,.123,.82],
  [.002,-.005,.114,.126,.9],[.043,-.012,.108,.116,.97],[.081,-.018,.097,.098,1.1],
  [.118,-.027,.079,.081,1.13],[.159,-.047,.067,.067,1.17],[.2,-.071,.059,.054,1.09],
  [.227,-.083,.048,.038,.97],[.237,-.087,0,0,.78]
 ],0x534138,.32)
 skull.oval(0,.075,-.034,.142,.104,.137,wool,.86)
 skull.oval(0,-.115,.151,.049,.026,.076,0x49362d,.19,.19)
 skull.oval(0,-.117,.19,.052,.005,.043,0x1d1512,.05,.15)
 skull.oval(0,-.089,.218,.055,.034,.029,0x322620,-.38,.14)
 for(const s of [-1,1]){
  skull.ear(s)
  skull.oval(.027*s,-.085,.242,.014,.006,.006,0x120e0b,-.35,0,.43*s)
  // Sit the eyelid flush to the taper of the cheek.
  skull.oval(.092*s,.021,.069,.012,.018,.036,0x37271f,.19,.11,0,-.49*s)
  skull.oval(.097*s,.019,.072,.011,.012,.022,0x372619,-.89,.11,0,-.49*s)
  skull.oval(.106*s,.019,.079,.004,.004,.016,0x0e0c09,-1,.11,0,-.49*s)
  skull.oval(.103*s,.024,.086,.002,.002,.002,0xb8c1be,-1)
 }
 const bodies=batch('Fleece',torso,3),legs=batch('Hooves',limb,12)
 const heads=batch('Muzzles',skull,3),necks=batch('Ruffs',ruff,3)
 const move=flockMotion(bodies,legs,heads,necks,(mesh,i,matrix)=>mesh.setMatrixAt(i,matrix))
 function pose(i,root,t,dip,attention){
  const tone=[1,.83,.93][i]
  bodies.setColorAt(i,colour.setScalar(tone))
  move(i,root,t,dip,attention)
  if(i===2){
   for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
   bodies.instanceColor.needsUpdate=true
  }
 }
 const colour=new T.Color()
 return {group,pose}
}

// Drive both sets of silhouettes from the same head, hoof and neck
// transforms so the ewe keeps contact during an in-flight model swap.
export function flockMotion(bodies,legs,heads,necks,write){
 const local=new T.Object3D(),world=new T.Matrix4(),point=new T.Vector3()
 const start=new T.Vector3(0,.55,.29),end=new T.Vector3(),axis=new T.Vector3(0,0,1)
 const dir=new T.Vector3()
 const put=(mesh,i,root)=>{
  local.updateMatrix()
  write(mesh,i,world.multiplyMatrices(root.matrix,local.matrix))
 }
 return function pose(i,root,t,dip,attention){
  const y=.54+.005*sin(1.65*t)
  local.position.set(0,y,0)
  local.rotation.set(0,0,0)
  local.scale.set(1+.009*sin(t*1.65),1,1)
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
 }
}
