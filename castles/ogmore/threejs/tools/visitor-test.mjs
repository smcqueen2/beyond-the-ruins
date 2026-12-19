import assert from 'node:assert/strict'
import {launch} from './browser.mjs'

await launch(async({page:p,get})=>{
 const $=s=>p.locator(s)
 const click=s=>$(s).click()
 const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const shot=async name=>{await settle();await p.screenshot({path:'work/'+name+'.jpg',quality:85})}
 assert.equal(await p.evaluate(()=>lab.current()),1)
 assert.equal(await $('#motion').getAttribute('aria-pressed'),'false')
 // Isolate text, cancellation and sequencing from installed voices.
 await p.evaluate(()=>{
  window.spoken=[]
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   speak(utterance){window.lastLine=utterance;spoken.push(utterance.text)},
   cancel:()=>spoken.push('cancel')
  }})
 })
 await click('#listen')
 await p.evaluate(()=>{window.previousLine=lastLine})
 await click('#later')
 await p.evaluate(()=>previousLine.onend())
 await click('#listen')
 await p.evaluate(()=>lastLine.onend())
 assert.deepEqual(await p.evaluate(()=>spoken.map(text=>text.split('.')[0])),['Welcome to Ogmore','cancel','Inside the ward','cancel'])
 await click('#earlier')
 await shot('entry')
 assert.equal(await $('#points button:visible').count(),4)
 for(const title of ['The lifting span','The keep windows','The parapet','The banner']){
  await click(`#points button[title="${title}"]`)
  assert.equal(await $('#heading').innerText(),title)
  const bridge=title==='The lifting span'
  assert.equal((await $('#evidence').innerText()).includes('drawbridge'),bridge)
  assert.equal(await $('#guideSource').isVisible(),bridge)
  if(title==='The banner')assert.match(await $('#source').getAttribute('href'),/#historical-confidence$/)
  await click('#close')
 }
 await click('#era')
 assert.equal(await $('body').getAttribute('data-era'),'ruin')
 await shot('ruin')
 const ruined=await get()
 await click('#era')
 await settle()
 assert.ok(!ruined.equals(await get()))
 await click('#tourTide')
 await shot('high')
 await click('#gateBridge')
 await settle()
 assert.equal(await $('body').getAttribute('data-bridge'),'raised')
 await click('#tourTide')
 assert.equal(await $('body').getAttribute('data-tide'),'low')
 await click('#gateBridge')
 await click('#later')
 await shot('ward')
 await click('#fly')
 for(const k of ['ArrowUp','ArrowDown','Space','Shift+Space']){
  const before=await get()
  await p.keyboard.press(k,{delay:160})
  await p.waitForTimeout(430)
  assert.ok(!(await get()).equals(before),k)
 }
 await click('#resume')
 await click('#earlier')
 await click('#layers>summary')
 assert.ok(!await $('#light').isVisible())
 await click('.advanced summary')
 assert.ok(await $('#light').isVisible())
 await p.keyboard.press('Escape')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await click('#era')
 await click('#era')
 await p.waitForTimeout(1800)
 await shot('returning')
 await p.waitForSelector('body[data-era="castle"]',{state:'attached'})
 await click('#tourTide')
 await p.waitForTimeout(500)
 await click('#tourTide')
 await p.waitForTimeout(1000)
 for(const [width,height] of [[320,568],[390,844],[667,375],[820,768]]){
  await p.setViewportSize({width,height})
  await shot('review-'+width)
 }
 console.log('Baked light, markers, tide, bridge, restoration, flight keys and settings passed')
})
