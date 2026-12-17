import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const mod={}
new Function('module','require',buildSync({stdin:{contents:`
import {groundMesh,surfaceHeight} from './src/land.js'
import {contours,point} from './src/contour.js'
module.exports={lines:contours(groundMesh()),h:surfaceHeight,point}
`,resolveDir:process.cwd()},write:false,bundle:true,platform:'node',packages:'external'}).outputFiles[0].text)(mod,createRequire(import.meta.url))
const {lines,h,point}=mod.exports
const rows=[]
for(const line of lines){
 const L=line.at(-1)[2],samples=[]
 let near=0,wet=0,count=0
 for(let s=.4;s<L;s+=.8){
  const [x,y]=point(line,s),[a,b]=point(line,s-.3),[u,v]=point(line,s+.3)
  if(Math.abs(x)>745||Math.abs(y)>745)continue
  count++
  if(h(x-(v-b)*.4,y+(u-a)*.4)<h(x+(v-b)*.4,y-(u-a)*.4))wet++
  if(Math.hypot(x+35,y-18)<105){
   if(near%12===0)samples.push([Math.round(x),Math.round(y)])
   near++
  }
 }
 if(count)rows.push({length:Math.round(L),inView:count*.8,near:near*.8,wet:wet/count,samples})
}
assert.ok(rows.length>=1&&rows[0].near>350)
assert.ok(rows.every(row=>row.wet>.97))
assert.ok(rows[0].samples.some(([x,y])=>x< -48&&y>37))
assert.ok(rows[0].samples.some(([x,y])=>x> -30&&y<34))
console.log(rows.length,JSON.stringify(rows.slice(0,4)).slice(0,1250))
fs.writeFileSync('reports/contours.json',JSON.stringify(rows,null,2))
