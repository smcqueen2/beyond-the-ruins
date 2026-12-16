import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'

const mod={}
const source=buildSync({stdin:{contents:`import {alongRiver,riverFrames,framing} from './src/session.js'
import {surfaceHeight} from './src/land.js'
import {datum,profiles} from './src/river.js'
module.exports={alongRiver,riverFrames,framing,surfaceHeight,datum,profiles}`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {alongRiver,riverFrames,framing,surfaceHeight,datum,profiles}=mod.exports
const stones=profiles()
const result=[]
for(const [first,last] of [[0,143],[144,239],[240,359]]){
 let prior
 let terrain=100,stoneCentre=100,water=100,step=0

 for(let index=first;index<=last;index++){
  const [,eye]=alongRiver(index),[x,y,z]=eye
  // The live river glide and the fixed comparison film are separate.
  terrain=Math.min(terrain,z-surfaceHeight(x,y))
  water=Math.min(water,z-datum)
  stoneCentre=Math.min(stoneCentre,...stones.map(b=>Math.hypot(b.x-x,b.y-y)))
  if(prior){
   const d=Math.hypot(...eye.map((a,i)=>a-prior[i]))
   assert.ok(d>0 && d<.2)
   step=Math.max(step,d)
  }
  prior=eye
 }
 assert.ok(terrain>.75&&water>.75&&stoneCentre>1)
 result.push({first,last,terrain,stoneCentre,water,step})
}
console.log({glide:result})
fs.writeFileSync('reports/river-clearance.json',JSON.stringify({glide:result},null,2))
