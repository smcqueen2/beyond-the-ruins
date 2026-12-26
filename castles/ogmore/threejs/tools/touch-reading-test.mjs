import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('../../../_build/pages/castles/ogmore/threejs')
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://tour.test/**',async route=>{
  const key=new URL(route.request().url()).pathname.slice(1)
  if(key.endsWith('gate.png')||key==='favicon.ico')return route.fulfill({status:204})
  requests.push(key)
  const path=resolve(root,key)
  assert.ok(path.startsWith(root))
  return route.fulfill({path})
 })
 await p.goto('https://tour.test/Guide.html#cellar')
 await p.locator('#cellar img').evaluate(i=>i.decode())
 assert.ok(requests.every(file=>file.endsWith('.webp')||file==='Guide.html'))
 await p.tap('#cellar .scene')
 await p.waitForSelector('body[data-ready][data-stop="cellar"]',{state:'attached',timeout:125000})
 await p.tap('#expand')
 // Exercise a real tap and a separate browser tab without depending on
 // the museum's availability or sending any test traffic to the collection.
 const slab=p.locator('#chapter a[href^="https://museum.wales/"]')
 const reference=await slab.getAttribute('href')
 assert.match(reference,/Ogmore-slab-cross-shaft/)
 await p.context().route(reference,route=>route.fulfill({contentType:'text/html',body:'Museum Wales'}))
 const [record]=await Promise.all([p.waitForEvent('popup'),slab.tap()])
 await record.waitForLoadState()
 assert.equal(record.url(),reference)
 assert.equal(await record.evaluate(()=>window.opener),null)
 await record.close()
 assert.equal(await p.locator('body').getAttribute('data-stop'),'cellar')
 assert.equal(await p.locator('#expand').getAttribute('aria-expanded'),'true')
 await p.locator('#chapter').evaluate(el=>{el.scrollTop=0})
 const c=await p.context().newCDPSession(p)
 const swipe=async()=>{
  const rect=await p.locator('#chapter').boundingBox()
  const event=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:140,y}]:[]})
  await event('touchStart',rect.y+.9*rect.height)
  for(let i=1;i<=10;i++){
   await event('touchMove',rect.y+(.9-i*.08)*rect.height)
   await p.waitForTimeout(17)
  }
  await event('touchEnd')
  await p.waitForTimeout(250)
 }
 await swipe()
 await p.waitForFunction(()=>document.querySelector('#chapter').scrollTop>80)
 await p.tap('#later')
 assert.equal(await p.locator('body').getAttribute('data-stop'),'south')
 assert.equal(await p.locator('#chapter').evaluate(el=>el.scrollTop),0)
 await p.tap('#expand')
 await swipe()
 await p.waitForFunction(()=>document.querySelector('#chapter').scrollTop>20)
 assert.equal(await p.locator('body').getAttribute('data-stop'),'south')
 assert.ok(!requests.some(file=>file.endsWith('.mp3')))
 assert.deepEqual(errors,[])
 console.log('Staged touch emulation passed. Guide to 3D cellar, swipe in both reading sizes, next stop and no audio requests.')
}finally{await browser.close()}
