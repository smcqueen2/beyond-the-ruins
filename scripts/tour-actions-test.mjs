// After npm run build: node scripts/tour-actions-test.mjs [--lite] [site-id ...]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {legacy,records,root} from './community/content.mjs'
import {serve} from './community/server.mjs'
import {stops as coity} from '../castles/coity/threejs/src/stories.js'
import {stops as ogmore} from '../castles/ogmore/threejs/src/stories.js'
import {chapters as newcastle} from '../castles/newcastle/threejs/src/chapters.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const pages=join(root,'_build/pages')
const lite=process.argv.includes('--lite')
const ids=process.argv.slice(2).filter(arg=>arg!=='--lite')
const individual={coity,ogmore,newcastle}
const tours=new Map()
for(const {id,destination} of legacy){
  const url=new URL(destination,'http://localhost/')
  if(Object.hasOwn(individual,id)) url.hash='tour-'+individual[id].at(-1).key
  else {
    const {views,landmarks}=JSON.parse(readFileSync(join(pages,'assets/ward-runtime',id+'.json')))
    url.hash=views[landmarks-1][0]
  }
  tours.set(id,url)
}
for(const {entry,chapters} of records()){
  if(entry.preview && chapters.length) tours.set(entry.id,new URL(entry.preview+'#'+chapters.at(-1).key,'http://localhost/'))
}
for(const id of ids) assert(tours.has(id),'Unknown tour '+id)

const server=await serve(pages,0)
const baseURL='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio','--enable-unsafe-swiftshader']})
  const context=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>new URL(route.request().url()).origin===baseURL ? route.continue() : route.abort())
  for(const [id,url] of tours){
    if(ids.length && !ids.includes(id)) continue
    if(lite) url.searchParams.set('lite','1')
    const page=await context.newPage()
    page.setDefaultTimeout(90000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(url.pathname+url.search+url.hash,{waitUntil:'domcontentloaded'})
    const progress = () => page.evaluate(id=>tourMemory.read(id),id)
    assert.equal((await progress()).stop,url.hash.slice(1),id+' resumable final stop')
    await page.getByRole('button',{name:/^Finish\b/i}).tap()
    const dialog=page.locator('dialog[open]')
    const home=dialog.getByRole('link',{name:'Back to homepage',exact:true})
    const replay=dialog.getByRole('button',{name:'Take the tour again',exact:true})
    await home.waitFor()
    const nearby = dialog.locator('.nearby-tour')
    await nearby.waitFor()
    assert.match(await nearby.getAttribute('href'),/castles\/[a-z-]+\/$/)
    assert.equal((await progress()).done,true,id+' marked complete')
    assert.equal(await dialog.locator('.primary:visible').count(),1,id)
    assert(await home.evaluate(a=>a.classList.contains('primary') && a.href===location.origin+'/index.html#explore'),id)
    assert(await replay.isVisible(),id)
    const background=el=>getComputedStyle(el).backgroundColor
    assert.notEqual(await replay.evaluate(background),await home.evaluate(background),id+' replay must be secondary')
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),id+' horizontal overflow')
    const box=await home.boundingBox()
    assert(box.height>=44 && box.y+box.height<=(await replay.boundingBox()).y,id+' primary action above replay')
    await home.tap()
    await page.waitForURL('/index.html#explore',{waitUntil:'domcontentloaded'})
    await page.locator('#explore').waitFor()
    assert.equal(await page.locator('#ruin-grid [data-visit="'+id+'"] .visit-label').innerText(),'Tour complete')
    assert.deepEqual(errors,[],id)
    await page.close()
    console.log('PASS',id,lite?'lite':'default')
  }
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
