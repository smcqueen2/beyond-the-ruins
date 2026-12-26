import * as T from 'three'
import {skirtContact} from './skirt-contact.js'

// The short tunics have a separate skirt and a cape over the shoulders.
// Find the connected cape from its wide shoulder seam, independent of the
// order of the triangles, and leave the doublet and fastening untouched.
function capeOf(g,bones){
 const {position:p,skinIndex:j}=g.attributes
 const cape=new Set(),links=new Map()
 for(let i=0;i<p.count;i++){
  if(bones[j.getX(i)].name!=='Torso')continue
  if(Math.abs(p.getX(i))>.30)cape.add(i)
  links.set(i,[])
 }
 const index=g.index.array
 for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
  const a=index[i+k],b=index[i+(k+1)%3]
  links.get(a)?.push(b)
  links.get(b)?.push(a)
 }
 for(const i of cape)for(const j of links.get(i))cape.add(j)
 return cape
}

// Keep the cloth in the existing draw and the weave in rest coordinates.
// Only normals on the two moving pieces need to be rebuilt.
export function tunic(mesh){
 const g=mesh.geometry,bones=mesh.skeleton.bones,bind=g.attributes.position
 const moving=capeOf(g,bones),skirt=new Set()
 const {smoothstep,lerp}=T.MathUtils
 const pieces=[]
 for(let i=0;i<bind.count;i++){
  const name=bones[g.attributes.skinIndex.getX(i)].name
  const x=bind.getX(i),y=bind.getY(i),z=bind.getZ(i)
  const cape=moving.has(i)
  if(!cape){
   if(name!=='Skirt'&&name!=='Hem')continue
   skirt.add(i)
   moving.add(i)
  }
  const free=cape?smoothstep(1.5-y,0,.16):smoothstep(.955-y,0,.37)
  const side=smoothstep(x,-.12,.12)
  const angle=Math.atan2(x,z)
  pieces.push({i,x,y,z,cape,free,side,wave:Math.sin(7*angle+3*y),front:smoothstep(z,-.04,.15)})
 }
 const index=g.index.array,patch=new T.BufferGeometry()
 const lookup=new Map(pieces.map(({i},j)=>[i,j]))
 const faces=[]
 for(let i=0;i<index.length;i+=3)if(moving.has(index[i]))
  faces.push(lookup.get(index[i]),lookup.get(index[i+1]),lookup.get(index[i+2]))
 const points=new T.BufferAttribute(new Float32Array(pieces.length*3),3)
 patch.setAttribute('position',points).setIndex(faces)
 g.setAttribute('cutPattern',bind)
 const position=bind.clone().setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position)
 const normal=g.attributes.normal.setUsage(T.DynamicDrawUsage)
 const collide=skirtContact(mesh,skirt,new Set(),'Skirt')
 let last
 return (time,sides,cloth)=>{
  if(time===last)return
  last=time
  const [a,b]=sides
  // A moving thigh pushes only the cloth hanging in front of it.
  // The back hangs closer to the legs and trails the turn. The tucked
  // edge shortens as it moves out over a bent knee.
  const advance=leg=>Math.max(0,leg.knee.z-leg.hip.z-.066)
  const left=advance(a),right=advance(b)
  const arm=smoothstep(b.elbow.y-b.shoulder.y,-.2,.07)
  for(const {i,x,y,z,cape,free,side,wave,front} of pieces){
   const drag=lerp(cloth.left,cloth.right,side)
   const ripple=drag*wave
   if(cape){
    const sleeve=arm*smoothstep(x,.066,.27)
    position.setXYZ(i,x+free*(.91*cloth.drag+.011*ripple),
     y+free*(.062*sleeve+.012*ripple),z+free*(.029*sleeve+.013*drag))
   }else{
    const drive=lerp(left,right,side)
    const sweep=front*drive
    const across=.14*Math.abs(cloth.hang)+.044*ripple
    position.setXYZ(i,x*(1+free*(across-.16)),
     y+free*(.79*sweep*sweep+.014*ripple+.026*Math.abs(cloth.hang)),
     z*(1+free*(across-.32))+free*(.67*sweep+.036*drag))
   }
  }
  collide(sides)
  for(let j=0;j<pieces.length;j++)points.copyAt(j,position,pieces[j].i)
  patch.computeVertexNormals()
  for(let j=0;j<pieces.length;j++)normal.copyAt(pieces[j].i,patch.attributes.normal,j)
  position.needsUpdate=normal.needsUpdate=true
 }
}
