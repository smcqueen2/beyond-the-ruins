// Serve _build from the repository root. Deliberately delay only the bridge guard.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const root=process.argv[2]||'http://127.0.0.1:8188/pages/'
const viewer=root+'castles/ogmore/threejs/Ogmore.html?guard=full'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 for(const failure of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce',hasTouch:true})
  page.setDefaultTimeout(90000)
  const problems=[]
  page.on('pageerror',err=>problems.push(err.message))
  page.on('console',msg=>{if(msg.text().includes('Shader Error'))problems.push(msg.text())})
  let count=0,release
  const delayed=new Promise(resolve=>{release=resolve})
  page.on('request',request=>{if(/\/watchman-[a-f0-9]+\.glb$/.test(request.url()))count++})
  await page.route('**/watchman-*.glb',async route=>{
   assert.match(route.request().url(),/scene\/watchman-[a-f0-9]{16}\.glb$/)
   if(failure)return route.abort()
   await delayed
   await route.continue()
  })
  const wait=(attr,value)=>page.waitForFunction(([key,v])=>document.body.dataset[key]===v,[attr,value])
  const click=id=>page.locator('#'+id).tap()
  const snapshot=()=>page.evaluate(()=>document.querySelector('canvas').toDataURL('image/webp'))
  await page.goto(viewer+(failure?'#tour-entrance':''))
  await wait('ready','yes')
  assert.equal(await page.evaluate(()=>lab.current()),1)
  assert.equal(await page.getAttribute('#motion','aria-pressed'),'false')
  if(failure){
   await wait('guard','failed')
   await page.keyboard.press('b')
   await wait('bridgeAngle','84.00')
   await click('earlier')
   await wait('era','ruin')
   await click('later')
   await wait('era','castle')
   await page.waitForTimeout(500)
  }else{
   await wait('era','ruin')
   assert.equal(count,0)
   const today=await snapshot()
   const pending=page.waitForRequest('**/watchman-*.glb')
   await click('later')
   await wait('stop','entrance')
   await pending
   assert.equal(count,1)
   await click('earlier')
   await wait('era','ruin')
   release()
   await page.waitForTimeout(1100)
   assert.equal(await page.getAttribute('body','data-guard'),'lite')
   assert.ok(await snapshot()===today,'Delayed load changed the present day')
   await click('later')
   await wait('guard','full')
   const paused=await snapshot()
   await page.waitForTimeout(420)
   assert.ok(await snapshot()===paused,'Paused actor moved')
   const layer=page.locator('[data-part=household]')
   await layer.evaluate(el=>el.click())
   await wait('guard','lite')
   await layer.evaluate(el=>el.click())
   await wait('guard','full')
   await click('earlier')
   await wait('era','ruin')
   await wait('guard','lite')
   assert.ok(await snapshot()===today,'Replay exposed a resident')
   await page.emulateMedia({reducedMotion:'no-preference'})
   await click('later')
   await wait('era','building')
   await page.waitForFunction(()=>parseFloat(document.querySelector('#timeline').style.getPropertyValue('--turn'))< -1.85)
   await page.screenshot({path:'work/midpoint.png'})
   await wait('guard','full')
   await page.keyboard.press('b')
   await wait('bridgeAngle','84.00')
   await click('motion')
   await page.waitForTimeout(1100)
   await click('motion')
   await page.setViewportSize({width:390,height:844})
   await page.waitForTimeout(450)
   await page.setViewportSize({width:1280,height:720})
   await wait('guard','full')
  }
  assert.equal(count,1)
  assert.deepEqual(problems,[])
  console.log(failure?'Failed request, direct link and replay passed':'Delayed load, layer, replay, midpoint, motion, rotation and bridge passed')
  await page.close()
 }
}finally{await browser.close()}
