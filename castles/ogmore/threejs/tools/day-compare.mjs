import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs/promises'
const old=process.argv.includes('--old'), preview=process.argv.includes('--preview')
const side=old?'old':preview?'preview':'new'
const days=JSON.parse(await fs.readFile('src/day-views.json'))
const rig=JSON.parse(await fs.readFile('src/rig.json'))
const waters=JSON.parse(await fs.readFile('src/river-views.json'))
const shots=[...days.map((v,i)=>[47+i,...v]),[2,...rig.cameras[2],'entrance'],[3,...rig.cameras[3],'inner'],[0,...rig.cameras[0],'stronghold'],[33,...waters[0]]]
const report=[],cost=[]
await launch(async({page,take,get})=>{
 if(!preview)assert.equal(await page.evaluate(()=>lab.current()),1)
 for(const [i,title,p,t,f,key] of shots){
  if(old)await page.evaluate(v=>phase1.rig.cameras[1]=v,[title,p,t,f])
  const a=await take(old?1:i,0,0,preview?[960,540]:null)
  const pixels=await get()
  report.push({key,name:title,position:a.position,target:a.target,fov:a.fov,canvas:a.canvas})
  cost.push({key,draws:a.drawCalls,triangles:a.triangles,allocatedTextures:a.allocatedTextures})
  await sharp(pixels).resize(710).jpeg({quality:92}).toFile('work/'+key+'-'+side+'.jpg')
  if(!preview)await sharp(pixels).webp({quality:95}).toFile('review/'+key+'-'+side+'.webp')
  console.log(side,key)
 }
 if(!old){
  for(const cam of [47,2,3])for(const light of [0,1,2,3]){
   await take(cam,light,0,preview?[960,540]:null)
   const pixels=await get(),name='light-'+cam+'-'+light
   await sharp(pixels).resize(650).jpeg({quality:93}).toFile('work/'+name+'.jpg')
   if(!preview)await sharp(pixels).webp({quality:94}).toFile('review/'+name+'.webp')
  }
 }
},{initial:old?'../Ogmore-Three-Phase4-Current/Ogmore.html':preview?'work/missing.html':'Ogmore.html'})
if(!preview){
 await fs.writeFile('reports/'+side+'.json',JSON.stringify(report,null,2))
 await fs.writeFile('reports/'+side+'-cost.json',JSON.stringify(cost,null,2))
 if(!old)assert.deepEqual(report,JSON.parse(await fs.readFile('reports/old.json')))
}
