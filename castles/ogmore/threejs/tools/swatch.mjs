// Summarise small reference patches. Only statistics are written, never pixels.
// Inputs are local files supplied at run time. See Rollout.md for provenance.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
export async function patch(file,box){
 const [left,top,width,height]=box
 const bytes=await fs.readFile(file)
 const img=sharp(bytes)
 const {width:w,height:h}=await img.metadata()
 const rgb=await img.extract({left,top,width,height}).removeAlpha().toColourspace('srgb').raw().toBuffer()
 const values=[[],[],[],[]]
 for(let i=0;i<rgb.length;i+=3){
  for(let c=0;c<3;c++)values[c].push(rgb[i+c])
  values[3].push(.2126*rgb[i]+.7152*rgb[i+1]+.0722*rgb[i+2])
 }
 const at=(v,q)=>v[Math.floor(q*v.length)]
 values.forEach(v=>v.sort((a,b)=>a-b))
 const median=values.slice(0,3).map(v=>at(v,.5))
 const luma=values[3]
 return {sha256:createHash('sha256').update(bytes).digest('hex'),size:[w,h],box,median,redToBlue:+(median[0]/median[2]).toFixed(3),luma:[.1,.5,.9].map(q=>Math.round(at(luma,q))),contrast:+((at(luma,.9)-at(luma,.1))/at(luma,.5)).toFixed(3)}
}
if(process.argv[2]==='--reference'){
 const [left,right]=process.argv.slice(3)
 const report=await Promise.all([patch(left,[693,349,109,142]),patch(right,[692,306,145,222])])
 console.log(report)
 await fs.writeFile('reports/stone-reference.json',JSON.stringify(report,null,2))
}