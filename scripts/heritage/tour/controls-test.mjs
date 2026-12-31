// After npm run build: node scripts/heritage/tour/controls-test.mjs [pages]
// Complement the chapter image sweep and Newport review with three awkward
// layouts, both speech paths, and changes in preference during a journey.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {root} from '../../community/content.mjs'
import {serve} from '../../community/server.mjs'

const {chromium} = createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const server = await serve(join(root,'_build',process.argv[2] || 'pages'),0)
const baseURL = 'http://127.0.0.1:'+server.address().port
const errors = []
let browser

async function screen(width,height,touch=true) {
  const page = await browser.newPage({baseURL,viewport:{width,height},isMobile:touch,hasTouch:touch,
    reducedMotion:touch ? 'reduce' : 'no-preference',serviceWorkers:'block'})
  page.setDefaultTimeout(60000)
  page.on('pageerror',error=>errors.push(page.url()+' '+error.message))
  page.on('response',res=>{if (res.status()>=400) errors.push(res.url())})
  await page.route('**/*',route=>{
    const url = new URL(route.request().url())
    if (url.origin===baseURL) return route.continue()
    errors.push('Unexpected request to '+url.origin)
    return route.abort()
  })
  // Never speak on a contributor's device. Offer a remote voice first to
  // catch accidental use of it, even if the system has no installed voices.
  await page.addInitScript(local=>{
    const voices = [{lang:'en-GB',localService:false}]
    if (local) voices.push({lang:'en-GB',localService:true})
    const synth = {getVoices:()=>voices,speak(item){this.current=item},cancel(){this.current=null}}
    Object.defineProperty(window,'speechSynthesis',{value:synth})
    window.SpeechSynthesisUtterance = class {constructor(text){this.text=text}}
  },!touch)
  return page
}

// A visible button may still sit under a different panel. Test both the
// bounds and the actual hit target, including when it is an icon or span.
async function reachable(page,selectors) {
  for (const selector of selectors) {
    const ok = await page.locator(selector).evaluate(el=>{
      const r = el.getBoundingClientRect()
      return r.left>=0 && r.top>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
        el.scrollWidth<=el.clientWidth+1 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    assert(ok,selector+' clipped or covered on '+page.url())
  }
}

async function keyboard() {
  const page = await screen(1120,680,false)
  const press = selector=>page.locator(selector).press('Enter')
  const key = k=>page.keyboard.press(k)
  await page.goto('/sites/abergavenny/Explore.html')
  await page.locator('body.active #motion[aria-pressed=true]').waitFor()
  await press('#next')
  assert(await page.locator('#skipWalk:focus-visible').isVisible())
  await key('2')
  assert(await page.locator('[data-speed="2"][aria-pressed=true]').isVisible())
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)
  await page.waitForURL('/sites/abergavenny/Explore.html#spur')
  assert.equal(await page.locator('#motion').getAttribute('aria-pressed'),'false')
  assert(await page.locator('#next:focus-visible').isVisible())
  await press('#motion')
  assert(await page.getByRole('button',{name:'Pause scene motion'}).isVisible())
  await press('#motion')

  await press('#bars button:nth-child(2)')
  assert.equal(new URL(page.url()).hash,'#spur')
  await key('ArrowRight')
  await page.locator('body[data-stop=rebate] #visit').waitFor()
  await press('#visit')
  await press('#listen')
  const spoken = await page.evaluate(()=>[speechSynthesis.current.voice.localService,speechSynthesis.current.text])
  const lines = await page.locator('article:visible :is(h2,.encounter h3,.encounter small,.encounter p)').allTextContents()
  assert.deepEqual(spoken,[true,lines.join('\n\n')])
  await press('#read')
  assert(await page.evaluate(()=>speechSynthesis.current===null))
  await key('Escape')
  assert(await page.locator('#read:focus-visible').isVisible())
  await key('h')
  await key('Tab')
  assert(await page.locator('#reveal:focus-visible').isVisible())
  await key('Escape')
  assert(await page.locator('#hide:focus-visible').isVisible())
  await press('#layers>summary')
  await key('Tab')
  await key('Escape')
  assert(await page.locator('#layers:not([open])>summary:focus-visible').isVisible())
  await press('#layers>summary')
  await page.locator('.credits>summary').press('Tab')
  await reachable(page,['#past','#next'])
  await press('#fly')
  await press('#layers>summary')
  await key('Escape')
  assert(await page.locator('body.flying #layers:not([open])>summary:focus-visible').isVisible())
  await press('#layers>summary')
  assert.equal(await page.locator('#quality').getAttribute('href'),'Explore.html?lite&explore=1#rebate')
  await press('#home')
  assert(await page.locator('body.flying #resume').isVisible())
  await press('#resume')
  assert(await page.locator('#next:focus-visible').isVisible())
  assert.equal(await page.locator('#quality').getAttribute('href'),'Explore.html?lite#rebate')
  await press('#prev')
  await press('#prev')
  assert(await page.locator('body[data-stop=entrance] #next:focus-visible').isVisible())
  await page.close()
}

async function landscape() {
  const page = await screen(568,320)
  await page.goto('/sites/dolbadarn/Explore.html#slabs')
  await page.locator('body.active #present[aria-pressed=true]').waitFor()
  const visit = page.locator('#visit')
  assert.equal(await visit.innerText(),'Meet in the past')
  await visit.tap()
  await page.locator('body[data-household=detailed] #past[aria-pressed=true]').waitFor()
  await reachable(page,['#visit','#listen','#expand','#present','#next','#all','.encounter:visible small'])
  const nav = page.locator('.navigation')
  assert(await nav.evaluate(el=>el.offsetHeight<=Math.max(...[...el.children].map(c=>c.offsetHeight))),
    'Stacked navigation leaves no room for the full figures in landscape')
  await page.tap('#hide')
  await page.setViewportSize({width:390,height:844})
  await page.tap('#reveal')
  await reachable(page,['#visit','#expand','.encounter:visible small','#present'])
  await page.tap('#expand')
  await page.setViewportSize({width:568,height:320})
  await page.tap('#expand')
  await reachable(page,['#visit','#expand','.encounter:visible small','#present'])
  await page.tap('#listen')
  assert.match(await page.locator('#speech').innerText(),/Timed reading/)
  assert(await page.evaluate(()=>!speechSynthesis.current))
  await page.tap('#listen')
  assert.equal(await page.locator('#speech').innerText(),'')
  await page.tap('#present')
  await page.locator('body[data-household=hidden]').waitFor()
  assert.equal(await visit.innerText(),'Back to stop')
  await visit.tap()
  assert.equal(await visit.innerText(),'Meet in the past')
  await page.tap('#all')
  await page.locator('#stops button').last().tap()
  await page.tap('#next')
  await page.tap('#depart')
  await page.tap('#resume')
  assert.equal(new URL(page.url()).hash,'#timber')
  await page.goto('/sites/abergavenny/Explore.html?lite#seat')
  await page.locator('body.active[data-stop=seat]').waitFor()
  await reachable(page,['#expand','#listen','#next','#past','article:visible h2'])
  const reader = page.locator('article:visible .chapter')
  const before = await reader.evaluate(el=>el.clientHeight)
  await page.tap('#expand')
  assert(await reader.evaluate(el=>el.clientHeight)>before)
  await reachable(page,['#expand','#next','#all'])
  await page.close()
}

async function narrow() {
  const page = await screen(320,568)
  const url = '/sites/newcastle-emlyn/Explore.html'
  await page.goto(url+'?lite#glass')
  await page.locator('body.active[data-stop=glass]').waitFor()
  await reachable(page,['h1','#guide','#fly','#hide','#next'])
  await page.tap('#next')
  const home = page.getByRole('link',{name:'Back to homepage'})
  assert.equal(await home.getAttribute('href'),'../../index.html#explore')
  await home.tap()
  await page.waitForURL('/index.html#explore')
  await page.setViewportSize({width:568,height:320})
  await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
  await page.goto(url+'#neck')
  await page.locator('#retry').waitFor()
  assert(await page.locator('h1').isVisible())
  assert.equal(new URL(await page.locator('#lite').getAttribute('href'),page.url()).hash,'#neck')
  await page.tap('#lite')
  await page.locator('#retry').waitFor()
  assert(await page.locator('#lite').isHidden())
  await page.tap('article[data-key=neck] .guide')
  await page.waitForURL('/sites/newcastle-emlyn/Guide.html#neck')
  await page.close()
}

try {
  browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge',args:['--enable-unsafe-swiftshader']})
  await keyboard()
  console.log('PASS keyboard, focus, change of motion preference and local speech')
  await landscape()
  console.log('PASS short landscape, visit from the present, silent reading and long heading')
  await narrow()
  assert.deepEqual(errors,[])
  console.log('PASS narrow screen, homepage action and fallback')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
