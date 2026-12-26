// Run from the viewer directory with node tools/stone-weather.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'

const source=buildSync({stdin:{contents:`
 import {runoff} from './src/stone-weather.js'
 import {castle} from './src/castle.js'
 import * as entry from './src/lodging.js'
 import {scene,flush} from './src/model.js'
 import {facingMaterial} from './src/facing.js'
 module.exports={runoff,scene,facingMaterial,build:()=>{castle({entry,turning:true});flush()}}
`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
const mod={}
new Function('module','require','ASSETS',source)(mod,createRequire(import.meta.url),{land:readFileSync('assets/land.bin').toString('base64')})
const {runoff,scene,facingMaterial,build}=mod.exports
const panel={cuts:[[0,.427,14.03,1.54],[3,.83,10,2,'door']],top:17.63}
assert.ok(runoff(panel,.63,13.7)>runoff(panel,0,13.7))
assert.equal(runoff(panel,3,9.9),0)
assert.equal(runoff(panel,.63,14.1),0)
assert.equal(runoff(panel,.63,11.9),0)
assert.ok(runoff(panel,3,17.6)>runoff(panel,3,16.5))
build()
let stones=0,layers=0,wet=0
for(const o of scene.children){
 if(o.material.name!=='Ogmore trial facing')continue
 const a=o.geometry.attributes
 facingMaterial(o,{}, {value:1})
 const {mineral,bedEdges}=a
 assert.equal(mineral.array.byteLength+bedEdges.array.byteLength,a.position.count*16)
 for(let i=0;i<mineral.count;i+=40){
  const lo=bedEdges.getX(i)+bedEdges.getY(i),rise=bedEdges.getZ(i)+bedEdges.getW(i)
  assert.ok(lo>400&&lo<12000&&rise>350&&rise<8000)
  assert.ok(Math.abs(mineral.getW(i))>=1000)
  for(let j=i;j<i+8;j++){
   assert.equal(mineral.getZ(j)>>8,100)
   assert.ok(Math.abs(bedEdges.getX(j)+bedEdges.getY(j)-lo)<=1)
   if(mineral.getZ(j)&255)wet++
  }
  stones++
 }
 layers++
}
assert.ok(layers>1&&stones>10000&&wet>0&&wet<8*stones)
console.log({layers,stones,runoffVertices:wet})
