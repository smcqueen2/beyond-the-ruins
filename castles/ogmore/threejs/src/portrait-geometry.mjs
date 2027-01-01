import * as T from 'three'

// Bisect long edges on the coarse, curved parts of the face. A midpoint
// of a cubic Hermite curve uses the chord projected into the tangent
// plane at either end. Keep authored positions, hard creases, UV borders,
// eye surfaces and the seam at the neck. One pass only on a close head.
export function refine(face){
 const g=face.geometry,{position:p,normal:n}=g.attributes,index=g.index.array
 const gaze=g.morphAttributes.position[face.morphTargetDictionary.Left]
 const edge=(a,b)=>Math.min(a,b)*p.count+Math.max(a,b)
 const shared=new Map(),split=new Map(),pairs=[]
 const triangle=new T.Triangle()
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  const area=triangle.setFromAttributeAndIndices(p,a,b,c).getArea()
  for(const key of [edge(a,b),edge(b,c),edge(c,a)]){
   const side=shared.get(key)
   if(!side)shared.set(key,{count:1,area})
   else{
    side.count++
    side.area=Math.min(side.area,area)
   }
  }
 }
 const visible=i=>p.getY(i)>.046&&p.getY(i)<.223&&p.getZ(i)>-.016
  &&Math.hypot(gaze.getX(i),gaze.getY(i),gaze.getZ(i))<=.0008
 const chord=new T.Vector3(),normalA=new T.Vector3(),normalB=new T.Vector3()
 for(const [key,{count,area}] of shared){
  if(count!==2)continue
  const a=Math.floor(key/p.count),b=key%p.count
  if(!visible(a)||!visible(b))continue
  chord.set(p.getX(b)-p.getX(a),p.getY(b)-p.getY(a),p.getZ(b)-p.getZ(a))
  if(chord.lengthSq()<.010**2)continue
  normalA.fromBufferAttribute(n,a)
  normalB.fromBufferAttribute(n,b)
  if(normalA.dot(normalB)<.68)continue
  const offset=normalB.multiplyScalar(chord.dot(normalB))
   .addScaledVector(normalA,-chord.dot(normalA)).multiplyScalar(.125)
  // Limit displacement to 12% of the smaller incident altitude. A
  // broad edge can belong to a very thin triangle at the lips or ears.
  offset.clampLength(0,Math.min(.0018,.24*area/chord.length()))
  if(offset.lengthSq()<.00007**2)continue
  split.set(key,p.count+pairs.length)
  pairs.push([a,b,offset.x,offset.y,offset.z])
 }

 // Split both triangles incident on a selected edge. Rotate the three
 // corners together to handle one or two cuts without changing winding.
 const triangles=[]
 function divide(a,b,c,x,y,z){
  if(x&&y&&z)triangles.push(a,x,z,x,b,y,z,y,c,x,y,z)
  else if(x&&y)triangles.push(a,x,c,x,b,y,x,y,c)
  else if(y&&z||z&&x)divide(b,c,a,y,z,x)
  else if(x)triangles.push(a,x,c,x,b,c)
  else if(y||z)divide(b,c,a,y,z,x)
  else triangles.push(a,b,c)
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  divide(a,b,c,split.get(edge(a,b)),split.get(edge(b,c)),split.get(edge(c,a)))
 }

 // Carry the same barycentric UV and position offsets for each gaze,
 // expression and static profile so the inserted points follow the rig.
 function extend(attr){
  const stride=attr.itemSize,data=new Float32Array((p.count+pairs.length)*stride)
  data.set(attr.array)
  let i=attr.array.length
  for(const pair of pairs)for(let k=0;k<stride;k++){
   const value=(data[pair[0]*stride+k]+data[pair[1]*stride+k])*.5
   data[i++]=attr===p?value+pair[k+2]:value
  }
  const next=new T.BufferAttribute(data,stride)
  next.name=attr.name
  return next
 }
 g.setIndex(triangles)
 g.setAttribute('position',extend(p))
 g.setAttribute('uv',extend(g.attributes.uv))
 g.morphAttributes.position=g.morphAttributes.position.map(extend)
}

// The four cropped GLBs supply position deltas but no morph normals.
// Work on a private portrait before its first frame. Sample the static
// identity once, then bend each expression away from that same surface.
// Three blends both channels with the existing weights on the GPU.
export function fitPortrait(face){
 const g=face.geometry,p=g.attributes.position
 const keys=face.morphTargetDictionary,weights=face.morphTargetInfluences
 const shifts=g.morphAttributes.position
 const animated=['Blink','Down','Up','Left','Right','Focus','Lift','Smile','Speak']
 const moving=new Set(animated.map(k=>keys[k]))
 for(const k of moving)if(k!==undefined)weights[k]=0
 const neutral=p.array.slice()
 for(let i=0;i<neutral.length;i++){
  let offset=0
  for(let j=0;j<weights.length;j++)if(weights[j])offset+=weights[j]*shifts[j].array[i]
  neutral[i]+=offset
 }
 const sample=new T.BufferGeometry().setIndex(g.index)
 const pose=new T.BufferAttribute(neutral.slice(),3)
 sample.setAttribute('position',pose)
 sample.computeVertexNormals()
 const rest=sample.attributes.normal.clone()
 g.setAttribute('normal',rest)
 const zero=new T.BufferAttribute(new Float32Array(neutral.length),3)
 g.morphAttributes.normal=shifts.map((shift,k)=>{
  if(!moving.has(k))return zero
  for(let i=0;i<neutral.length;i++)pose.array[i]=neutral[i]+shift.array[i]
  sample.computeVertexNormals()
  const delta=sample.attributes.normal.clone()
  for(let i=0;i<neutral.length;i++)delta.array[i]-=rest.array[i]
  return delta
 })

 // The gaze key also moves the lids slightly. Only the two eye surfaces
 // travel over 0.8 mm in all four heads. Derive the socket height from
 // their fitted bounds, including the wearer's nose and eye slant fit.
 const gaze=shifts[keys.Left],cornea=new T.BufferAttribute(new Float32Array(p.count),1)
 let lo=Infinity,hi=-Infinity
 for(let i=0;i<p.count;i++){
  if(Math.hypot(gaze.getX(i),gaze.getY(i),gaze.getZ(i))<=.0008)continue
  cornea.setX(i,1)
  lo=Math.min(lo,neutral[i*3+1])
  hi=Math.max(hi,neutral[i*3+1])
 }
 g.setAttribute('cornea',cornea)
 g.userData.eyeHeight=(lo+hi)/2
}
