// Compare the delivered layers against four independently packed full-size
// combinations of the same irradiance. Both cases use the same ray samples.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
const {maps,w,h,lights}=JSON.parse(fs.readFileSync('bake/manifest.json'))
const charts=JSON.parse(fs.readFileSync('bake/charts.json'))
const report={shared:0,separate:0,modes:[]}
const buffers=[]
for(const {file,width,height,hash,bytes} of maps){
 const image=fs.readFileSync('bake/'+file+'.png')
 assert.equal(createHash('sha256').update(image).digest('hex'),hash)
 const raw=await sharp(image).raw().toBuffer()
 assert.equal(raw.length,width*height*3)
 buffers.push(raw)
 report.shared+=bytes
}
for(let i=0;i<4;i++){
 const sky=buffers[0],solar=buffers[i+1],v=[1,1.03,1.12,1.48][i]
 const combined=Buffer.alloc(sky.length)
 for(let j=0;j<h;j++)for(let x=0;x<w;x++){
  let q=((j>>1)*w/2+(x>>1))*3
  for(let k=0;k<3;k++){
   const t=(j*w+x)*3+k,b=solar?solar[q+k]:0
   combined[t]=Math.min(255,Math.round(Math.sqrt(v*sky[t]**2+b*b)))
  }
 }
 const packed=await sharp(combined,{raw:{width:w,height:h,channels:3}}).png({compressionLevel:9}).toBuffer()
 report.separate+=packed.length
 const probes=charts.probes.map((faces,n)=>faces.reduce((s,face,f)=>s+face.reduce((p,c,k)=>p+[.2126,.7152,.0722][k]*(v*c+(charts.solarProbes[i]?.[n][f][k]||0)),0),0)/6)
 assert.ok(probes.every(n=>Number.isFinite(n)&&n>0&&n<2))
 report.modes.push({name:lights[i][0],bytes:packed.length,minProbe:Math.min(...probes),maxProbe:Math.max(...probes)})
}
report.savingPercent=100*(1-report.shared/report.separate)
fs.writeFileSync('reports/maps.json',JSON.stringify(report,null,2))
console.log(report)
