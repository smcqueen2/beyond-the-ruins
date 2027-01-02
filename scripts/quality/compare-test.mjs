// Test the comparison file from disk, offline, with keyboard and touch.
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const root=resolve(import.meta.dirname,'../..')
const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const file=resolve(process.argv[2]||join(root,'_build/Before-and-after.html'))
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio']})
try {
  const page=await browser.newPage({hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/^https?:/,r=>{errors.push('Remote request');return r.abort()})
  await page.goto(pathToFileURL(file).href)
  const total=await page.locator('#castle option').count()
  assert(total>1)
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:800})
    for(const layout of ['phone','desktop']){
      await page.selectOption('#layout',layout)
      for(const era of ['present','past']){
        await page.selectOption('#era',era)
        // Apply the site's own change handler and decode every referenced picture.
        const count=await page.evaluate(async({layout,era})=>{
          const menu=document.querySelector('#castle')
          let count=0
          for(let index=0;index<menu.options.length;index++){
            menu.selectedIndex=index
            menu.dispatchEvent(new Event('change'))
            const frames=Array.from(document.querySelectorAll('article img'))
            if(frames.length!==(menu.value==='ogmore'?2:3))throw Error(menu.value+' count')
            for(const frame of frames.slice(0,2)){
              await frame.decode()
              if((frame.naturalWidth>frame.naturalHeight)!==(layout==='desktop')||
                 !frame.alt.includes(era==='past'?'First reconstruction':'Present day'))throw Error(frame.alt)
              count++
            }
            if(document.documentElement.scrollWidth>innerWidth)throw Error(menu.value+' overflow')
          }
          return count
        },{layout,era})
        assert.equal(count,total*2)
      }
    }
    await page.locator('#next').tap()
    assert.equal(await page.locator('#castle').evaluate(s=>s.selectedIndex),0)
    await page.locator('#prev').press('Enter')
    assert.equal(await page.locator('#castle').evaluate(s=>s.selectedIndex),total-1)
    await page.locator('article button').first().tap()
    assert(await page.locator('dialog').isVisible())
    await page.keyboard.press('Escape')
    assert(!await page.locator('dialog').isVisible())
    console.log(width,total*8,'opening images, controls, zoom and layout passed')
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
