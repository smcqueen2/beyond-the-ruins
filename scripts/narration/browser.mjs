// After npm run build. Exercise the real catalogue links with no device
// speech. Optional arguments are --mobile and a space-separated set of ids.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {root,legacy,records} from '../community/content.mjs'
import {serve} from '../community/server.mjs'
import {recordings} from '../narration.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const mobile=process.argv.includes('--mobile')
const ids=process.argv.slice(2).filter(s=>s!=='--mobile')
const entries=[...legacy,...records().map(r=>r.entry)]
  .filter(r=>recordings[r.id] && (!ids.length || ids.includes(r.id)))
assert.equal(entries.length,ids.length || Object.keys(recordings).length)
const server=await serve(join(root,'_build/pages'),0)
const baseURL='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',
    args:['--mute-audio','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  for (const {id,destination} of entries) {
    const page=await browser.newPage({baseURL,isMobile:mobile,hasTouch:mobile,
      viewport:mobile ? {width:390,height:844} : {width:1280,height:800},
      reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'})
    try {
      const errors=[],requests=[]
      page.on('pageerror',error=>errors.push(error.message))
      page.on('request',req=>{
        const path=new URL(req.url()).pathname
        if (/\/assets\/narration\/|\/scene\/guide-.*\.mp3$/.test(path)) requests.push(path)
      })
      await page.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{value:undefined}))
      await page.goto('/'+destination,{waitUntil:'domcontentloaded'})
      const listen=page.locator('#listen'),audio=page.locator('#narration')
      await listen.waitFor({timeout:60000})
      await page.locator('#loading').waitFor({state:'hidden',timeout:60000})
      assert.deepEqual(requests,[],id+' narration loaded before opt-in')
      const toggle=()=>mobile?listen.tap():listen.press('Enter')
      await toggle()
      await page.waitForFunction(()=>{
        const voice=document.querySelector('#narration')
        return voice && !voice.paused && voice.currentTime>.1 && voice.duration>1
      },null,{timeout:15000})
      const path=await audio.evaluate(a=>new URL(a.currentSrc).pathname)
      assert(requests.includes(path),id+' missing track request')
      if (id==='ogmore') assert.match(path,/\/guide-ruins-[a-f0-9]+\.mp3$/)
      else {
        const key=destination.startsWith('sites/')||id==='coity'?'entrance':'ruins'
        assert.equal(path,'/assets/narration/'+id+'/'+key+'.mp3')
      }
      await toggle()
      await page.waitForFunction(()=>document.querySelector('#narration').paused)
      assert.deepEqual(errors,[])
      console.log(id,mobile?'touch':'keyboard',path)
    } catch (error) {
      console.error('Failed at',id,page.url(),await page.locator('#narration').getAttribute('src',{timeout:1000}).catch(()=>null))
      throw error
    } finally { await page.close() }
  }
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
