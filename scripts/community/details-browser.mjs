// Run after npm run build. Exercise the public HTML, with all outbound requests blocked.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {serve} from './server.mjs'

const {chromium} = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))('playwright-core')
const server = await serve(resolve(process.argv[2] || '_build/pages'),0)
const baseURL = 'http://127.0.0.1:'+server.address().port
let browser
const errors = []
async function tab(mobile,javaScriptEnabled) {
  const page = await browser.newPage({baseURL,javaScriptEnabled,reducedMotion:'reduce',serviceWorkers:'block',
    viewport:mobile?{width:390,height:844}:{width:1280,height:820},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{ if (/content security policy/i.test(e.text())) errors.push(e.text()) })
  page.on('response',r=>{ if (r.status()>=400) errors.push(r.url()) })
  await page.route('**/*', route=>new URL(route.request().url()).origin===baseURL ? route.continue() : route.abort())
  return page
}

async function inspect(page,path,entry) {
  const response = await page.goto(path)
  assert.equal(response.status(),200,path)
  const data = await page.evaluate(()=>{
    const get = selector => document.querySelector(selector)
    return {
      name:get('#ruin-name').textContent, summary:get('#ruin-summary').textContent,
      shown:!!get('#ruin-detail').offsetWidth, notes:document.querySelectorAll('.confidence-note').length,
      overflow:document.documentElement.scrollWidth>innerWidth+1,
      photo:get('#ruin-photo img')?.naturalWidth, credit:get('#ruin-credit').textContent,
      actions:[...document.querySelectorAll('#ruin-detail .detail-links a')].filter(a=>a.offsetWidth).map(a=>a.href)
    }
  })
  assert.equal(data.name,entry.name,path)
  assert.equal(data.summary,entry.summary,path)
  assert(data.shown && !data.overflow,path)
  assert.equal(data.notes,entry.confidence.length,path)
  if (entry.image) assert(data.photo && data.credit.includes(entry.image.author),path)
  return data.actions
}

try {
  browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge'})
  const desktop = await tab(false,true)
  const plain = await tab(true,false)
  await desktop.goto('/#explore')
  const records = await desktop.evaluate(()=>catalogue.ruins)
  await plain.goto('/#explore')
  const directory = await plain.locator('.site-directory a').evaluateAll(items=>items.map(a=>a.getAttribute('href')))
  assert.deepEqual(directory.sort(),records.map(r=>r.page).sort())
  await plain.locator('.site-directory a').first().press('Enter')
  assert(await plain.locator('#ruin-detail').isVisible())
  for (const entry of records) {
    const path = '/'+entry.page
    const expected = await inspect(plain,path,entry)
    assert.deepEqual(await inspect(desktop,path,entry),expected,path)
    for (const key of ['site','castle']) {
      const legacy = '/ruin.html?'+key+'='+entry.id
      assert.deepEqual(await inspect(desktop,legacy,entry),expected,legacy)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed',records.length,'static pages on emulated phone without scripts and desktop with scripts plus both legacy bookmark forms')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
