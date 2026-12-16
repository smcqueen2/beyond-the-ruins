import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const mod={}
const source=buildSync({stdin:{contents:`import {alongRiver,riverFrames,framing} from './src/session.js'
import {surfaceHeight} from './src/land.js'
import {datum,profiles} from './src/river.js'
module.exports={alongRiver,riverFrames,framing,surfaceHeight,datum,profiles}`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {alongRiver,riverFrames,framing,surfaceHeight,datum,profiles}=mod.exports
const stones=profiles()
const render=JSON.parse(fs.readFileSync('reports/river.json'))
assert.equal(render.images.length,riverFrames)
const result=[]
for(const image of render.images){
 const [,eye]=framing(image.index)
 assert.ok(eye.every((v,i)=>Math.abs(image.position[i]-v)<1e-7))
}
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
const film=[]
for(const [first,last] of [[0,119],[120,215],[216,287],[288,359]]){
 let pixels
 const change=[]
 for(let index=first;index<=last;index++){
  const current=await sharp('work/river/'+String(index).padStart(3,'0')+'.png').resize(320).greyscale().raw().toBuffer()
  if(pixels){
   let total=0
   for(let i=0;i<current.length;i++)total+=Math.abs(current[i]-pixels[i])
   change.push(total/current.length)
  }
  pixels=current
 }
 assert.ok(Math.min(...change)>0)
 film.push({first,last,median:change.sort((a,b)=>a-b)[change.length>>1],peak:Math.max(...change)})
}
console.log({glide:result,film})
fs.writeFileSync('reports/river-clearance.json',JSON.stringify({glide:result,film},null,2))
