// After npm run build, run with and without --phone. Add --capture for
// matched views in _build/sound-review/ or --all for every Welsh site.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {serve} from '../community/server.mjs'
import {cast} from './cast.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const phone=process.argv.includes('--phone')
const viewport=phone?{width:390,height:844}:{width:1280,height:800}
const build=path=>fileURLToPath(new URL('../../_build/'+path,import.meta.url))
const tours=[
  ['llanblethian','Explore','daily-life'],
  ['newcastle','Newcastle','tour-ward'],
  ['coity','Coity','tour-west'],
  ['ogmore','Ogmore','tour-ward']
]
if(process.argv.includes('--all')){
  for(const id in cast)if(!tours.some(t=>t[0]===id))tours.push([id,'Explore','daily-life'])
}

// Observe the real audio graph. A moving playback clock by itself can
// conceal a suspended context, a disconnected source or a silent mix.
function observeMix(){
  const links=new WeakMap()
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start
  let score,court,blows=0,calls=0
  AudioNode.prototype.connect=function(target,...args){
    const result=connect.call(this,target,...args)
    links.set(this,target)
    if(this.mediaElement?.id==='castle-score')score=this
    return result
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    start.apply(this,args)
    if(this.loop){
      court=this
      this.addEventListener('ended',()=>{if(court===this)court=null})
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
  window.mix=()=>({music:level(score),ambience:level(court),blows,calls})
}

async function check(page,host,id,viewer,stop){
  const smith=cast[id].slice(4).some(([kind])=>kind.startsWith('smith:'))
  const files=new Set(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
  page.on('request',r=>{
    const {pathname}=new URL(r.url())
    if(pathname.startsWith('/assets/audio/'))files.add(pathname)
  })
  await page.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort())
  await page.addInitScript(observeMix)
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
  if(id==='llanblethian'){
    assert.equal(await get('body').getAttribute('data-view'),stop)
    if(await get('#motion').getAttribute('aria-pressed')!=='true')await press('#motion')
    assert.equal(await get('#motion').getAttribute('aria-pressed'),'true')
  }
  assert(await get('button#sound-toggle[type="button"][aria-label="Background sound"]').isVisible(),id+' sound button')
  await settings()
  assert.equal(await get('#castle-sound a').getAttribute('href'),'../../../credits.html#castle-audio')
  assert.equal(await get('#castle-sound a').innerText(),'Music by RandomMind · Sound credits')
  await states(false,false)
  assert.deepEqual([...files],[],id+' requested audio before opt-in')
  await toggle('music')
  await states(true,false)
  await page.waitForFunction(()=>{
    const score=document.querySelector('#castle-score')
    return score&&!score.paused&&score.currentTime>.15&&window.mix().music>0
  })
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
  if(id==='ogmore'){
    const volume=await page.evaluate(()=>window.mix().music)
    await press('#listen')
    await page.waitForFunction(v=>{
      const voice=document.querySelector('#narration')
      return !voice.paused&&voice.currentTime>.2&&window.mix().music<v*.8
    },volume)
    await press('#listen')
    await page.waitForFunction(v=>document.querySelector('#narration').paused&&window.mix().music>v*.9,volume)
  }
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
  await get('#music-credit').waitFor({state:'visible'})
  assert.equal(await get('#music-credit').innerText(),'Music by RandomMind')
  await states(true,true)
  await audible()
  await sound()
  await states(false,false)
  await page.waitForFunction(()=>window.mix().ambience<.0001&&document.querySelector('#castle-score').paused)
  assert.equal(await get('#castle-score').evaluate(s=>s.error?.message??''),'')
  assert(files.has('/assets/audio/court.mp3'))
  assert(files.has('/assets/audio/horse.mp3'))
  assert.equal(files.has('/assets/audio/anvil.mp3'),smith,id+' smith audio')
  assert.deepEqual(errors,[])
  console.log(id,phone?'touch lite':'keyboard','opt-in, playback, volume, era, toolbar and credits passed',files.size,'audio files')
}

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist']})
let server
try{
  server=await serve(build('pages/'),0)
  const host='http://127.0.0.1:'+server.address().port
  const ids=process.argv.slice(2).filter(a=>!a.startsWith('--'))
  for(const id of ids)assert(tours.some(tour=>tour[0]===id),'Unknown tour '+id)
  for(const tour of tours){
    if(ids.length&&!ids.includes(tour[0]))continue
    const page=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce',serviceWorkers:'block'})
    page.setDefaultTimeout(60000)
    console.log('Checking',tour[0],viewport)
    await check(page,host,...tour)
    await page.close()
  }
}finally{
  await browser.close()
  server?.close()
}
