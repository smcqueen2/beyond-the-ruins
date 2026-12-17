import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs/promises'
const old=process.argv.includes('--old'), preview=process.argv.includes('--preview')
const side=old?'old':preview?'preview':'new'
const shots=JSON.parse(await fs.readFile('tools/views.json'))
const report=[],cost=[],study=JSON.parse(await fs.readFile('src/study-views.json'))
await launch(async({page,take,get})=>{
 if(!preview)assert.equal(await page.evaluate(()=>lab.current()),1)
 for(const [i,key,title] of shots){
  if(old&&i>=53)await page.evaluate(row=>phase1.rig.cameras[1]=row,study[i-53])
  const a=await take(old&&i>=53?1:i,0,0,preview?[960,540]:null)
  assert.equal(a.title,title)
  const pixels=await get()
  if(!old&&key==='turret'){
   assert.equal(a.masonry.stones,JSON.parse(await fs.readFile('bake/manifest.json')).zones.facing)
   assert.ok(a.shore.protected>0&&a.shore.tufts>1000&&a.shore.roots>100)
   await fs.writeFile(preview?'work/visible.json':'reports/visible.json',JSON.stringify({masonry:a.masonry,shore:a.shore},null,2))
  }
  report.push({key,name:title,position:a.position,target:a.target,fov:a.fov,canvas:a.canvas})
  cost.push({key,draws:a.drawCalls,triangles:a.triangles,allocatedTextures:a.allocatedTextures})
  await sharp(pixels).resize(710).jpeg({quality:92}).toFile('work/'+key+'-'+side+'.jpg')
  if(!preview)await sharp(pixels).webp({quality:96}).toFile('review/'+key+'-'+side+'.webp')
  console.log(side,key)
 }
 if(!old&&!preview){
  for(const cam of [47,25,27,59,60,61])for(const light of [0,1,2,3]){
   await take(cam,light,0,preview?[960,540]:null)
   const pixels=await get(),name='light-'+cam+'-'+light
   await sharp(pixels).resize(650).jpeg({quality:93}).toFile('work/'+name+'.jpg')
   if(!preview)await sharp(pixels).webp({quality:94}).toFile('review/'+name+'.webp')
  }
 }
},{initial:old?'../Ogmore-Three-Phase5C/Ogmore.html':preview?'work/missing.html':'Ogmore.html'})
if(!preview){
 await fs.writeFile('reports/'+side+'.json',JSON.stringify(report,null,2))
 await fs.writeFile('reports/'+side+'-cost.json',JSON.stringify(cost,null,2))
 if(!old)assert.deepEqual(report,JSON.parse(await fs.readFile('reports/old.json')))
}
