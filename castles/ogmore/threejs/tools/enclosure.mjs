import assert from 'node:assert/strict'
import fs from 'node:fs'
const {polygons}=JSON.parse(fs.readFileSync('work/scene.json'))
const {outer}=JSON.parse(fs.readFileSync('src/Layout.json'))
const perimeter=[[-26.5,.375],...outer.slice(1,-1),[1,-29]]
const runs=perimeter.slice(1).map(([x,y],i)=>{
 const [a,b]=perimeter[i],length=Math.hypot(x-a,y-b)
 return ([p,q])=>{
  const u=((p-a)*(x-a)+(q-b)*(y-b))/length,v=((q-b)*(x-a)-(p-a)*(y-b))/length
  return [Math.hypot(Math.max(0,-u,u-length),v),v]
 }
})
const signed=p=>runs.map(r=>r(p)).sort(([a],[b])=>a-b)[0][1]
const faces=polygons.filter(r=>r[1]==='bailey')
const groups={posts:[],rails:[],braces:[]}
for(const [,zone,m,points,tone] of faces){
 const kind=m===16?'posts':m===4?'braces':m===3&&tone===.87?'rails':null
 if(kind)groups[kind].push(...points.map(signed))
}
const report={}
for(const [key,values] of Object.entries(groups)){
 const min=Math.min(...values),max=Math.max(...values)
 report[key]={count:values.length/24,min,max}
 assert.ok(min>0 && values.length>0,key+' projects outside the enclosure')
}
const fabric=polygons.filter(([,zone,m])=>['keep','gate'].includes(zone)&&[9,10].includes(m))
assert.equal(fabric.length,36)
assert.ok(fabric.every(([,zone,m])=>zone==='keep'&&m===10))
report.bannerPanels=fabric.length
console.log(report)
fs.writeFileSync('reports/enclosure.json',JSON.stringify(report,null,2))
