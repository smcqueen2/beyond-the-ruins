// Pass the production viewer URL and optional bundle hash to exercise the hosted build.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce',hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
 await page.goto((process.argv[2]||pathToFileURL('Ogmore.html').href+'?residents=full')+'#watchman')
 await page.waitForFunction(()=>document.body.dataset.guard==='full',null,{timeout:60000})
 if(process.argv[3])assert.ok(await page.evaluate(hash=>performance.getEntriesByType('resource').some(r=>r.name.includes(hash)),process.argv[3]))
 const image=async name=>{
  await page.waitForTimeout(900)
  await page.screenshot({path:'work/gate-'+name+'.jpg',quality:92})
  return page.evaluate(()=>document.querySelector('canvas').toDataURL('image/webp'))
 }
 const open=await image('open')
 await page.keyboard.press('b')
 await page.waitForFunction(()=>document.body.dataset.bridgeAngle==='84.00')
 assert.ok(await image('raised')!==open)
 await page.keyboard.press('b')
 await page.waitForFunction(()=>document.body.dataset.bridgeAngle==='0.00')
 assert.ok(await image('back')===open)
 assert.deepEqual(errors,[])
 console.log('Direct gate shot, paused bridge raise, return to original pixels passed')
}finally{await browser.close()}
