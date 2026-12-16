import {launch} from './browser.mjs'
import sharp from 'sharp'
import {Vector3} from 'three'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const size=[960,540],report={}
const pixels=buf=>sharp(buf).removeAlpha().raw().toBuffer()
const delta=(a,b)=>{
 let total=0,over=0,peak=0
 for(let i=0;i<a.length;i+=3){
  let sum=0
  for(let c=0;c<3;c++)sum+=Math.abs(a[i+c]-b[i+c])
  total+=sum
  peak=Math.max(peak,sum/3)
  if(sum>60)over++
 }
 return {mean:total/a.length,peak,over20:over,pixels:a.length/3}
}
await fs.mkdir('work',{recursive:true})
await launch(async({page,take,get})=>{
 const toggle=id=>page.evaluate(id=>{
  const e=document.getElementById(id)
  e.checked=!e.checked
  e.dispatchEvent(new Event('change',{bubbles:true}))
 },id)
 const frame=async (i,light=0,time=0)=>{await take(i,light,0,size,time);return get()}
 for(const [key,i] of [['raw',47],['soft',2],['mist',7]]){
  const before=await frame(i)
  await toggle(key)
  const after=await frame(i)
  report[key]=delta(await pixels(before),await pixels(after))
  console.log(key,report[key])
  for(const [tag,img] of [['normal',before],['alternate',after]])await fs.writeFile('work/'+key+'-'+tag+'.png',img)
  await toggle(key)
  assert.ok(report[key].peak>0,key)
 }
 const first=await frame(47)
 await frame(3,1)
 report.afterCut=delta(await pixels(first),await pixels(await frame(47)))
 assert.ok(report.afterCut.mean<0.01)
 report.bankMotion=delta(await pixels(await frame(52,0,1)),await pixels(await frame(52,0,2)))
 assert.ok(report.bankMotion.mean>0)
 // Four subpixel views, either at one instant or with a rolling four-frame history.
 // This tests a simple temporal resolve without motion vectors or rejection masks.
 const {position,target,fov}=await take(10,0,0,size,2)
 const dir=new Vector3(...target).sub(new Vector3(...position))
 const step=2*Math.tan(fov*Math.PI/360)*dir.length()/size[1]
 const right=dir.clone().cross(new Vector3(0,0,1)).normalize()
 const up=right.clone().cross(dir).normalize()
 const average=async rolling=>{
  const sum=new Float32Array(size[0]*size[1]*3)
  let n=0
  for(const [dx,dy] of [[-.375,-.125],[.125,-.375],[-.125,.375],[.375,.125]]){
   const pt=new Vector3(...target).addScaledVector(right,dx*step).addScaledVector(up,dy*step)
   await page.evaluate(v=>phase1.rig.cameras[1]=v,['Banner probe',position,pt.toArray(),fov])
   const buf=await pixels(await frame(1,0,2-(rolling?n:0)/24))
   for(let i=0;i<sum.length;i++)sum[i]+=(buf[i]/255)**2.2/4
   n++
  }
  const rgb=Buffer.from(sum.map(x=>Math.round(255*x**(1/2.2))))
  await sharp(rgb,{raw:{width:size[0],height:size[1],channels:3}}).png().toFile('work/banner-'+(rolling?'rolling':'fixed')+'.png')
  return rgb
 }
 report.fourFrameHistory=delta(await average(false),await average(true))
 console.log(report)
 assert.ok(report.fourFrameHistory.over20>0)
},{intelOnly:process.argv.includes('--intel')})
await fs.writeFile('reports/finish.json',JSON.stringify(report,null,2))
