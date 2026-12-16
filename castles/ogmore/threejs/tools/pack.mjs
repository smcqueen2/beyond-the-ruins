// Convert linear illumination (not material colour) into a compact non-sRGB data texture.
import fs from 'node:fs'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
const name=process.argv[2]||'finish',p='work/'+name+'/'
const {width:w,height:h,rects,charts,...meta}=JSON.parse(fs.readFileSync(p+'meta.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=k=>new Float32Array(new Uint8Array(fs.readFileSync(p+k+'.f32')).buffer)
const coords={},zones={},weights=[1,4,6,4,1]
const maps=[],allProbes=[]
for(const [file,scale] of [['energy',1],['sun0',2],['sun1',2],['sun2',2]]){
 const width=w/scale,height=h/scale
 const sky=read(scale===1?'DIRECT':file),bounce=scale===1?read('INDIRECT'):null
 if(sky.length!==3*width*height||bounce&&sky.length!==bounce.length)throw Error('Incomplete data')
 const occ=new Uint8Array(width*height),raw=Buffer.alloc(3*width*height),probes=Array.from({length:meta.positions.length},()=>[])
 const pad=4/scale
 const energy=t=>sky[t]+(bounce?bounce[t]:0)
 for(const [id,X,Y,A,B,zone] of rects){
 const [x,y,W,H]=[X,Y,A,B].map(v=>v/scale)
 if(scale===1)zones[zone]=(zones[zone]||0)+1
 for(let j=y-pad;j<y+H+pad;j++)for(let i=x-pad;i<x+W+pad;i++){
  if(i<0||j<0||i>=width||j>=height||occ[j*width+i]++)throw Error('Chart overlap '+id)
 }
 if(zone==='probe'){
  const [,n,f]=id.split('-')
  probes[n][f]=[0,1,2].map(k=>{
   let sum=0
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){let t=((j+y)*width+x+i)*3+k;sum+=energy(t)}
   return +(sum/(W*H)).toFixed(5)
  })
  continue
 }
 coords[id]=charts[id].flat()
 // Denoise only within the chart. Use edge extension for the bilinear footprint.
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let k=0;k<3;k++){
  let value=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const t=((y+Math.max(0,Math.min(H-1,j+a)))*width+x+Math.max(0,Math.min(W-1,i+b)))*3+k
   value+=(energy(t))*weights[a+2]*weights[b+2]
  }
  if(!Number.isFinite(value))throw Error('Bad energy')
  raw[3*((y+j)*width+x+i)+k]=Math.round(255*Math.sqrt(Math.min(1,Math.max(0,value/256))))
 }
 for(let j=-2;j<H+2;j++)for(let i=-2;i<W+2;i++){
  if(j>=0&&i>=0&&i<W&&j<H)continue
  let q=3*((y+Math.max(0,Math.min(H-1,j)))*width+x+Math.max(0,Math.min(W-1,i)))
  raw.copy(raw,3*((y+j)*width+x+i),q,q+3)
 }
}
const image=await sharp(raw,{raw:{width,height,channels:3}}).png({compressionLevel:9}).toBuffer()

 fs.writeFileSync('bake/'+file+'.png',image)
 allProbes.push(probes)
 maps.push({file,width,height,hash:hash(image),bytes:image.length})
 console.log(file,width,height,image.length,probes[6][0])
}
const image=fs.readFileSync('bake/energy.png'),probes=allProbes[0]
const index=JSON.stringify({w,h,coords,probes,solarProbes:allProbes.slice(1),positions:meta.positions})
fs.writeFileSync('bake/charts.json',index)
const files=['src/architecture.js','src/masonry.js','src/model.js','src/rig.json','src/Layout.json','src/land.js','src/castle.js','assets/land.bin','src/axis.json','tools/cycles.py','tools/export.mjs','tools/pack.mjs']
const sources=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(f))]))
if(sources['tools/cycles.py']!==meta.script||meta.scene!==hash(fs.readFileSync('work/scene.json')))throw Error('Stale bake')
fs.writeFileSync('bake/manifest.json',JSON.stringify({...meta,name,w,h,zones,maps,sources,image:hash(image),chartIndex:hash(index),imageBytes:image.length},null,2))
console.log(name,w,h,zones,image.length,probes[6])
