import {axis,plan,tex} from './model.js'
import {surfaceHeight} from './land.js'

// Local X runs along the southwest wall. Negative Y faces into the ward.
const [base,depth]=axis(plan.cellar)
const wall=base.sub(0,0,Math.PI/2).sub(0,depth/2,Math.PI)
const yard=8.09
export const sill=yard+.04

// Level the existing yard vertices under the threshold, feathering back
// into the original slope. Do not alter the wider terrain or river grid.
export function grade(x,y,z){
 const a=x-wall.x,b=y-wall.y
 if(Math.abs(a)>5||Math.abs(b)>5)return z
 const along=Math.abs(a*wall.c+b*wall.s),out=a*wall.s-b*wall.c
 const d=Math.max(0,along-1.94,out-1.8,-out-.96)
 if(d>=1.04)return z
 const u=d/1.04
 return yard+(z-yard)*u*u*(3-2*u)
}
export function levelEntrance(scene){
 const mesh=scene.children.find(o=>o.material?.map===tex['leafy_grass-Diffuse'])
 const pos=mesh.geometry.attributes.position
 for(let i=0;i<pos.count;i++){
  const z=pos.getY(i)
  if(z<6.9||z>9)continue
  const fitted=grade(pos.getX(i),-pos.getZ(i),z)
  if(z!==fitted)pos.setY(i,fitted)
 }
 pos.needsUpdate=true
 // The adjacent bridge pit is fitted next, before normals are recomputed.
}

// Sample the same two triangles as the courtyard, including the local grade.
function floor(x,y){
 const i=Math.floor(x+.5)-.5,j=Math.ceil(y-.5)+.5
 const a=x-i,b=j-y
 const h=(u,v)=>grade(u,v,surfaceHeight(u,v))
 return a+b<1?(1-a-b)*h(i,j)+a*h(i+1,j)+b*h(i,j-1)
  :(a+b-1)*h(i+1,j-1)+(1-a)*h(i,j-1)+(1-b)*h(i+1,j)
}

// Leave a clear approach between two groups of supplies. Indices 1, 4
// and 7 correspond to the wider cases in the seeded yard generator.
const supplies=[
 [-3.28,.75],[-2.26,.83],[-3.95,1.32],[-2.93,1.67],
 [2.18,.85],[3.15,.73],[3.99,.88],[3.55,1.79],[2.57,1.85],[1.76,1.9]
]
export function supply(index,angle){
 const [x,out]=supplies[index]
 const t=wall.sub(x,-out,index%3===1?(angle-3)*.035:angle)
 // Seat the whole footprint on the slope. A centre sample alone would
 // leave the downhill edge of a barrel suspended above the soil.
 const crate=index%3===1
 let bottom=floor(t.x,t.y)
 for(let i=0;i<(crate?4:12);i++){
  const p=crate?t.sub(i&1?.435:-.435,i&2?.335:-.335)
   :t.sub(.33*Math.cos(i*Math.PI/6),.33*Math.sin(i*Math.PI/6))
  bottom=Math.min(bottom,floor(p.x,p.y))
 }
 return [t,bottom]
}
