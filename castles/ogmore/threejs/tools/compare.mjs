import {launch} from './browser.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'))
const old=process.argv.includes('--old'),preview=process.argv.includes('--preview')
const side=old?'old':preview?'test':'new'
const base=old?'../Ogmore-Three-Phase4/Ogmore.html':preview?'work/missing.html':'Ogmore.html'
const water=(await read('src/river-views.json')).slice(0,-1)
const shots=[10,2,0,3,1,11,12].map(i=>[33+i+(i>=10?1:0),...water[i]])
shots.push([10,'Chaworth banner',[3.7,-.6,28.5],[-5.86,-2.4,28.58],19,'flags'],
 [2,...(await read('src/rig.json')).cameras[2],'entrance'],[41,...water[8]])
const result=[],cost=[]
await launch(async({page,take,get})=>{
 if(!preview)assert.equal(await page.evaluate(()=>lab.current()),1)
 for(let [index,name,p,t,f,key] of shots){
  if(old)await page.evaluate(v=>phase1.rig.cameras[1]=v,[name,p,t,f])
  const shot=await take(old?1:index,0,0,preview?[960,540]:null)
  cost.push({key,draws:shot.drawCalls,triangles:shot.triangles,allocatedTextures:shot.allocatedTextures,habitat:shot.habitat})
  const buffer=await get()
  result.push({key,name,position:shot.position,target:shot.target,fov:shot.fov,canvas:shot.canvas})
  console.log(side,key)
  await sharp(buffer).resize(740).jpeg({quality:91}).toFile('work/'+key+'-'+side+'.jpg')
  if(!preview)await sharp(buffer).webp({quality:95}).toFile('review/'+key+'-'+side+'.webp')
 }
 if(!old){
  for(let frame of [0,143,237]){
   await take(43,0,frame,[960,540])
   await sharp(await get()).resize(700).jpeg({quality:91}).toFile('work/river-'+frame+'.jpg')
  }
 }
},{intelOnly:process.argv.includes('--intel'),initial:base})
if(!preview)await fs.writeFile('reports/'+side+'-cost.json',JSON.stringify(cost,null,2))
if(!preview)await fs.writeFile('reports/'+side+'.json',JSON.stringify(result,null,2))
if(!old&&!preview)assert.deepEqual(result,await read('reports/old.json'))
