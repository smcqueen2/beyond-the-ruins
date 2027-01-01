// After npm run build, run node scripts/community/analytics-browser.mjs [--screenshots].
// Serve the staged site under its real origin, entirely inside Playwright.
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'

const {chromium} = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))('playwright-core')
const root = '_build/pages'
const files = new Set(readdirSync(root,{recursive:true}).map(path=>path.replaceAll('\\','/')))
const read = file=>readFileSync(join(root,file),'utf8')
const headers = Object.fromEntries(read('_headers').trim().split('\n').slice(1).map(line=>line.trim().split(/: (.+)/)))
const production = 'https://beyond-the-ruins.pages.dev'
const script = 'https://static.cloudflareinsights.com/beacon.min.js'
const endpoint = 'https://cloudflareinsights.com/cdn-cgi/rum'
const withdrawnPolicy = "connect-src 'self' blob: data: https://tiles.versatiles.org"
const preference = 'btr.analytics.v1'
const settings = '/credits#analytics'
const detail = '/castles/chepstow/'
const viewer = detail+'threejs/Explore?tour=1'
const guide = detail+'threejs/Guide'
const loader = read('assets/analytics.js')
const tokenSlot = /const token = "([a-f0-9]{32})";/
const siteToken = loader.match(tokenSlot)?.[1]
assert(siteToken,'Expected a public Web Analytics site ID in the staged loader')
const unconfigured = loader.replace(tokenSlot,'const token = "";')
const errors = []

async function session({mobile=false, origin=production, policy='', source=loader}={}) {
  const viewport = mobile ? {width:390,height:844} : {width:1280,height:820}
  const context = await browser.newContext({baseURL:origin, viewport, isMobile:mobile, hasTouch:mobile,
    locale:'en-GB', timezoneId:'Europe/London', reducedMotion:'reduce', serviceWorkers:'block'})
  context.setDefaultTimeout(12000)
  context.on('weberror',event=>errors.push(event.error().message))
  context.on('dialog',dialog=>{ errors.push('Unexpected '+dialog.type()); return dialog.dismiss() })
  context.on('console',line=>{
    const message = line.text()
    if (!/Content Security Policy|^CSP violation/i.test(message)) return
    // Chromium prints the blocked URL before the policy's own list of sources.
    // Only the deliberate, delayed report may trigger a violation.
    if (line.page()===withdrawnTab) {
      if (message==='CSP violation connect-src '+endpoint) return
      const target = message.match(/^(?:Connecting|Refused to connect) to '([^']+)'/)?.[1]
      if (target===endpoint && message.includes('connect-src')) return
    }
    errors.push(message)
  })
  await context.addInitScript(policy=>{
    if (location.protocol!=='https:') return // A new about:blank tab has no storage origin.
    addEventListener('securitypolicyviolation',event=>console.error('CSP violation', event.effectiveDirective, event.blockedURI))
    Object.defineProperty(navigator,'doNotTrack',{value:policy==='dnt'?'1':null})
    Object.defineProperty(navigator,'globalPrivacyControl',{value:policy==='gpc'})
    if (policy==='blocked') Object.defineProperty(window,'localStorage',{get(){throw Error('Blocked')}})
  },policy)

  const requests = []
  await context.routeWebSocket('**/*',socket=>{
    errors.push('Unexpected WebSocket request')
    return socket.close()
  })
  await context.route('**/*',async route=>{
    const request = route.request()
    const url = new URL(request.url())
    if (url.href===script) {
      requests.push('script')
      // Verify the shipped connect-src policy with an intercepted synthetic payload.
      return route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:
        'window.testBeacon = JSON.parse(document.querySelector("script[data-cf-beacon]").dataset.cfBeacon);'+
        'navigator.sendBeacon("'+endpoint+'","test")'})
    }
    if (url.href===endpoint && request.method()==='POST' && request.postData()==='test') {
      requests.push('post')
      return route.fulfill({status:204})
    }
    let file = url.pathname.slice(1)
    if (url.pathname.endsWith('/')) file+='index.html'
    else if (request.isNavigationRequest() && !file.endsWith('.html')) file+='.html'
    if (url.origin!==origin || !files.has(file)) {
      errors.push('Unexpected request '+url.origin+url.pathname)
      return route.abort()
    }
    if (file==='assets/analytics.js') return route.fulfill({headers,contentType:'text/javascript',body:source})
    // Exercise the page shells without streaming the film or launching the GPU scene.
    if (file.endsWith('.mp4')) return route.fulfill({status:204})
    if (/^assets\/ward-runtime\/ward-[a-f0-9]+\.js$/.test(file))
      return route.fulfill({headers,contentType:'text/javascript',body:''})
    return route.fulfill({headers,path:join(root,file)})
  })
  const page = await context.newPage()
  async function visit(path,state='off',tab=page) {
    const before = requests.length
    if (path) await tab.goto(path,{waitUntil:'networkidle'})
    else await tab.reload({waitUntil:'networkidle'})
    assert.deepEqual(requests.slice(before),state==='on'?['script','post']:[],tab.url()+' '+policy)
    assert.equal(await tab.locator('#analytics-dialog[open]').isVisible(),state==='ask',tab.url())
    assert.equal(await tab.locator('dialog[open], [role="dialog"]:visible').count(),state==='ask'?1:0)
    if (state==='on') await checkBeacon(tab)
  }
  const activate = control=>mobile ? control.tap() : control.press('Enter')
  const choice = ()=>page.evaluate(key=>localStorage.getItem(key),preference)
  return {context,page,visit,requests,activate,choice}
}

async function checkBeacon(tab) {
  const beacon = await tab.evaluate(()=>window.testBeacon)
  assert.equal(await tab.locator('script[data-cf-beacon]').getAttribute('type'),'module')
  assert.equal(beacon.token,siteToken)
  assert.equal(beacon.spa,false)
}

async function firstVisit(mobile) {
  const {context,page,visit,requests,activate,choice} = await session({mobile})
  await visit('/','ask')
  const dialog = page.locator('#analytics-dialog')
  const title = await dialog.getByRole('heading').first().innerText()
  assert(title.trim() && await page.getByRole('dialog',{name:title}).isVisible())
  assert(await dialog.evaluate(node=>node.contains(document.activeElement) && node.scrollWidth<=node.clientWidth))
  if (process.argv.includes('--screenshots'))
    await page.screenshot({path:'_build/analytics/dialog-'+(mobile?'phone':'desktop')+'.png'})
  await activate(dialog.locator('summary'))
  const link = dialog.locator('details[open] a[href$="#analytics"]')
  assert(await link.isVisible())
  assert.equal(await link.evaluate(a=>a.href.replace('credits.html#','credits#')),production+settings)
  assert.equal(await choice(),null)
  const passive = await context.newPage()
  await visit(guide,'ask',passive)
  await page.bringToFront()
  assert.deepEqual(requests,[])
  const loaded = await page.evaluate(()=>performance.timeOrigin)
  await Promise.all([page.waitForRequest(endpoint),activate(dialog.getByRole('button',{name:'Allow analytics',exact:true}))])
  await passive.locator('#analytics-dialog').waitFor({state:'hidden'})
  assert(await dialog.isHidden())
  assert.equal(await choice(),'yes')
  assert.equal(await page.evaluate(()=>performance.timeOrigin),loaded)
  await checkBeacon(page)
  assert.equal(await passive.locator('script[data-cf-beacon]').count(),0)
  assert.deepEqual(requests,['script','post'])
  await visit(null,'on')
  await context.close()
}

let withdrawnTab
const browser = await chromium.launch({channel:process.env.CHANNEL||'msedge'})
try {
  for (const mobile of [false,true]) {
    await firstVisit(mobile)
    const {context,page,visit,requests,activate,choice} = await session({mobile})
    await visit(mobile?detail:viewer,'ask')
    if (mobile) await activate(page.getByRole('button',{name:'No thanks',exact:true}))
    else await page.keyboard.press('Escape')
    await page.locator('#analytics-dialog').waitFor({state:'hidden'})
    assert.equal(await choice(),'no')
    await visit(null)
    await visit('/')
    await activate(page.locator('footer').getByRole('link',{name:'Analytics settings'}))
    await page.waitForURL(/\/credits(?:\.html)?#analytics$/)
    const checkbox = page.locator('#allow-analytics')
    assert(await checkbox.isVisible())
    assert(await page.getByRole('checkbox',{name:/analytics/i}).isVisible())
    assert(!(await checkbox.isChecked()))
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const toggle = async()=>mobile ? checkbox.tap() : checkbox.press('Space')
    await toggle()
    assert(await checkbox.isChecked())
    assert.equal(await choice(),'yes')
    if (process.argv.includes('--screenshots'))
      await page.screenshot({path:'_build/analytics/'+(mobile?'phone':'desktop')+'.png'})
    assert.deepEqual(requests,[])
    await visit(detail,'on')
    await visit(guide,'on')
    await visit(settings)
    assert(await checkbox.isChecked())
    const tour = await context.newPage()
    await visit(viewer,'on',tour)
    await page.bringToFront()
    await toggle()
    assert(!(await checkbox.isChecked()))
    assert.equal(await choice(),'no')
    // An open tab must lose its external reporting permission without reloading.
    await tour.waitForFunction(policy=>[...document.querySelectorAll('meta[http-equiv="Content-Security-Policy"]')]
      .some(meta=>meta.content===policy),withdrawnPolicy,{polling:100})
    assert(await tour.evaluate(()=>!!window.testBeacon))
    withdrawnTab = tour
    // Simulate the beacon's delayed report after consent is withdrawn.
    await tour.evaluate(url=>{
      addEventListener('securitypolicyviolation',event=>{
        if (event.effectiveDirective==='connect-src' && event.disposition==='enforce' && event.blockedURI===url) {
          window.reportBlocked = true
        }
      })
      navigator.sendBeacon(url,'test')
    },endpoint)
    await tour.waitForFunction(()=>window.reportBlocked,null,{polling:100})
    withdrawnTab = null
    await visit(detail)
    assert.equal(requests.length,6)
    await context.close()
  }
  for (const policy of ['dnt','gpc','blocked','preview','unconfigured']) {
    const origin = policy==='preview' ? 'https://preview.beyond-the-ruins.pages.dev' : production
    const {context,page,visit} = await session({origin,policy,source:policy==='unconfigured'?unconfigured:loader})
    await visit(detail)
    if (policy!=='blocked') {
      await page.evaluate(key=>localStorage.setItem(key,'yes'),preference)
      await visit(null)
    }
    await visit(settings)
    await context.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS first visit, Allow, No thanks, Escape, settings, cross-tab withdrawal, privacy signals, blocked storage, preview, CSP and mocked beacon on desktop and emulated phone')
} finally {
  await browser.close()
}
