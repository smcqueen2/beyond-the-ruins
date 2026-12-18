// Measure the threshold against the actual rendered terrain triangles.
import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import * as T from 'three'
import assert from 'node:assert/strict'
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const mod={}
const src=buildSync({stdin:{contents:`
 export {groundMesh} from './src/land.js'
 export {axis,plan,tex} from './src/model.js'
 export * from './src/lodging.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
new Function('module','require',src.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {groundMesh,axis,plan,tex,levelEntrance,sill,supply}=mod.exports
const [basis,depth]=axis(plan.cellar)
const wall=basis.sub(0,0,Math.PI/2).sub(0,depth/2,Math.PI)
const ground=new T.Mesh(groundMesh(),new T.MeshBasicMaterial({side:T.DoubleSide}))
tex['leafy_grass-Diffuse']=ground.material.map
levelEntrance({children:[ground]})
// Keep only the triangles around the building for repeated raycasts.
const geom=ground.geometry,indices=geom.index.array,near=[]
for(let i=0;i<indices.length;i+=3){
 const a=indices[i],pos=geom.attributes.position
 if(Math.abs(pos.getX(a)-wall.x)<8&&Math.abs(pos.getZ(a)+wall.y)<8)
  near.push(a,indices[i+1],indices[i+2])
}
geom.setIndex(near)
const ray=new T.Raycaster()
function level(f){
 ray.set(f.pt(0,0,20),new T.Vector3(0,-1,0))
 return ray.intersectObject(ground,false)[0].point.y
}
let gap=0,clearance=Infinity
for(const out of [.04,.38,.52]){
 for(let i=-10;i<=10;i++){
  const z=level(wall.sub(.097*i,-out))
  gap=Math.max(gap,Math.abs(sill-.04-z))
 }
}
assert.ok(gap<.001,'Grade does not meet sill')
for(let i=0;i<10;i++){
 const [t,z]=supply(i,2)
 const x=(t.x-wall.x)*wall.c+(t.y-wall.y)*wall.s
 clearance=Math.min(clearance,Math.abs(x)-(i%3===1?.56:.37))
 const crate=i%3===1
 let base=level(t)
 for(let j=0;j<(crate?4:12);j++){
  const point=crate?t.sub(j&1?.435:-.435,j&2?.335:-.335)
   :t.sub(.33*Math.cos(j*Math.PI/6),.33*Math.sin(j*Math.PI/6))
  base=Math.min(base,level(point))
 }
 assert.ok(Math.abs(z-base)<.001,'Supply off the ground')
}
assert.ok(clearance>1.15,'Obstructed doorway')
const report={sill,thresholdRise:.04,samples:63,maxGradeError:gap,clearance}
console.log(report)
fs.writeFileSync('reports/lodging-clearance.json',JSON.stringify(report,null,2)+'\n')
