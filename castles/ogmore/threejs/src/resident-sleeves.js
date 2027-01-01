import * as T from 'three'
import {fittedSleeve} from '../../../../scripts/living/sleeve-cloth.js'
import {panelNormals} from './cloth-fit.js'

// Recover the continuous tube made by tools/drapery.py's sleeve(). glTF
// splits the end caps and can reorder vertices. Work between the shoulder
// seam and the cuff braid, where each ring has 20 distinct vertices.
export function residentSleeves(body,carrier){
 const g=body.geometry,{position,normal,skinIndex,skinWeight}=g.attributes
 const bones=body.skeleton.bones
 const pieces=[],ranges=[]
 const arms=['L','R'].map((side,k)=>{
  const upper=bones.findIndex(b=>b.name==='Upper'+side)
  const lower=bones.findIndex(b=>b.name==='Lower'+side)
  const tube=[],sign=k?1:-1,width=20,cols=width/2
  const blends=new Map()
  for(let i=0;i<position.count;i++){
   const joint=skinIndex.getX(i)
   if(joint!==upper&&joint!==lower)continue
   pieces.push({i})
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   if(y<.867||y>1.39)continue
   const a=Math.atan2(x-sign*.207,z)
   const col=(Math.round(a*cols/Math.PI)+width)%width
   const w=joint===lower?skinWeight.getX(i):1-skinWeight.getX(i)
   if(!blends.has(w))blends.set(w,{m:new T.Matrix4(),inverse:new T.Matrix3()})
   tube.push({i,x,y,z,col,blend:blends.get(w)})
  }
  tube.sort((a,b)=>b.y-a.y)
  const rows=tube.length/width
  if(rows!==14)throw Error('Unexpected resident sleeve cut')
  const grid=[]
  for(let row=0;row<rows;row++){
   const ring=tube.slice(row*width,(row+1)*width).sort((a,b)=>a.col-b.col)
   if(ring.some((v,j)=>v.col!==j))throw Error('Incomplete resident sleeve ring')
   grid.push(...ring)
  }
  const ids=tube.map(v=>v.i),first=Math.min(...ids)
  ranges.push([3*first,3*(Math.max(...ids)-first+1)])
  const rest=new Float32Array(3*cols*rows),targets=rest.slice()
  const p=new T.Vector3(),d=new T.Vector3()
  for(let j=0;j<grid.length;j+=2)p.fromBufferAttribute(position,grid[j].i).toArray(rest,3*j/2)
  const solve=fittedSleeve(T,cols,rows,rest,sign*1.8)
  return (time,shoulder,elbow,wrist)=>{
   const high=bones[upper],low=bones[lower]
   high.updateMatrix()
   low.updateMatrix()
   for(const [w,{m,inverse}] of blends){
    for(let j=0;j<16;j++)m.elements[j]=T.MathUtils.lerp(high.matrix.elements[j],low.matrix.elements[j],w)
    inverse.setFromMatrix4(m).invert()
   }
   for(let j=0;j<grid.length;j+=2){
    const offset=3*j/2
    p.fromArray(rest,offset).applyMatrix4(grid[j].blend.m).toArray(targets,offset)
   }
   const delta=solve(time,targets,shoulder,elbow,wrist)
   if(!delta)return false
   // A pleat changes the bone weight even within a ring. Interpolate the
   // displacement in posed space, then undo each vertex's own skin blend.
   for(let j=width;j<grid.length-width;j++){
    const {i,x,y,z,col,blend}=grid[j],offset=3*(j>>1)
    p.fromArray(delta,offset)
    if(j&1)p.lerp(d.fromArray(delta,offset+(col===width-1?3-3*cols:3)),.5)
    p.applyMatrix3(blend.inverse).clampLength(0,.022)
    position.setXYZ(i,x+p.x,y+p.y,z+p.z)
   }
   return true
  }
 })
 const refresh=panelNormals(g,pieces)
 let dirty=false
 return (sign,time,shoulder,elbow,wrist)=>{
  if(arms[sign>0?1:0](time,shoulder,elbow,wrist))dirty=true
  if(sign<0||!dirty)return
  dirty=false
  refresh()
  // The tunic refreshes the entire draw. The carrier uploads subranges
  // for her grip and skirt. Append both arms after the right-hand change.
  if(carrier)for(const attr of [position,normal])
   for(const [start,count] of ranges)attr.addUpdateRange(start,count)
 }
}
