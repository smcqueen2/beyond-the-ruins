import {pickView} from './browser.mjs'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
const draft=process.argv.includes('--draft')
const file=draft?'work/missing.html':'Ogmore.html'
const cameras=JSON.parse(await fs.readFile('src/study-views.json')).slice(13)
const shots=[]
await fs.mkdir('review/south',{recursive:true})
await launch(async({page:p,get,take})=>{
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
 assert.equal(await p.inputValue('#viewpoint'),'55')
 if(!draft)assert.equal(await p.evaluate(()=>lab.current()),1)
 for(const [i,[title,,,,key]] of cameras.entries()){
  await pickView(p,String(55+i))
  assert.equal(await p.textContent('#name'),title)
  for(const mode of (i===1||i===5)?['built','open','base','none']:['built']){
   if(mode!=='built')await p.keyboard.press('r')
   assert.equal(await p.inputValue('#range'),mode)
   if(!draft)assert.equal(await p.evaluate(()=>lab.current()),mode==='built'?1:0)
   await settle()
   const pixels=await get(),name=mode==='built'?key:key+'-'+mode
   await sharp(pixels).resize(820).jpeg({quality:93}).toFile('work/'+name+'.jpg')
   if(!draft)await sharp(pixels).webp({quality:96}).toFile('review/south/'+name+'.webp')
   const size=await sharp(pixels).metadata()
   shots.push({name,width:size.width,height:size.height})
   console.log(name)
  }
  if(i===1||i===5){await p.keyboard.press('r');assert.equal(await p.inputValue('#range'),'built')}
 }
 await p.click('#layers>summary')
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await p.selectOption('#range','base')
 await p.click('#restore')
 assert.equal(await p.inputValue('#range'),'built')
 await p.keyboard.press('Escape')
 await p.click('#fly')
 assert.equal(await p.getAttribute('#fly','aria-pressed'),'true')
 await p.keyboard.press('Escape')
 if(!draft){
  for(const [i,row] of cameras.entries())assert.equal((await take(66+i,0,0)).title,row[0])
  await p.goto(pathToFileURL(file).href+'?range=base#offices-plan')
  await p.waitForSelector('body[data-ready]')
  assert.equal(await p.inputValue('#viewpoint'),'56')
  assert.equal(await p.inputValue('#range'),'base')
  await p.keyboard.press('r');await p.keyboard.press('r');await settle()
  assert.equal(await p.evaluate(()=>lab.current()),1)
 }
},{initial:file,initialHash:"#offices"})
if(!draft)await fs.writeFile('reports/south.json',JSON.stringify({shots,restore:true,fly:true,baked:true,fixedCameras:cameras.length,planLink:true},null,2))
