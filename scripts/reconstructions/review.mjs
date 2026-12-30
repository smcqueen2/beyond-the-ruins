// node scripts/reconstructions/review.mjs [site-id ...] after npm run build
import assert from 'node:assert/strict'
import {mkdir, readFile, writeFile, stat} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {root,records} from '../community/content.mjs'
import {serve} from '../community/server.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium} = require('playwright-core')
const sharp = require('sharp')
const selected = process.argv.slice(2).filter(arg=>arg!=='--resume')
const stage = join(root,'_build',process.env.BTR_STUDY ? 'study' : 'pages')
const out = join(root,'_build/castle-review')
await mkdir(out,{recursive:true})
const jobs = []
for (const r of records()) {
  if (!r.entry.preview || selected.length && !selected.includes(r.site.id)) continue
  const path = 'sites/'+r.site.id+'/scene.json'
  const src = JSON.parse(await readFile(join(root,path),'utf8').catch(()=>'{}'))
  if (src.finish !== 'castle') continue
  assert.deepEqual(JSON.parse(await readFile(join(stage,path),'utf8')),src,r.site.id+' viewer needs rebuilding')
  if (src.terrain) {
    const grid = 'sites/'+r.site.id+'/terrain.json'
    assert.deepEqual(JSON.parse(await readFile(join(stage,grid),'utf8')),
      JSON.parse(await readFile(join(root,grid),'utf8')),r.site.id+' terrain needs rebuilding')
  }
  assert.deepEqual(r.chapters.map(c=>c.key),src.views.map(v=>v.key),'Each stop should have a camera')
  jobs.push(r)
}
assert(jobs.length && (!selected.length || jobs.length === selected.length),'Missing castle to review')
const server = await serve(stage,0)
const baseURL = 'http://127.0.0.1:'+server.address().port
const errors = []
const results = []
let browser
try {
  browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge',args:['--enable-unsafe-swiftshader']})
  for (const {site,chapters,entry} of jobs) for (const phone of [false,true]) {
    const mode = phone ? 'phone' : 'desktop'
    const viewport = phone ? {width:390,height:844} : {width:1280,height:800}
    const {id} = site
    const report = join(out,id+'-'+mode+'.json')
    if (process.argv.includes('--resume')) {
      const card = await readFile(report,'utf8').then(JSON.parse,()=>null)
      if (card && card.visits===chapters.filter(c=>c.encounter).length) {
        const input = join(stage,'sites',id)
        const changed = await Promise.all(['Explore.html','viewer.js','viewer.css','scene.json','terrain.json']
          .map(name=>stat(join(input,name)).then(s=>s.mtimeMs,e=>e.code==='ENOENT'?0:Promise.reject(e))))
        const done = (await stat(report)).mtimeMs
        const images = chapters.flatMap(c=>(c.encounter?['past','present','visit']:['past','present'])
          .map(era=>join(out,[id,mode,c.key,era].join('-')+'.jpg')))
        const fresh = await Promise.all(images.map(file=>stat(file).then(
          s=>s.size>0 && s.mtimeMs>=Math.max(...changed) && s.mtimeMs<=done,()=>false)))
        if (fresh.every(Boolean)) {
          results.push(card)
          console.log('Retained',id,mode)
          continue
        }
      }
    }
    const page = await browser.newPage({baseURL,viewport,isMobile:phone,hasTouch:phone,
      reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block'})
    page.setDefaultTimeout(45000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if (msg.type()==='error') errors.push(msg.text())})
    page.on('response',res=>{if(res.status()>=400) errors.push(res.url())})
    const downloads = new Set()
    await page.route('**/*',route=>{
      const url = new URL(route.request().url())
      if (url.origin!==baseURL) {
        errors.push(url.origin)
        return route.abort()
      }
      if (url.pathname.includes('/castle-surfaces/')) downloads.add(url.pathname)
      return route.continue()
    })
    const press = selector=>phone ? page.tap(selector) : page.locator(selector).press('Enter')
    const image = clip => page.screenshot({clip,type:'jpeg',quality:90,animations:'disabled'})
    {
      const start = performance.now()
      await page.goto('/'+entry.preview)
      await page.locator('body.active[data-finish="castle"]').waitFor()
      const loadMs = Math.round(performance.now()-start)
      assert(downloads.size && [...downloads].every(s=>s.endsWith('-small.jpg')===phone))
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        document.getElementById('tour').scrollWidth<=document.getElementById('tour').clientWidth))
      const card = {id,mode,viewport,loadMs,files:downloads.size,pairs:[],visits:0}
      const stageBounds = await page.locator('#stage').boundingBox()
      for (const [i,{key,encounter}] of chapters.entries()) {
        if (i) await press('#next')
        assert.equal(await page.locator('article:visible').getAttribute('data-key'),key)
        if (i) assert.equal(new URL(page.url()).hash,'#'+key)
        const pair = []
        for (const era of ['past','present']) {
          if (await page.locator('#'+era).getAttribute('aria-pressed')!=='true') await press('#'+era)
          assert.equal(await page.locator('#'+era).getAttribute('aria-pressed'),'true')
          // Settle the draw and any on-demand portrait before recording it.
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
          if (era==='past') await page.waitForFunction(()=>document.body.dataset.household!=='loading')
          else if (encounter) {
            assert(await page.locator('#encounter').isHidden())
            assert.equal(await page.locator('body').getAttribute('data-household'),'hidden')
          }
          const jpg = await image(stageBounds)
          const name = [id,mode,key,era].join('-')+'.jpg'
          const meta = await sharp(jpg).metadata()
          // Sharp reads statistics from its input. Materialise the crop so
          // controls over a blank canvas cannot satisfy the contrast test.
          const centre = await sharp(jpg).extract({left:40,top:75,width:meta.width-80,height:meta.height-150}).raw().toBuffer({resolveWithObject:true})
          const stats = await sharp(centre.data,{raw:centre.info}).stats()
          assert(stats.channels.some(c=>c.stdev>8),name+' appears blank')
          await writeFile(join(out,name),jpg)
          pair.push(jpg)
          if (era==='past' && encounter) {
            assert.equal(await page.locator('#encounter').innerText(),encounter.label)
            await press('#encounter')
            await page.locator('body[data-household="detailed"]').waitFor()
            assert(await page.locator('article:visible [data-encounter]').isVisible())
            await writeFile(join(out,[id,mode,key,'visit'].join('-')+'.jpg'),await image())
            card.visits++
          }
        }
        // Some historically unchanged views can legitimately match.
        card.pairs.push({key,identical:pair[0].equals(pair[1])})
      }
      await press('#flight')
      assert(await page.locator('#eras').isHidden())
      await press('[data-move="forward"]')
      await page.keyboard.press('Escape')
      assert(await page.locator('#pad').isHidden())
      assert.deepEqual(errors,[])
      await page.goto('/'+entry.preview+'?lite&explore=1#'+chapters.at(-1).key)
      await page.locator('body.active[data-finish="lite"] #pad').waitFor()
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('[data-encounter]:not([hidden])').count(),0)
      assert.equal(await page.locator('article:visible').getAttribute('data-key'),chapters.at(-1).key)
      assert.deepEqual(errors,[])
      results.push(card)
      await writeFile(report,JSON.stringify(card,null,2)+'\n')
      console.log('PASS',id,mode,card.pairs.length,'pairs,',loadMs,'ms to controls,',downloads.size,'textures')
    }
    await page.close()
  }
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
const html = ['<!doctype html><html lang="en-GB"><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>Welsh castles · Review</title>',
  '<style>body{background:#192520;color:#f5f3e9;max-width:1480px;margin:2vw;font:16px/1.5 system-ui}a{color:#b6ddce}article{display:flex;gap:1vw}figure{margin:0;width:49%}img{width:100%}h1,h2{font-family:Georgia,serif}h2{text-transform:capitalize}nav{display:flex;flex-wrap:wrap;gap:1em}</style>',
  '<h1>Welsh castles · Matched views</h1><p>Reconstructions in progress. The phone views use emulation. Open a picture for the full frame.</p><nav>',
  ...results.map(({id,mode})=>'<a href="#'+id+'-'+mode+'">'+id+' · '+mode+'</a>'),'</nav>']
for (const {id,mode,pairs} of results) {
  const label = id+'-'+mode
  html.push('<h2 id="'+label+'">'+id+' · '+mode+'</h2>')
  for (const {key} of pairs) {
    html.push('<h3>'+key+'</h3><article>')
    for (const era of ['past','present']) {
      const file = label+'-'+key+'-'+era+'.jpg'
      const title = era==='past' ? 'Reconstruction' : 'Surviving fabric'
      html.push('<figure><figcaption>'+title+'</figcaption><a href="'+file+'"><img loading="lazy" alt="'+id+' '+key+' '+title+'" src="'+file+'"></a></figure>')
    }
    html.push('</article>')
  }
}
await writeFile(join(out,'index.html'),html.join('\n')+'</html>\n')
console.log('Review saved to',out)
