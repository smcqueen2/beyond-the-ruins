import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs/promises'
const browser=await chromium.launch({channel:'msedge'})
try{
 const p=await browser.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
 const sizes=[1440,390,320],cases=[]
 for(const width of sizes){
  await p.setViewportSize({width,height:width===1440?900:844})
  await p.goto(pathToFileURL('Review.html').href)
  const check=async()=>{
   await p.evaluate(()=>document.querySelector('#picture').decode())
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width)
  }
  await check()
  await sharp(await p.screenshot({fullPage:true})).resize(Math.min(900,width)).jpeg({quality:92}).toFile('work/gallery-'+width+'.jpg')
  for(const [i,k] of ['offices','offices-gate','offices-doors','offices-inside','south-aerial','offices-plan','castle-plan'].entries()){
   await p.locator('#angles button').nth(i).click()
   for(const [j,q] of (i<5?['']:['','open','base','none']).entries()){
    if(i>=5)await p.locator('#roofs button').nth(j).click()
    await check()
    const params=q?'?range='+q:''
    assert.equal(await p.getAttribute('#picture','src'),'review/south/'+k+(q?'-'+q:'')+'.webp')
    assert.equal(await p.getAttribute('.action','href'),'Ogmore.html'+params+'#'+k)
    assert.equal(await p.getAttribute('#flight','href'),'Ogmore.html'+params+(q?'&':'?')+'fly=1#'+k)
    cases.push([width,k,q])
   }
  }
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.textContent('#angle'),'Courtyard')
  await p.click('#swap')
  await p.waitForSelector('#stage')
  await p.click('#swap')
  await p.waitForSelector('#southern')
  await p.click('a[href="#castle-plan-base"]')
  await p.waitForFunction(()=>document.querySelector('#picture').src.endsWith('castle-plan-base.webp'))
 }
 assert.deepEqual(errors,[])
 console.log(cases.length,'gallery combinations passed')
 await fs.writeFile('reports/south-gallery.json',JSON.stringify({cases,errors},null,2))
}finally{await browser.close()}
