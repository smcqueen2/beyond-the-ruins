// Measure waterline intersections on the same triangles the viewer draws.
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Raycaster,Mesh,Vector3,DoubleSide} from 'three'
import {createHash} from 'node:crypto'
import path from 'node:path'
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
function measure(root,updated){
 const read=file=>fs.readFileSync(path.join(root,'src',file),'utf8')
 const source=buildSync({stdin:{contents:read('land.js').replaceAll('export ','')+`
 import {collect,flush,span as makeSpan} from './model.js'
 import {castle} from './castle.js'
 const records=[]
 collect((id,zone,m,p)=>records.push({zone,material:m.surfaceId,p}))
 castle()
 flush()
 scene.clear()
 const datum=river(V(0,0,1)).position.y
 flush()
 module.exports={land:groundMesh(),stones:scene.children.find(o=>o.isMesh&&!o.isWater&&o.material.name==='Ewenny stones'),level:datum,records,plan,span:makeSpan,V,walls: ${updated?'wings':'[]'}}
 `,resolveDir:path.resolve(root,'src')},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
 const mod={}
 new Function('module','require',source)(mod,createRequire(import.meta.url))
 const {land,stones,level,plan,records,span,V,walls}=mod.exports
 assert.equal(plan.stones.length,41)
 assert.ok(stones)
 const terrain=new Mesh(land)
 terrain.material.side=DoubleSide
 const down=new Vector3(0,-1,0)
 function bank(index,end){
  const start=V(...plan.stones[index],level)
  const direction=start.clone().sub(V(...plan.stones[end],level)).normalize()
  const shore=new Raycaster(start,direction,0,6).intersectObject(terrain)[0].distance
  const rim=new Raycaster(start,direction,0,1).intersectObject(stones)[0].distance
  const gaps=[]
  for(let lane=-4;lane<=4;lane++){
   const o=start.clone().add(V(-direction.z,direction.x,0).multiplyScalar(lane*.085))
   const edge=new Raycaster(o,direction,0,1).intersectObject(stones)[0].distance
   const dry=new Raycaster(o,direction,0,6).intersectObject(terrain)[0]?.distance??0
   gaps.push(Math.max(0,dry-edge))
  }
  return {shore,rim,openWater:Math.max(0,shore-rim),maxAcross68cm:Math.max(...gaps)}
 }
 const joins=walls.map(({start,end,throat,crest})=>{
  const [frame,length]=span(start,end),f=frame.sub(-length/2,0)
  // Test actual stake vertices against each masonry stop and confirm the
  // inner wall face contains the tip of each cross-wall in plan.
  const near=records.filter(o=>o.zone==='bailey'&&o.material===3).flatMap(o=>o.p)
  const timberDistance=Math.min(...near.map(p=>Math.hypot(p.x-start[0],p.z+start[1])))
  assert.ok(timberDistance<.5)
  const inner=records.filter(o=>['curtain','keep'].includes(o.zone)&&o.material===0)
  const intersects=inner.some(({p})=>{
   if(p.length!==4||!p.every(q=>Math.abs(q.y-p[0].y)<.0001))return false
   const signs=p.map((v,i)=>{const w=p[(i+1)%p.length];return (w.x-v.x)*(-end[1]-v.z)-(w.z-v.z)*(end[0]-v.x)})
   return signs.every(q=>q>=-1e-5)||signs.every(q=>q<=1e-5)
  })
  assert.ok(intersects)
  const clearances=[-.48,0,.48].map(y=>{
   const origin=f.pt(throat,y,20)
   const z=new Raycaster(origin,down).intersectObject(terrain)[0].point.y
   return 6.03+.92-z
  })
  assert.ok(Math.min(...clearances)>1.5)
  return {start,end,length,timberDistance,intersects,clearances}
 })
 // Check each interval at the river plane and every exposed tread.
 const spans=[],crowns=[]
 for(let i=0;i<41;i++){
  const a=V(...plan.stones[i],level)
  const z=new Raycaster(a.clone().add(V(0,0,1)),down).intersectObject(stones)[0].point.y
  crowns.push(z-level)
  if(i===40)break
  const b=V(...plan.stones[i+1],level)
  const dx=b.clone().sub(a).normalize()
  const lo=new Raycaster(a,dx).intersectObject(stones)[0].distance
  const hi=new Raycaster(b,dx.negate()).intersectObject(stones)[0].distance
  spans.push(a.distanceTo(b)-lo-hi)
 }
 assert.equal(spans.length,40)
 assert.ok(Math.min(...spans)>.04&&Math.max(...spans)<.4)
 assert.ok(Math.min(...crowns)>.16)
 return {spans,crowns,centres:plan.stones,castle:bank(0,40),far:bank(40,0),level,joins,count:plan.stones.length,stoneMesh:createHash('sha256').update(stones.geometry.attributes.position.array).digest('hex')}
}
const current=measure('.',true)
const previous=JSON.parse(fs.readFileSync('reports/baseline.json')).current
assert.equal(current.stoneMesh,previous.stoneMesh)
assert.equal(current.level,previous.level)
assert.deepEqual(current.joins,previous.joins)
assert.deepEqual(current.centres,JSON.parse(fs.readFileSync('src/Layout.json')).stones)
for(let k of ['castle','far']){
 assert.ok(current[k].openWater<.005)
 assert.ok(current[k].maxAcross68cm<.1)
}
console.log(current.castle,current.far,Math.min(...current.spans),Math.max(...current.spans))
fs.writeFileSync('reports/site.json',JSON.stringify({previous,current},null,2))
