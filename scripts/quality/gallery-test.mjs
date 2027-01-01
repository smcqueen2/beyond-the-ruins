// Verify the exported file itself with no HTTP server or network access.
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'../..')
const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const file=resolve(process.argv[2]||join(root,'_build/Castle-comparison.html'))
const {sites}=JSON.parse(readFileSync(join(root,'_build/quality/report.json'),'utf8'))
const rows=sites.map(({id,name,ratings,stops})=>({id,name,ratings,keys:stops.slice(1)}))
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio']})
try{
  const page=await browser.newPage({reducedMotion:'reduce',hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/^https?:/,r=>{errors.push('Remote request');return r.abort()})
  await page.goto(pathToFileURL(file).href,{timeout:90000})
  await page.waitForSelector('#site')
  assert.equal(await page.locator('#site option').count(),sites.length)
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:width>900?840:844})
    await page.locator('#samples summary').press('Enter')
    await page.locator('#pairs img').first().waitFor()
    const report=await page.evaluate(async rows=>{
      const $=s=>document.querySelector(s)
      const fit=()=>document.documentElement.scrollWidth<=innerWidth+1
      const select=$('#site')
      let frames=0,stops=0
      for(const {id,name,keys,ratings} of rows){
        select.value=id
        select.dispatchEvent(new Event('change'))
        if($('#selected').textContent!==name)throw Error('Wrong castle '+id)
        if(Array.from(document.querySelectorAll('#grades td'),td=>td.textContent[0]).join('')!==ratings)throw Error('Wrong ratings '+id)
        for(const mode of ['phone','desktop']){
          $('button[data-mode='+mode+']').click()
          const listed=Array.from(document.querySelectorAll('#pairs li'),n=>n.dataset.key)
          if(listed.join()!==keys.join())throw Error('Wrong stop order '+id)
          const thumbs=Array.from(document.querySelectorAll('#pairs img'))
          if(thumbs.length!==keys.length*2)throw Error('Missing samples '+id)
          await Promise.all(thumbs.map(img=>img.decode()))
          stops+=keys.length
          for(const era of ['present','past']){
            $('button[data-era='+era+']').click()
            const a=$('#photo0 img'),b=$('#photo1 img')
            await Promise.all([a.decode(),b.decode()])
            if(!fit()||!a.naturalWidth||!b.naturalWidth||!a.alt.includes(name)||!b.alt.includes('Ogmore'))throw Error('Comparison '+id+' '+mode+' '+era)
            frames++
          }
        }
      }
      return {frames,stops}
    },rows)
    assert.equal(report.frames,4*sites.length)
    await page.locator('#samples summary').press('Enter')
    await page.locator('#pairs img').first().waitFor({state:'detached'})
    await page.locator('#photo0').press('Enter')
    await page.locator('#zoom[open]').waitFor()
    await page.locator('#size').tap()
    const before=await page.locator('#full').getAttribute('alt')
    await page.locator('#swap').tap()
    assert.notEqual(before,await page.locator('#full').getAttribute('alt'))
    await page.keyboard.press('Escape')
    await page.locator('#next').focus()
    const selected=await page.locator('#site').inputValue()
    await page.keyboard.press('ArrowRight')
    assert.notEqual(selected,await page.locator('#site').inputValue())
    await page.keyboard.press('ArrowLeft')
    assert.equal(selected,await page.locator('#site').inputValue())
    await page.locator('#filter').selectOption({index:1})
    assert(await page.locator('#site option').count()>0)
    await page.locator('#filter').selectOption({index:0})
    await page.locator('#sort').selectOption('priority')
    await page.locator('#about').tap()
    await page.locator('#guide summary').tap()
    assert.equal(await page.locator('#requirements h3').count(),12)
    await page.locator('#guide summary').tap()
    await page.keyboard.press('Escape')
    console.log(width,report,'comparisons, stop pairs, keyboard, touch, zoom, sorting, filters passed')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
