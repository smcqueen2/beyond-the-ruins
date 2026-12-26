import * as T from 'three'

// Both kinds of tunic use two joints with an identity bind transform.
// Group vertices by waist weight, then invert each blend just once per
// pose. The shader still skins the corrected pattern and its shadow.
export function skirtContact(mesh,vertices,mail,waist='Belt'){
 const g=mesh.geometry,{skinWeight,skinIndex,position}=g.attributes
 const bones=mesh.skeleton.bones
 const belt=bones.find(b=>b.name===waist),hem=bones.find(b=>b.name==='Hem')
 const groups=new Map()
 const morph=g.morphAttributes.position||[]
 const points=[]
 for(const i of vertices){
  let w=0
  for(let k=0;k<4;k++){
   const bone=bones[skinIndex.getComponent(i,k)]
   const weight=skinWeight.getComponent(i,k)
   if(weight&&bone!==belt&&bone!==hem)throw Error('Unexpected panel joint')
   if(bone===belt)w+=weight
  }
  if(!groups.has(w))groups.set(w,{matrix:new T.Matrix4(),inverse:new T.Matrix4()})
  points.push({i,blend:groups.get(w),lining:mail.has(i)})
 }
 // Resolve the inner layer first. Bin its posed edge around the body,
 // so a fold need only query the neighbouring mail links. Preserve
 // separate front and back slits by changing only the radial offset.
 points.sort((a,b)=>Number(b.lining)-Number(a.lining))
 const bins=Array.from({length:32},()=>[])
 const edge=Array.from(mail,()=>new T.Vector3())
 const sector=v=>Math.floor(Math.atan2(v.x,v.z)*(16/Math.PI))&31
 const p=new T.Vector3(),out=new T.Vector3(),delta=new T.Vector3(),tmp=new T.Vector3()
 const contacts=[-1,1].map(()=>({edge:new T.Vector3(),cap:new T.Vector3()}))
 return (legs,plates)=>{
  let index=0,top=-Infinity
  for(const bin of bins)bin.length=0
  belt.updateMatrix()
  hem.updateMatrix()
  for(const [w,{matrix,inverse}] of groups){
   for(let k=0;k<16;k++)matrix.elements[k]=T.MathUtils.lerp(hem.matrix.elements[k],belt.matrix.elements[k],w)
   inverse.copy(matrix).invert()
  }
  for(let j=0;j<2;j++){
   const {hip,knee}=legs[j],c=contacts[j]
   c.knee=knee
   c.edge.subVectors(hip,knee)
   c.len2=c.edge.lengthSq()
   if(plates)c.cap.set(0,0,.024).applyQuaternion(plates[j].quaternion).add(knee)
  }
  // Solve on the actual posed vertices, after the step and ripple
  // morphs. The outer wool has extra clearance over the mail edge.
  for(const {i,blend,lining} of points){
   p.fromBufferAttribute(position,i)
   if(!lining)for(let k=0;k<morph.length;k++){
    const weight=mesh.morphTargetInfluences[k]
    if(weight)p.addScaledVector(tmp.fromBufferAttribute(morph[k],i),weight)
   }
   p.applyMatrix4(blend.matrix)
   const m=blend.matrix.elements
   out.set(p.x-m[12],0,p.z-m[14]).normalize()
   const margin=lining?.004:.015,r=.109+margin
   let raise=0
   // Always push toward the outside of the coat. Projecting to the
   // nearest side flips the cloth when a bent knee crosses its centre.
   // For lateral offset d, r-d²/(2r) bounds sqrt(r²-d²) from above.
   // Maximise this smooth support along each tapered thigh segment.
   for(const c of contacts){
    delta.subVectors(p,c.knee)
    const along=delta.dot(out),slope=c.edge.dot(out)
    const u=T.MathUtils.clamp((delta.dot(c.edge)-along*slope+r*(slope+.029))/
      Math.max(.00001,c.len2-slope*slope),0,1)
    delta.addScaledVector(c.edge,-u)
    raise=Math.max(raise,support(.08+.029*u+margin,r))
    if(plates){
     delta.subVectors(p,c.cap)
     raise=Math.max(raise,support(.099+margin,.099+margin))
    }
   }
   if(lining){
    const sample=edge[index++].copy(p).addScaledVector(out,raise)
    bins[sector(sample)].push(sample)
    top=Math.max(top,sample.y)
   }else if(p.y<top+.072){
    const bucket=sector(p)
    for(let k=-2;k<=2;k++)for(const sample of bins[(bucket+k)&31]){
     delta.subVectors(p,sample)
     // Spread the contact over a small patch around each link. The
     // influence tapers away at the upper edge of the mail skirt.
     const depth=delta.dot(out)
     const side=delta.lengthSq()-depth*depth
     const patch=Math.max(0,1-side/.005184)
     if(patch>0)raise=Math.max(raise,(.013-depth)*patch*patch)
    }
   }
   if(raise>0){
    tmp.copy(p).addScaledVector(out,raise).applyMatrix4(blend.inverse)
    tmp.sub(p.applyMatrix4(blend.inverse))
    position.setXYZ(i,position.getX(i)+tmp.x,position.getY(i)+tmp.y,position.getZ(i)+tmp.z)
   }
  }
 }
 function support(radius,r){
  const s=delta.dot(out)
  return radius-s-(delta.lengthSq()-s*s)/(2*r)
 }
}
