// Run after npm run build. Opening a new URL can expand a matching element
// in Settings before any in-tour stop change. Test the initial document.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {legacy,root} from '../community/content.mjs'
import {serve} from '../community/server.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const server=await serve(join(root,'_build/pages'),0)
const baseURL='http://127.0.0.1:'+server.address().port
let browser
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio']})
  const checked=[]
  for(const {id,preview,destination} of legacy){
    if(!preview?.endsWith('/Explore.html'))continue
    const {views,gates,paths}=(await import('../../castles/'+id+'/scene.mjs')).default
    if(!views.some(([name])=>name==='gate'))continue
    const movable=!!gates.length||paths.some(p=>p[8])
    for(const phone of [true,false]){
      const viewport=phone?{width:412,height:763}:{width:1280,height:800}
      const page=await browser.newPage({baseURL,viewport,isMobile:phone,hasTouch:phone,
        deviceScaleFactor:phone?1.5:1,reducedMotion:'reduce',serviceWorkers:'block'})
      try{
        const errors=[]
        page.on('pageerror',error=>errors.push(error.message))
        await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort())
        const url=new URL(destination,baseURL)
        assert.equal(url.origin,baseURL)
        url.hash='gate'
        await page.goto(url.href,{waitUntil:'domcontentloaded'})
        await page.waitForFunction(()=>document.querySelector('#tour-era [aria-pressed=true]')?.offsetWidth&&
          !document.querySelector('#loading')?.offsetWidth&&document.querySelector('#stops')?.value==='gate',
          null,{timeout:90000})
        await page.evaluate(()=>document.fonts.ready.then(()=>true))
        const settings=page.locator('summary[aria-label="Settings"]'),gate=page.locator('#gate-action')
        const closed=async()=>{
          assert.equal(new URL(page.url()).hash,'#gate')
          assert.equal(await page.locator('#stops').inputValue(),'gate')
          assert.equal(await page.locator('details[open]').count(),0)
        }
        await closed()
        if(phone)await settings.tap()
        else await settings.press('Enter')
        assert(await page.locator('details[open]').count())
        assert.equal(await gate.isVisible(),movable)
        if(movable){
          const initial=await gate.textContent()
          if(phone)await gate.tap()
          else await gate.press('Enter')
          await closed()
          assert.notEqual(await gate.textContent(),initial)
          await page.keyboard.press('b')
          assert.equal(await gate.textContent(),initial)
        }else await settings.press('Enter')
        await closed()
        assert.deepEqual(errors,[])
        console.log(id,viewport.width,'gate selected, Settings closed,',movable?'action and B restored':'no movable gate')
        checked.push(id)
      } finally {await page.close()}
    }
  }
  assert(checked.length>0)
  console.log(checked.length,'fresh gate bookmarks passed')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
