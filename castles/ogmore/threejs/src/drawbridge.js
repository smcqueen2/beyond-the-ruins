import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {axis,plan,tex} from './model.js'

// Speculative turning bridge for the eastern pit, not a measured mechanism.
// X runs from the outer ward toward the gate. Crosswise distances are north
// of the centreline, heights are absolute. All dimensions are in metres.
const [frame]=axis(plan.bridge)
const pivot=3.41,level=9,tip=-1.395,heel=5.375
const origin=frame.pt(pivot,0,level)
const local=(x,y,h)=>new T.Vector3(x-pivot,h-level,-y)
const up=new T.Vector3(0,1,0),across=new T.Vector3(0,0,1)
const yaw=new T.Quaternion().setFromAxisAngle(up,frame.a)
const angle=84*Math.PI/180

function excavate(scene){
 // Drop only the ground enclosed by the pit. Its lining hides the seam
 // with the terrain grid. The outside bank and path remain unchanged.
 const ground=scene.children.find(o=>o.material?.map===tex['leafy_grass-Diffuse']).geometry
 const pos=ground.attributes.position
 for(let i=0;i<pos.count;i++){
  const dx=pos.getX(i)-frame.x,dy=-pos.getZ(i)-frame.y
  const x=dx*frame.c+dy*frame.s,y=dy*frame.c-dx*frame.s
  if(x>2.02&&x<6.16&&Math.abs(y)<1.98)pos.setY(i,Math.min(5.63,pos.getY(i)))
 }
 pos.needsUpdate=true
 ground.computeVertexNormals()
 for(const o of [...scene.children])if(o.userData.option==='bridgeProxy'){
  scene.remove(o)
  o.geometry.dispose()
 }
}

// Merge joinery once per material. No per-board draws or per-frame rebuilds.
function joinery(scene,wood,iron){
 const parts=new Map()
 let serial=0
 function add(g,centre,material,tone,q){
  if(g.index)g=g.toNonIndexed()
  const p=g.attributes.position,uv=g.attributes.uv,colors=[]
  const start=(++serial*.6217)%1
  for(let i=0;i<p.count;i++){
   if(material===wood){
    // Longitudinal grain through the length of each timber, including bevels.
    uv.setXY(i,start+(p.getY(i)+p.getZ(i))*.17,p.getX(i)/2.85+start)
   }
   colors.push(tone,tone,tone)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(q)g.applyQuaternion(q)
  g.translate(...centre)
  if(!parts.has(material))parts.set(material,[])
  parts.get(material).push(g)
 }
 function box(m,x,y,h,length,width,height,tone=1,round=.009){
  add(new RoundedBoxGeometry(length,height,width,1,round),local(x,y,h),m,tone)
 }
 function beam(m,a,b,w,d,tone=1){
  const v=b.clone().sub(a)
  // Orient depth upwards even on diagonals.
  const z=v.clone().cross(up)
  if(z.lengthSq()<1e-6)z.copy(across)
  z.normalize()
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v.clone().normalize(),z.clone().cross(v).normalize(),z))
  add(new RoundedBoxGeometry(v.length(),d,w,1,.007),a.clone().lerp(b,.5),m,tone,q)
 }
 function pin(x,y,h,r,l,vertical=false,tone=1){
  const g=new T.CylinderGeometry(r,r,l,r>.09?16:8)
  if(!vertical)g.rotateX(Math.PI/2)
  add(g,local(x,y,h),iron,tone)
 }
 function finish(name){
  const meshes=[]
  for(const [material,geometries] of parts){
   const mesh=new T.Mesh(mergeGeometries(geometries),material)
   mesh.position.copy(origin);mesh.quaternion.copy(yaw)
   mesh.name=name+(material===wood?' timber':material===iron?' iron':' stone')
   mesh.castShadow=mesh.receiveShadow=true
   scene.add(mesh);meshes.push(mesh)
   for(const g of geometries)g.dispose()
  }
  parts.clear()
  return meshes
 }
 return {add,box,beam,pin,finish}
}

export function drawbridge(scene){
 excavate(scene)
 const wood=new T.MeshStandardMaterial({map:tex['medieval_wood-Diffuse'],normalMap:tex['medieval_wood-nor_gl'],
  normalScale:new T.Vector2(.79,.79),vertexColors:true,color:0xb89a7d,roughness:.81})
 const iron=new T.MeshStandardMaterial({color:0x50453a,metalness:.47,roughness:.51,vertexColors:true})
 const {add,box,beam,pin,finish}=joinery(scene,wood,iron)
 const cut=new T.MeshStandardMaterial({map:tex['rock_pitted_mossy-Diffuse'],vertexColors:true,color:0x9fb6c8,roughness:.91})
 // Tie the splayed front of the masonry pit into the two existing cheeks.
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   const h=6.055+i*.21,x=2.21-(8.47-h)*.79/4.37
   const split=x+(2.98-x)*(i%2?.62:.37)
   for(const [a,b] of [[x,split],[split,2.98]])box(cut,(a+b)/2,s*1.956,h,b-a-.006,.12,.203,.84+.145*Math.sin(11*a+h),.012)
   box(cut,x,s*1.724,h,.105,.536,.202,.86+.09*Math.cos(i),.015)
  }
 }
 for(let i=0;i<10;i++)box(cut,2.426,(i-4.5)*.408,8.496,.55,.40,.114,1+.087*Math.sin(i*8),.013)
 const lines=[]
 // The end trestle carries the nose when lowered. Brace back to the previous bent.
 beam(wood,local(-1.55,-1.48,8.462),local(-1.55,1.48,8.462),.72,.26,.69)
 beam(wood,local(-1.48,-1.15,9.157),local(-1.48,1.15,9.157),.143,.17,.87)
 for(const s of [-1,1]){
  const y=1.31*s
  beam(wood,local(-4.82,y,8.788),local(-1.568,y,8.947),.202,.258,.66)
  beam(wood,local(-1.58,y,6.4),local(-3.77,y,8.79),.21,.22,.72)
  beam(wood,local(-1.63,y,6.24),local(-1.63,-y,8.52),.14,.16,.68)
  beam(wood,local(-4.74,y,6.3),local(-2.28,y,8.91),.17,.19,.69)
  box(iron,-1.58,y,8.45,.32,.30,.16,.76)
  pin(-1.59,y+s*.154,8.45,.047,.05)
  // Pillow blocks and the exposed ends of a transverse pivot.
  box(wood,pivot,s*1.57,9.849,.9,.38,.093,.67)
  box(iron,pivot,s*1.58,9.91,.42,.45,.056)
  for(const d of [-1,1])pin(pivot+d*.14,s*1.58,9.952,.033,.058,true)
  box(iron,pivot,s*1.98,level,.53,.064,.57)
  pin(pivot,s*2.04,level,.18,.13,false,.73)
  pin(pivot,s*2.12,level,.113,.08,false,1.34)
  for(const d of [-1,1])for(const t of [-1,1])pin(pivot+d*.206,s*2.02,level+t*.207,.032,.052)
  // Timber cheeks holding an iron sheave beneath the gate chamber.
  const lineY=1.72*s
  for(const t of [-1,1]){
   const side=lineY+t*.105
   box(wood,6.896,side,13.89,1.20,.123,.27,.76)
   box(iron,6.49,side,13.89,.135,.137,.297)
   beam(wood,local(6.58,side,13.79),local(7.31,side,13.04),.115,.13,.62)
  }
  pin(6.45,lineY,13.91,.183,.092)
  pin(6.45,lineY,13.91,.057,.39,false,1.37)
  // Return run passes into the upper gate chamber, between the jambs.
  const wall=6.88+s*.12
  box(iron,wall,lineY,14.08,.36,.184,.235,.38)
  for(let j=0;j<4;j++)add(new T.TorusGeometry(.046,.014,5,9),local(6.448+j*.099,lineY,14.095),iron,.9,
   new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),j%2?Math.PI*.5:0))
  lines.push({eye:local(tip+.22,s*1.088,9.382),pulley:local(6.45,lineY,13.91)})
 }
 finish('Drawbridge supports')
 // Replace only the middle deck. The outer landing and threshold are unchanged.
 const pitch=(heel-tip)/31
 for(let i=0;i<31;i++){
  const x=tip+pitch*(i+.5)
  const width=2.566+.017*Math.sin(17*i)
  beam(wood,local(x,-width/2,9.168),local(x,width/2,9.168),pitch-.006,.15,.97+.17*Math.sin(i*7.89))
  for(const s of [-1,1])pin(x,s*.924,9.243,.019,.012,true,.76)
 }
 for(const y of [-1.04,0,1.04])box(wood,(tip+heel)/2,y,8.946,heel-tip,.239,.295,.71)
 // Diagonal bracing is visible to an approaching visitor when raised.
 for(const s of [-1,1]){
  beam(wood,local(tip+.28,0,8.759),local(pivot-.24,s*1.082,8.759),.172,.087,.91)
  for(const x of [tip+.15,pivot-.245,heel-.23]){
   box(iron,x,s*1.041,8.943,.121,.25,.31)
   box(iron,x,s*1.041,9.252,.138,.424,.021)
   pin(x,s*1.041,9.27,.029,.038,true,1.22)
  }
  box(iron,tip+.215,s*1.088,9.26,.39,.146,.036)
  add(new T.TorusGeometry(.105,.024,6,16),lines[s>0?1:0].eye,iron,1.12)
  box(iron,tip+.215,s*1.088,9.342,.06,.051,.191)
 }
 for(const x of [tip+.115,pivot,heel-.18]){
  beam(wood,local(x,-1.248,8.693),local(x,1.248,8.693),.219,.202,.73)
  // Recess the outer fasteners so the end timber seats flat on the trestle.
  for(const s of [-1,1])pin(x,s*1.036,x<0?8.618:8.589,.042,.052,true,1.26)
 }
 pin(pivot,0,level,.105,3.95)
 // Banded weight box beneath the inner end drops between the cheek walls.
 for(let j=0;j<3;j++)beam(wood,local(4.913,-1.115,8.376+j*.151),local(4.913,1.115,8.376+j*.151),.762,.147,.56+j*.13)
 for(const s of [-1,1]){
  box(iron,4.913,s*.82,8.295,.773,.09,.034)
  for(const d of [-1,1])box(iron,4.913+d*.386,s*.82,8.699,.028,.089,.827)
 }
 const leaf=finish('Drawbridge leaf')
 // Interleaved, constant-size forged links. Feed links back into the gate
 // as the leaf rises, rather than scaling an entire chain to fit.
 const linkPath=new T.CurvePath()
 const path=new T.Path()
 path.moveTo(-.038,-.041);path.lineTo(-.038,.041)
 path.absarc(0,.041,.038,Math.PI,0,true)
 path.lineTo(.038,-.041);path.absarc(0,-.041,.038,0,Math.PI,true)
 const pts=path.getPoints(5).map(p=>new T.Vector3(p.x,p.y,0))
 for(let j=1;j<pts.length;j++)linkPath.add(new T.LineCurve3(pts[j-1],pts[j]))
 const links=new T.InstancedMesh(new T.TubeGeometry(linkPath,24,.0135,5,true),
  new T.MeshStandardMaterial({color:0x54493f,metalness:.52,roughness:.45}),170)
 links.position.copy(origin);links.quaternion.copy(yaw)
 links.castShadow=links.receiveShadow=true;links.name='Drawbridge chains'
 links.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),6.4)
 scene.add(links)
 const q=new T.Quaternion(),mat=new T.Matrix4(),p=new T.Vector3(),spin=new T.Quaternion()
 function set(fraction){
  q.setFromAxisAngle(across,-angle*fraction)
  for(const o of leaf)o.quaternion.copy(yaw).multiply(q)
  let count=0
  for(const {eye,pulley} of lines){
   const a=eye.clone().applyQuaternion(q),d=pulley.clone().sub(a)
   // Tangency at the outside of the sheave.
   const r=.183,theta=Math.atan2(d.y,d.x)+Math.asin(r/Math.hypot(d.x,d.y))
   d.x-=r*Math.sin(theta);d.y+=r*Math.cos(theta)
   const length=d.length()
   d.normalize()
   const align=new T.Quaternion().setFromUnitVectors(up,d)
   for(let j=0;j*.127<length;j++){
    p.copy(a).addScaledVector(d,j*.127+.071)
    spin.setFromAxisAngle(up,j%2?Math.PI*.5:0).premultiply(align)
    mat.makeRotationFromQuaternion(spin).setPosition(p)
    links.setMatrixAt(count++,mat)
   }
  }
  links.count=count;links.instanceMatrix.needsUpdate=true
 }
 return set
}
