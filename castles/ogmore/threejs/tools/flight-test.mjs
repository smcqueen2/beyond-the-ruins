import {comparePixels,checkKeepReplay} from './compare-pixels.mjs'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const report={}
await launch(async({page:p,get})=>{
 const $=q=>p.locator(q)
 const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const frames=new Map()
 const snap=async()=>{
  await settle()
  const data=await get(),key=createHash('sha256').update(data).digest('hex')
  frames.set(key,data)
  return key
 }
 const flying=async()=>await $('#fly').getAttribute('aria-pressed')==='true'
 await p.setViewportSize({width:1200,height:760})
 await p.goto(pathToFileURL('Review.html').href+'#daylight-25-3')
 assert.equal(await $('#title').textContent(),'River turret · Overcast')
 await $('#flight').click()
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:150000})
 assert.ok(await flying())
 assert.equal(await $('#light span').textContent(),'Overcast')
 assert.equal(await $('#name').textContent(),'River turret')
 report.deepLink=true
 await p.screenshot({path:'work/fly.jpg',quality:90})
 const first=await snap()
 await p.keyboard.down('w')
 await p.waitForTimeout(340)
 await p.keyboard.up('w')
 await p.waitForTimeout(370)
 const next=await snap()
 assert.notEqual(first,next)
 await p.mouse.move(500,330);await p.mouse.down();await p.mouse.move(630,268,{steps:3});await p.mouse.up()
 await p.waitForTimeout(370)
 const drag=await snap()
 assert.notEqual(next,drag)
 await p.keyboard.press('e')
 await p.waitForTimeout(380)
 const rise=await snap()
 assert.notEqual(drag,rise)
 await p.keyboard.press('Escape')
 assert.ok(!await flying())
 assert.equal(await snap(),rise)
 await $('#reset').click()
 const reset=await snap()
 report.resetPixels=await comparePixels(frames.get(first),frames.get(reset))
 console.log(report.resetPixels)
 // Reuse the keep replay limit for one-step HD 4600 rounding differences
 // after a resolution switch. Other adapters still require exact hashes.
 if(/Intel.*HD Graphics 4600/i.test(await p.evaluate(()=>phase1.startup.gpu)))checkKeepReplay(report.resetPixels)
 else assert.equal(reset,first)
 report.keyboardDragAndReset=true
 console.log('Fly from daylight, move, turn, rise and reset passed')
 await p.keyboard.press('f')
 assert.ok(await flying())
 await $('#layers>summary').click()
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await $('#studio').click()
 assert.ok(!await flying())
 await p.keyboard.press('Escape')
 assert.ok(!await flying())
 await $('#layers>summary').click()
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await $('#native').check()
 await settle()
 assert.ok(await $('canvas').evaluate(e=>e.width>innerWidth))
 await $('#restore').click()
 assert.ok(!await $('#native').isChecked())
 report.highDetail=true
 const [download]=await Promise.all([p.waitForEvent('download'),$('#save').click()])
 const file=await download.path()
 const meta=await sharp(file).metadata()
 assert.ok(meta.width>1200&&meta.height>760)
 report.png=[meta.width,meta.height]
 await p.setViewportSize({width:390,height:844})
 await $('#fly').click()
 assert.ok(await flying())
 assert.ok(await $('#pad').isVisible())
 const base=await snap()
 await $('[data-fly="d"]').click()
 await p.waitForTimeout(380)
 assert.notEqual(await snap(),base)
 await p.screenshot({path:'work/phone-flight.jpg',quality:90})
 await p.keyboard.press('Escape')
 await $('#next').click()
 assert.ok(!await flying())
 assert.ok(await $('#pad').isHidden())
 assert.equal(await $('#name').textContent(),'Courtyard door')
 report.narrowScreen=true
 await p.setViewportSize({width:1280,height:720})
 await p.goto(pathToFileURL('Review.html').href+'#daylight-59-1')
 await $('#flight').click()
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:150000})
 assert.ok(await flying())
 assert.equal(await $('#light span').textContent(),'Morning')
 assert.equal(await $('#name').textContent(),'South curtain')
 await p.keyboard.press('Escape')
 for(const title of ['Far reed bed','Stair slit','Castle bend']){
  await $('#next').click()
  assert.equal(await $('#name').textContent(),title)
 }
 report.studyTour=true
 console.log(report)
})
await fs.writeFile('reports/flight.json',JSON.stringify(report,null,2))