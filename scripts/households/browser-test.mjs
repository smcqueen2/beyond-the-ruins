// Run after npm run build. Optional site ids limit a review to those tours.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../community/server.mjs'
import {legacy, records} from '../community/content.mjs'
import {routes} from '../heritage/tour/routes.mjs'
import {householdFor} from './build.mjs'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json', import.meta.url))
const {chromium} = require('playwright-core')
const args = process.argv.slice(2)
const ids = args.filter(id=>!id.startsWith('--'))
const before = args.includes('--before')
const landscape = args.includes('--landscape')
const phone = landscape || args.includes('--phone')
const viewport = landscape ? {width:844,height:390} : phone ? {width:390,height:844} : {width:1366,height:850}
const size = landscape ? 'landscape' : phone ? 'phone' : 'desktop'
const folder = '_build/household-review/'
mkdirSync(folder,{recursive:true})
const tours = [...legacy.map(({id,destination})=>[id,destination]),
  ...records().filter(({entry})=>entry.guide && entry.preview).map(({entry,chapters})=>[entry.id,entry.preview,chapters])]
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true,
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--mute-audio']})
const server = await serve(fileURLToPath(new URL('../../_build/pages/',import.meta.url)),0)
const host = 'http://127.0.0.1:' + server.address().port

async function check(id,path,chapters) {
  const page = await browser.newPage({viewport,hasTouch:phone,isMobile:phone,
    reducedMotion:args.includes('--motion')?'no-preference':'reduce',serviceWorkers:'block'})
  page.setDefaultTimeout(65000)
  const get = selector=>page.locator(selector)
  const errors = []
  page.on('pageerror',error=>errors.push(error.message))
  page.on('response',r=>{ if(r.status()>=400) errors.push(r.status()+' '+new URL(r.url()).pathname) })
  const press = async selector=>{
    if (phone) return get(selector).tap()
    await get(selector).click({trial:true})
    await get(selector).focus()
    await page.keyboard.press('Enter')
  }
  const capture = async tag=>{
    if (before || args.includes('--capture'))
      await page.screenshot({path:folder+id+'-'+size+'-'+tag+'.jpg',quality:87})
  }
  const url = new URL(path,host)
  if (phone) url.searchParams.set('lite','1')
  const route = routes[id]
  const next = route ? '#next' : ['ogmore','coity'].includes(id) ? '#later' : '#step'
  const era = choice=>'#tour-era [data-era='+choice+']'
  const button = get('#household-card')
  const panel = get('#household-detail')
  try {
    await page.goto(url.href)
    await get(era('ruin')+'[aria-pressed=true]').waitFor()
    assert(await button.isHidden(),id+' introduction')
    await press(next)
    await get(era('castle')+'[aria-pressed=true]').waitFor()
    if (route) assert.equal(new URL(page.url()).hash,'#'+chapters[0].key,id+' first stop')
    if (!before) {
      await button.waitFor()
      await button.evaluate(el=>Promise.all([...el.querySelectorAll('img')].map(i=>i.decode())))
      const box = await button.boundingBox()
      assert(box.y>=0 && box.y+box.height<=viewport.height && box.x>=0 && box.x+box.width<=viewport.width,id+' clipping')
    }
    await capture(before?'before':'after')
    if (before) return
    await press('#household-card')
    await panel.waitFor()
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    const entry = householdFor(id)
    const art = entry.portraitSource ? [entry.portrait,entry.shield] : [entry.shield]
    for (const container of [button,panel]) {
      const images = await container.locator('.insignia img').evaluateAll(list=>list.map(img=>img.src))
      assert.deepEqual(images,art,id+' household artwork')
    }
    assert.equal(await button.locator('small').textContent(),entry.portraitSource ? 'AI impression & arms' : 'Coat of arms')
    assert.equal(await panel.locator('.biography').textContent(),entry.story)
    assert.equal(await panel.locator('.arms p').textContent(),entry.provenance)
    assert.equal(await panel.locator('.blazon').textContent(),entry.blazon)
    const imageLink = panel.locator('.credit a')
    assert.equal(await imageLink.count(),entry.portraitSource ? 1 : 0,id+' portrait reference')
    if (entry.portraitNote) assert((await panel.locator('.credit').textContent()).includes(entry.portraitNote))
    if (entry.portraitSource) {
      assert.equal(await panel.locator('.credit h3').textContent(),'AI impression from a historical image')
      assert.deepEqual(await imageLink.evaluate(a=>[a.href,a.target,a.rel]),
        [new URL(entry.portraitSource[1]).href,'_blank','noopener noreferrer'],id+' image page')
    } else {
      assert.equal(await panel.locator('.credit h3').count(),0,id+' no portrait credit')
    }
    await capture('detail')
    if (entry.portraitSource && args.includes('--capture')) {
      await panel.evaluate(el=>{ el.scrollTop=el.scrollHeight })
      await capture('source')
    }
    await press('#household-detail summary')
    await panel.locator('details[open]').waitFor()
    const links = await panel.locator('details a').evaluateAll(anchors=>anchors.map(a=>({
      href:a.href, text:a.textContent, target:a.target, rel:a.rel
    })))
    assert.deepEqual(links.slice(0,-1),entry.sources.map(([label,href])=>({
      href:new URL(href).href, text:label+' ↗', target:'_blank', rel:'noopener noreferrer'
    })),id+' evidence links')
    assert.equal(links.at(-1).href,'https://github.com/smcqueen2/beyond-the-ruins/tree/main/scripts/households')
    const position = page.url()
    await page.keyboard.press('ArrowRight')
    assert.equal(page.url(),position)
    if (phone) await press('#household-detail button')
    else await page.keyboard.press('Escape')
    await panel.waitFor({state:'hidden'})
    await panel.locator('details[open]').waitFor({state:'detached'})
    if (!phone) assert(await button.evaluate(el=>el===document.activeElement))
    await press(era('ruin'))
    await button.waitFor({state:'hidden'})
    await press(era('castle'))
    await button.waitFor()
    if (args.includes('--loss')) {
      await press('#household-card')
      await panel.waitFor()
      await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
      await panel.waitFor({state:'hidden'})
      await button.waitFor({state:'hidden'})
      return
    }
    if (args.includes('--flight')) {
      await press('#fly')
      await button.waitFor({state:'hidden'})
      assert.deepEqual(errors,[])
      return
    }
    await press(id==='newcastle'?'#next':next)
    await button.waitFor({state:'hidden'})
    // Some guides ask visitors to inspect the present-day ruin at stop two.
    if (route?.present.includes(chapters[1].key)) {
      await get(era('ruin')+'[aria-pressed=true]').waitFor()
      await press(era('castle'))
    }
    await get(era('castle')+'[aria-pressed=true]').waitFor()
    if (route) assert.equal(new URL(page.url()).hash,'#'+chapters[1].key,id+' second stop')
    assert(await button.isHidden(),id+' later stop')
    assert(await panel.isHidden())
    assert.deepEqual(errors,[])
  } catch (e) {
    await page.screenshot({path:folder+id+'-'+size+'-error.jpg'})
    console.error(errors)
    throw e
  } finally {
    await page.close()
  }
}
try {
  for (const id of ids) assert(tours.some(([key])=>key===id),'Unknown tour '+id)
  for (const [id,path,chapters] of tours) {
    if (ids.length && !ids.includes(id)) continue
    console.log('Checking',id,size)
    await check(id,path,chapters)
  }
  console.log('Passed',ids.length || tours.length,size)
} finally {
  await browser.close()
  server.close()
}
