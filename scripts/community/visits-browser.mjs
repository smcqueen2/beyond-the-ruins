// After npm run build. Real bookmark and completion events are covered by
// tour-actions-test.mjs. Check the UI here without starting a GPU scene.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {serve} from './server.mjs'

const {chromium} = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))('playwright-core')
const server = await serve(resolve('_build/pages'),0)
const baseURL = 'http://127.0.0.1:'+server.address().port
const errors = [], films = []
let browser
try {
  browser = await chromium.launch({channel:process.env.CHANNEL||'msedge'})
  const page = await browser.newPage({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(30000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*',route=>{
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('.mp4')) films.push(url.pathname)
    return url.origin===baseURL ? route.continue() : route.abort()
  })
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}))
  await page.goto('/#explore')
  // Give fragment navigation and the pageshow visibility check time to run.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  assert.equal(await page.locator('#film-control, .hero button').count(),0)
  assert.equal(await page.locator('#hero-video').getAttribute('src'),null)
  assert(await page.locator('#hero-video').evaluate(film=>
    film.paused && !!film.poster && film.getBoundingClientRect().bottom <= 0))
  assert.deepEqual(films,[],'Direct entry to the catalogue should not download the offscreen film')
  // Data saver does not override the banner's viewport policy.
  await page.evaluate(()=>scrollTo(0,0))
  await page.waitForFunction(()=>{
    const film = document.querySelector('#hero-video')
    return !film.paused && film.currentTime > 0
  })
  assert(films.length > 0)
  await page.locator('#explore').evaluate(heading=>heading.scrollIntoView())
  await page.waitForFunction(()=>document.querySelector('#hero-video').paused)
  const tours = await page.evaluate(()=>catalogue.ruins.filter(s=>s.tour))
  assert(tours.length>=50)
  for (const {id,tour} of tours) {
    assert(Number.isInteger(tour.minutes) && tour.minutes>0,id)
    assert(tour.stops.length>0 && !tour.stops.some(s=>s.endsWith('-visit')),id)
    assert(tours.some(s=>s.id===tour.nearby && s.id!==id),id)
  }
  for (const [query,id] of [['Castell Harlech','harlech'],['Castell Coety','coity'],['Castell Casnewydd','newport']]) {
    await page.locator('#q').fill(query)
    await page.waitForURL(url=>url.searchParams.get('q')===query)
    assert(await page.locator('#ruin-grid [data-visit="'+id+'"]').isVisible())
    await page.locator('#view-map').tap()
    await page.locator('[data-ruin="'+id+'"]').waitFor()
    await page.locator('#view-list').tap()
  }
  await page.evaluate(()=>{
    localStorage.setItem('btr.visit.ogmore','{')
    localStorage.setItem('btr.visit.newport',JSON.stringify({time:300,stop:'../../unexpected'}))
    localStorage.setItem('btr.visit.harlech',JSON.stringify({time:200,stop:'tunnel'}))
    localStorage.setItem('btr.visit.coity',JSON.stringify({time:100,stop:'tour-west'}))
    localStorage.setItem('unrelated','preserved')
  })
  await page.goto('/')
  const continueLink = page.locator('#continue-tour a')
  const bookmark = baseURL+'/castles/harlech/threejs/Explore.html?tour=1#tunnel'
  assert.equal(await continueLink.getAttribute('href'),bookmark)
  assert.equal(await page.locator('[data-visit="harlech"] .visit-label').textContent(),'In progress')
  assert.equal(await page.locator('[data-visit="newport"] .visit-label').count(),0)
  for (const path of ['/castles/harlech/','/ruin.html?site=harlech','/ruin.html?castle=harlech']) {
    await page.goto(path)
    assert.equal(await page.locator('#resume-tour').getAttribute('href'),bookmark)
    assert.equal(await page.locator('#ruin-viewer').evaluate(el=>el.hash),'')
    assert.equal(await page.locator('.next-castle a').evaluate(el=>el.pathname),'/castles/criccieth/')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.goto('/credits.html#privacy')
  await page.locator('#remember-visits').uncheck()
  assert.deepEqual(await page.evaluate(()=>[tourMemory.read('harlech'),localStorage.getItem('unrelated')]),[undefined,'preserved'])
  await page.goto('/')
  assert(await continueLink.isHidden())
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('storage blocked')}}))
  await page.goto('/castles/harlech/')
  assert(await page.locator('#resume-tour').isHidden())
  assert(await page.locator('#ruin-viewer.primary').isVisible())
  assert.deepEqual(errors,[])
  console.log('PASS saved visits, blocked storage, Welsh list and map searches, data saver and '+tours.length+' tour summaries')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
