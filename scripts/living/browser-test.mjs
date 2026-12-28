// Run after the build and preview.mjs. Exercise the real UI in a local
// browser with no external navigation, keyboard and emulated touch.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {serve} from '../community/server.mjs'
import {cast} from './cast.mjs'
import {duties} from './duties.mjs'
import {craft} from './craft.mjs'
import {errands} from './errands.mjs'
import {subjects} from './plates.mjs'
import {falconry} from './falconry.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {chromium}=require('playwright-core')
const args=process.argv.slice(2)
const phone=args.includes('--phone')
const galleryOnly=args.includes('--gallery')
const viewport=phone?{width:390,height:844}:{width:1280,height:800}
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist']})
let server
try{
  server=await serve(fileURLToPath(new URL('../../_build/pages/',import.meta.url)),0)
  const host='http://127.0.0.1:'+server.address().port
  const errors=[]
  const context=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce',serviceWorkers:'block'})
  context.setDefaultTimeout(60000)
  await context.route('**/*',route=>new URL(route.request().url()).origin===host?route.continue():route.abort())
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(/Shader Error|VALIDATE_STATUS false|distance costume/.test(m.text()))errors.push(m.text().slice(0,450))
  })
  page.on('response',r=>{if(r.status()>=400)errors.push(new URL(r.url()).pathname)})
  async function press(button){
    // A first render can set the era while the loading panel still owns
    // keyboard focus. Wait for the same hit target a visitor can use.
    if(phone)await button.tap()
    else{
      await button.click({trial:true})
      await button.focus()
      assert(await button.evaluate(el=>el===document.activeElement),'Button did not take focus')
      await page.keyboard.press('Enter')
    }
  }
  await page.goto(host+'/life/')
  await page.evaluate(()=>Promise.all([...document.images].map(image=>{
    image.loading='eager'
    return image.decode()
  })))
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  const cards=await page.locator('article').count()
  assert.equal(cards,Object.keys(cast).length)
  const links=await page.evaluate(()=>[...new Set([...document.querySelectorAll('article a')].map(a=>a.href))])
  for(const id of Object.keys(cast)){
    const urls=links.filter(l=>l.includes('/castles/'+id+'/')).map(l=>new URL(l))
    assert.equal(urls.length,cast[id].length-4+3+2*Number(errands[id].some(([role])=>role==='rider')))
    assert.deepEqual(urls.map(u=>u.hash).sort(),subjects(id).map(s=>'#'+s.key).sort())
    assert.equal((await fetch(urls[0],{method:'HEAD'})).status,200)
  }
  await page.locator('#find').fill('carreg-cen')
  assert.equal(await page.locator('article:visible').count(),1)
  assert(await page.locator('#carreg-cennen').isVisible())
  await page.locator('#find').fill('no such castle')
  assert.equal(await page.locator('article:visible').count(),0)
  for(const button of await page.locator('form button').all()){
    await press(button)
    assert.equal(await button.getAttribute('aria-pressed'),'true')
    assert(await page.locator('article:visible').count()>0)
    const tags=(await button.getAttribute('data-match')).split(' ').filter(Boolean)
    if(!tags.length)continue
    const visible=await page.evaluate(()=>[...document.querySelectorAll('article:not([hidden])')].map(a=>{
      const title=a.querySelector('h2 a'),photo=a.querySelector('.photo'),img=photo.firstElementChild
      const link=[...a.querySelectorAll('nav a.match')].find(item=>item.hash===title.hash)
      return {id:a.id,hash:title.hash,photo:photo.hash,kind:link?.dataset.kind,
        still:link?.dataset.still,src:img.src,story:a.querySelector('p').textContent}
    }))
    const ids=Object.keys(cast).filter(id=>subjects(id).some(s=>tags.includes(s.kind)))
    assert.deepEqual(visible.map(a=>a.id).sort(),ids.sort())
    for(const {id,hash,photo,kind,still,src,story} of visible){
      assert(tags.includes(kind),id+' activity heading must lead to a matching view')
      assert(story&&!story.includes('undefined'))
      if(still){
        assert.equal(photo,hash)
        assert(src.endsWith('/'+still))
      }
    }
    await page.evaluate(()=>Promise.all([...document.querySelectorAll('article:not([hidden]) img')].map(img=>img.decode())))
  }
  // Returning from the last activity restores the original camera and title.
  await press(page.locator('button[data-match=""]'))
  const restored=await page.evaluate(()=>[...new Set([...document.querySelectorAll('article a')].map(a=>a.href))])
  assert.deepEqual(restored,links)
  await page.locator('#lite').check()
  await page.locator('#off').check()
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('img[data-before]')].map(async img=>{
    await img.decode()
    if(!img.src.endsWith('-before.webp')||img.naturalWidth!==850)throw Error('Missing matched view')
  })))
  const toggled=await page.evaluate(()=>[...document.querySelectorAll('article a')].map(a=>a.href))
  assert(toggled.every(l=>l.includes('life=off')&&l.includes('lite=1')&&l.includes('residents=lite')))
  console.log(cards,'castles,',links.length,'camera links, pictures, filters and comparison links passed')
  async function check(era,life){
    await page.waitForFunction(([era,life])=>document.body.dataset.era===era&&document.body.dataset.dailyLife===life,[era,life])
  }
  const ids=args.filter(a=>!a.startsWith('--'))
  if(!galleryOnly)for(const id of ids.length?ids:['denbigh','coity','newcastle','ogmore']){
    const find=links=>links.find(url=>url.includes('/castles/'+id+'/')&&url.endsWith('#daily-portrait'))
    const url=new URL(find(links))
    await page.goto(url.origin+url.pathname+'?tour=1'+(phone?'&lite=1&residents=lite':''))
    await check('ruin','off')
    await page.locator('#loading').waitFor({state:'hidden'})
    await press(page.locator(id==='coity'||id==='ogmore'?'#later':'#step'))
    await check('castle','castle')
    await press(page.locator('#tour-era [data-era=ruin]'))
    await check('ruin','off')
    await press(page.locator('#tour-era [data-era=castle]'))
    await check('castle','castle')
    await page.goto(find(toggled))
    await check('castle','off')
    await page.goto(url.href)
    await check('castle','castle')
    assert.equal(new URL(page.url()).hash,'#daily-portrait')
    const craftURL=links.find(link=>link.includes('/castles/'+id+'/')&&link.endsWith('#daily-craft'))
    await page.goto(craftURL)
    await check('castle','castle')
    await page.locator('#loading').waitFor({state:'hidden'})
    await page.waitForFunction(([id,title])=>{
      if(id==='ogmore')return document.querySelector('#viewpoint option:checked')?.textContent.includes(title)
      if(id==='coity')return document.querySelector('#view')?.value==='daily-craft'
      if(id==='newcastle')return document.querySelector('[aria-pressed=true][data-view]')?.dataset.view==='daily-craft'
      return document.body.dataset.view==='daily-craft'
    },[id,craft[id][3]])
    assert.equal(new URL(page.url()).hash,'#daily-craft')
    if(id==='ogmore'){
      await press(page.locator('#prev'))
      assert.equal(new URL(page.url()).hash,'#daily-portrait')
      await press(page.locator('#next'))
      assert.equal(new URL(page.url()).hash,'#daily-craft')
    }
    const errand=links.find(link=>link.includes('/castles/'+id+'/')&&link.endsWith('#daily-errand'))
    await page.goto(errand)
    await check('castle','castle')
    await page.locator('#loading').waitFor({state:'hidden'})
    const current=id==='ogmore'?'#viewpoint option:checked':id==='coity'?'#view option:checked':
      id==='newcastle'?'[aria-pressed=true][data-view]':'#stops option:checked'
    assert((await page.locator(current).textContent()).includes(duties[id][1]))
    assert.equal(new URL(page.url()).hash,'#daily-errand')
    if(errands[id].some(([role])=>role==='rider')){
      await page.locator('#loading').waitFor({state:'hidden'})
      const stops=page.locator(id==='coity'?'#view':'#stops')
      for(const key of ['daily-errand','daily-ride','daily-saddle','daily-life','daily-portrait']){
        await stops.selectOption(key)
        await page.waitForFunction(key=>location.hash==='#'+key,key)
        await check('castle','castle')
        assert.equal(await stops.inputValue(),key)
        if(phone&&id!=='coity'&&['daily-errand','daily-saddle'].includes(key)){
          const panel=page.locator('#sheet')
          assert((await panel.boundingBox()).y>viewport.height*.75)
          await press(page.locator('#expand'))
          assert(await page.locator('#caption p').isVisible())
          await press(page.locator('#expand'))
          assert(!(await page.locator('#caption p').isVisible()))
        }
      }
      console.log(id,'rider, saddle and return to the household passed')
    }
    if(id==='newcastle'){
      const motion=page.locator('#motion')
      await page.locator('#loading').waitFor({state:'hidden'})
      assert.equal(await motion.getAttribute('aria-pressed'),'false')
      await press(motion)
      assert.equal(await motion.getAttribute('aria-pressed'),'true')
      await press(page.locator('#fly'))
      await page.locator('#pad').waitFor({state:'visible'})
      assert(await motion.isVisible())
      assert.equal(await motion.getAttribute('aria-pressed'),'true')
      await press(motion)
      assert.equal(await motion.getAttribute('aria-pressed'),'false')
      await page.keyboard.press('Escape')
      await page.locator('#pad').waitFor({state:'hidden'})
      const empty=new URL(errand)
      empty.searchParams.set('life','off')
      await page.goto(empty.href)
      await check('castle','off')
      await page.locator('#loading').waitFor({state:'hidden'})
      assert(await motion.isVisible(),'The comparison view needs the same clock')
      assert.equal(await motion.getAttribute('aria-pressed'),'false')
    }
    if(falconry[id]){
      const {key}=subjects(id).find(s=>s.kind==='falcon')
      const visit=links.find(link=>link.includes('/castles/'+id+'/')&&link.endsWith('#'+key))
      await page.goto(visit)
      await check('castle','castle')
      await page.locator('#loading').waitFor({state:'hidden'})
      assert((await page.locator(current).textContent()).includes(falconry[id][0]))
      assert.equal(new URL(page.url()).hash,'#'+key)
      console.log(id,'falconer gallery link passed')
    }
    console.log(id,'restoration, reversal, baseline, portrait, working close-up and delivery passed')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server?.close()
}
