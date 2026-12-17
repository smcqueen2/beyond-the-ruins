import * as T from 'three'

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
 const stones=[],plants=[],sources=[]
 const dims={'Meadow and rushes':9,'Bank tufts':9,'Outer leaves':6,'Exposed rootlets':30,
              'Waterworn shingle':63,'Branching trees':6,'Damp cut bank':24,'Rolled turf':24,
              'Grass seed heads':3,'Branch sprays':18}
 for(const o of [...scene.children]){
  if(!o.isMesh)continue
  const g=o.geometry,I=g.index?.array
  if(o.name.startsWith('Facing ')){
   const medium=[],far=[]
   for(let j=0;j<I.length;j+=66){
    // Front octagon and long edge bevels, then just the octagon.
    for(let i=j;i<j+18;i++){medium.push(I[i]);far.push(I[i])}
    for(let k=0;k<8;k+=2)for(let i=j+18+k*6;i<j+24+k*6;i++)medium.push(I[i])
   }
   stones.push({o,levels:[g,subset(g,medium,g.boundingBox),subset(g,far,g.boundingBox)],level:0})
   continue
  }
  const stride=dims[o.name]
  if(!stride||!I||I.length%stride)continue
  const leaves=o.name==='Branch sprays',trees=o.name==='Branching trees'
  const ground=['Damp cut bank','Rolled turf'].includes(o.name)
  const patch=new Map(),p=g.attributes.position,v=new T.Vector3()
  const spacing=ground?48:32
  for(let j=0;j<I.length;j+=stride){
   v.fromBufferAttribute(p,I[j])
   const key=Math.floor(v.x/spacing)+1024*Math.floor(v.z/spacing)
   let b=patch.get(key)
   if(!b){b={box:new T.Box3(),all:[],lite:[],count:0};patch.set(key,b)}
   const keep=++b.count%3!==0
   for(let k=j;k<j+stride;k++){
    b.all.push(I[k])
    if(keep)b.lite.push(I[k])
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
   plants.push({obj,box,full,low,range})
  }
 }
 const vector=new T.Vector3()
 function update(enabled,camera,height){
  const pixels=height/(2*Math.tan(camera.fov*Math.PI/360))
  for(const {obj,box,full,low,range} of plants){
   const d=enabled?box.distanceToPoint(camera.position):Infinity
   obj.visible=enabled&&d<range*Math.max(.85,pixels/700)
   obj.geometry=d>range*.46*Math.max(.85,pixels/700)?low:full
  }
  for(const o of sources)o.visible=!enabled
  for(const cell of stones){
   const {o,levels}=cell
   if(!enabled){o.geometry=levels[0];continue}
   const b=levels[0].boundingBox
   b.clampPoint(camera.position,vector)
   const scale=.033*pixels/Math.max(.1,camera.position.distanceTo(vector))
   // Use projected depth in pixels with hysteresis at each transition.
   cell.level=scale>(cell.level===0?1.35:1.64)?0:scale>(cell.level===2?.81:.64)?1:2
   o.geometry=levels[cell.level]
  }
 }
 update.reflection=enabled=>{
  for(const {o,levels,level} of stones)o.geometry=levels[enabled?Math.min(2,level+1):level]
 }
 return update
}
