import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {Raycaster,Mesh,Vector3} from 'three'
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
import {groundMesh} from './src/land.js'
import {axis,plan,collect} from './src/model.js'
import {castle} from './src/castle.js'
let plank
collect((id,zone,m,p)=>{if(!plank&&zone==='bridge')plank=p})
castle()
module.exports={g:groundMesh(),ref:axis(plan.bridge),plank}
`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
const out={}
new Function('module','require',source)(out,createRequire(import.meta.url))
const {g,ref:[br,length,width],plank}=out.exports
const land=new Mesh(g)
const caster=new Raycaster()
const deck=plank[3].y
const getGap=(t,s)=>{
 const start=br.pt(-length/2+t,s,12)
 caster.set(start,new Vector3(0,-1,0))
 const hit=caster.intersectObject(land)[0]
 assert.ok(hit)
 return deck-hit.point.y
}
const gaps=Array.from({length:33},(_,i)=>getGap(.0035,(i/32-.5)*width))
assert.ok(gaps.every(x=>x>0&&x<.002))
const clearance=getGap(4,0)
assert.ok(clearance>2)
const report={plank:deck,width,minimumGap:Math.min(...gaps),maximumGap:Math.max(...gaps),samples:gaps.length,clearanceBelowLipLevelAt4m:clearance}
console.log(report)
fs.writeFileSync('reports/landing.json',JSON.stringify(report,null,2))
