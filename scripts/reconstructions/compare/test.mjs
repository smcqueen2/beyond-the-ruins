// Test the locally staged comparison without a public preview or fixed port.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {records, root} from '../../community/content.mjs'
import {serve} from '../../community/server.mjs'
import {loadModel} from '../../heritage/model.mjs'

const require = createRequire(join(root, 'castles/ogmore/threejs/package.json'))
const {chromium} = require('playwright-core')
const studies = []
for (const {site, dir, entry, chapters} of records()) {
  if (!entry.preview) continue
  const {scene} = await loadModel(dir, chapters)
  if (scene.finish === 'castle') studies.push({id:site.id, chapters})
}
assert(studies.length, 'No castle studies found')

const server = await serve(join(root, '_build/overnight-preview'), 0)
const origin = 'http://127.0.0.1:'+server.address().port
const home = origin+'/castle-review/compare.html'
let browser
try {
  browser = await chromium.launch({channel:process.env.CHANNEL || 'msedge'})
  for (const width of [1366, 390, 320]) {
    const phone = width < 500
    const page = await browser.newPage({
      viewport:{width, height:phone ? 844 : 890}, deviceScaleFactor:1,
      reducedMotion:'reduce', serviceWorkers:'block', hasTouch:phone, isMobile:phone
    })
    const errors = []
    page.setDefaultTimeout(60000)
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await page.route('**/*', route => {
      const url = route.request().url()
      if (new URL(url).origin === origin) return route.continue()
      errors.push(url)
      return route.abort()
    })
    const loc = id => page.locator('#'+id)
    async function fits() {
      await page.locator('#frame[aria-busy=false]').waitFor()
      assert(await page.evaluate(() => {
        const past = document.querySelector('#past'), now = document.querySelector('#now')
        return document.documentElement.scrollWidth <= innerWidth && past.naturalWidth > 0 &&
          past.naturalWidth === now.naturalWidth && past.naturalHeight === now.naturalHeight
      }), 'Overflow or mismatched images at '+page.url())
    }
    await page.goto(home)
    await fits()
    assert.equal(await page.locator('#castle option').count(), studies.length)
    await page.screenshot({path:join(root, '_build/castle-review', 'compare-'+width+'.jpg'),
      type:'jpeg', quality:88, fullPage:true})

    await loc('amount').press('End')
    assert.equal(await loc('amount').inputValue(), '100')
    await loc('amount').press('Home')
    assert.equal(await loc('amount').inputValue(), '0')
    await loc('split').press('Enter')
    assert.equal(await loc('amount').inputValue(), '50')
    if (phone) {
      await loc('allNow').tap()
      assert.equal(await loc('amount').inputValue(), '0')
      await loc('split').tap()
      await loc('phone').check()
    } else {
      const box = await loc('frame').boundingBox()
      await page.mouse.move(box.x+box.width*.5, box.y+box.height*.5)
      await page.mouse.down()
      await page.mouse.move(box.x+box.width*.75, box.y+box.height*.5, {steps:12})
      await page.mouse.up()
      assert(Number(await loc('amount').inputValue()) > 70)
    }

    const mode = phone ? 'phone' : 'desktop'
    for (const {id, chapters} of studies) {
      await loc('castle').selectOption(id)
      await fits()
      assert.equal(await page.locator('#stop option').count(), chapters.length)
      assert.equal(await loc('stop').inputValue(), chapters[0].key)
      const {key, sources} = chapters.at(-1)
      await loc('stop').selectOption(key)
      await fits()
      const prefix = [id, mode, key].join('-')
      assert.equal(await loc('past').getAttribute('src'), prefix+'-past.jpg')
      assert.equal(await loc('now').getAttribute('src'), prefix+'-present.jpg')
      assert.equal(await loc('explore').getAttribute('href'), '../sites/'+id+'/Explore.html#'+key)
      assert.equal(await loc('guide').getAttribute('href'), '../sites/'+id+'/Guide.html#'+key)
      assert.equal(await page.locator('#sources a').count(), sources.length)
      assert.equal(page.url(), home+'#site='+id+'&stop='+key+'&size='+mode)
    }
    assert(await loc('next').isDisabled())
    await loc('sourceTitle').click()
    await page.locator('summary').last().click()
    await fits()
    const before = page.url()
    await page.reload()
    await fits()
    assert.equal(page.url(), before)
    assert.equal(await loc('phone').isChecked(), phone)
    if (studies.length > 1) {
      const second = studies[1]
      await loc('castle').selectOption(second.id)
      await loc('prev').press('Enter')
      await fits()
      assert.equal(await loc('stop').inputValue(), studies[0].chapters.at(-1).key)
      if (phone) await loc('next').tap()
      else await loc('next').press('Enter')
      await fits()
      assert.equal(await loc('castle').inputValue(), second.id)
      assert.equal(await loc('stop').inputValue(), second.chapters[0].key)
    }
    assert.deepEqual(errors, [])
    console.log('PASS local comparison, keyboard, deep links and citations', width, studies.length, 'castles')
    await page.close()
  }
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
