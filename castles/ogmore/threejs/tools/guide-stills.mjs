import {launch} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import {opening,stops} from '../src/stories.js'

// Regenerate only after reviewing changes to the reconstruction or its camera positions.
// Capture the scene without the interface, on the same low-motion frames as the tour.
await mkdir('guide',{recursive:true})
await launch(async({page})=>{
 await page.setViewportSize({width:1152,height:736})
 for(const [i,stop] of [opening,...stops].entries()){
  if(i)await page.locator('#bars button').nth(i-1).click()
  await page.waitForSelector('body[data-stop="'+stop.key+'"]',{state:'attached'})
  await page.waitForTimeout(550)
  const frame=Buffer.from(await page.evaluate(()=>document.querySelector('body>canvas').toDataURL().split(',')[1]),'base64')
  const {size}=await sharp(frame).resize(920).webp({quality:74}).toFile('guide/'+stop.key+'.webp')
  console.log(stop.key,size)
 }
})
