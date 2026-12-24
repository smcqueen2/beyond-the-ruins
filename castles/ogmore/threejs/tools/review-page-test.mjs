import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const root=process.argv[2]||'http://127.0.0.1:8188/pages/'
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const problems=[]
 page.on('pageerror',e=>problems.push(e.message))
 await page.goto(root+'castles/ogmore/threejs/review/household/#guard0')
 assert.equal(await page.inputValue('#view'),'guard0')
 const names=await page.locator('option').evaluateAll(list=>list.map(o=>o.value))
 assert.equal(names.length,35)
 for(const name of names){
  await page.selectOption('#view',name)
  const [a,b]=await page.evaluate(async()=>Promise.all([...document.images].map(async img=>{
   await img.decode()
   return [img.naturalWidth,img.naturalHeight]
  })))
  assert.deepEqual(a,b)
  assert.ok(a[0]>900)
 }
 await page.tap('#next')
 assert.equal(await page.inputValue('#view'),names[0])
 for(const [width,height] of [[390,844],[844,390],[1440,900]]){
  await page.setViewportSize({width,height})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.focus('#slider')
  await page.keyboard.press('Home')
  assert.ok(await page.isHidden('#left'))
  await page.keyboard.press('End')
  assert.ok(await page.isHidden('#right'))
 }
 assert.deepEqual(problems,[])
 console.log('35 pairs decoded, matched dimensions, touch, width and keyboard checks passed')
}finally{await browser.close()}
