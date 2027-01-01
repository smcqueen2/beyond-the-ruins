// node scripts/reconstructions/review.mjs [site-id ...] after npm run build
import assert from 'node:assert/strict'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {root,records} from '../community/content.mjs'
import {serve} from '../community/server.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium} = require('playwright-core')
const sharp = require('sharp')
const selected = process.argv.slice(2)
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
  for (const phone of [false,true]) {
    const mode = phone ? 'phone' : 'desktop'
    const viewport = phone ? {width:390,height:844} : {width:1280,height:800}
    const page = await browser.newPage({baseURL,viewport,isMobile:phone,hasTouch:phone,
      reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block'})
    page.setDefaultTimeout(90000)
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
    async function settle() {
      // Give the new camera one draw to cull distant groups and request
      // nearby faces. A paused scene can redraw again as they arrive.
      const state = await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
        requestAnimationFrame(()=>done(document.body.dataset.household)))))
      if (state!=='loading') return state
      await page.locator('body:not([data-household=loading])').waitFor()
      const loaded = await page.locator('body').getAttribute('data-household')
      assert.equal(loaded,'detailed',page.url()+' lost a nearby portrait')
      return loaded
    }
    const image = async immersive => {
      // A full-window stage has controls over it. Keep an unoccluded render
      // for the matched plates and save the actual guided layout separately.
      if (!immersive) return page.locator('#stage').screenshot({type:'jpeg',quality:90,animations:'disabled'})
      return page.screenshot({type:'jpeg',quality:90,animations:'disabled',style:'body.active :is(header,main){visibility:hidden!important}'})
    }
    for (const {site,chapters,entry} of jobs) {
      const {id} = site
      downloads.clear()
      const start = performance.now()
      await page.goto('/'+entry.preview)
      await page.locator('body.active[data-finish="castle"]').waitFor()
      const loadMs = Math.round(performance.now()-start)
      assert(downloads.size && [...downloads].every(s=>/-small\.(?:jpg|bin)$/.test(s)===phone))
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        document.getElementById('tour').scrollWidth<=document.getElementById('tour').clientWidth))
      const card = {id,mode,viewport,loadMs,files:downloads.size,pairs:[]}
      // A full-screen tour opens with a present-day invitation.
      const immersive = await page.locator('body[data-tour]').count()
      if (immersive) {
        assert.equal(await page.locator('article:visible').getAttribute('data-key'),'entrance')
        assert.equal(await page.locator('#present').getAttribute('aria-pressed'),'true')
        await writeFile(join(out,id+'-'+mode+'-entrance.jpg'),await page.screenshot({type:'jpeg',quality:91}))
        await press('#next')
      }
      for (const [i,{key}] of chapters.entries()) {
        if (i) await press('#next')
        assert.equal(await page.locator('article:visible').getAttribute('data-key'),key)
        if (i || immersive) assert.equal(new URL(page.url()).hash,'#'+key)
        if (immersive && i===0) {
          await settle()
          await writeFile(join(out,id+'-'+mode+'-guided.jpg'),await page.screenshot({type:'jpeg',quality:91}))
        }
        const pair = []
        let household
        for (const era of ['past','present']) {
          if (await page.locator('#'+era).getAttribute('aria-pressed')!=='true') await press('#'+era)
          assert.equal(await page.locator('#'+era).getAttribute('aria-pressed'),'true')
          if (immersive) {
            const state = await settle()
            if (era==='past') household = state
            else assert(!state || state==='hidden',id+'/'+key+' residents visible in present')
          }
          const jpg = await image(immersive)
          const name = [id,mode,key,era].join('-')+'.jpg'
          const meta = await sharp(jpg).metadata()
          // Sharp reads statistics from its input. Materialise the crop so
          // controls over a blank canvas cannot satisfy the contrast test.
          const centre = await sharp(jpg).extract({left:40,top:75,width:meta.width-80,height:meta.height-150}).raw().toBuffer({resolveWithObject:true})
          const stats = await sharp(centre.data,{raw:centre.info}).stats()
          assert(stats.channels.some(c=>c.stdev>8),name+' appears blank')
          await writeFile(join(out,name),jpg)
          pair.push(jpg)
        }
        // Some historically unchanged views can legitimately match.
        card.pairs.push({key,household,identical:pair[0].equals(pair[1])})
      }
      if (immersive) {
        await press('#next')
        await page.locator('#endTour:visible').waitFor()
        await press('#replay')
        assert.equal(await page.locator('body').getAttribute('data-stop'),'entrance')
      }
      await press(immersive ? '#fly' : '#flight')
      assert(await page.locator('#eras').isHidden())
      if (immersive && !phone) await page.keyboard.press('w')
      else await press(immersive ? '[data-fly="w"]' : '[data-move="forward"]')
      await page.keyboard.press('Escape')
      assert(await page.locator('#pad').isHidden())
      assert.deepEqual(errors,[])
      await page.goto('/'+entry.preview+'?lite&explore=1#'+chapters.at(-1).key)
      await page.locator(immersive ? 'body.active.flying[data-finish="lite"]' : 'body.active[data-finish="lite"] #pad').waitFor()
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('article:visible').getAttribute('data-key'),chapters.at(-1).key)
      assert.deepEqual(errors,[])
      results.push(card)
      await writeFile(join(out,id+'-'+mode+'.json'),JSON.stringify(card,null,2)+'\n')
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
