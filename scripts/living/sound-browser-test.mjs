// After npm run build, use --defaults to check all guided entrances.
// Without it, test mixing in four household tours or --all for all 28.
// Add --phone for touch emulation and blocked autoplay.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {serve} from '../community/server.mjs'
import {legacy,records} from '../community/content.mjs'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const phone=process.argv.includes('--phone')
const defaults=process.argv.includes('--defaults')
const viewport=phone?{width:390,height:844}:{width:1280,height:800}
const build=path=>fileURLToPath(new URL('../../_build/'+path,import.meta.url))
const tours=[
  ['llanblethian','Explore','daily-life'],
  ['newcastle','Newcastle','tour-ward'],
  ['coity','Coity','tour-west'],
  ['ogmore','Ogmore','tour-ward']
]
if(defaults){
  tours.length=0
  for(const {id,destination} of legacy)tours.push([id,destination])
  for(const {entry} of records())if(entry.guide&&entry.preview)tours.push([entry.id,entry.preview])
}else if(process.argv.includes('--all')){
  for(const id in cast)if(!tours.some(t=>t[0]===id))tours.push([id,'Explore','daily-life'])
}

// Observe the real audio graph. A moving playback clock by itself can
// conceal a suspended context, a disconnected source or a silent mix.
function observeMix(){
  const links=new WeakMap()
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  let score,pauses=0,blows=0,calls=0
  const loops=new Set()
  AudioNode.prototype.connect=function(target,...args){
    const result=connect.call(this,target,...args)
    links.set(this,target)
    if(this.mediaElement?.id==='castle-score'){
      score=this
      this.mediaElement.addEventListener('pause',()=>pauses++)
    }
    return result
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    start.apply(this,args)
    if(this.loop){
      loops.add(this)
      this.addEventListener('ended',()=>loops.delete(this))
    }else if(this.buffer){
      if(this.buffer.duration<1.5)blows++
      else calls++
    }
  }
  function level(source){
    if(source?.context.state!=='running')return 0
    let value=1
    for(let node=source;node;node=links.get(node)){
      if(node===source.context.destination)return value
      if(node instanceof GainNode)value*=node.gain.value
    }
    return 0
  }
  window.mix=()=>{
    // The mixing test starts the courtyard before taking Ogmore's river walk.
    const [court,river]=loops
    return {music:level(score),ambience:level(court),river:level(river),pauses,blows,calls}
  }
}

// Some headless browsers allow audio even under a restrictive autoplay
// policy. Reject early play calls until an actual input reaches the page.
function blockAutoplay(){
  let activated=false
  for(const type of ['pointerup','click','keydown']){
    window.addEventListener(type,event=>{if(event.isTrusted)activated=true},true)
  }
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(){
    if(this.id==='castle-score'&&!activated){
      window.blocked=true
      return Promise.reject(new DOMException('Waiting for input','NotAllowedError'))
    }
    return play.call(this)
  }
}

async function check(page,host,id,viewer,stop){
  const files=new Set(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
  page.on('request',r=>{
    const {pathname}=new URL(r.url())
    if(pathname.startsWith('/assets/audio/'))files.add(pathname)
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort())
  await page.addInitScript(observeMix)
  if(phone)await page.addInitScript(blockAutoplay)
  const get=selector=>page.locator(selector)
  const press=async(selector,key='Enter')=>{
    const el=get(selector)
    if(phone)return el.tap()
    await el.click({trial:true})
    await el.focus()
    assert(await el.evaluate(item=>document.activeElement===item),selector+' did not take focus')
    await page.keyboard.press(key)
  }
  const settings=()=>press('summary[aria-label="Settings"],summary[aria-label="Scene settings"]')
  const toggle=layer=>press('#castle-'+layer,'Space')
  const sound=()=>press('#sound-toggle')
  const playing=()=>page.waitForFunction(()=>{
    const score=document.querySelector('#castle-score')
    return score&&!score.paused&&score.currentTime>.15&&window.mix().music>0
  })
  async function checkNarration(layers){
    // Let the volume and distance fades settle before measuring the mix.
    const clock=()=>get('#castle-score').evaluate(score=>score.currentTime)
    await page.waitForFunction(t=>document.querySelector('#castle-score').currentTime>t+1,await clock())
    const before=await page.evaluate(()=>window.mix())
    for(const layer of layers)assert(before[layer]>0,id+' missing '+layer)
    await press('#listen')
    await page.waitForFunction(()=>document.querySelector('#narration').currentTime>.2)
    const start=await clock()
    await page.waitForFunction(t=>{
      const voice=document.querySelector('#narration'),score=document.querySelector('#castle-score')
      return !voice.paused&&voice.currentTime>.6&&!score.paused&&score.currentTime>t+.4
    },start)
    const during=await page.evaluate(()=>window.mix())
    for(const layer of layers){
      const ratio=during[layer]/before[layer]
      assert(Math.abs(ratio-.55)<.04,id+' '+layer+' during narration: '+ratio)
    }
    await press('#listen')
    await page.waitForFunction(({before,layers})=>{
      const after=window.mix()
      return document.querySelector('#narration').paused&&!document.querySelector('#castle-score').paused&&
        layers.every(layer=>Math.abs(after[layer]/before[layer]-1)<.05)
    },{before,layers})
  }
  async function checkWalk(){
    const music=Number(await get('#music-volume').inputValue())/100
    await page.emulateMedia({reducedMotion:'no-preference'})
    await press('#listen')
    await page.waitForFunction(v=>!document.querySelector('#narration').paused&&window.mix().music<v*.58,music)
    const pauses=await page.evaluate(()=>window.mix().pauses)
    await press('#later')
    await page.waitForFunction(()=>window.mix().river>.2)
    const start=await get('#castle-score').evaluate(score=>score.currentTime)
    await page.waitForFunction(t=>document.querySelector('#castle-score').currentTime>t+.8,start)
    const during=await page.evaluate(()=>window.mix())
    assert(during.music>.95*music&&during.ambience>0,'Music and courtyard during the walk')
    assert(during.river>.2&&during.river<=.251&&during.river<during.music,'River below the music')
    await page.waitForFunction(v=>document.body.dataset.stop==='hall'&&
      !document.querySelector('#narration').paused&&window.mix().river===0&&
      Math.abs(window.mix().music/v-.55)<.04,music)
    assert.equal(await page.evaluate(()=>window.mix().pauses),pauses,'Score paused on the walk')
    await press('#listen')
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  if(defaults){
    const url=new URL(viewer,host)
    if(phone)url.searchParams.set('lite','1')
    await page.goto(url.href)
    await get('#sound-toggle[aria-pressed=true]').waitFor()
    assert(await get('#castle-music').isChecked(),id)
    if(await get('#castle-ambience').count())assert(!await get('#castle-ambience').isChecked())
    const fullTour=await get('body[data-tour]').count()>0
    if(id==='coity')assert(await get('#wind').isChecked())
    else if(cast[id]||fullTour)assert.equal(await get('#motion').getAttribute('aria-pressed'),'true',id)
    // Desktop permits autoplay. Touch needs a gesture anywhere in the tour.
    if(phone){
      assert(await page.evaluate(()=>window.blocked&&document.querySelector('#castle-score').paused))
      await page.touchscreen.tap(viewport.width/2,viewport.height*.32)
    }
    await playing()
    assert.deepEqual([...files],['/assets/audio/folk.mp3'],id)
    if(cast[id]||fullTour)await checkNarration(['music'])
    await sound()
    assert.equal(await get('#sound-toggle').getAttribute('aria-pressed'),'false')
    assert(await get('#castle-score').evaluate(score=>score.paused))
    if(fullTour){
      // Lighter graphics can omit the animated scenery. The first camera
      // journey should still move, and skipping it must preserve mute.
      await press('#next')
      await page.waitForFunction(()=>document.querySelector('#distance').value>0)
      await press('#skipWalk')
      await get('body.active:not(.travelling):not([data-stop=entrance])').waitFor()
      assert.equal(await get('#sound-toggle').getAttribute('aria-pressed'),'false')
      assert(await get('#castle-score').evaluate(score=>score.paused))
    }else if(!cast[id]){
      // These models animate the transition between stops. Observe it in
      // the click handler so the short fade cannot finish before the check.
      await get('#next').evaluate(next=>next.addEventListener('click',()=>{
        window.animated=document.querySelector('canvas').getAnimations().length>0
      }))
      await press('#next')
      assert(await page.evaluate(()=>window.animated),id+' stop transition')
      assert.equal(await get('#jump').inputValue(),'1')
      assert(await get('#castle-score').evaluate(score=>score.paused))
    }
    assert.deepEqual(errors,[])
    console.log(id,'guided defaults, playback and mute passed')
    return
  }
  const smith=cast[id].slice(4).some(([kind])=>kind.startsWith('smith:'))
  const states=async(music,ambience)=>{
    assert.equal(await get('#sound-toggle').getAttribute('aria-pressed'),String(music||ambience),id+' sound')
    for(const [layer,on] of Object.entries({music,ambience})){
      assert.equal(await get('#castle-'+layer).isChecked(),on,id+' '+layer)
      const slider=get('#'+layer+'-volume')
      assert.equal(await slider.getAttribute('type'),'range')
      assert.equal(await slider.isEnabled(),on,id+' '+layer+' volume')
    }
  }
  async function adjust(layer){
    const selector='#'+layer+'-volume',slider=get(selector)
    const before=await slider.inputValue()
    const lower=await slider.evaluate(s=>s.valueAsNumber>(Number(s.min)+Number(s.max))/2)
    if(phone){
      await slider.scrollIntoViewIfNeeded()
      const {width,height}=await slider.boundingBox()
      await slider.tap({position:{x:width*(lower ? .32 : .68),y:height/2}})
    }else await press(selector,lower?'PageDown':'PageUp')
    assert.notEqual(await slider.inputValue(),before,id+' '+layer+' volume did not change')
  }
  const restored=()=>page.waitForFunction(()=>document.body.dataset.dailyLife==='castle')
  const audible=()=>page.waitForFunction(()=>window.mix().ambience>0&&window.mix().music>0&&
    !document.querySelector('#castle-score').paused)
  const quiet=()=>page.waitForFunction(()=>document.body.dataset.dailyLife==='off'&&window.mix().ambience<.0001)
  await page.goto(host+'/castles/'+id+'/threejs/'+viewer+'.html?tour=1'+(phone?'&lite=1&residents=lite':'')+'#'+stop)
  await restored()
  await get('#loading').waitFor({state:'hidden'})
  await states(true,false)
  if(id==='coity')assert(!await get('#wind').isChecked())
  else assert.equal(await get('#motion').getAttribute('aria-pressed'),'false',id+' reduced motion')
  if(id==='llanblethian'){
    assert.equal(await get('body').getAttribute('data-view'),stop)
    if(await get('#motion').getAttribute('aria-pressed')!=='true')await press('#motion')
    assert.equal(await get('#motion').getAttribute('aria-pressed'),'true')
  }
  assert(await get('button#sound-toggle[type="button"][aria-label="Background sound"]').isVisible(),id+' sound button')
  await settings()
  assert.equal(await get('#castle-sound [role=status]').isVisible(),true)
  assert.equal(await get('#castle-sound a[href*="castle-audio"]').count(),0)
  await states(true,false)
  await playing()
  const track=await get('#castle-score').evaluate(s=>new URL(s.currentSrc).pathname)
  assert.equal(track,'/assets/audio/folk.mp3')
  assert.deepEqual([...files],[track],id+' should stream only the score')
  await adjust('music')
  await toggle('ambience')
  await states(true,true)
  await adjust('ambience')
  await audible()
  if(id==='llanblethian'){
    await page.waitForFunction(()=>window.mix().blows>=3&&window.mix().calls===1)
    if(process.argv.includes('--capture')){
      const path=build('sound-review/llanblethian-'+viewport.width+'x'+viewport.height+'.png')
      await page.screenshot({path})
    }
    await press('#people','Space')
    await quiet()
    await press('#people','Space')
    await restored()
    await audible()
  }
  await settings()
  // The shared daily-life views use an optional device voice, not a recording.
  if(stop!=='daily-life')await checkNarration(['music','ambience'])
  if(id==='ogmore')await checkWalk()
  await press('#tour-era [data-era=ruin]')
  await quiet()
  await press('#tour-era [data-era=castle]')
  await restored()
  await audible()
  await settings()
  await toggle('music')
  await states(false,true)
  await page.waitForFunction(()=>window.mix().ambience>0&&
    (document.querySelector('#castle-score').paused||window.mix().music<.0001))
  const level=await get('#ambience-volume').inputValue()
  await settings()
  await sound()
  await states(false,false)
  await sound()
  await states(false,true)
  assert.equal(await get('#ambience-volume').inputValue(),level)
  await page.waitForFunction(()=>window.mix().ambience>0&&document.querySelector('#castle-score').paused)
  await settings()
  await toggle('ambience')
  await states(false,false)
  await page.waitForFunction(()=>window.mix().ambience<.0001)
  // Clearing both layers in Settings resets the toolbar to the full mix.
  await settings()
  await sound()
  await states(true,true)
  await audible()
  assert.equal(await get('#music-credit').count(),0,id+' playback should leave the scene clear')
  await sound()
  await states(false,false)
  await page.waitForFunction(()=>window.mix().ambience<.0001&&document.querySelector('#castle-score').paused)
  assert.equal(await get('#castle-score').evaluate(s=>s.error?.message??''),'')
  assert(files.has('/assets/audio/court.mp3'))
  assert(files.has('/assets/audio/horse.mp3'))
  assert.equal(files.has('/assets/audio/anvil.mp3'),smith,id+' smith audio')
  assert.deepEqual(errors,[])
  console.log(id,phone?'touch lite':'keyboard','playback, volume, era and toolbar passed',files.size,'audio files')
}

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
    '--autoplay-policy='+(defaults&&!phone?'no-user-gesture-required':'document-user-activation-required')]})
let server
try{
  server=await serve(build('pages/'),0)
  const host='http://127.0.0.1:'+server.address().port
  const ids=process.argv.slice(2).filter(a=>!a.startsWith('--'))
  for(const id of ids)assert(tours.some(tour=>tour[0]===id),'Unknown tour '+id)
  for(const tour of tours){
    if(ids.length&&!ids.includes(tour[0]))continue
    const page=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,reducedMotion:defaults?'no-preference':'reduce',serviceWorkers:'block'})
    page.setDefaultTimeout(60000)
    console.log('Checking',tour[0],viewport)
    await check(page,host,...tour)
    await page.close()
  }
}finally{
  await browser.close()
  server?.close()
}
