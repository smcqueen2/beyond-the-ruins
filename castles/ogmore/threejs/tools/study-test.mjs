import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import * as T from 'three'
const mod={}
const source=buildSync({stdin:{contents:`import {axis,sides,plan} from './src/model.js'
module.exports={axis,sides,plan}`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {axis,sides,plan}=mod.exports
const data=JSON.parse(fs.readFileSync('work/scene.json'))
const triangles=[]
for(const [,zone,,p] of data.polygons){
 if(!p.some(([x,y,z])=>x<0&&x>-25&&y>-15&&y<20&&z>7))continue
 for(let j=2;j<p.length;j++)triangles.push(...p[0],...p[j-1],...p[j])
}
const g=new T.BufferGeometry()
g.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
const results=[]
const point=(side,x,y,z)=>{
 const p=side.pt(x,y,z)
 return new T.Vector3(p.x,-p.z,p.y)
}
for(const [i,[side]] of sides(...axis(plan.keep)).entries()){
 for(const x of [[-1.94,1.94],[-3.5,3.5],[-1.94,1.94],[3.5]][i]){
  const shoot=(a,b,z=11.61)=>{
   const from=point(side,x+a,-.15,z)
   const d=point(side,x+b,1.26,z).sub(from)
   return new T.Raycaster(from,d.clone().normalize(),0,d.length()).intersectObject(mesh)[0]?.distance??null
  }
  const entry={side:i,x,centre:shoot(0,0),jamb:[shoot(-.102,-.102),shoot(.102,.102)],splay:[shoot(-.032,.21),shoot(.032,-.21)],heads:[shoot(0,0,11.12),shoot(0,0,12.1)]}
  results.push(entry)
  assert.ok(entry.centre===null&&entry.splay.every(d=>d===null)&&entry.jamb.concat(entry.heads).every(d=>d!==null&&d<.2),JSON.stringify(entry))
 }
}
assert.equal(results.length,7)
const count=type=>data.polygons.filter(p=>p[1]===type).length
const faces=count('facing'),bevels=count('arrises')
assert.ok(faces>1800&&bevels===8*faces)
console.log({faces,bevels,openings:results.length})
fs.writeFileSync('reports/study.json',JSON.stringify({faces,bevels,results},null,2))
