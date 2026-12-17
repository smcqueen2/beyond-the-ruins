// Check the actual polygon soup in east, north, elevation. No renderer required.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Ray,Vector3 as V} from 'three'
const read=p=>JSON.parse(fs.readFileSync(p))
const {ward}=read('src/Layout.json')
const [x0,y0]=ward[8], [x1,y1]=ward[7]
const L=Math.hypot(x1-x0,y1-y0),c=(x1-x0)/L,s=(y1-y0)/L
const global=(u,v,z)=>new V(x0+(7.65+u)*c-(5.28+v)*s,y0+(7.65+u)*s+(5.28+v)*c,z)
const local=([x,y,z])=>new V((x-x0)*c+(y-y0)*s-7.65,(y-y0)*c-(x-x0)*s-5.28,z)
const triangles=[],hashes=new Set()
for(const [id,zone,,points] of read('work/scene.json').polygons){
 hashes.add(id)
 if(!points.some(([x,y,z])=>x>4&&x<24&&y>-18&&y<0&&z>8))continue
 const p=points.map(local)
 for(let i=2;i<p.length;i++)triangles.push([p[0],p[i-1],p[i]])
}
const light=read('bake/charts.json')
const orphan=Object.keys(light.coords).filter(k=>!hashes.has(k))
assert.equal(orphan.length,0,'Unused lighting charts')
const hit=new V()
function first(p,d,max){
 const ray=new Ray(new V(...p),new V(...d))
 let near=Infinity
 for(const [a,b,c] of triangles){
  if(ray.intersectTriangle(a,b,c,false,hit))near=Math.min(near,hit.distanceTo(ray.origin))
 }
 return near<=max?+near.toFixed(4):null
}
// The three rooms should connect at walking height along the back wall.
const doors=[]
for(const x of [-1.05,3.29]){
 for(const y of [-1.72,-1.48,-1.24]){
  for(const z of [9.8,10.6,11.29])assert.equal(first([x-.41,y,z],[1,0,0],.82),null)
 }
 const sides=[-2.07,-.89].map(y=>first([x-.41,y,10.6],[1,0,0],.82))
 const lintel=first([x-.41,-1.48,11.55],[1,0,0],.82)
 assert.ok([...sides,lintel].every(d=>d!==null))
 doors.push({x,sides,lintel})
}
// The front doors are closed and recessed. The steps descend to the court.
const entrances=[]
for(const x of [2.24,4.53]){
 const setback=first([x+.18,2.9,10.8],[0,-1,0],.7)
 assert.ok(setback>.13&&setback<.5)
 const steps=[.205,.523,.841,1.159].map(y=>first([x,2.9+y,10],[0,0,-1],1.5))
 assert.ok(steps.every((d,i)=>d!==null&&(!i||d>steps[i-1])))
 entrances.push({x,setback,steps})
}
const windows=[
 ...[-.14,-3.15,-5.39].map(x=>[[x,3.18,11.05],[0,-1,0]]),
 [[7.3,.55,11.06],[-1,0,0]],[[-7.3,.18,11.06],[1,0,0]]
]
for(const [p,d] of windows)assert.equal(first(p,d,2.04),null,'Window obstruction '+p)
const corners=[[-7.1,-2.9],[-7.1,2.9],[7.1,2.9],[7.1,-2.9]].map(([x,y])=>global(x,y,9.55).toArray().map(v=>+v.toFixed(4)))
const summary={corners,doors,entrances,windows:windows.length,charts:Object.keys(light.coords).length,orphan}
console.log(summary)
fs.writeFileSync('reports/south-geometry.json',JSON.stringify(summary,null,2))
