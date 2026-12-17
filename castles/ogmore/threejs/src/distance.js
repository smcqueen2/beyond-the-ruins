import * as T from 'three'
import axis from './axis.json'

// Keep the reference geometry intact. Motion meshes share every vertex
// attribute, including normal, mineral, wind and lightmap data.
function subset(original,indices,box){
 const g=new T.BufferGeometry()
 for(const [k,a] of Object.entries(original.attributes))g.setAttribute(k,a)
 g.setIndex(new T.BufferAttribute(new Uint32Array(indices),1))
 g.boundingBox=box
 g.boundingSphere=box.getBoundingSphere(new T.Sphere())
 return g
}
export function distanceMeshes(scene){
 const stones=[],plants=[],sources=[],originals=[]
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const stats={outside:0,near:0,medium:0,far:0}
 function masonry(o,g,I,box){
   const medium=[],far=[]
   for(let j=0;j<I.length;j+=66){
    for(let i=j;i<j+18;i++){medium.push(I[i]);far.push(I[i])}
    for(let k=0;k<8;k+=2)for(let i=j+18+k*6;i<j+24+k*6;i++)medium.push(I[i])
   }
   const obj=new T.Mesh(subset(g,I,box),o.mesh.material)
   obj.visible=false;obj.castShadow=obj.receiveShadow=true
   obj.name=o.mesh.name+' sector'
   scene.add(obj)
   stones.push({o:obj,parent:o,levels:[obj.geometry,subset(g,medium,box),subset(g,far,box)],level:0})
 }
 const dims={'Meadow and rushes':9,'Bank tufts':9,'Outer leaves':6,'Exposed rootlets':30,
              'Waterworn shingle':63,'Branching trees':6,'Damp cut bank':24,'Rolled turf':24,
              'Grass seed heads':3,'Branch sprays':18}
 for(const o of [...scene.children]){
  if(!o.isMesh)continue
  const g=o.geometry,I=g.index?.array
  if(o.name.startsWith('Facing ')){
   // Split the largest wall batches for the live pass only. Keep each
   // stone and its bevels together, with bounds covering all 40 vertices.
   const p=g.attributes.position,v=new T.Vector3(),patch=new Map()
   const parent={mesh:o,enabled:false}
   originals.push(parent)
   for(let j=0;j<I.length;j+=66){
    const first=I[j]
    v.fromBufferAttribute(p,first)
    const key=Math.floor((v.x+6)/7)+Math.floor((v.z+4)/7)*128+Math.floor((v.y-3)/6)*16384
    if(!patch.has(key))patch.set(key,{box:new T.Box3(),indices:[]})
    const part=patch.get(key)
    for(let k=j;k<j+66;k++)part.indices.push(I[k])
    for(let n=0;n<40;n++)part.box.expandByPoint(v.fromBufferAttribute(p,first+n))
   }
   for(const {box,indices} of patch.values())masonry(parent,g,indices,box.expandByScalar(.04))
   continue
  }
  // Terrain spans kilometres in one draw. Tile its actual triangles,
  // retaining the refined bridge and riverbank vertices at every distance.
  // Only the indexed land grid has this many untransformed vertices
  // among the receive-only meshes. Leave the sky and water untouched.
  const terrain=o.receiveShadow&&!o.castShadow&&!o.name&&g.attributes.position.count>=axis.length**2
  const stride=terrain?3:dims[o.name]
  if(!stride||!I||I.length%stride)continue
  const leaves=o.name==='Branch sprays',trees=o.name==='Branching trees'
  const ground=terrain||['Damp cut bank','Rolled turf'].includes(o.name)
  const patch=new Map(),p=g.attributes.position,v=new T.Vector3()
  const spacing=terrain?86:ground?48:28
  for(let j=0;j<I.length;j+=stride){
   v.fromBufferAttribute(p,I[j])
   const u=Math.floor(v.x/spacing),w=Math.floor(v.z/spacing)
   const key=terrain?Math.max(-4,Math.min(3,u))+1024*Math.max(-4,Math.min(3,w)):u+1024*w
   let b=patch.get(key)
   if(!b){b={box:new T.Box3(),all:[],lite:[],count:0};patch.set(key,b)}
   const keep=++b.count%3!==0
   for(let k=j;k<j+stride;k++){
    b.all.push(I[k])
    if(!ground&&keep)b.lite.push(I[k])
    b.box.expandByPoint(v.fromBufferAttribute(p,I[k]))
   }
  }
  sources.push(o)
  for(const {box,all,lite} of patch.values()){
   box.expandByScalar(.42)
   const full=subset(g,all,box)
   const low=trees||ground||leaves?full:subset(g,lite,box)
   const obj=new T.Mesh(full,o.material)
   obj.name=o.name+' sector'
   obj.receiveShadow=o.receiveShadow;obj.castShadow=o.castShadow
   obj.customDepthMaterial=o.customDepthMaterial
   obj.visible=false
   scene.add(obj)
   const range=trees||ground||leaves?Infinity:o.name==='Exposed rootlets'?42:o.name==='Outer leaves'?112:94
   plants.push({obj,box,full,low,range,level:0})
  }
 }
 const vector=new T.Vector3()
 function update(enabled,camera,height){
  const pixels=height/(2*Math.tan(camera.fov*Math.PI/360))
  for(const parent of originals){
   if(enabled){parent.enabled=parent.mesh.visible;parent.mesh.visible=false}
   else parent.mesh.visible=parent.enabled
  }
  const reach=Math.max(.82,Math.min(1.45,pixels/780))
  for(const patch of plants){
   const {obj,box,full,low,range}=patch
   if(!enabled){obj.visible=false;continue}
   const d=box.distanceToPoint(camera.position)
   const far=range*reach
   patch.level=d>far*(patch.level===2?.95:1.05)?2:d>far*(patch.level===1?.41:.49)?1:0
   obj.visible=patch.level!==2
   obj.geometry=patch.level?low:full
  }
  for(const o of sources)o.visible=!enabled
  for(const cell of stones){
   const {o,levels}=cell
   o.visible=enabled&&cell.parent.enabled
   if(!o.visible)continue
   const b=levels[0].boundingBox
   b.clampPoint(camera.position,vector)
   const scale=.026*pixels/Math.max(.1,camera.position.distanceTo(vector))
   // Use projected depth in pixels with hysteresis at each transition.
   cell.level=scale>(cell.level===0?1.35:1.64)?0:scale>(cell.level===2?.81:.64)?1:2
   o.geometry=levels[cell.level]
  }
 }
 update.stats=stats
 update.view=(camera,dynamicOnly=false)=>{
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(vp)
  if(!dynamicOnly)stats.outside=stats.near=stats.medium=stats.far=0
  if(!dynamicOnly)for(const {o,level} of stones){
   if(!o.visible)continue
   if(!frustum.intersectsBox(o.geometry.boundingBox)){o.visible=false;stats.outside++;continue}
   if(level===0)stats.near++
   else if(level===1)stats.medium++
   else stats.far++
  }
  for(const {obj,box} of plants){
   if(obj.visible&&!frustum.intersectsBox(box)){obj.visible=false;stats.outside++}
  }
 }
 update.reflection=enabled=>{
  for(const {o,levels,level} of stones)o.geometry=levels[enabled?2:level]
 }
 return update
}
