// Convert linear illumination (not material colour) into a compact non-sRGB data texture.
import fs from 'node:fs'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
const name=process.argv[2]||'finish',p='work/'+name+'/'
const {width:w,height:h,rects,charts,...meta}=JSON.parse(fs.readFileSync(p+'meta.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=k=>new Float32Array(new Uint8Array(fs.readFileSync(p+k+'.f32')).buffer)
const sky=read('DIRECT'),bounce=read('INDIRECT')
if(sky.length!==3*w*h||sky.length!==bounce.length)throw Error('Incomplete data')
const occ=new Uint8Array(w*h),raw=Buffer.alloc(3*w*h),probes=Array.from({length:meta.positions.length},()=>[])
const coords={},zones={},weights=[1,4,6,4,1]
for(const [id,x,y,W,H,zone] of rects){
 zones[zone]=(zones[zone]||0)+1
 for(let j=y-4;j<y+H+4;j++)for(let i=x-4;i<x+W+4;i++){
  if(i<0||j<0||i>=w||j>=h||occ[j*w+i]++)throw Error('Chart overlap '+id)
 }
 if(zone==='probe'){
  const [,n,f]=id.split('-')
  probes[n][f]=[0,1,2].map(k=>{
   let sum=0
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){let t=((j+y)*w+x+i)*3+k;sum+=sky[t]+bounce[t]}
   return +(sum/(W*H)).toFixed(5)
  })
  continue
 }
 coords[id]=charts[id].flat()
 // Denoise only within the chart. Use edge extension for the bilinear footprint.
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let k=0;k<3;k++){
  let value=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const t=((y+Math.max(0,Math.min(H-1,j+a)))*w+x+Math.max(0,Math.min(W-1,i+b)))*3+k
   value+=(sky[t]+bounce[t])*weights[a+2]*weights[b+2]
  }
  if(!Number.isFinite(value))throw Error('Bad energy')
  raw[3*((y+j)*w+x+i)+k]=Math.round(255*Math.sqrt(Math.min(1,Math.max(0,value/256))))
 }
 for(let j=-2;j<H+2;j++)for(let i=-2;i<W+2;i++){
  if(j>=0&&i>=0&&i<W&&j<H)continue
  let q=3*((y+Math.max(0,Math.min(H-1,j)))*w+x+Math.max(0,Math.min(W-1,i)))
  raw.copy(raw,3*((y+j)*w+x+i),q,q+3)
 }
}
const image=await sharp(raw,{raw:{width:w,height:h,channels:3}}).png({compressionLevel:9}).toBuffer()
fs.writeFileSync('bake/energy.png',image)
const index=JSON.stringify({w,h,coords,probes,positions:meta.positions})
fs.writeFileSync('bake/charts.json',index)
const files=['src/architecture.js','src/masonry.js','src/model.js','src/rig.json','src/Layout.json','src/land.js','src/castle.js','assets/land.bin','src/axis.json','tools/cycles.py','tools/export.mjs','tools/pack.mjs']
const sources=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(f))]))
if(sources['tools/cycles.py']!==meta.script||meta.scene!==hash(fs.readFileSync('work/scene.json')))throw Error('Stale bake')
fs.writeFileSync('bake/manifest.json',JSON.stringify({...meta,name,w,h,zones,sources,image:hash(image),chartIndex:hash(index),imageBytes:image.length},null,2))
console.log(name,w,h,zones,image.length,probes[6])
