import {launch} from './browser.mjs'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('work',{recursive:true})
await launch(async({page:p})=>{
 const $=s=>p.locator(s),click=s=>$(s).click()
 const playing=()=>p.waitForFunction(()=>!narration.paused&&!narration.loop&&narration.currentTime>.08)
 const time=()=>p.evaluate(()=>narration.currentTime)
 const seek=async at=>p.evaluate(t=>{
  const slider=document.getElementById('seek')
  slider.value=t
  slider.dispatchEvent(new Event('input'))
 },at)
 const active=async id=>assert.equal(await p.getAttribute('body','data-stop'),id)
 p.setDefaultTimeout(25000)
 await active('ruins')
 assert.equal(await p.evaluate(()=>narration.currentSrc),'')
 await click('#listen')
 await playing()
 await click('#listen')
 const frozen=await time()
 await p.waitForTimeout(260)
 assert.equal(await time(),frozen)
 assert.equal(await $('#listen').innerText(),'Resume')
 await click('#read')
 await click('#readListen')
 await playing()
 await seek(await p.evaluate(()=>GUIDE_RECORDINGS.ruins.ends[0]+.8))
 await $('#story p:nth-child(2).spoken').waitFor()
 await p.screenshot({path:'work/reading.jpg',quality:85})
 await click('#close')
 for(const width of [320,390,667,1280]){
  const height=width===320?568:width===390?844:width===667?375:760
  await p.setViewportSize({width,height})
  await p.screenshot({path:'work/listen-'+width+'.jpg',quality:85})
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.player,.navigation,.narrative')].every(el=>
   el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight+1)))
 }
 await seek(1000)
 await p.waitForFunction(()=>document.querySelector('#listen span').textContent==='Replay')
 await click('#listen')
 await playing()
 assert.ok(await time()<6)
 await click('#later')
 await active('entrance')
 await playing()
 await p.emulateMedia({reducedMotion:'no-preference'})
 await click('#later')
 await p.waitForFunction(()=>narration.loop&&!narration.paused&&narration.currentTime>.06)
 await active('entrance')
 await click('#skipWalk')
 await active('ward')
 await playing()
 await click('#layers>summary')
 await click('#continuous')
 await p.keyboard.press('Escape')
 await seek(1000)
 await $('#passage').waitFor({state:'visible'})
 await click('#walkMute')
 await click('#skipWalk')
 await active('hall')
 assert.equal(await p.evaluate(()=>narration.paused),true)
 assert.equal(await $('#listen').innerText(),'Listen')
 await p.emulateMedia({reducedMotion:'reduce'})
 await click('#later')
 await click('#compare')
 assert.equal(await p.isChecked('input[data-part=lodging]'),false)
 await click('#compare')
 await click('#later')
 await click('#compare')
 assert.equal(await p.inputValue('#range'),'none')
 await click('#compare')
 assert.equal(await p.inputValue('#range'),'built')
 await click('#listen')
 await playing()
 await click('#fly')
 assert.ok(await p.evaluate(()=>narration.paused))
 await click('#guide')
 // Decode every track independently of the visitor controls.
 const report=await p.evaluate(async()=>{
  const summary={}
  for(const [key,track] of Object.entries(GUIDE_RECORDINGS)){
   const audio=new Audio()
   const d=await new Promise((resolve,reject)=>{
    audio.onloadedmetadata=()=>resolve(audio.duration)
    audio.onerror=()=>reject(Error(key))
    audio.src=track.url
   })
   summary[key]=[d,track.ends.at(-1)]
  }
  return summary
 })
 assert.equal(Object.keys(report).length,10)
 for(const [key,[seconds,last]] of Object.entries(report)){
  assert.ok(seconds>12)
  if(key!=='riverbank')assert.ok(Math.abs(seconds-last)<.3,key+' timing drift')
 }
 console.log('Audio playback, pause, replay, seeking, transcript, ambience, hands-free transition, mute, comparison and all tracks passed',report)
})
