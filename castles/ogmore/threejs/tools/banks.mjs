// Static terrain sky visibility and water data. No plants or moving objects.
import fs from 'node:fs'
import sharp from 'sharp'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')
fs.mkdirSync('work',{recursive:true})
const old=JSON.parse(fs.readFileSync('bake/manifest.json'))
// Split the cost. Never reuse the architecture if the actual exported mesh
// or any of the 73 × 73 exported terrain samples changed.
if(!process.argv.includes('--terrain-only')){
execFileSync(process.execPath,['tools/export.mjs'],{stdio:'inherit'})
assert.equal(hash('work/scene.json'),old.scene,'Architectural geometry changed. Re-bake the buildings before continuing.')
for(const [f,h] of Object.entries(old.sources))if(f!=='src/land.js')assert.equal(hash(f),h,f)
}
const mod={}
globalThis.ASSETS={land:fs.readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
import {surfaceHeight} from './src/land.js'
import {profiles,datum} from './src/river.js'
module.exports={surfaceHeight,stones:profiles(),datum}`,resolveDir:process.cwd()},write:false,platform:'node',bundle:true,packages:'external'}).outputFiles[0].text
new Function('module','require',source)(mod,createRequire(import.meta.url))
const {surfaceHeight,stones,datum}=mod.exports
function generate(n){
 const scale=192/n,N=n*n,heights=new Float32Array(N),occluders=new Float32Array(N),contact=new Float32Array(N).fill(1)
 const pixels=Buffer.alloc(4*N),coordinate=(i,o)=>(i+.5)*scale-o
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=coordinate(i,116),y=coordinate(j,68),k=j*n+i
  heights[k]=occluders[k]=surfaceHeight(x,y)
 }
 for(let {x,y,frame:f,width,half,top} of stones){
  const i0=Math.floor((x+116)/scale),j0=Math.floor((y+68)/scale),r=Math.ceil(1.5/scale)
  for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){
   const dx=coordinate(i,116)-x,dy=coordinate(j,68)-y,k=j*n+i
   const u=(dx*f.c+dy*f.s)/width,v=(dy*f.c-dx*f.s)/half
   const d=Math.pow(Math.abs(u)**3+Math.abs(v)**3,1/3)
   if(d<1)occluders[k]=top
   contact[k]=Math.min(contact[k],1-.71*Math.exp(-Math.max(0,d-.87)*2.52))
  }
 }
 // Cosine-weighted horizon integral over sixteen azimuths.
 const rays=Array.from({length:16},(_,i)=>{
  const a=i*Math.PI/8
  return [1,1.7,2.5,4,6,9,14,21,32,49,75,113].map(d=>{
   const dx=Math.round(Math.cos(a)*d),dy=Math.round(Math.sin(a)*d)
   return [dx,dy,dx+dy*n,1/(scale*Math.hypot(dx,dy))]
  })
 })
 let sum=0
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=i+j*n,h=heights[k]
  let sky=0
  for(const ray of rays){
   let t=0
   for(const [u,v,offset,inv] of ray){
    if(i+u<0||i+u>=n||j+v<0||j+v>=n)break
    t=Math.max(t,(occluders[k+offset]-h-.035)*inv)
   }
   sky+=1/(1+t*t)
  }
  const depth=Math.max(0,datum-h),x=coordinate(i,116),y=coordinate(j,68)
  const silt=.55+.17*Math.sin(.76*x+1.9*Math.sin(.49*y))+.17*Math.cos(.48*x-.69*y)+.06*Math.sin(x*3+y)
  pixels[4*k]=Math.round(255*(.19+.81*sky/rays.length))
  pixels[4*k+1]=Math.min(255,Math.round(depth*255/1.28))
  pixels[4*k+2]=Math.round(255*silt)
  pixels[4*k+3]=Math.round(255*contact[k])
  sum+=sky/rays.length
 }
 return {pixels,mean:sum/N}
}
const n=768,start=performance.now(),half=generate(n/2),full=generate(n)
let err=0,count=0,contactError=0,localCount=0
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let k=i+j*n,q=(i>>1)+(j>>1)*(n>>1)
 const diff=Math.abs(full.pixels[k*4]-half.pixels[q*4])/255
 err+=diff;count++
 if(full.pixels[k*4+3]<244){contactError+=diff;localCount++}
}
const png='bake/banks.png'
await sharp(full.pixels,{raw:{width:n,height:n,channels:4}}).png({compressionLevel:9}).toFile(png)
const meta={size:n,cellMetres:192/n,lowResolution:n/2,meanVisibility:full.mean,lowMean:half.mean,meanDifference:err/count,stoneAreaDifference:contactError/localCount,seconds:(performance.now()-start)/1e3,sources:{}}
for(const f of ['tools/banks.mjs','src/river.js','src/land.js','src/Layout.json','assets/land.bin','src/axis.json',png])meta.sources[f]=hash(f)
console.log(meta)
if(!process.argv.includes('--terrain-only')){
old.sources['src/land.js']=hash('src/land.js')
fs.writeFileSync('bake/manifest.json',JSON.stringify(old,null,2))
}
fs.writeFileSync('bake/banks.json',JSON.stringify(meta,null,2))
