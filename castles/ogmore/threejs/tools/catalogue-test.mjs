import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {duration,fps} from './homepage-timing.mjs'

const base=new URL(process.argv[2]||'../../../../index.html',import.meta.url)
const browser=await chromium.launch({channel:'msedge'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 const open=async href=>{
  await p.goto(new URL(href,base).href,{timeout:120000})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),href)
 }
 const films=[]
 p.on('request',request=>{if(request.url().endsWith('.mp4'))films.push(request.url())})
 await p.emulateMedia({reducedMotion:'no-preference'})
 await open('#explore')
 await p.waitForTimeout(600)
 assert.deepEqual(films,[],'Opening the catalogue should not download a movie')
 await p.evaluate(()=>window.scrollTo(0,0))
 await p.waitForSelector('#hero-video[src$="mobile.mp4"]',{state:'attached'})
 const video=p.locator('#hero-video')
 await p.waitForFunction(()=>document.querySelector('#hero-video').currentTime>0)
 assert.ok(await video.evaluate(v=>v.loop&&v.muted&&v.playsInline&&!v.controls))
 assert.equal(await video.evaluate(v=>v.duration),duration/fps)
 await p.locator('.hero .button').click()
 await p.waitForFunction(()=>document.querySelector('#hero-video').paused)
 await p.emulateMedia({reducedMotion:'reduce'})
 await open(base)
 assert.equal(await p.locator('.hero .button').getAttribute('href'),'#explore')
 assert.ok(await p.locator('#explore').isVisible())
 const {ruins:results,featuredId}=await p.evaluate(()=>catalogue)
 const links=await p.locator('#ruin-grid a.ruin-card').evaluateAll(cards=>cards.map(a=>a.getAttribute('href')))
 assert.equal(await p.locator('#ruin-grid a, #ruin-grid button').count(),results.length)
 assert.equal(await p.locator('#ruin-grid a[href*="/threejs/"]').count(),0)
 const sorted=results.filter(r=>r.id!==featuredId).sort((a,b)=>a.name.localeCompare(b.name,'en-GB',{numeric:true}))
 const featured=results.find(r=>r.id===featuredId)
 if(featured)sorted.unshift(featured)
 assert.deepEqual(links,sorted.map(r=>r.page||'ruin.html?site='+r.id))
 assert.equal(links.length,results.length)
 assert.equal(new Set(links).size,links.length)
 const models=results.filter(r=>r.preview||r.status==='ready').map(r=>r.id)
 assert.equal(models.length,links.length,'Every current castle has a working viewer')
 assert.equal(await p.locator('.ruin-card .status').filter({hasText:'3D'}).count(),models.length)
 for(const [i,href] of links.entries()){
  const entry=sorted[i]
  const slug=entry.id
  assert.match(href,/^(?:ruin\.html\?site=[a-z0-9-]+|(?:sites|castles)\/[a-z0-9-]+\/)$/)
  await open(href)
  assert.ok(await p.locator('#historical-confidence').isVisible())
  assert.ok(await p.locator('#ruin-credit').isVisible())
  assert.equal(await p.locator('#ruin-name').textContent(),entry.name)
  if(entry.community){
   assert.equal(await p.locator('#ruin-area').textContent(),entry.area+' · '+entry.country)
   assert.equal(await p.locator('#ruin-viewer').evaluate(a=>a.href),new URL(entry.preview,base).href)
   assert.equal(await p.locator('#ruin-guide').evaluate(a=>a.href),new URL(entry.guide,base).href)
   continue
  }
  assert.equal(await p.locator('#ruin-area').textContent(),entry.area)
  assert.equal(await p.locator('#credits').isVisible(),models.includes(slug))
  if(models.includes(slug)){
   const preview=p.locator('#ruin-preview')
   assert.equal(await preview.isVisible(),Boolean(entry.preview),slug)
   const tour=p.locator(entry.status==='ready'?'#ruin-viewer':'#guided-preview')
   assert.ok(await tour.isVisible(),slug)
   if(entry.status==='ready'){
    assert.equal(await tour.evaluate(a=>a.href),new URL(entry.destination,base).href)
    assert.equal(await p.locator('#ruin-guide').evaluate(a=>a.href),
      new URL('Guide.html',new URL(entry.destination,base)).href)
   }else assert.match(await tour.getAttribute('href'),/\?tour=1$|#entrance$/)
   if(entry.preview)assert.equal(await preview.evaluate(a=>a.href.split(/[?#]/)[0]),new URL(entry.preview,base).href)
  }
  if(slug==='ogmore'){
   assert.equal(await p.locator('#crossing a').last().getAttribute('href'),'https://ogmore-stepping-stones.github.io/')
   await p.screenshot({path:'work/history.jpg'})
  }
 }
 await open('about.html')
 assert.ok(await p.locator('a[href="credits.html#credits"]').isVisible())
 assert.ok(await p.locator('figcaption a[href$="=ogmore#credits"]').isVisible())
 await p.locator('.theme-toggle').click()
 await p.screenshot({path:'work/about.jpg'})
 for(const name of ['Coity','Newcastle']){
  await open('castles/'+name.toLowerCase()+'/threejs/'+name+'.html')
  const coity=name==='Coity'
  // Coity's empty status span can already be hidden while the viewer loads.
  await p.waitForSelector('#loading',{state:'hidden',timeout:60000})
  assert.ok(await p.locator(coity?'#gate-bounce':'#reflected-light').isChecked(),name+' bake')
  const lighting=()=>coity?p.getAttribute('#gate-light-state','data-mode'):p.getAttribute('.stage','data-gateway-light')
  assert.equal(await p.getAttribute('body','data-era'),'ruin')
  assert.equal(await lighting(),'live')
  await p.click(coity?'#later':'#step')
  await p.waitForSelector('body[data-era="castle"]')
  assert.equal(await lighting(),'baked')
  if(coity)await p.click('#explore')
  assert.ok(!await p.locator(coity?'#light':'#daylight').isVisible())
  await p.locator(coity?'#settings > summary':'#layers > summary').click()
  assert.ok(await p.locator(coity?'#light':'#daylight').isVisible())
  assert.ok(await p.getByText('← All ruins').isVisible())
  await p.screenshot({path:'work/'+name+'.jpg'})
 }
 assert.deepEqual(errors,[])
 console.log('All castle details, About, reciprocal link and tour viewers passed')
}finally{await browser.close()}
