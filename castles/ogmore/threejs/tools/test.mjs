import {comparePixels,checkKeepReplay} from './compare-pixels.mjs'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import fs from 'node:fs/promises'
import sharp from 'sharp'
const digest=b=>createHash('sha256').update(b).digest('hex')
const report={}
await fs.mkdir('work',{recursive:true})
await launch(async({page:p,open,take,get})=>{
 const $=s=>p.locator(s)

 assert.equal(await $('#motion').getAttribute('aria-pressed'),'false')
 const input=(s,v)=>$(s).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},v)
 assert.equal(await p.evaluate(()=>lab.current()),1)
 await take(7)
 const B=digest(await get())
 await take(7);report.referenceMatch=B===digest(await get())
 if(process.argv.includes('--intel'))assert.ok(report.referenceMatch)
 await $('#clay').check()
 assert.notEqual(digest(await get()),B)
 await $('#clay').uncheck()
 assert.equal(digest(await get()),B)
 for(let mode of ['2','0','3','1']){
  await $('#capture .gi').selectOption(mode)
  assert.equal(await p.evaluate(()=>lab.current()),Number(mode))
 }
 for(let preset of ['1','2','3']){
  await $('#illum').selectOption(preset)
  assert.equal(await p.evaluate(()=>lab.current()),1)
 }
 await $('#illum').selectOption('0')
 assert.equal(await p.evaluate(()=>lab.current()),1)
 await $('#probe').check()
 await input('#position',.13)
 assert.notEqual(digest(await get()),B)
 await $('#probe').uncheck()
 report.presets=4
 await $('#shot').selectOption('32')
 assert.equal(await $('#time').getAttribute('max'),'119')
 await $('#play').click()
 await p.waitForFunction(()=>Number(document.querySelector('#time').value)>3,null,{timeout:22000})
 await $('#play').click()
 await input('#time',114)
 const near=await get()
 await take(32,0,114)
 report.keepReplay=await comparePixels(near,await get())
 checkKeepReplay(report.keepReplay)
 await take(4)
 const fullHall=digest(await get())
 await $('#probe').check()
 await input('#position',.97)
 assert.notEqual(digest(await get()),fullHall)
 await $('#probe').uncheck()
 await p.keyboard.press('Escape')
 for(const [part,index] of [['house',9],['flags',7],['smoke',37],['lodging',19],['yard',4],['wash',15]]){
  await $('#layers>summary').click()
  await $('#viewpoint').selectOption(String(index))
  await p.waitForTimeout(340)
  await $('#layers>summary').click()
  if(!await p.isVisible('#light'))await p.click('.advanced summary')
  const box=$(part==='wash'?'#wash':'[data-part="'+part+'"]')
  const before=digest(await get())
  await box.uncheck()
  await p.waitForTimeout(380)
  assert.notEqual(digest(await get()),before,part)
  assert.equal(await p.evaluate(()=>lab.current()),['flags','wash','smoke'].includes(part)?1:0)
  await $('#restore').click()
  await p.waitForTimeout(380)
  assert.equal(await p.evaluate(()=>lab.current()),1)
  assert.equal(digest(await get()),before,part)
  await $('#layers>summary').click()
 }
 report.detailToggles=6
 await take(47,0,0)
 assert.equal(await $('#time').getAttribute('max'),'143')
 await input('#time',95)
 const hold=digest(await get())
 await take(47,0,95)
 assert.equal(hold,digest(await get()))
 await $('#raw').check()
 assert.notEqual(hold,digest(await get()))
 await $('#raw').uncheck()
 assert.equal(hold,digest(await get()))
 report.daylightReplay=true
 report.gliding=true
 await take(43,0,0)
 assert.equal(await $('#time').getAttribute('max'),'359')
 await input('#time',177)
 const wake=digest(await get())
 await take(43,0,177)
 assert.equal(digest(await get()),wake)
 await take(35,0,0,[960,540],0)
 const waterSample=async()=>digest(await sharp(await get()).extract({left:230,top:392,width:515,height:120}).raw().toBuffer())
 const start=await waterSample()
 await take(35,0,0,[960,540],1.23)
 assert.notEqual(start,await waterSample())
 await take(35,0,0,[960,540],0)
 assert.equal(start,await waterSample())
 report.riverScrubAndReplay=true
 console.log('River playback passed')
 report.hallProbe=true
 await take(7)
 await $('#shot').selectOption('17')
 assert.equal(await $('#time').getAttribute('max'),'191')
 console.log('Opening walk')
 await $('#play').click()
 await p.waitForFunction(()=>Number(document.querySelector('#time').value)>=4,null,{timeout:15000})
 await $('#play').click()
 await input('#time',155)
 const frame=digest(await get())
 await take(17,0,155)
 assert.equal(digest(await get()),frame)
 await $('#shot').selectOption('6')
 assert.equal(await $('#time').getAttribute('max'),'47')
 assert.ok(await $('#play').isHidden())
 await p.keyboard.press('Escape')
 assert.ok(await $('#capture').isHidden())
 report.scrubAndPlay=true;console.log('Playback passed')
 await p.setViewportSize({width:960,height:540})
 await p.keyboard.press('9')
 await $('#motion').click()
 const sample=async()=>{await p.waitForTimeout(500);return digest(await get())}
 assert.notEqual(await sample(),await sample())
 await $('#motion').click()
 report.riverAnimation=true
 try{
  await fs.access('work/missing.html')
  await open('work/missing.html')
  assert.equal(await p.evaluate(()=>lab.current()),0)
  assert.ok(await $('.tools .gi').isDisabled())
  await take(7)
  assert.notEqual(digest(await get()),B)
  report.missingBake=true
 }catch(e){if(e.code!=='ENOENT')throw e}
 console.log('3D viewer checks passed')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await open()
 assert.equal(await $('#motion').getAttribute('aria-pressed'),'true')
 assert.notEqual(await sample(),await sample())
 await $('#motion').click()
 assert.equal(await $('#motion').getAttribute('aria-pressed'),'false')
 report.motionPreferences=true
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.setViewportSize({width:1440,height:900})
 await p.goto(pathToFileURL('Review.html').href+'#riverfront')
 const decode=()=>p.evaluate(()=>Promise.all([...document.images].filter(e=>!e.hidden).map(e=>e.decode())))

 const views=JSON.parse(await fs.readFile('reports/new.json','utf8'))
 const checkWidth=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 for(const width of [1440,390]){
  await p.setViewportSize({width,height:width===390?844:900})
  await decode()
  await checkWidth()
  for(const [i,v] of views.entries()){
   await $('.strip button').nth(i).click()
   const key=v.key
   await decode()
   assert.equal(await $('.action').getAttribute('href'),'Ogmore.html#'+key)
   assert.equal(await $('#flight').getAttribute('href'),'Ogmore.html?fly=1#'+key)
   for(const [mode,pct] of [[0,100],[1,32],[2,0]]){
    await $('nav button').nth(mode).click()
    if(mode===1)await input('#slider',32)
    assert.equal(await $('main').evaluate(e=>e.style.getPropertyValue('--split')),pct+'%')
    assert.equal(await $('#before').getAttribute('src'),'review/'+key+'-old.webp')
    assert.equal(await $('#after').getAttribute('src'),'review/'+key+'-new.webp')
    assert.equal(await $('#slider').isVisible(),mode===1)
   }
   await checkWidth()
  }
  await $('#prev').click()
  assert.equal(await $('#title').textContent(),views.at(-2).name)
  await $('#next').click()
  await p.keyboard.press('ArrowRight')
  assert.equal(await $('#title').textContent(),views[0].name)
  await $('nav button').nth(3).click()
  for(const lens of ['47','25','27','59','60','61'])for(const light of ['3','0','1','2']){
   await $('#where').selectOption(lens)
   await $('#sky').selectOption(light)
   assert.equal(await $('#flight').getAttribute('href'),'Ogmore.html?light='+light+'&fly=1#'+({47:'breeze',25:'turret',27:'hall',59:'defences',60:'shallows',61:'stair'})[lens])
   await decode()
   assert.equal(await $('#after').getAttribute('src'),'review/light-'+lens+'-'+light+'.webp')
   await checkWidth()
  }
  report.daylightViews=24
  await $('.strip button').nth(width===390?10:0).click()
  await decode()
  await sharp(await p.screenshot({fullPage:true})).resize(width===390?390:900).jpeg({quality:90}).toFile('work/review-'+width+'.jpg')
 }
 report.comparisons=views.length*6
 await $('.action').click()
 await p.waitForSelector('body[data-ready]')
 assert.equal(await $('#name').innerText(),'Ewenny breeze')
 await checkWidth()
 await $('#next').click()
 assert.equal(await $('#name').innerText(),'Hearth')
 await $('#prev').click()
 await p.screenshot({path:'work/phone-3d.jpg',quality:90})
 await $('#layers>summary').click()
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await $('#wash').uncheck()
 await $('#restore').click()
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await $('#studio').click()
 const shots=JSON.parse(await fs.readFile('tools/views.json'))
 for(let i=0;i<shots.length;i++){
  await $('#shot').selectOption(String(shots[i][0]))
  assert.equal(await $('#shot option:checked').textContent(),views[i].name)
 }
 await p.keyboard.press('Escape')
 assert.equal(await $('#name').innerText(),'Ewenny breeze')
 report.mobile=true
 report.orbitAndCapture=true
},{intelOnly:process.argv.includes('--intel')})
console.log(report)
await fs.writeFile('reports/controls.json',JSON.stringify(report,null,2))