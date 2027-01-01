import * as T from 'three'
import {fitSheet,panelNormals} from './cloth-fit.js'

// Fit a continuous curved surface to each finger. Work in millimetres
// about the wrist, then mirror the finished right hand for the left.
// Six 14-point palm rings, four nine-ring digits and five thumb rings
// use the existing 412 vertices. No new mesh or material.
function shape(fruit){
 const points=[],indices=[],tones=[]
 const v=(...p)=>new T.Vector3(...p)
 const rimQ=new T.Quaternion().setFromEuler(new T.Euler(-.54,.105,-.255,'YXZ')).invert()
 const rim=(x,y,z,...r)=>[...v(x,y,z).applyQuaternion(rimQ).add(v(15,-79,-2)).toArray(),...r]
 function sweep(n,rows,thumb=false){
  const nodes=rows.map(([x,y,z])=>v(x,y,z))
  const start=points.length/3
  for(let i=0;i<rows.length;i++){
   const [,,,r,w=r]=rows[i]
   const axis=n===14
    ? v(0,-1,fruit?0:-.053*i).normalize()
    : nodes[Math.min(i+1,nodes.length-1)].clone().sub(nodes[Math.max(i-1,0)]).normalize()
   const u=v(0,0,1).cross(axis).normalize()
   const side=axis.clone().cross(u)
   for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,c=Math.cos(a),s=Math.sin(a)
    const p=nodes[i].clone().addScaledVector(u,r*c).addScaledVector(side,w*s)
    points.push(p.x*.001,p.y*.001,p.z*.001)
    const pad=thumb?-c:c
    // Contact shade under the cuff and between digits. The raised
    // knuckles catch the light, with warmer folds at each crease.
    const tendon=Math.cos(p.z*.34)*Math.max(0,c)
    const crease=n===14?0:(i===3||i===5?1:0)
    const tint=n===14
     ? [.24,.34,.56,.62,.68,.52][i]+.16*c+.074*tendon
     : [.46,.63,.75,.56,.71,.59,.68,.71,.58][i]+.15*pad-.16*s*s
    const nail=n===8&&pad>.95&&i>=rows.length-3&&i<rows.length-1
    tones.push(nail?[.58,.33,.21]:[.52*tint,.232*tint-.014*crease,.123*tint-.012*crease])
    if(i){
     const a=start+(i-1)*n+j,b=start+(i-1)*n+(j+1)%n
     indices.push(a,b,a+n,b,b+n,a+n)
    }
   }
  }
  const end=start+n*(rows.length-1)
  for(let j=1;j<n-1;j++){
   if(n!==14)indices.push(start,start+j+1,start+j)
   indices.push(end,end+j,end+j+1)
  }
 }
 sweep(14,[
  [0,17,0,29,29],[0,1,0,26,27],[1,-19,1,23,33],[2,-34,1,23,38],
  fruit?[5,-49,1,19,38]:rim(2,34,-10,18,38),
  fruit?[8,-59,0,12,34]:rim(6,28,-8,12,35)
 ])
 // Little finger to index. The short finger rests above the second
 // loaf. Its neighbours curl along the fruit's elliptical section.
 for(let i=0;i<4;i++){
  const z=(i-1.5)*18.6,r=[8.1,9.1,9.6,9][i],length=[16,24,29,25][i]
  if(!fruit){
   const x=19.5-z*z/320
   sweep(8,[
    rim(2,37,z-12,r+2),rim(10,27,z-5,r+1.7),rim(16,20,z-2,r+1),
    rim(x-1,13,z,r-.1),rim(x,6,z+1,r+.2),rim(x+1,-5,z+3,r-.5),
    rim(x+.5,7-length,z+4,r-1),rim(x,2-length,z+4,r-2),rim(x-1,-2-length,z+4,1.3)
   ])
  }else{
   const span=[28,43,51,50][i],end=[108,119,127,121][i]
   const arc=(deg,rad=span,width=r)=>{
    const a=deg*Math.PI/180
    return [-22+rad*Math.sin(a),-106+.92*rad*Math.cos(a),z,width]
   }
   sweep(8,i===0?[
    [5,-48,-27,9.5],[10,-58,-27,8.5],[11,-68,-28,9],[11,-74,-28,8],
    [10,-81,-27,7.5],[7,-87,-26,8],[4,-91,-25,7],[1,-94,-25,6],[-3,-97,-24,1.5]
   ]:[
    [5,-49,z,r+2],[12,-60,z,r+1.8],arc(47,span+6,r+1.2),
    arc(63,span+2,r),arc(77,span+.4,r-.9),arc(92,span+.5,r),
    arc(end-12,span,r-.9),arc(end-5,span-1,r-1.6),arc(end,span-1,1.4)
   ])
  }
 }
 sweep(8,fruit?[
  [-9,-30,17,15],[-34,-48,29,14],[-56,-63,37,12],[-62,-83,34.5,10],[-62,-93,34,1.5]
 ]:[
  rim(-7,48,-3,15),rim(-17,36,17,14),rim(-23,24,32,12),
  rim(-25,12,39,10),rim(-26,4,41,1.5)
 ],true)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return {points:geometry.attributes.position.array,normals:geometry.attributes.normal.array,tones,indices}
}

function hands(body){
 const {geometry,skeleton}=body
 const {position,normal,color,skinIndex,skinWeight}=geometry.attributes
 const fingers=['L','R'].map(k=>skeleton.bones.indexOf(skeleton.getBoneByName('Hand'+k)))
 const slot=i=>fingers.indexOf(skinIndex.getX(i))
 const ids=[[],[]]
 for(let i=0;i<position.count;i++)if(slot(i)>=0)ids[slot(i)].push(i)
 const rim=shape(false),apple=shape(true)
 if(ids.some(a=>a.length*3!==rim.points.length||a.at(-1)-a[0]!==a.length-1))return
 // All source hand faces are separate from the wool and cuffs.
 const indices=[]
 const original=geometry.index.array
 for(let i=0;i<original.length;i+=3){
  if(slot(original[i])<0)indices.push(original[i],original[i+1],original[i+2])
 }
 const copy=(side,pick)=>{
  const sign=side?1:-1
  const t=1-pick
  const lerp=(a,b,k)=>a[k]*t+b[k]*pick
  const rp=rim.points,ap=apple.points,rn=rim.normals,an=apple.normals
  for(let j=0;j<ids[side].length;j++){
   const i=ids[side][j],k=3*j
   position.setXYZ(i,sign*(.207+lerp(rp,ap,k)),.813+lerp(rp,ap,k+1),lerp(rp,ap,k+2))
   normal.setXYZ(i,sign*lerp(rn,an,k),lerp(rn,an,k+1),lerp(rn,an,k+2))
  }
 }
 for(const side of [0,1]){
  const key=ids[side]
  for(let j=0;j<key.length;j++){
   color.setXYZ(key[j],...rim.tones[j])
   skinWeight.setXYZW(key[j],1,0,0,0)
  }
  for(let i=0;i<rim.indices.length;i+=3){
   const [a,b,c]=rim.indices.slice(i,i+3)
   indices.push(key[a],key[side?b:c],key[side?c:b])
  }
  copy(side,0)
 }
 geometry.setIndex(indices)
 let previous=0
 return pick=>{
  if(pick===previous)return
  previous=pick
  copy(1,pick)
  // Update just the right-hand slice while changing grip. The cloth
  // correction appends its own range after this pass.
  for(const attr of [position,normal]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(3*ids[1][0],3*ids[1].length)
   attr.needsUpdate=true
  }
 }
}

// Only the detailed Ogmore actor opts in. Preserve the shared cues,
// basket path, and the simpler grips used on other figures.
export function fitCarrier(root,rig){
 const body=root.getObjectByName('Garment')
 const curl=hands(body)
 body.geometry.setAttribute('cutPattern',body.geometry.attributes.position.clone())
 rig.grasp=carrierGrip(body,curl)
 rig.fold=carrierFold(body,rig.basket)
}

// The apple is 88 mm across. Hold it between thumb and fingertips,
// with the centre expressed in the hand's bind frame. Turn the wrist
// while lifting it clear of the neighbouring loaves.
function carrierGrip(body,curl){
 // Keep the wrist tucked into the cuff through the bend. In the bind
 // pose the hand is rigid all the way up to its open end, inside the wool.
 const {position,skinIndex,skinWeight}=body.geometry.attributes
 const bones=body.skeleton.bones
 for(const side of ['L','R']){
  const joint=k=>bones.indexOf(body.skeleton.getBoneByName(k+side))
  const palm=joint('Hand'),forearm=joint('Lower')
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)!==palm||position.getY(i)<=.791)continue
   const weight=.82*T.MathUtils.smoothstep(position.getY(i),.791,.83)
   skinIndex.setY(i,forearm)
   skinWeight.setXY(i,1-weight,weight)
  }
 }
 const centre=new T.Vector3(),apple=new T.Vector3(-.022,-.106,.018)
 const palm=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ')
 return (s,hand,pick,lift)=>{
  if(s>0)curl?.(pick)
  angle.set(-.54-pick*(.04+.91*lift),s*.105-pick*(.885-.345*lift),
   -s*.255+pick*(.383-.09*lift))
  palm.setFromEuler(angle)
  centre.set(.015*s,-.079,-.002).lerp(apple,pick).applyQuaternion(palm)
  // Undo the lightweight grip offset. Return the wrist to the arm solver.
  // The fingertips clear the outside strand before travelling inwards.
  hand.x+=pick*(.4*(1-pick)**6-.029)
  hand.y-=.011+.005*pick
  hand.z+=.014*pick
  hand.sub(centre)
  return palm
 }
}

// Gather the front of the skirt against the back of the moving basket.
// The authored pose is a loose skirt over the knees. Both cloth layers
// must stay behind the wicker even when the knees open in the crouch.
function carrierFold(body,basket){
 const geometry=body.geometry
 const {position,skinIndex,skinWeight}=geometry.attributes
 const bones=body.skeleton.bones,hem=body.skeleton.getBoneByName('Hem'),skirt=body.skeleton.getBoneByName('Skirt')
 const edge=bones.indexOf(hem),top=bones.indexOf(skirt)
 const gather=body.morphTargetDictionary.Gather,settle=body.morphTargetDictionary.Settle
 const shapes=geometry.morphAttributes.position,front=[],panels=[]
 const p=new T.Vector3(),a=p.clone(),b=p.clone()
 for(let i=0;i<position.count;i++){
  const bone=skinIndex.getX(i)
  if(bone!==edge&&bone!==top)continue
  const bind=p.fromBufferAttribute(position,i).clone()
  const u=.5+Math.atan2(bind.x,1.15*bind.z)/(2*Math.PI)
  panels.push({i,bind,u,v:T.MathUtils.clamp((.972-bind.y)/.778,0,1)})
  if(bind.z<.05)continue
  const mix=bone===edge?skinWeight.getX(i):1-skinWeight.getX(i)
  const pleat=a.fromBufferAttribute(shapes[gather],i).clone()
  const release=b.fromBufferAttribute(shapes[settle],i).clone()
  const clearance=(pleat.y||pleat.z) ? .015 : .039
  front.push({i,bind,pleat,release,clearance,mix})
 }
 if(!front.length)return
 const flow=fitSheet(body,panels,16,8,true,.038,.65)
 const normals=panelNormals(geometry,panels)
 let last
 return t=>{
  if(t===last)return
  last=t
  skirt.updateMatrix()
  hem.updateMatrix()
  const g=body.morphTargetInfluences[gather],s=body.morphTargetInfluences[settle]
  for(const {i,bind} of panels)position.setXYZ(i,bind.x,bind.y,bind.z)
  flow(t)
  for(const {i,bind,pleat,release,clearance,mix}of front){
   p.fromBufferAttribute(position,i).addScaledVector(pleat,g).addScaledVector(release,s)
   a.copy(p).applyMatrix4(hem.matrix)
   b.copy(p).applyMatrix4(skirt.matrix)
   b.lerp(a,mix).sub(basket.position)
   const y=T.MathUtils.clamp(b.y,0,.31),outside=Math.abs(y-b.y)
   // A quadratic section follows the taper of the willow. Keep the
   // wide triangles capping the lower hem on the plane behind it.
   const max=(bind.y<.28?0:1.82)*b.x*b.x-.146-.175*y-clearance+outside*.53
   const depth=b.z-max
   // Ease through the last 4 cm, then undo the blended z scale.
   // Always work from the original folds so seeking stays reversible.
   const shift=depth>.04?depth:Math.max(0,depth+.04)**2/.16
   position.setZ(i,position.getZ(i)-shift/(1+mix*(hem.matrix.elements[10]-1)))
  }
  normals()
  for(const attr of [position,geometry.attributes.normal])
   attr.addUpdateRange(3*panels[0].i,3*(panels.at(-1).i-panels[0].i+1))
 }
}
