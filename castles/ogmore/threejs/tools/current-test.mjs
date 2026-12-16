// Measure the displacement of visible water features in nadir images.
// At this orientation image right is east, image down is south.
import {launch} from './browser.mjs'
import sharp from 'sharp'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview'), old=process.argv.includes('--old')
const initial=old?'../Ogmore-Three-Phase4-Current/Ogmore.html':preview?'work/missing.html':'Ogmore.html'
const report=[]
await launch(async({page,take,get})=>{
 const frame=async t=>{
  await take(1,0,0,[960,540],t)
  const image=await sharp(await get()).greyscale().raw().toBuffer()
  const filtered=new Float32Array(image.length)
  for(let k=960*12;k<image.length-960*12;k++)filtered[k]=image[k]-.25*(image[k+11]+image[k-11]+image[k+960*11]+image[k-960*11])
  return filtered
 }
 for(const [key,x,y] of [['upstream',-34.2,34.76],['downstream',-51.5,23.75]]){
  await page.evaluate(v=>phase1.rig.cameras[1]=v,[key,[x,y,13.39],[x,y+.015,4.39],47])
  for(const t of [1.36,3.87,7.14]){
   const a=await frame(t),b=await frame(t+.375)
   // Temporal differencing removes fixed riverbed and lighting detail.
   const c=await frame(t-1),d=await frame(t-.625)
   for(let i=0;i<a.length;i++){a[i]-=c[i];b[i]-=d[i]}
   function score(dx,dy){
    let aa=0,ab=0,bb=0
    for(let j=121;j<420;j+=3)for(let i=243;i<715;i+=3){
     const k=i+j*960,p=a[k],q=b[k+dx+960*dy]
     aa+=p*p;ab+=p*q;bb+=q*q
    }
    return ab/Math.sqrt(aa*bb)
   }
   let match=-1,dx=0,dy=0
   for(let v=-26;v<=26;v++)for(let u=-26;u<=26;u++){
    const r=score(u,v)
    if(r>match){match=r;dx=u;dy=v}
   }
   const speed=Math.hypot(dx,dy)*9*Math.tan(47*Math.PI/360)/(270*.375)
   report.push({key,t,dx,dy,speed,match,opposite:score(-dx,-dy)})
   console.log(key,t,dx,dy,match.toFixed(3),speed.toFixed(3))
  }
 }
},{initial})
await fs.writeFile((preview?'work/':'reports/')+(old?'old-':'')+'current.json',JSON.stringify(report,null,2))
if(!old)for(const row of report)assert.ok(row.dx<0&&row.dy>0&&row.match>row.opposite+.09)
