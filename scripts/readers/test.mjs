import assert from 'node:assert/strict'
import {readFile, mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'
import {chapters as coity} from '../../castles/coity/threejs/src/stories.js'
import {chapters as newcastle} from '../../castles/newcastle/threejs/src/chapters.mjs'

const root = new URL('../../',import.meta.url)
const pages = new URL('_build/pages/',root)
const results = new URL('_build/reader-checks/',root)
const require = createRequire(new URL('castles/ogmore/threejs/package.json',root))
const {chromium} = require('playwright-core')
const read = url => readFile(url,'utf8')
const {ruins} = runInNewContext(await read(new URL('assets/ruins.js',root))+';catalogue',{})
await mkdir(results,{recursive:true})
const browser = await chromium.launch({channel:process.env.CHANNEL||'msedge'})
try {
  const page = await browser.newPage({javaScriptEnabled:false})
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  // Local builds only stage the runtime assets. The deployment workflow
  // copies the photo library, so serve these images directly from source.
  await page.route('**/*',async route=>{
    const {origin,pathname} = new URL(route.request().url())
    if(origin!=='https://guide.test'||!(/\/Guide\.html$|\.webp$/.test(pathname))){
      errors.push(pathname)
      return route.abort()
    }
    const source = pathname.endsWith('.webp')?root:pages
    return route.fulfill({path:fileURLToPath(new URL(pathname.slice(1),source))})
  })
  let stops = 0, count = 0, references = 0, maxBytes = 0
  for(const {id,image,preview} of ruins){
    if(id==='ogmore'||!preview) continue
    const standalone = ['coity','newcastle'].includes(id)
    const chapters = {coity,newcastle}[id] || JSON.parse(await read(new URL('assets/ward-runtime/'+id+'.json',pages))).chapters
    const viewer = preview.split('/').pop()+(standalone?'#tour-':'?tour=1#')
    await page.setViewportSize({width:390,height:844})
    const url = new URL('Guide.html','https://guide.test/'+preview).href
    const response = await page.goto(url)
    assert.equal(response.status(),200,id)
    const size = (await response.body()).length
    const info = await page.evaluate(()=>{
      const $$ = selector => Array.from(document.querySelectorAll(selector))
      return {
        ids:$$('[id]').map(el=>el.id),
        jumps:$$('ol a').map(a=>a.hash.slice(1)),
        scripts:$$('script').map(s=>s.outerHTML),
        errors:$$('canvas,video,audio,a[href^="https:"]:not([target="_blank"][rel~="noopener"][rel~="noreferrer"])').length,
        images:$$('img').map(img=>({name:img.getAttribute('src'),loaded:!!img.naturalWidth&&!!img.alt})),
        credits:$$('article:first-of-type figcaption a').map(a=>a.getAttribute('href')),
        stops:$$('article').map(a=>({
          key:a.id, title:a.querySelector('h2').textContent,
          text:Array.from(a.querySelectorAll('.words>p'),p=>p.textContent),
          inline:Array.from(a.querySelectorAll('.words>p a'),a=>[a.textContent,a.getAttribute('href')]),
          sources:Array.from(a.querySelectorAll('details a'),a=>a.getAttribute('href')),
          scene:a.querySelector('.scene').getAttribute('href'),
          plan:a.querySelector('svg use')?.getBBox().width
        }))
      }
    })
    assert.equal(new Set(info.ids).size,info.ids.length,id+' duplicate IDs')
    assert.equal(info.errors,0,id)
    // Hosted copies allow only the local preference check. This entire
    // reading and navigation test still runs with JavaScript switched off.
    assert.deepEqual(info.scripts,['<script defer="" src="../../../assets/analytics.js"></script>'],id)
    assert.deepEqual(info.jumps,chapters.map(c=>c.key),id)
    assert.deepEqual(info.credits,[image.source,image.license.url],id)
    const names = [image.path,'assets/entrances/'+id+'-ruin.webp','assets/entrances/'+id+'-castle.webp']
    assert.deepEqual(info.images,names.map(file=>({name:'../../../'+file,loaded:true})),id)
    const total = size+(await Promise.all(names.map(async file=>(await readFile(new URL(file,root))).length))).reduce((a,b)=>a+b)
    maxBytes = Math.max(maxBytes,total)
    assert.ok(total<750000,id+' exceeds reading budget')
    assert.equal(info.stops.length,chapters.length,id)
    for(const [i,c] of chapters.entries()){
      const item = info.stops[i]
      const key = id+'#'+c.key
      assert.equal(item.key,c.key,key)
      assert.equal(item.title,c.title,key)
      assert.deepEqual(item.text,c.paragraphs.map(line=>line.map(x=>x.text??x).join('')),key)
      assert.deepEqual(item.inline,c.paragraphs.flat().filter(p=>p.href).map(p=>[p.text,p.href]),key)
      assert.ok(item.inline.length&&item.inline.every(([,href])=>item.sources.includes(href)),key)
      assert.equal(item.scene,viewer+c.key,key)
      if(i>1) assert.ok(item.plan>0,key)
      references += item.inline.length
    }
    for(const [width,height] of [[320,568],[667,375],[1280,800],[390,844]]){
      await page.setViewportSize({width,height})
      const overflow = await page.evaluate(()=>document.body.scrollWidth>innerWidth)
      assert.ok(!overflow,id+' overflow at '+width)
    }
    const shot = name=>page.screenshot({path:fileURLToPath(new URL(id+'-'+name+'.jpg',results)),quality:90})
    if(id==='harlech')await shot('intro')
    await page.locator('nav [href="#contents"]').click()
    const destination = chapters[1].key
    await page.locator('ol [href="#'+destination+'"]').click()
    assert.equal(page.url(),url+'#'+destination)
    await page.locator('label[for="now"]').click()
    assert.ok(await page.locator('.compare img').first().isVisible())
    assert.ok(await page.locator('.compare img').last().isHidden())
    await page.locator('label[for="then"]').click()
    assert.ok(await page.locator('.compare img').last().isVisible())
    if(id==='coity')await shot('comparison')
    await page.locator('nav [href="#contents"]').click()
    const target = chapters[3].key
    await page.locator('ol [href="#'+target+'"]').click()
    assert.equal(page.url(),url+'#'+target)
    const scene = page.locator('article#'+target)
    await shot('plan')
    await scene.locator('summary').click()
    assert.ok(await scene.locator('details a').first().isVisible())
    if(id==='raglan'){
      await page.setViewportSize({width:1280,height:840})
      await scene.evaluate(el=>el.scrollIntoView())
      await shot('wide')
    }
    stops+=chapters.length
    count++
  }
  assert.deepEqual(errors,[])
  console.log('Verified',count,'guides with JavaScript disabled,',stops,'chapters,',references,'inline citations, largest page including images',maxBytes,'bytes')
} finally {
  await browser.close()
}
