import {gateHeight} from '../src/gate-clearance.js'
import fs from 'node:fs'
import * as T from 'three'
import assert from 'node:assert/strict'
const {apertures,census,polygons}=JSON.parse(fs.readFileSync('work/scene.json'))
// Index by nearby metre cells and trace against the exported triangles,
// including the surrounding buildings and the projecting stone faces.
const bins=new Map()
const key=(a,b)=>a+1024*b
let altered=0
for(const [,zone,m,p] of polygons){
 const changed=p.map(([x,y,z])=>gateHeight(zone,x,y,z))
 if(p.some((q,i)=>q[2]!==changed[i])){
  altered++
  for(let i=0;i<p.length;i++)p[i][2]=changed[i]
  assert.ok(p.every(([x,y,z])=>z<14.82),'Partial merlon adjustment')
 }
 let low=Infinity,high=-Infinity,left=Infinity,right=-Infinity,minY=Infinity,maxY=-Infinity
 for(const [x,y,z] of p){
  low=Math.min(low,z);high=Math.max(high,z)
  left=Math.min(left,x);right=Math.max(right,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)
 }
 if(low>20.4||high<9.5)continue
 for(let x=Math.floor(left/3);x<=Math.floor(right/3);x++)
  for(let y=Math.floor(minY/3);y<=Math.floor(maxY/3);y++){
   const k=key(x,y)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(p)
  }
}
// The return on the opposite side faces the keep across a narrow
// gap. Only the south side needs the longer line over the merlon.
const rows=[]
for(const {g,z,d,name} of apertures){
 const pt=(x,y,h)=>new T.Vector3(g.x+x*g.c-y*g.s,g.y+x*g.s+y*g.c,z+h)
 const list=new Set()
 const a=Math.floor(g.x/3),b=Math.floor(g.y/3)
 for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++)
  for(const p of bins.get(key(u,v))||[])list.add(p)
 function cast(x,h,end,front=-.116){
  const eye=pt(x,front,h),dir=pt(x,end,h).sub(eye)
  const length=dir.length()
  const ray=new T.Ray(eye,dir.normalize()),contact=new T.Vector3()
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
  let nearest=Infinity
  for(const p of list){
   A.fromArray(p[0]);B.fromArray(p[1])
   for(let j=2;j<p.length;j++){
    C.fromArray(p[j])
    if(ray.intersectTriangle(A,B,C,false,contact))nearest=Math.min(nearest,contact.distanceTo(eye))
    B.copy(C)
   }
  }
  return nearest>length?null:+nearest.toFixed(4)
 }
 const centre=cast(0,0,d-.001,name==='gate'&&g.x> -2?-1.4:-.116),sides=[cast(.11,0,.1),cast(-.11,0,.1),cast(0,-.48,.1),cast(0,.48,.1)]
 const opposite=name==='gate'&&g.x< -2?cast(0,0,d-.001,-1.4):null
 if(opposite!==null)assert.ok(1.4-opposite>1,'Keep gap too narrow')
 rows.push({name,x:g.x,y:g.y,z,d,centre,sides,oppositeWallGap:opposite===null?null:1.4-opposite})
}
const blocked=rows.filter(v=>v.centre!==null||v.sides.includes(null))
console.log('Tested',rows.length,'Failed',blocked.length,JSON.stringify(blocked).slice(0,550))
const count=Object.values(census).reduce((n,v)=>n+v.blocks,1986)
assert.equal(polygons.filter(x=>x[1]==='facing').length,count)
fs.writeFileSync('reports/openings.json',JSON.stringify({altered,totalStones:count,rows,blocked},null,2))
assert.equal(blocked.length,0)
assert.equal(rows.length,43)
assert.ok(altered>0)
