import {chromium} from 'playwright-core'
import {mkdir,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {opening,stops} from '../src/stories.js'
import {chapters} from '../src/reading.js'
import {visit,sourceNames} from '../src/citations.js'

async function checkReferences(page){
 for(const {key} of [opening,...stops]){
  const article=page.locator('article#'+key)
  const expected=chapters[key].paragraphs.flat().filter(part=>part.href)
  assert.ok(expected.length>0,key+' needs inline sources')
  const links=await article.locator('.words p a').evaluateAll(anchors=>anchors.map(a=>({text:a.textContent,href:a.href})))
  assert.deepEqual(links,expected)
  const sources=await article.locator('details a').evaluateAll(anchors=>anchors.map(a=>a.href))
  assert.ok(sources.length>=2)
  assert.equal(new Set(sources).size,sources.length)
  for(const {href} of links)assert.ok(sources.includes(href)&&sourceNames.has(href),key+' missing '+href)
 }
 assert.ok(await page.locator('.words a').evaluateAll(links=>links.every(a=>
  a.protocol==='https:'&&a.target==='_blank'&&a.relList.contains('noopener')&&a.relList.contains('noreferrer')&&a.textContent.trim())))
 const advice=page.locator('#stones .words p').last()
 assert.equal(await advice.locator('a').textContent(),'Cadw')
 assert.equal(await advice.locator('a').getAttribute('href'),visit)
 assert.match(await advice.textContent(),/^Cadw advises against .*slippery and uneven\.$/)
 assert.ok(stops.at(-1).evidence.endsWith(await advice.textContent()))
}

await mkdir('work',{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
try{
 const all=[opening,...stops]
 const requests=[]
 const p=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
 p.setDefaultTimeout(7000)
 p.on('request',r=>requests.push(r.url()))
 const url=new URL('../Guide.html',import.meta.url)
 await p.goto(url.href)
 assert.equal(await p.locator('article').count(),all.length)
 assert.equal(await p.locator('audio,video,canvas,script').count(),0)
 let size=(await stat(url)).size
 for(const {key,title} of all){
  const a=p.locator('article#'+key)
  assert.equal(await a.locator('h2').textContent(),title)
  assert.deepEqual(await a.locator('.words p').allTextContents(),chapters[key].text)
  assert.equal(await a.locator('.scene').getAttribute('href'),'Ogmore.html#tour-'+key)
  assert.equal(await a.locator('img').getAttribute('alt'),chapters[key].alt)
  size+=(await stat(new URL('guide/'+key+'.webp',url))).size
 }
 await checkReferences(p)
 assert.ok(size<750000)
 for(const [width,height] of [[390,844],[320,568],[667,375],[1320,860]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>scrollTo(0,0))
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.screenshot({path:'work/book-'+width+'.jpg',quality:90})
 }
 await p.setViewportSize({width:390,height:844})
 await p.locator('nav [href="#contents"]').click()
 await p.locator('ol [href="#cellar"]').click()
 assert.ok(p.url().endsWith('#cellar'))
 await p.locator('#cellar summary').click()
 assert.ok(await p.locator('#cellar details li').first().isVisible())
 assert.ok(await p.locator('img').evaluateAll(images=>images.every(el=>el.complete&&el.naturalWidth>0)))
 assert.ok(requests.every(s=>s.startsWith('file:')&&/\.(html|webp)$/.test(s)))
 console.log('All nine illustrated chapters, links and navigation without JS passed at four sizes.',size,'bytes including images.')
 if(process.argv[2]){
  const portable=pathToFileURL(process.argv[2])
  requests.length=0
  await p.goto(portable.href)
  assert.equal(await p.locator('article').count(),9)
  await checkReferences(p)
  assert.ok(await p.locator('img').evaluateAll(images=>images.length===9&&images.every(el=>el.src.startsWith('data:')&&el.naturalWidth>0)))
  assert.ok(await p.locator('a').evaluateAll(links=>links.every(el=>/^(#|https:\/\/)/.test(el.getAttribute('href')))))
  await p.locator('nav [href="#contents"]').click()
  await p.locator('ol [href="#stones"]').click()
  await p.screenshot({path:'work/portable-stones.jpg',quality:88})
  assert.deepEqual(requests,[portable.href])
  console.log('Self-contained reading copy with nine embedded images and no extra requests passed.')
 }
 const site=await browser.newPage({viewport:{width:390,height:844}})
 await site.goto(new URL('../../../../ruin.html?castle=ogmore',import.meta.url).href)
 assert.equal(await site.locator('.detail-links a:visible').first().getAttribute('href'),'castles/ogmore/threejs/Ogmore.html#entrance')
 const guide=site.getByRole('link',{name:'Illustrated guide',exact:true})
 assert.equal(await guide.getAttribute('href'),url.href)
 await site.screenshot({path:'work/guide-link.jpg',quality:90})
 await guide.click()
 assert.equal(site.url(),url.href)
 await site.goto(new URL('../../../../ruin.html?castle=coity',import.meta.url).href)
 assert.match(await guide.getAttribute('href'),/coity\/threejs\/Guide\.html$/)
 console.log('Ogmore detail entry and neighbouring castle passed.')
}finally{await browser.close()}
