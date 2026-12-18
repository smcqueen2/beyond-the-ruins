import {launch,pickView} from './browser.mjs'
import {strict as assert} from 'node:assert'
import sharp from 'sharp'
import fs from 'node:fs/promises'
await fs.mkdir('work',{recursive:true})
await launch(async({page:p,get})=>{
 const frame=async name=>{
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  await sharp(await get()).resize({width:1040,withoutEnlargement:true}).jpeg({quality:93}).toFile('work/'+name+'.jpg')
  console.log(name)
 }
 assert.equal(await p.evaluate(()=>lab.current()),1)
 assert.equal(await p.inputValue('#viewpoint'),'19')
 await frame('lodging')
 await p.setViewportSize({width:390,height:844})
 await frame('lodging-phone')
 await p.setViewportSize({width:1280,height:800})
 await p.click('#layers>summary')
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await p.uncheck('input[data-part=lodging]')
 await p.uncheck('input[data-part=yard]')
 await frame('lodging-shell')
 await p.click('#restore')
 await p.click('#layers>summary')
 assert.equal(await p.evaluate(()=>lab.current()),1)
 await p.click('#fly')
 await p.mouse.move(640,380)
 await p.mouse.down();await p.mouse.move(640,476,{steps:4});await p.mouse.up()
 await p.waitForTimeout(500)
 await frame('lodging-path')
 await p.keyboard.press('Escape')
 await pickView(p,3)
 await frame('ward')
 await pickView(p,62)
 await p.click('#sideBridge')
 assert.equal(await p.getAttribute('body','data-bridge-angle'),'84.00')
},{initialHash:'#tour-cellar'})
