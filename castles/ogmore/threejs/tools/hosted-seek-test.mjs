// node tools/hosted-seek-test.mjs https://PROJECT.pages.dev/
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

assert(process.argv[2], 'Supply the hosted site base URL')
const url=new URL('castles/ogmore/threejs/Ogmore.html#entrance',process.argv[2].replace(/\/?$/,'/'))
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--use-angle=d3d11']})
try{
 const p=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'})
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/\.mp3(?:\?|$)/i.test(r.url()))requests.push(r.url())})
 await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>document.body.dataset.ready&&document.body.dataset.stop==='ruins',null,{timeout:150000})
 assert.deepEqual(requests,[],'Audio requested before Listen')
 assert.equal(await p.evaluate(()=>narration.currentSrc),'')
 const toggle=()=>p.click('#listen')
 const time=()=>p.evaluate(()=>narration.currentTime)
 const seek=at=>p.locator('#seek').evaluate((slider,t)=>{
  slider.value=t
  slider.dispatchEvent(new Event('input',{bubbles:true}))
 },at)
 // Check sustained progress, not the transient currentTime set by the slider.
 const playing=at=>p.waitForFunction(t=>!narration.paused&&!narration.seeking&&
  narration.currentTime>t+.4&&narration.currentTime<t+4,at,{timeout:10000})
 await toggle()
 await playing(0)
 const duration=await p.evaluate(()=>narration.duration)
 assert.ok(Number.isFinite(duration)&&duration>20,'Expected the recorded Ogmore introduction')
 const forward=Math.floor(duration*.65),back=Math.floor(duration*.25)
 await seek(forward)
 await playing(forward)
 await toggle()
 assert.equal(await p.locator('#listen span').innerText(),'Resume')
 await seek(back)
 await p.waitForFunction(t=>narration.paused&&!narration.seeking&&Math.abs(narration.currentTime-t)<.2,back)
 await p.waitForTimeout(400)
 assert.ok(Math.abs(await time()-back)<.2,'Paused seek moved or reset')
 await toggle()
 await playing(back)
 await seek(duration-1)
 await p.waitForFunction(()=>document.querySelector('#listen span').textContent==='Replay',null,{timeout:10000})
 await toggle()
 await playing(0)
 assert.equal(await p.evaluate(()=>narration.error?.message??''),'')
 assert.deepEqual(errors,[])
 console.log('Ogmore hosted narration passed', {forward,back,replay:true,mp3Requests:requests.length})
}finally{await browser.close()}
