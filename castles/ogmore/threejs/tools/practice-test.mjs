// Test the existing ward viewer in Edge. No extra viewer or capture page.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=[],files=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
 page.on('request',req=>{if(req.url().includes('watchman-'))files.push(req.url())})
 const url=process.argv[2]||pathToFileURL('Ogmore.html').href+'?residents=full'
 await page.goto(url+'#exchange')
 await page.waitForFunction(()=>document.body.dataset.partner==='full'&&document.body.dataset.drill==='full',null,{timeout:60000})
 if(process.argv[3])assert.ok(await page.evaluate(hash=>performance.getEntriesByType('resource').some(r=>r.name.includes(hash)),process.argv[3]))
 assert.equal(await page.getAttribute('body','data-view'),'74')
 const shot=async name=>page.screenshot({path:'work/check-'+name+'.jpg',quality:91})
 const snap=()=>page.evaluate(()=>document.querySelector('canvas').toDataURL('image/webp'))
 await page.waitForTimeout(600)
 await shot('upright')
 const start=await snap()
 await page.tap('#motion')
 await page.waitForTimeout(2500)
 assert.ok(start!==await snap())
 await page.setViewportSize({width:844,height:390})
 await page.waitForTimeout(1350)
 await shot('exchange')
 await page.waitForTimeout(3200)
 await page.tap('#motion')
 await page.waitForTimeout(1100)
 const frozen=await snap()
 await page.waitForTimeout(550)
 assert.ok(frozen===await snap())
 await shot('reply')
 for(const [id,index] of [['drill',72],['partner',73],['archer',68],['bowman',69]]){
  await page.locator('#viewpoint').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},String(index))
  await page.waitForFunction(id=>document.body.dataset[id]==='full',id)
  await page.waitForTimeout(400)
  await shot(id)
 }
 await page.locator('#viewpoint').evaluate(e=>{e.value='75';e.dispatchEvent(new Event('change',{bubbles:true}))})
 await page.waitForFunction(()=>document.body.dataset.view==='75'&&document.body.dataset.partner==='full'&&document.body.dataset.drill==='full')
 await page.waitForTimeout(450)
 await shot('lesson')
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(550)
 await shot('lesson-portrait')
 if(process.argv[2])assert.equal(files.length,1)
 assert.deepEqual(errors,[])
 console.log('Paired loading, portrait, touch, moving camera, landscape, pause, three fixed cameras and wall walks passed')
}finally{await browser.close()}
