import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
import {axis,plan,collect,V} from './src/model.js'
import {castle} from './src/castle.js'
import {walk,walkFrames} from './src/session.js'
import {height} from './src/land.js'
const triangles=[]
collect((id,zone,m,p)=>{
 if(!p.some(q=>q.x>-14&&q.x<5&&-q.z>-15&&-q.z<2&&q.y>7))return
 for(let i=2;i<p.length;i++)triangles.push(...p[0].toArray(),...p[i-1].toArray(),...p[i].toArray())
})
castle()
const [a]=axis(plan.gate)
module.exports={triangles,gate:a.sub(0,0,-Math.PI/2),walk,walkFrames,V,height}
`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
const out={}
new Function('module','require',source)(out,createRequire(import.meta.url))
const {triangles,gate,walk,walkFrames,V,height}=out.exports
const geom=new T.BufferGeometry()
geom.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide}))
const ray=new T.Raycaster()
function hits(a,b,d){
 ray.far=d;ray.set(a,b)
 return ray.intersectObject(mesh,false)
}
let min=Infinity,low=Infinity,high=0
for(let i=0;i<walkFrames;i++){
 const [,xyz]=walk(i),origin=V(...xyz)
 for(let j=0;j<8;j++){
  const dir=V(Math.cos(j*Math.PI/4),Math.sin(j*Math.PI/4),0)
  min=Math.min(min,hits(origin,dir,4)[0]?.distance??4)
 }
 const down=hits(origin,V(0,0,-1),5)[0]?.distance??5
 const clearance=Math.min(down,xyz[2]-height(xyz[0],xyz[1]))
 low=Math.min(low,clearance)
 high=Math.max(high,clearance)
 assert.equal(hits(origin,V(0,0,1),.26).length,0)
}
const rayX=x=>hits(gate.pt(x,-3,14.79),gate.pt(x,-2,14.79).sub(gate.pt(x,-3,14.79)).normalize(),6).length
assert.equal(rayX(.09),0)
assert.ok(rayX(0)>0&&rayX(.83)>0)
assert.ok(min>.5&&low>.9)
const report={frames:walkFrames,horizontalRaysPerFrame:8,minimumHorizontalClearance:min,minimumHeight:low,maximumHeight:high,throughWindow:true,grilleAndJamb:true}
console.log(report)
fs.writeFileSync('reports/route.json',JSON.stringify(report,null,2))
