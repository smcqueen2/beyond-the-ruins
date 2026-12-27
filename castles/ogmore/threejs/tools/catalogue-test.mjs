import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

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
 await p.waitForFunction(()=>document.querySelector('#hero-video').readyState>=2)
 const video=p.locator('#hero-video')
 const credit=p.locator('.hero-media-info a')
 assert.equal(await credit.getAttribute('href'),'about.html#film')
 assert.ok(await video.evaluate(v=>v.loop&&v.muted&&v.playsInline&&v.duration===32))
 await video.evaluate(v=>v.pause())
 for(const [second,castle] of [[6,'Ogmore'],[18,'Harlech'],[24,'Raglan'],[29,'Criccieth'],[31.9,'Ogmore']]){
  await video.evaluate((v,t)=>new Promise(resolve=>{
   v.addEventListener('seeked',()=>resolve(),{once:true})
   v.currentTime=t
  }),second)
  assert.equal(await credit.textContent(),castle+' Castle · film credits')
 }
 await p.emulateMedia({reducedMotion:'reduce'})
 await open(base)
 assert.equal(await p.locator('.hero-actions .button').getAttribute('href'),'#explore')
 assert.ok(await p.locator('#explore').isVisible())
 const results=await p.evaluate(()=>catalogue.ruins.map(({id,name,area,status,destination,preview})=>({id,name,area,status,destination,preview})))
 const links=await p.locator('#ruin-grid a.ruin-card').evaluateAll(cards=>cards.map(a=>a.getAttribute('href')))
 assert.equal(await p.locator('#ruin-grid a, #ruin-grid button').count(),results.length)
 assert.equal(await p.locator('a[href^="castles/"]').count(),0)
 assert.equal(links[0],'ruin.html?castle=ogmore')
 assert.equal(links.length,results.length)
 assert.equal(new Set(links).size,links.length)
 const models=results.filter(r=>r.preview||r.status==='ready').map(r=>r.id)
 assert.equal(models.length,links.length,'Every current castle has a working viewer')
 assert.equal(await p.locator('.ruin-card .status').filter({hasText:'3D'}).count(),models.length)
 for(const href of links){
  assert.match(href,/^ruin\.html\?castle=[a-z0-9-]+$/)
  await open(href)
  assert.ok(await p.locator('#historical-confidence').isVisible())
  assert.ok(await p.locator('#ruin-credit').isVisible())
  const slug=href.split('=')[1]
  const entry=results.find(r=>r.id===slug)
  assert.equal(await p.locator('#ruin-name').textContent(),entry.name)
  assert.equal(await p.locator('#ruin-area').textContent(),entry.area)
  assert.equal(await p.locator('#credits').isVisible(),models.includes(slug))
  if(models.includes(slug)){
   const preview=p.locator('#ruin-preview')
   assert.equal(await preview.isVisible(),Boolean(entry.preview),slug)
   const tour=p.locator(entry.status==='ready'?'#ruin-viewer':'#guided-preview')
   assert.ok(await tour.isVisible(),slug)
   if(entry.status==='ready'){
    assert.equal(await tour.getAttribute('href'),entry.destination)
    assert.equal(await p.locator('.detail-links a[href$="Guide.html"]').getAttribute('href'),
      new URL('Guide.html',new URL(entry.destination,base)).href)
   }else assert.match(await tour.getAttribute('href'),/\?tour=1$|#entrance$/)
   if(entry.preview)assert.match(await preview.getAttribute('href'),new RegExp('^castles/'+slug+'/threejs/'))
  }
  if(href.endsWith('=ogmore')){
   assert.equal(await p.locator('#crossing a').last().getAttribute('href'),'https://ogmore-stepping-stones.github.io/')
   await p.screenshot({path:'work/history.jpg'})
  }
 }
 await open('about.html')
 assert.ok(await p.locator('#film').isVisible())
 for(const id of ['ogmore','harlech','raglan','criccieth']){
  assert.ok(await p.locator(`#film ~ p a[href$="=${id}#credits"]`).isVisible(),id)
 }
 await p.locator('.theme-toggle').click()
 await p.screenshot({path:'work/about.jpg'})
 for(const name of ['Coity','Newcastle']){
  await open('castles/'+name.toLowerCase()+'/threejs/'+name+'.html')
  const coity=name==='Coity'
  await p.waitForSelector(coity?'#status':'#loading',{state:'hidden',timeout:60000})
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
