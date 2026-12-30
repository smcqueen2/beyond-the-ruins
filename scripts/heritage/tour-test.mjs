// After npm run site:bake -- abergavenny, or pass --pages after npm run build.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {root,readJSON,records} from '../community/content.mjs'
import {serve} from '../community/server.mjs'
import {tourPlan} from './plan.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium} = require('playwright-core')
const castles = records().filter(r=>r.chapters.some(c=>c.encounter) && existsSync(join(r.dir,'scene.json')) &&
  readJSON(r.dir,'scene.json').finish==='castle')
let targets = 0
for (const {dir,chapters,site} of castles) {
  const scene = readJSON(dir,'scene.json')
  const plan = tourPlan(scene,chapters)
  assert(plan.includes('<path') && !/NaN|undefined/.test(plan),site.id)
  const points = [...plan.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(([,x,y])=>[+x,-y||0])
  assert.deepEqual(points,chapters.map(c=>scene.views.find(v=>v.key===c.key).look.slice(0,2)),site.id)
  targets += points.length
}
console.log('PASS',castles.length,'reconstruction sketches and',targets,'authored targets')

const {chapters,entry} = castles.find(r=>r.site.id==='abergavenny')
const [one,two] = chapters.flatMap((c,i)=>c.encounter?[i]:[])
const base = process.argv.includes('--pages') ? 'pages' : 'preview-abergavenny'
const server = await serve(join(root,'_build',base),0)
const baseURL = 'http://127.0.0.1:'+server.address().port
const errors = [], requests = []
let browser
try {
  browser = await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']})
  const page = await browser.newPage({baseURL,viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  page.on('request',r=>requests.push(r.url()))
  await page.addInitScript(voices)
  await page.clock.install()
  const el = id=>page.locator('#'+id)
  const tap = id=>el(id).tap()
  const pressed = id=>el(id).getAttribute('aria-pressed')
  const jump = i=>el('jump').selectOption(String(i))
  const at = async i=>{
    assert.equal(await page.locator('article:visible').getAttribute('data-key'),chapters[i].key)
    assert.equal(await page.locator('#track .filled').count(),i+1)
    assert.equal(new URL(page.url()).hash,'#'+chapters[i].key)
  }
  await page.goto('/'+entry.preview+'#'+chapters[one].key)
  await page.locator('body.active[data-finish="castle"]').waitFor({timeout:60000})
  await at(one)
  assert(!requests.some(url=>url.endsWith('.mp3')))
  assert.equal(await pressed('motion'),'false')
  await el('jump').focus()
  await page.keyboard.press('Tab')
  assert(await el('pane').evaluate(p=>p===document.activeElement))
  await page.keyboard.press('Tab')
  assert(await el('encounter').evaluate(b=>b===document.activeElement))
  await page.keyboard.press('Enter')
  assert.equal(await el('encounter').getAttribute('aria-expanded'),'true')
  assert(await page.locator('article:visible [data-encounter]').isVisible())
  await tap('listen')
  assert((await page.evaluate(()=>speechSynthesis.readings[0].text)).includes(chapters[one].encounter.text))
  await tap('motion')
  assert.equal(await pressed('motion'),'true')
  await tap('motion')
  await tap('ambience')
  await page.waitForFunction(()=>window.court?.readyState>=2 && !window.court.paused)
  await tap('present')
  await page.waitForFunction(()=>window.court.paused)
  assert.equal(await pressed('listen'),'false')
  await jump(two)
  for (const id of ['encounter','motion','ambience']) assert(await el(id).isHidden(),id)
  assert(await page.locator('article:visible [data-encounter]').isHidden())
  await tap('past')
  await page.waitForFunction(()=>!window.court.paused)
  await tap('ambience')
  assert(await page.evaluate(()=>window.court.paused))
  console.log('PASS encounter, local reading, tab order, reduced motion, muted audio playback and era changes')

  await el('plan').press('Enter')
  assert.equal(await page.locator('#itinerary .selected').count(),1)
  assert.equal(await page.locator('#stops button').count(),chapters.length)
  await page.locator('#stops button').first().press('Enter')
  await at(0)
  await el('sources').press('Enter')
  assert.deepEqual(await page.locator('#references .records a').evaluateAll(links=>links.map(a=>a.href)),
    chapters[0].sources.map(r=>new URL(r.url).href))
  await page.keyboard.press('Escape')
  await page.keyboard.press('ArrowRight')
  await at(1)
  await page.keyboard.press('ArrowLeft')
  await at(0)
  await tap('play')
  await page.evaluate(()=>speechSynthesis.readings.at(-1).onend())
  await page.clock.fastForward(1600)
  await at(1)
  assert.equal(await pressed('play'),'true')
  assert.equal(await page.evaluate(()=>speechSynthesis.readings.at(-1).voice.name),'Local')
  await tap('play')
  await page.evaluate(()=>{
    speechSynthesis.readings.at(-1).onend()
    speechSynthesis.getVoices = ()=>[]
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await page.clock.fastForward(2000)
  await at(1)
  assert(await el('listen').isHidden())
  await tap('play')
  await page.clock.fastForward(120000)
  await at(2)
  await tap('sources')
  assert.equal(await pressed('play'),'false')
  await page.keyboard.press('Escape')
  console.log('PASS sketch navigation, sources, keyboard, continuous local and timed silent tours')

  for (const [width,height] of [[390,844],[844,390],[320,568],[568,320]]) {
    await page.setViewportSize({width,height})
    assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('#stage,#tour,.actions,.row')]
      .every(e=>e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight+1)),width+'px')
    await tap('read')
    assert(await el('stage').isHidden())
    await page.keyboard.press('Escape')
    assert(await el('stage').isVisible())
    await page.keyboard.press('h')
    assert(await el('tour').isHidden())
    await tap('expand')
    assert(await el('tour').isVisible())
  }
  await jump(chapters.length-1)
  await tap('next')
  await tap('fly')
  assert(await el('pad').isVisible() && await el('tour').isHidden())
  await page.keyboard.press('Escape')
  await tap('next')
  await tap('replay')
  await at(0)
  console.log('PASS portrait, landscape, reading expansion, hide and restore, finish, flight and replay')

  await page.goto('/'+entry.preview+'?lite#'+chapters[one].key)
  await page.locator('body.active[data-finish="lite"]').waitFor()
  assert(await el('ambience').isHidden() && await el('motion').isHidden() && await el('encounter').isHidden())
  assert(await page.locator('article:visible [data-encounter]').isHidden())
  await tap('next')
  await at(one+1)
  await page.evaluate(()=>document.querySelector('canvas').dispatchEvent(new Event('webglcontextlost')))
  await el('retry').waitFor()
  assert.equal(await page.locator('article:visible').count(),chapters.length)
  assert.equal(await page.locator('[data-encounter]:visible').count(),chapters.filter(c=>c.encounter).length)
  assert(await el('play').isHidden())
  await page.addInitScript(()=>{ HTMLCanvasElement.prototype.getContext = ()=>null })
  await page.goto('/'+entry.preview)
  await el('retry').waitFor()
  assert.equal(await page.locator('article:visible .guide').count(),chapters.length)
  const plain = await browser.newPage({baseURL,javaScriptEnabled:false})
  await plain.goto('/'+entry.preview)
  assert.equal(await plain.locator('article:visible .records a:visible').count(),chapters.flatMap(c=>c.sources).length)
  assert.deepEqual(errors,[])
  assert(requests.every(url=>url.startsWith(baseURL+'/') || url.startsWith('blob:'+baseURL+'/')))
  console.log('PASS lightweight, context loss, no WebGL, text without JS and local resources')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}

// Exercise the local voice selector without speaking on the test machine.
// Use the real browser media decoder for the soundscape, muted at source.
function voices() {
  const speech = new EventTarget()
  speech.getVoices = ()=>[{lang:'en-GB',name:'Remote',localService:false},{lang:'en-GB',name:'Local',localService:true}]
  speech.readings = []
  speech.speak = item=>speech.readings.push(item)
  speech.cancel = ()=>{}
  Object.defineProperty(window,'speechSynthesis',{value:speech})
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}})
  const Media = window.Audio
  window.Audio = function(url) {
    window.court = new Media(url)
    window.court.muted = true
    return window.court
  }
}
