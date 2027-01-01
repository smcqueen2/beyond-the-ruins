import {comparePixels,checkKeepReplay} from './compare-pixels.mjs'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {opening as ruins,stops,paragraphs as script} from '../src/stories.js'
import {chapters} from '../src/reading.js'
import {pathToFileURL} from 'node:url'

await fs.mkdir('work',{recursive:true})
const report={stops:[],layouts:[]}
await launch(async({page:p,get})=>{
 p.setDefaultTimeout(15000)
 const $=s=>p.locator(s),click=id=>$('#'+id).click(),key=k=>p.keyboard.press(k)
 const choice=era=>$('#tour-era [data-era="'+era+'"]')
 const mode=async name=>{
  assert.equal(await $('body').getAttribute('data-mode'),name)
  if(name!=='tour'){
   assert.ok(await $('#tour-era').isHidden())
   assert.equal(await $('body').getAttribute('data-era'),'castle')
  }
 }
 const current=async i=>{
  await mode('tour')
  assert.equal(await $('body').getAttribute('data-view'),String([2,3,4,19,55,48,16,36][i]))
  assert.equal(await $('#bars [aria-current]').getAttribute('data-stop'),String(i))
 }
 const shot=name=>p.screenshot({path:'work/'+name+'.jpg',quality:88})
 const opening=async()=>{
  await mode('tour')
  assert.equal(await $('body').getAttribute('data-view'),'2')
  assert.equal(await $('body').getAttribute('data-stop'),'ruins')
  assert.equal(await $('body').getAttribute('data-era'),'ruin')
  assert.equal(await $('#year').textContent(),'Present day')
  assert.equal(await $('#advance').textContent(),'Step beyond the ruins')
  assert.ok(await $('#earlier').isHidden())
  assert.ok(await $('#gateBridge').isHidden())
  assert.ok(await choice('ruin').isVisible())
  assert.equal(await choice('ruin').getAttribute('aria-pressed'),'true')
 }
 await opening()
 assert.equal(await $('#motion').getAttribute('aria-pressed'),'false')
 assert.equal(await $('#viewpoint optgroup:not([label="Daily life"]) option').count(),80)
 assert.equal(await $('#viewpoint optgroup[label="Daily life"] option').count(),14)
 assert.deepEqual(await $('#viewpoint optgroup[label="Paths and courtyard"] option').allTextContents(),
  ['Across the yard','Wheel tracks','Facing the palisade'])
 assert.deepEqual(await $('#viewpoint optgroup[label="Household"] option').allTextContents(),[
  'Ward walker','Basket delivery','Shepherd and flock','Gate watchman',
  'Gatehouse lookout','Wall archer','South wall bowman','Curtain watch','At pasture','Sword practice','Shield practice','Follow the exchange','Sword lesson up close','Through the helm'])
 await shot('tour')
 // Read silently at phone size. The entire chapter must be present before
 // opening a dialog, enabling narration or triggering any travel.
 await p.setViewportSize({width:390,height:844})
 for(const [i,stop] of [ruins,...stops].entries()){
  assert.equal(await $('body').getAttribute('data-stop'),stop.key)
  assert.deepEqual(await $('#chapter p').allTextContents(),chapters[stop.key].text)
  assert.equal(await $('#crossing-note').isVisible(),stop.key==='stones')
  const links=$('#chapter p a')
  const expected=chapters[stop.key].paragraphs.flat().filter(part=>part.href)
  assert.ok(expected.length>0)
  assert.deepEqual(await links.evaluateAll(all=>all.map(a=>({href:a.href,text:a.textContent}))),expected)
  assert.ok(await links.evaluateAll(all=>all.every(a=>a.target==='_blank'&&a.relList.contains('noopener')&&
   a.relList.contains('noreferrer')&&getComputedStyle(a).display==='inline'&&getComputedStyle(a).textDecorationLine==='underline')))
  assert.equal(await $('#book').getAttribute('href'),'Guide.html#'+stop.key)
  assert.equal(await $('#chapter').evaluate(el=>el.scrollTop),0)
  assert.equal(await $('#narration').evaluate(el=>el.currentSrc),'')
  assert.ok(await $('#chapter').evaluate(el=>el.clientHeight>=90&&parseFloat(getComputedStyle(el).fontSize)>=16))
  if(i===0){
   const height=(await $('#chapter').boundingBox()).height
   await click('expand')
   assert.ok((await $('#chapter').boundingBox()).height>height*2)
   await shot('read-expanded')
  }else if(i===1){
   assert.equal(await $('#expand').getAttribute('aria-expanded'),'true')
   await click('expand')
  }
  await p.waitForTimeout(230)
  await shot('read-'+stop.key)
  if(i>0){
   // The first household card only appears in the reconstruction. Test
   // scroll retention at an offset both reading pane heights can reach.
   await $('#chapter').evaluate(el=>{el.scrollTop=el.scrollHeight/3})
   const url=p.url(),scroll=await $('#chapter').evaluate(el=>el.scrollTop)
   assert.ok(scroll>0)
   for(const era of ['ruin','castle']){
    await choice(era).click()
    assert.equal(await choice(era).getAttribute('aria-pressed'),'true')
    assert.equal(await $('body').getAttribute('data-era'),era)
    assert.equal(await $('body').getAttribute('data-stop'),stop.key)
    assert.equal(p.url(),url)
    assert.equal(await $('#chapter').evaluate(el=>el.scrollTop),scroll)
    if(era==='ruin'){
     assert.ok(await $('#points').isHidden()&&await $('#compare').isHidden())
     await shot('today-'+stop.key)
    }
   }
  }
  await $('#chapter').evaluate(el=>{el.scrollTop=el.scrollHeight})
  assert.ok(await $('#book').evaluate(a=>{
   const r=a.getBoundingClientRect()
   return document.elementFromPoint(r.left+5,r.top+r.height/2)===a
  }))
  await click('later')
 }
 await click('finishReplay')
 await p.setViewportSize({width:1600,height:900})
 await opening()
 console.log('Silent mobile reading, expansion, reset and all nine chapters passed')
 await choice('castle').click()
 await current(0)
 assert.equal(await $('#year').textContent(),'c. 1280')
 await click('earlier')
 await opening()
 await click('all')
 await $('#stops button').last().click()
 await current(7)
 await shot('stones')
 await click('later')
 assert.ok(await $('#endTour').isVisible())
 assert.equal(await $('#endTour a.primary').getAttribute('href'),'https://beyond-the-ruins.pages.dev/#explore')
 assert.ok(await $('#readNext').isHidden())
 await click('finishReplay')
 await opening()
 await click('later')
 await current(0)
 // Exercise the real speech sequence without relying on an installed voice.
 await p.evaluate(()=>{
  HTMLMediaElement.prototype.play=()=>Promise.reject(new Error('Simulated recording failure'))
  window.spoken=[]
  window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>[{lang:'en-GB',localService:true}],
   speak(line){spoken.push(line.text);line.onend()},
   cancel(){}
  }})
 })
 for(let i=0;i<8;i++){
  await current(i)
  const title=await $('#title').innerText()
  await click('read')
  assert.equal(await $('#heading').innerText(),title)
  const paragraphs=await $('#story p').allTextContents()
  assert.deepEqual(paragraphs,script(stops[i]))
  assert.ok(paragraphs.length>=2)
  const citations=await $('#story a').evaluateAll(links=>links.map(link=>link.href))
  assert.ok(citations.length>0&&citations.every(url=>url.startsWith('https://')))
  await click('readListen')
  assert.equal(await $('#listen').innerText(),'Replay')
  assert.equal(await p.evaluate(()=>spoken.splice(0).join(' ')),paragraphs.join(' '))
  await click('readListen')
  assert.equal(await p.evaluate(()=>spoken.splice(0).join(' ')),paragraphs.join(' '))
  await click('close')
  await click('muteGuide')
  await click('read')
  assert.equal(await $('#listen').getAttribute('aria-pressed'),'false')
  assert.ok((await $('#evidence').innerText()).length>55)
  assert.deepEqual(await $('#evidence a').evaluateAll(all=>all.map(a=>a.href)),stops[i].notes.filter(x=>x.href).map(x=>x.href))
  const source=await $('#source').getAttribute('href')
  assert.ok(/^https:\/\/cadw/.test(source))
  assert.equal(await $('#sourcePlan').isVisible(),i===4)
  if(i===4){
   assert.match(await $('#intro').textContent(),/three rooms/i)
   assert.match(await $('#evidence').textContent(),/western partition/i)
  }
  report.stops.push({title,source})
  if(i===0){
   await key('ArrowRight');await key('f');await current(i)
   await key('Escape');assert.ok(await $('#explore').isHidden())
   await key('ArrowRight')
  }else if(i%2)await click('readNext')
  else{await click('close');await click('later')}
 }
 await click('finishReplay')
 await opening()
 await click('later')
 await current(0)
 console.log('History, navigation, looping and keyboard passed')
 await click('all');await shot('tour-plan')
 await $('#markers button').nth(4).click()
 await current(4)
 await key('ArrowLeft');await current(3)
 await click('all');await $('#stops [data-stop="1"]').click();await current(1)
 await $('#bars button').nth(2).click();await current(2)
 await p.waitForTimeout(450)
 const hall=await get()
 await click('read');await click('depart');await mode('flight')
 await p.keyboard.down('w');await p.waitForTimeout(360);await p.keyboard.up('w');await p.waitForTimeout(520)
 assert.ok(!hall.equals(await get()))
 await click('resume');await current(2);await p.waitForTimeout(450)
 const reset=await get()
 if(/Intel.*HD Graphics 4600/i.test(await p.evaluate(()=>phase1.startup.gpu))){
  report.hallReplay=await comparePixels(hall,reset)
  checkKeepReplay(report.hallReplay)
 }
 else assert.ok(hall.equals(reset))
 await key('f');await mode('flight')
 await key('Escape');await current(2)
 await click('fly');await click('guide');await current(2)
 await click('hide');await click('reveal')
 await click('motion');await p.waitForTimeout(440);await click('motion')
 report.flightReturn=true
 console.log('Stop selection and flight return passed')
 await click('all');await $('#stops button').first().click();await opening()
 for(const [width,height] of [[390,844],[320,568],[667,375],[844,390],[820,768],[1366,768]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(330)
  const problems=await p.evaluate(()=>{
   const boxes=[...document.querySelectorAll('nav,.tools,.brand,.navigation,.narrative,#timeline')].filter(el=>el.offsetWidth)
   const errors=[]
   for(const [i,el] of boxes.entries()){
    const r=el.getBoundingClientRect()
    if(r.left<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||el.scrollWidth>el.clientWidth+1)errors.push(el.className||el.tagName)
    for(const other of boxes.slice(i+1)){
     const s=other.getBoundingClientRect()
     if(!(s.left>=r.right||s.right<=r.left||s.top>=r.bottom||s.bottom<=r.top))errors.push(el.className+' / '+other.className)
    }
   }
   return errors
  })
  const visible=await $('#intro').evaluate(lead=>{
   const box=lead.getBoundingClientRect(),pane=lead.parentElement.getBoundingClientRect()
   return box.top>=pane.top-1&&box.bottom<=pane.bottom-21
  })
  assert.ok(visible,'The opening invitation should fit above the fade at '+width)
  await shot('tour-'+width)
  console.log(width,problems)
  assert.deepEqual(problems,[])
  report.layouts.push([width,height])
  if(width===390){
   await click('all');await $('#stops button').last().click();await current(7)
   await click('read');await click('depart')
   assert.ok(await $('#pad').isVisible())
   await $('[data-fly="e"]').click()
   await click('guide');await current(7)
   await click('later');await click('finishReplay')
  }
 }
 await $('#layers>summary').click();await $('#viewpoint').selectOption('55');await mode('view')
 await click('next');await click('prev');await click('guide');await opening()
 await p.emulateMedia({reducedMotion:'no-preference'})
 // A fragment-only navigation would reuse the paused document.
 await p.goto('about:blank')
 await p.goto(pathToFileURL('Ogmore.html').href+'#entrance',{timeout:150000})
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:150000})
 await $('#intro').waitFor({state:'visible'})
 await opening()
 assert.equal(await $('#motion').getAttribute('aria-pressed'),'true')
 await click('later')
 await p.waitForSelector('body[data-era="building"]',{state:'attached'})
 await p.waitForSelector('body[data-era="castle"]',{state:'attached'})
 await current(0)
 await choice('ruin').click()
 await p.waitForSelector('body[data-era="building"]',{state:'attached'})
 await choice('castle').click()
 await p.waitForSelector('body[data-era="castle"]',{state:'attached'})
 await choice('ruin').click()
 await p.waitForSelector('body[data-era="ruin"]',{state:'attached'})
 await click('later')
 await $('#passage').waitFor({state:'visible'})
 assert.ok(await $('#tour-era').isHidden())
 assert.equal(await $('body').getAttribute('data-era'),'castle')
 await click('skipWalk');await current(1)
 assert.ok(p.url().endsWith('#tour-ward'))
 report.animatedEntrance=true
 console.log('Catalogue entrance and classic viewpoints passed')
})
await fs.writeFile('reports/tour.json',JSON.stringify(report,null,2)+'\n')
