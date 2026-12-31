// Run after npm run build. Keep generated captures in _build for inspection.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {root} from '../../community/content.mjs'
import {serve} from '../../community/server.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium} = require('playwright-core')
const sharp = require('sharp')
const server = await serve(join(root,'_build',process.argv[2] || 'pages'),0)
const baseURL = 'http://127.0.0.1:'+server.address().port
const url = '/sites/newport/Explore.html'
const out = join(root,'_build','newport-review')
const errors = []
let browser

async function review(width,height) {
  const phone = width<960
  const page = await browser.newPage({baseURL,viewport:{width,height},hasTouch:phone,
    isMobile:phone,deviceScaleFactor:1,reducedMotion:phone?'reduce':'no-preference',serviceWorkers:'block'})
  page.setDefaultTimeout(45000)
  const downloads = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error') errors.push(e.text())})
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  await page.route('**/*',route=>{
    const link = new URL(route.request().url())
    if (link.origin!==baseURL) {errors.push(link.origin);return route.abort()}
    downloads.push(link.pathname)
    return route.continue()
  })
  const press = selector=>phone ? page.tap(selector) : page.locator(selector).press('Enter')
  const active = key=>page.locator('body.active[data-stop="'+key+'"] #tour').waitFor()
  const pressed = async selector=>assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true',selector)
  const playing = async()=>{
    await pressed('#sound-toggle')
    await page.waitForFunction(()=>{
      const score = document.getElementById('castle-score')
      return !score.paused && score.currentTime>.1
    })
    assert(downloads.includes('/assets/audio/folk.mp3'))
    assert(!downloads.some(path=>path.endsWith('.mp3') && !path.endsWith('/folk.mp3')))
  }
  const silent = async()=>{
    assert.equal(await page.locator('#sound-toggle').getAttribute('aria-pressed'),'false')
    assert(await page.locator('#castle-score').evaluate(score=>score.paused))
  }
  const capture = async name=>{
    const bytes = await page.screenshot()
    await sharp(bytes).webp({quality:89}).toFile(join(out,width+'-'+name+'.webp'))
  }
  async function layout() {
    const issues = await page.evaluate(()=>{
      const visible = [...document.querySelectorAll('header, nav, .tools, #eras, #tour, .navigation, #visit, #expand, #next, #all, #listen')]
        .filter(e=>e.clientHeight && e.clientWidth)
      const bad = visible.filter(e=>{
        const r = e.getBoundingClientRect()
        return r.left<-.5 || r.right>innerWidth+.5 || r.bottom>innerHeight+.5 || r.top<-.5 || e.scrollWidth>e.clientWidth+1
      }).map(e=>e.id || e.className || e.tagName)
      const box = s=>document.querySelector(s).getBoundingClientRect()
      for (const [a,b] of [['nav','.tools'],['nav','.brand'],['#eras','#tour'],['#tour','.navigation']]) {
        const x=box(a), y=box(b)
        if (x.left<y.right && x.right>y.left && x.top<y.bottom && x.bottom>y.top) bad.push(a+' overlaps '+b)
      }
      if (box('canvas').width!==innerWidth || box('canvas').height!==innerHeight) bad.push('canvas')
      return bad
    })
    assert.deepEqual(issues,[],width+' × '+height+' '+page.url()+': '+issues)
  }
  await page.goto('/sites/newport/Guide.html')
  const prose = await page.locator('#entrance p').allTextContents()
  assert.match(prose.join(' '), /Old Green roundabout/)
  assert(!downloads.some(path=>/\.(mp3|glb)$/.test(path)))
  await press('#entrance a.scene')
  await active('entrance')
  assert.equal(new URL(page.url()).hash,'#entrance')
  await pressed('#present')
  assert.deepEqual(await page.locator('article[data-key=entrance] .chapter>p').allTextContents(),prose)
  assert.equal(await page.locator('article[data-key=entrance] .chapter>p a').count(),4)
  if (!phone) {
    await pressed('#motion')
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  await page.waitForSelector('#motion[aria-pressed=false]')
  await pressed('#sound-toggle')
  assert(await page.locator('#castle-music').isChecked())
  assert(!await page.locator('#castle-ambience').isChecked())
  assert(!downloads.some(path=>path.endsWith('.glb')))
  await layout()
  await capture('entrance')
  await press('#read')
  assert(await page.locator('#history a[href*="3800380"]').count())
  assert.deepEqual((await page.locator('#history>p').allTextContents()).slice(-prose.length),prose)
  await page.keyboard.press('Escape')
  await press('#next')
  await active('usk')
  await playing()
  await pressed('#past')
  await layout()
  await capture('usk')
  await press('#present')
  await pressed('#present')
  await capture('usk-present')
  await press('#past')
  await press('#next')
  await active('tide')
  await layout()
  await capture('moat')
  await press('#tide')
  assert.equal(await page.locator('#tide').textContent(),'Raise tide')
  await capture('moat-low')
  await press('#tide')
  await press('#prev')
  await active('usk')
  await press('#expand')
  await press('#expand')
  await press('#read')
  assert(await page.locator('#history a[href*="id=2997"]').count())
  await page.keyboard.press('Escape')
  await press('#all')
  assert.equal(await page.locator('#stops button').count(),14)
  await capture('stops')
  await press('#stops button:nth-child(12)')
  await active('kitchen')
  await page.waitForSelector('body[data-household=detailed]')
  await layout()
  await press('#visit')
  await capture('kitchen')
  await press('#present')
  await page.waitForSelector('body[data-household=hidden]')
  await press('#visit')
  assert(await page.locator('#visit').isHidden())
  await press('#past')
  await press('#sound-toggle')
  await silent()
  await press('#fly')
  assert(await page.locator('#eras').isHidden())
  assert(await page.locator('#tour').isHidden())
  if (phone) await press('[data-fly=w]')
  else await page.keyboard.press('w')
  await page.keyboard.press('Escape')
  await active('kitchen')
  await silent()
  await press('#hide')
  assert(await page.locator('header').isHidden())
  await press('#reveal')
  // Retain the bridge railing, sloping spear and bench in the camera
  // checks. A clear face alone cannot catch an obstruction at boot level.
  for (const key of ['gate','steward','lodgings']) {
    await page.evaluate(k=>location.hash=k,key)
    await active(key)
    await press('#visit')
    await page.waitForSelector('body.visiting[data-household=detailed]')
    await layout()
    await capture(key+'-visit')
    await press('#visit')
  }
  await press('#layers>summary')
  await page.selectOption('#light','3')
  await press('#home')
  await press('#sound-toggle')
  await playing()
  await press('#sound-toggle')
  await page.evaluate(()=>location.hash='dock')
  await active('dock')
  await layout()
  await capture('river')
  await press('#tide')
  await press('#boat')
  assert.equal(await page.locator('#tide').textContent(),'Raise tide')
  assert.equal(await page.locator('#boat').textContent(),'Cast off')
  await capture('berth')
  await press('#present')
  assert(await page.locator('#boat').isHidden())
  assert(await page.locator('#tide').isHidden())
  await press('#past')
  await press('#tide')
  await press('#boat')
  await page.evaluate(()=>location.hash='crossing')
  await active('crossing')
  await press('#present')
  await capture('bridges')
  await press('#past')
  await press('#next')
  await page.locator('#endTour').waitFor()
  assert.equal(await page.locator('#endTour .primary').getAttribute('href'),'../../index.html#explore')
  await capture('finish')
  await press('#replay')
  await active('entrance')
  await silent()
  await page.evaluate(()=>location.hash='crossing')
  await active('crossing')
  await press('#next')
  await press('#endTour .primary')
  await page.waitForURL('/index.html#explore')
  await page.locator('h2#explore').waitFor()
  downloads.length = 0
  await page.goto(url+'?lite&explore=1#dock')
  await page.waitForSelector('body.flying[data-finish=lite]')
  assert(await page.locator('#motion').isHidden())
  await silent()
  await press('#layers>summary')
  await press('#home')
  await pressed('#fly')
  await silent()
  assert(!downloads.some(path=>path.endsWith('.mp3')))
  await press('#resume')
  await active('dock')
  await playing()
  await press('#boat')
  await press('#tide')
  await press('#present')
  await pressed('#present')
  assert(await page.locator('#visit').isHidden())
  // The light renderer has no animated water, but the streets still move.
  await page.waitForSelector('#motion[aria-pressed=false]')
  await press('#motion')
  await pressed('#motion')
  await press('#motion')
  await page.waitForSelector('#motion[aria-pressed=false]')
  if (!phone) {
    // The button alone cannot tell us whether the lighter scene redraws.
    // Check Old Green clear of the controls with reduced motion still set.
    await page.evaluate(()=>location.hash='entrance')
    await active('entrance')
    await pressed('#present')
    const road = async()=>{
      await page.evaluate(async()=>{
        for (let i=0;i<8;i++) await new Promise(requestAnimationFrame)
      })
      return page.screenshot({clip:{x:326,y:185,width:531,height:278}})
    }
    const still = await road()
    assert(still.equals(await road()),'Traffic moved under reduced motion')
    await press('#motion')
    const moving = await road()
    assert(!moving.equals(await road()),'Traffic stalled during playback')
    await press('#motion')
    const parked = await road()
    assert(parked.equals(await road()),'Traffic continued after pause')
    await page.evaluate(()=>location.hash='dock')
    await active('dock')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await press('#next')
    await page.locator('#passage').waitFor()
    await page.keyboard.press('4')
    await pressed('[data-speed="4"]')
    await page.keyboard.press('Escape')
    await active('vault')
    await page.evaluate(()=>location.hash='entrance')
    await active('entrance')
    await press('#past')
    await active('usk')
    await pressed('#past')
    await press('#present')
    await press('#past')
    await pressed('#past')
    await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext())
    await page.locator('#retry').waitFor()
    await silent()
    assert.equal(await page.locator('#reading article:visible').count(),14)
  }
  assert.deepEqual(errors,[])
  console.log('PASS Newport',width,height,'tour, layout, source, plan, visit, flight, settings, lighter graphics')
  await page.close()
}
try {
  await mkdir(out,{recursive:true})
  browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge',args:['--enable-unsafe-swiftshader']})
  for (const [w,h] of [[1440,900],[390,844],[844,390]]) await review(w,h)
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
