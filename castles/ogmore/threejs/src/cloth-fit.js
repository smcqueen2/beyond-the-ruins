import {createSheet} from '../../../../scripts/living/cloth.js'
import * as T from 'three'

// Rebuild just the moving panels. Each cut is a separate component of
// the source mesh, sharing neither vertices nor normals with the hands.
export function panelNormals(geometry,pieces){
 const {position,normal}=geometry.attributes,index=geometry.index.array
 const lookup=new Map(pieces.map(({i},j)=>[i,j]))
 const patch=new T.BufferGeometry(),faces=[]
 for(let i=0;i<index.length;i+=3)if(lookup.has(index[i]))
  faces.push(lookup.get(index[i]),lookup.get(index[i+1]),lookup.get(index[i+2]))
 const points=new T.BufferAttribute(new Float32Array(pieces.length*3),3)
 patch.setAttribute('position',points).setIndex(faces)
 return ()=>{
  for(let j=0;j<pieces.length;j++)points.copyAt(j,position,pieces[j].i)
  patch.computeVertexNormals()
  for(let j=0;j<pieces.length;j++)normal.copyAt(pieces[j].i,patch.attributes.normal,j)
  position.needsUpdate=normal.needsUpdate=true
 }
}

// Fit a sparse simulation to an existing skinned garment in material space.
// Each sample follows an actual vertex, including animated shape keys.
// Transfer only the displacement to the detailed mesh so pleats, trim and
// duplicated UV vertices share motion without welding the original GLB.
export function fitSheet(mesh,vertices,cols,rows,closed,travel,phase){
 const {position}=mesh.geometry.attributes
 const morph=mesh.geometry.morphAttributes.position||[]
 const rest=new Float32Array(3*cols*rows),targets=rest.slice()
 const samples=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  let nearest=Infinity,index
  for(const {i,u,v} of vertices){
   let dx=Math.abs(u*(closed?cols:cols-1)-x)
   if(closed)dx=Math.min(dx,cols-dx)
   const dy=v*(rows-1)-y
   const d=dx*dx+dy*dy
   if(d<nearest){nearest=d;index=i}
  }
  const k=3*samples.length
  rest[k]=position.getX(index)
  rest[k+1]=position.getY(index)
  rest[k+2]=position.getZ(index)
  samples.push(index)
 }
 const weights=vertices.map(({i,u,v})=>{
  const x=u*(closed?cols:cols-1),y=v*(rows-1)
  const col=Math.min(Math.floor(x),cols-1),row=Math.min(Math.floor(y),rows-2)
  const a=3*(row*cols+col),b=3*(row*cols+(col+1)%cols)
  const s=x-col,t=y-row
  return {i,a,b,c:a+3*cols,d:b+3*cols,wa:(1-s)*(1-t),wb:s*(1-t),wc:(1-s)*t,wd:s*t}
 })
 const {positions,guide,update}=createSheet(cols,rows,closed,rest,{travel,phase})
 const delta=rest.slice(),empty=[]
 let last,start
 return time=>{
  // Ease in after loading or seeking. The first projection from a fitted
  // pose to the cut's rest lengths would otherwise snap an entire pleat.
  if(last===undefined||time<last||time-last>.15)start=time
  last=time
  for(let j=0;j<samples.length;j++){
   const i=samples[j]
   let x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   for(let n=0;n<morph.length;n++){
    const w=mesh.morphTargetInfluences[n]
    if(!w)continue
    x+=w*morph[n].getX(i)
    y+=w*morph[n].getY(i)
    z+=w*morph[n].getZ(i)
   }
   targets[3*j]=x
   targets[3*j+1]=y
   targets[3*j+2]=z
  }
  // The final leg, mail and prop projections operate on the high-resolution
  // vertices in their posed frame, after the solver and before skinning.
  if(update(time,targets,empty)){
   const blend=T.MathUtils.smoothstep(time-start,0,.18)
   for(let i=0;i<delta.length;i++)delta[i]=(positions[i]-guide[i])*blend
  }
  for(const {i,a,b,c,d,wa,wb,wc,wd} of weights){
   for(let k=0;k<3;k++)position.array[3*i+k]+=wa*delta[a+k]+wb*delta[b+k]+wc*delta[c+k]+wd*delta[d+k]
  }
 }
}
