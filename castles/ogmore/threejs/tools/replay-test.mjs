import {launch} from './browser.mjs'
import fs from 'node:fs/promises'
import {comparePixels,checkKeepReplay} from './compare-pixels.mjs'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
const report={reference:null,frames:[]}
await launch(async({page,take,get})=>{
 await take(32,0,114)
 const first=await get()
 report.reference=sha(first)

 // Alternate lens, solar map, moving preview resolution and seek direction.
 for(const [j,frame] of [2,47,86,118,0,114].entries()){
  await take(3,(j+1)%4,0,[960,540])
  await take(32,0,frame,[960,540])
  await page.locator('#time').evaluate(el=>{el.value=114;el.dispatchEvent(new Event('input'))})
  const buf=await get()
  const hash=sha(buf)
  const record={from:frame,...await comparePixels(first,buf),hash}
  report.frames.push(record)
  console.log(frame,record.changed,record.peak)
 }
 await fs.writeFile('reports/replay.json',JSON.stringify(report,null,2))
 report.frames.forEach(checkKeepReplay)
})