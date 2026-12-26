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
 await p.emulateMedia({reducedMotion:'reduce'})
 await open(base)
 assert.equal(await p.locator('.hero-actions .button').getAttribute('href'),'#explore')
 assert.ok(await p.locator('#explore').isVisible())
 const results=await p.locator('.ruin-card').evaluateAll(cards=>cards.map(card=>{
   const slug=card.querySelector('.castle-history').getAttribute('href').split('=')[1]
   const entry=catalogue.ruins.find(item=>item.id===slug)
   const link=card.querySelector('.tour-link')
   return [slug,entry.status,entry.destination,link?.textContent,link?.getAttribute('href')]
 }))
 for(const [slug,status,url,label,href] of results){
   if(status==='ready'){
     assert.equal(label,'Guided 3D tour',slug)
     assert.equal(url,href,slug)
   }else assert.ok(!href,slug)
 }
 // A stretched card link must leave the independent tour action clickable.
 for(const link of await p.locator('.tour-link').all()){
   await link.scrollIntoViewIfNeeded()
   assert.ok(await link.evaluate(a=>{
     const {left,top,width,height}=a.getBoundingClientRect()
     return document.elementFromPoint(left+width/2,top+height/2)?.closest('a')===a
   }),await link.getAttribute('href'))
 }
 const links=await p.locator('.castle-history').evaluateAll(cards=>cards.map(a=>a.getAttribute('href')))
 assert.equal(links[0],'ruin.html?castle=ogmore')
 assert.equal(links.length,28)
 assert.equal(new Set(links).size,links.length)
 const models=await p.evaluate(()=>catalogue.ruins.filter(r=>r.preview||r.status==='ready').map(r=>r.id))
 assert.equal(models.length,links.length,'Every current castle has a working viewer')
 assert.equal(await p.locator('.ruin-card .status').filter({hasText:'3D'}).count(),models.length)
 for(const href of links){
  assert.match(href,/^ruin\.html\?castle=[a-z-]+$/)
  await open(href)
  assert.ok(await p.locator('#historical-confidence').isVisible())
  assert.ok(await p.locator('#ruin-credit').isVisible())
  const slug=href.split('=')[1]
  assert.equal(await p.locator('#credits').isVisible(),models.includes(slug))
  if(models.includes(slug)&&slug!=='ogmore'){
   const preview=p.locator('#ruin-preview')
   assert.ok(await preview.isVisible(),slug)
   const tour=p.locator(results.find(row=>row[0]===slug)[1]==='ready'?'#ruin-viewer':'#guided-preview')
   assert.ok(await tour.isVisible(),slug)
   assert.match(await tour.getAttribute('href'),/\?tour=1$|#tour-(fabric|overview)$/)
   assert.match(await preview.getAttribute('href'),new RegExp('^castles/'+slug+'/threejs/'))
  }
  if(href.endsWith('=ogmore')){
   assert.equal(await p.locator('#crossing a').last().getAttribute('href'),'https://ogmore-stepping-stones.github.io/')
   await p.screenshot({path:'work/history.jpg'})
  }
 }
 await open('about.html')
 await p.locator('.theme-toggle').click()
 await p.screenshot({path:'work/about.jpg'})
 for(const name of ['Coity','Newcastle']){
  await open('castles/'+name.toLowerCase()+'/threejs/'+name+'.html')
  const coity=name==='Coity'
  await p.waitForSelector(coity?'#status':'#loading',{state:'hidden',timeout:60000})
  assert.ok(await p.locator(coity?'#gate-bounce':'#reflected-light').isChecked(),name+' bake')
  if(coity){
   assert.equal(await p.getAttribute('body','data-era'),'fabric')
   await p.click('#later')
   assert.equal(await p.getAttribute('#gate-light-state','data-mode'),'baked')
   await p.click('#explore')
  }
  if(!coity)assert.equal(await p.locator('.stage').getAttribute('data-gateway-light'),'baked')
  assert.ok(!await p.locator(coity?'#light':'#daylight').isVisible())
  await p.getByText(coity?'Settings':'Advanced settings',{exact:true}).click()
  assert.ok(await p.locator(coity?'#light':'#daylight').isVisible())
  assert.ok(await p.getByText('← All ruins').isVisible())
  await p.screenshot({path:'work/'+name+'.jpg'})
 }
 assert.deepEqual(errors,[])
 console.log('All castle details, About, reciprocal link and tour viewers passed')
}finally{await browser.close()}
