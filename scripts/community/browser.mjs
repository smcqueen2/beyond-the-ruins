// node scripts/community/browser.mjs [_build/pages | _build/samples]
// Exercise the shipped HTML and response headers. No live network access or account needed.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { basename, resolve } from 'node:path'
import { serve } from './server.mjs'

const { chromium } = createRequire(new URL('../../castles/ogmore/threejs/package.json', import.meta.url))('playwright-core')
const target = resolve(process.argv[2] || '_build/pages')
const samples = basename(target) === 'samples'
const server = await serve(target, 0)
const origin = 'http://127.0.0.1:' + server.address().port
const errors = []
let browser

async function newPage(mobile, javaScriptEnabled = true) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 820 }
  const page = await browser.newPage({ viewport, baseURL: origin, isMobile: mobile, hasTouch: mobile,
    reducedMotion: 'reduce', javaScriptEnabled, serviceWorkers: 'block' })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(page.url() + ' ' + error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  page.on('console', line => {
    if (/Content Security Policy|^CSP violation/i.test(line.text())) errors.push(line.text())
  })
  await page.addInitScript(() => {
    addEventListener('securitypolicyviolation', event => console.error('CSP violation', event.effectiveDirective, event.blockedURI))
  })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin) return route.continue()
    if (url.origin === 'https://tiles.versatiles.org') return route.abort()
    errors.push('Unexpected network request to ' + url.origin)
    return route.abort()
  })
  return page
}

async function checkWidth(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow on ' + page.url())
}

async function checkSorting(page, records) {
  const area = page.getByRole('combobox', { name: 'Area', exact: true })
  const sort = page.getByRole('combobox', { name: 'Sort by' })
  const cards = page.locator('#ruin-grid .ruin:visible')
  const names = () => cards.locator('h3').allTextContents()
  const collator = new Intl.Collator('en-GB', { numeric: true })
  const featuredId = await page.evaluate(() => catalogue.featuredId)
  const featured = records.find(r => r.id === featuredId)
  if (featuredId && !samples) assert(featured, 'Unknown featured site ' + featuredId)
  function pin(list) {
    const index = list.indexOf(featured?.name)
    return index < 0 ? list : [featured.name, ...list.toSpliced(index, 1)]
  }
  const alphabetical = records.map(r => r.name).sort(collator.compare)
  assert.equal(await page.getByRole('combobox').count(), 2)
  assert.deepEqual(await names(), pin(alphabetical))
  const badge = cards.locator('.featured-label')
  assert.equal(await badge.count(), featured ? 1 : 0)
  if (featured) {
    assert.equal(await cards.first().locator('.featured-label').innerText(), 'Featured')
    const link = cards.first().locator('a.ruin-card')
    assert.equal(await link.getAttribute('href'), featured.page)
    const border = card => card.locator('a.ruin-card').evaluate(el => getComputedStyle(el).borderColor)
    assert.notEqual(await border(cards.first()), await border(cards.nth(1)))
  }
  await area.focus()
  await page.keyboard.press('Tab')
  assert(await sort.evaluate(control => control === document.activeElement))
  await page.keyboard.press('Tab')
  assert(await cards.first().locator('a.ruin-card:focus-visible').isVisible())
  await sort.press('ArrowDown')
  assert.deepEqual(await names(), pin(alphabetical.toReversed()))
  const origins = await page.evaluate(() => catalogue.origins)
  const dated = records.filter(r => origins[r.id]).sort((a, b) => collator.compare(a.name, b.name))
  const undated = records.filter(r => !origins[r.id]).map(r => r.name).sort(collator.compare)
  if (samples) assert(undated.includes('sample-planned'))
  else for (const [id, { sortYear, label }] of Object.entries(origins)) {
    assert(records.some(record => record.id === id), 'Unknown building date id ' + id)
    assert(Number.isInteger(sortYear) && label.trim(), 'Invalid building date for ' + id)
  }
  for (const [order, direction] of [['oldest', 1], ['newest', -1]]) {
    await sort.selectOption(order)
    const expected = dated.toSorted((a, b) => direction * (origins[a.id].sortYear - origins[b.id].sortYear))
    assert.deepEqual(await names(), pin([...expected.map(r => r.name), ...undated]))
    const first = featured || expected[0]
    assert((await cards.first().locator('.card-area').innerText()).startsWith(origins[first.id]?.label || 'Date unknown'))
    assert(await page.locator('#clear-filters').isHidden())
    await checkWidth(page)
  }
  if (featured) {
    const other = records.find(r => r.area !== featured.area).area
    await area.selectOption(other)
    assert.equal(await badge.count(), 0)
    assert.equal(await cards.count(), records.filter(r => r.area === other).length)
  }
  await area.selectOption('Bridgend')
  await page.reload()
  assert.equal(await sort.inputValue(), 'newest')
  assert.equal(await area.inputValue(), 'Bridgend')
  const bridgend = await names()
  assert.equal(bridgend.length, records.filter(r => r.area === 'Bridgend').length)
  const local = ['Candleston Castle', 'Kenfig Castle', 'Newcastle Castle', 'Coity Castle', 'Ogmore Castle']
  assert.deepEqual(bridgend.filter(name => local.includes(name)), pin(local))
  await page.locator('#clear-filters').click()
  assert.equal(await sort.inputValue(), 'newest')
  assert.equal(await cards.count(), records.length)
  await page.goto('/?country=old&type=old&period=old&sort=invalid#explore')
  assert.deepEqual(await names(), pin(alphabetical))
  await sort.selectOption('oldest')
  assert.equal(new URL(page.url()).search, '?sort=oldest')
}

async function catalogueChecks(page, mobile) {
  const home = await page.goto('/')
  assert.match(home.headers()['content-security-policy'], /default-src 'self'/)
  assert.equal(await page.locator('script:not([src])').count(), 0)
  const records = await page.evaluate(() => catalogue.ruins)
  assert.equal(await page.locator('#ruin-grid a.ruin-card').count(), records.length)
  const video = page.locator('#hero-video')
  assert.equal(await page.locator('#film-control, .hero button').count(),0)
  // The silent banner follows visibility even when reduced motion is on.
  const playing = (previous = 0) => page.waitForFunction(time => {
    const film = document.querySelector('#hero-video')
    return !film.paused && film.currentTime > 0 && film.currentTime !== time
  }, previous, {timeout:30000})
  await playing()
  assert(await video.evaluate((film, small) => film.loop && film.muted && film.playsInline && !film.controls
    && film.getAttribute('src') === (small ? film.dataset.mobileSrc : film.dataset.src), mobile))
  // Unrelated connection events should leave playback alone.
  await page.evaluate(()=>navigator.connection?.dispatchEvent(new Event('change')))
  assert(await video.evaluate(film => !film.paused))
  assert.equal(await page.locator('#hero-tour').getAttribute('href'), 'castles/ogmore/threejs/Ogmore.html#entrance')
  assert.equal(await page.locator('.hero .button').getAttribute('href'), '#explore')
  // No click, tap or keypress should be needed to resume after scrolling.
  await page.locator('#explore').evaluate(heading => heading.scrollIntoView())
  await page.waitForFunction(() => {
    const film = document.querySelector('#hero-video')
    return film.getBoundingClientRect().bottom <= 0 && film.paused
  })
  const pausedAt = await video.evaluate(film => film.currentTime)
  assert(pausedAt > 0, 'Leaving the viewport should retain the playhead')
  await page.evaluate(() => scrollTo(0, 0))
  await playing(pausedAt)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await playing(await video.evaluate(film => film.currentTime))
  await page.emulateMedia({reducedMotion:'reduce'})
  await playing(await video.evaluate(film => film.currentTime))
  assert.equal(await page.locator('.site-footer a').first().getAttribute('href'), 'https://github.com/smcqueen2/beyond-the-ruins')
  assert.match(await page.locator('#contribute .button').getAttribute('href'), /template=propose\.yml/)
  await checkWidth(page)
  await checkSorting(page, records)
  await page.locator('#area').selectOption('Bridgend')
  await page.locator('#q').fill('ogmore')
  await page.waitForURL(url => url.searchParams.get('q') === 'ogmore')
  const select = locator => mobile ? locator.tap() : locator.press('Enter')
  await select(page.locator('#view-map'))
  assert(await page.locator('#sort').isHidden())
  assert.equal(new URL(page.url()).searchParams.get('sort'), 'oldest')
  await select(page.locator('#view-list'))
  assert.equal(await page.locator('#sort').inputValue(), 'oldest')
  assert.equal(await page.locator('#ruin-grid .ruin:visible h3').innerText(), 'Ogmore Castle')
  await select(page.locator('#view-map'))
  await page.getByText(/Map detail unavailable/).waitFor()
  await select(page.locator('[data-ruin="ogmore"]'))
  await select(page.locator('.map-preview a.ruin-card'))
  await page.locator('#ruin-detail').waitFor()
  assert.equal(new URL(page.url()).pathname, '/castles/ogmore/')
  await checkWidth(page)
  await select(page.getByRole('link', { name: 'About', exact: true }))
  await page.locator('.about-links').waitFor()
  assert.equal(await page.locator('main h2').count(), 1)
  for (const [name, href] of [
    ['Beyond the Ruins on GitHub', 'https://github.com/smcqueen2/beyond-the-ruins'],
    ['Steve on LinkedIn', 'https://www.linkedin.com/in/stephenmcqueen']
  ]) {
    const link = page.getByRole('link', { name, exact: true })
    assert.equal(await link.getAttribute('href'), href)
    await link.locator('img').evaluate(img => img.decode())
  }
  await checkWidth(page)
  await select(page.getByRole('link', { name: 'Privacy', exact: true }))
  await page.waitForURL('/credits.html#privacy')
  await page.locator('#privacy').waitFor()
  for (const section of ['credits', 'privacy']) {
    await page.goto('/about.html#' + section)
    await page.waitForURL('/credits.html#' + section)
    assert(await page.locator('#' + section).isVisible())
  }
  await select(page.locator('.site-credits summary'))
  const credits = page.locator('.site-credits li')
  assert.equal(await credits.count(), records.length)
  const authors = (await credits.allTextContents()).join('\n')
  for (const {image, contributors = []} of records) {
    for (const name of contributors) assert(authors.includes(name))
    if (image) assert(authors.includes(image.author))
  }
  await checkWidth(page)
  return records
}

async function visit(page, record, key) {
  await page.goto('/ruin.html?' + key + '=' + record.id)
  await page.locator('#ruin-detail').waitFor()
  assert.equal(await page.locator('#ruin-name').textContent(), record.name)
  assert.equal(await page.locator('.confidence-note').count(), record.confidence.length)
  const issue = new URL(await page.locator('#suggest-correction').getAttribute('href'))
  assert.equal(issue.searchParams.get('template'), 'correction.yml')
  assert(issue.searchParams.get('site').includes(record.id))
  await checkWidth(page)
  return page.locator('#ruin-detail .detail-links a:visible').evaluateAll(links => links.map(link => link.href))
}

async function checkRuinActions(page) {
  await page.goto('/ruin.html?site=chepstow')
  const actions = page.locator('#ruin-detail .detail-links a:visible')
  assert.deepEqual(await actions.evaluateAll(links => links.map(a => a.id)),
    ['ruin-viewer', 'ruin-guide', 'ruin-preview', 'ruin-visit'])
  await page.locator('.back-link').focus()
  await page.keyboard.press('Tab')
  assert(await page.locator('#ruin-viewer:focus-visible').isVisible())
  const viewport = page.viewportSize()
  for (const width of [320, 360, viewport.width]) {
    await page.setViewportSize({ ...viewport, width })
    await checkWidth(page)
    const boxes = await actions.evaluateAll(links => links.map(a => a.getBoundingClientRect().toJSON()))
    const [tour, guide, explore, visit] = boxes
    assert(boxes.every(box => box.height >= 44), 'Small tap target at ' + width)
    assert(tour.bottom < guide.top && explore.bottom < visit.top, 'Tour and visitor link need their own rows')
    assert.equal(tour.width, visit.width)
    assert.equal(guide.width, explore.width)
    assert.equal(guide.height, explore.height)
    if (width === 320) assert(guide.bottom < explore.top, 'Stack choices on narrow screens')
    else assert.equal(guide.top, explore.top, 'Keep the guide and free exploration together at ' + width)
  }
}

async function communityChecks(page, record) {
  const links = await visit(page, record, 'site')
  const viewer = record.destination || record.preview
  const withTour = record.preview && record.guide
  const expected = [viewer, record.guide, withTour && record.preview+'?explore=1', record.visit]
    .filter(Boolean).map(path => new URL(path, origin).href)
  assert.deepEqual(links, expected, record.id + ' should link only to available resources')
  if (withTour) {
    assert.equal(await page.locator('#ruin-viewer.primary .viewer-label').innerText(),
      record.destination ? 'Take the 3D tour' : 'Preview the 3D tour')
  }
  if (!record.image) assert(await page.locator('#ruin-detail figure').isHidden())
  if (!record.location) assert.match(await page.locator('.site-facts').innerText(), /withheld or unknown/)
  if (record.guide) {
    await page.goto('/' + record.guide)
    await checkWidth(page)
    assert.equal(await page.locator('header h1').textContent(), record.name)
    assert.equal(await page.locator('header a').getAttribute('href'), '../../' + record.page)
    assert.equal(await page.locator('a.scene').count(), viewer ? await page.locator('article').count() : 0)
  }
  if (!viewer) return
  const opening = record.guide && await page.locator('article#entrance > p').allTextContents()
  const start = performance.now()
  if (record.guide) await page.locator('a.scene').first().click()
  else await page.goto('/' + viewer)
  // Initial shader compilation on software WebGL can take longer than an
  // ordinary interaction. Fail on the fallback immediately, and report
  // slow loads without extending the timeout for navigation or controls.
  await page.locator('body.active #stage:visible,#retry:visible').first().waitFor({timeout:60000})
  assert(await page.locator('body.active #stage').isVisible(),record.id+' 3D viewer failed to start')
  const elapsed = Math.round(performance.now()-start)
  if (elapsed>12000) console.warn(record.id+' took '+elapsed+' ms to reach the stage')
  await checkWidth(page)
  assert.equal(new URL(page.url()).pathname, '/' + viewer)
  if (record.guide) {
    if (await page.locator('body[data-tour]').count()) {
      assert.equal(new URL(page.url()).hash,'#entrance')
      assert.deepEqual(await page.locator('article:visible .chapter > p').allTextContents(),opening)
      assert.equal(await page.locator('article:visible a.guide').getAttribute('href'),'Guide.html#entrance')
    }
    if (await page.locator('#next').isVisible()) await page.locator('#next').tap()
    const key = await page.locator('#reading article:visible').getAttribute('data-key')
    await page.locator('#reading article:visible a.guide').tap()
    await page.waitForURL(url => url.pathname === '/' + record.guide && url.hash === '#' + key)
    assert(await page.locator('article[id="' + key + '"]').isVisible())
  }
}

async function checkTourLoading(mobile) {
  const page = await newPage(mobile)
  // Stall each cold-load stage independently, then exercise its failure path.
  for (const file of ['viewer.js', 'scene.json']) {
    const gate = Promise.withResolvers()
    await page.route('**/' + file, async route => {
      await gate.promise
      await route.abort()
    }, { times: 1 })
    try {
      await page.goto('/sites/aberystwyth/Explore.html', { waitUntil: 'commit' })
      const loading = page.locator('body.loading #fallback')
      await loading.locator(file === 'viewer.js' ? '#building' : 'progress').waitFor()
      assert.deepEqual(await loading.boundingBox(), { x: 0, y: 0, ...page.viewportSize() }, file)
      assert(await page.locator('header').isHidden())
      assert(await page.locator('#tour').isHidden())
      await page.keyboard.press('Tab')
      assert(await loading.locator('a:focus').isVisible())
    } finally {
      gate.resolve()
    }
    await page.locator('#reading article').first().waitFor()
    assert(await page.locator('header').isVisible())
    assert(await page.locator('#building').isHidden())
  }
  await page.close()
}

async function fallbacks(record) {
  const plain = await newPage(true, false)
  await plain.goto('/' + record.guide)
  assert(await plain.locator('article').first().isVisible())
  const guide = await plain.locator('article').evaluateAll(items=>items.map(a=>({
    key:a.id, title:a.querySelector('h2')?.textContent,
    paragraphs:[...a.querySelectorAll(':scope > p')].map(p=>p.textContent),
    visit:a.querySelector('aside p')?.textContent,
    scene:a.querySelector('a.scene')?.getAttribute('href'),
    links:[...a.querySelectorAll('details a')].map(link=>link.getAttribute('href'))
  })))
  await plain.goto('/' + (record.destination || record.preview))
  const count = await plain.locator('#reading article:visible').count()
  assert(count > 0)
  if (await plain.locator('body[data-tour]').count()) {
    assert.equal(guide.length,count,record.id+' incomplete script-free reader')
    const tour = await plain.locator('#reading article:visible').evaluateAll(items=>items.map(a=>({
      key:a.dataset.key, title:a.querySelector('h2').textContent,
      paragraphs:[...a.querySelectorAll('.chapter > p')].map(p=>p.textContent),
      visit:a.querySelector('.encounter p')?.textContent,
      guide:a.querySelector('a.guide').getAttribute('href'),
      links:[...a.querySelectorAll('details a')].map(link=>link.getAttribute('href'))
    })))
    for (const [i,chapter] of guide.entries()) {
      const {scene,links,...text}=chapter
      const {guide:back,links:references,...transcript}=tour[i]
      const label=record.id+'#'+chapter.key
      assert.deepEqual(text,transcript,label+' transcript')
      assert.equal(scene,'Explore.html#'+chapter.key,label)
      assert.equal(back,'Guide.html#'+chapter.key,label)
      assert(links.length && links.every(href=>references.includes(href)),label+' missing evidence')
    }
  }
  await plain.close()
  const unsupported = await newPage(true)
  await unsupported.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await unsupported.goto('/' + (record.destination || record.preview))
  await unsupported.locator('#retry').waitFor()
  assert.equal(await unsupported.locator('#reading article:visible').count(), count)
  await unsupported.close()
}

try {
  browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', args: ['--enable-unsafe-swiftshader'] })
  const desktop = await newPage(false)
  const records = await catalogueChecks(desktop, false)
  const original = records.filter(r => !r.community)
  const community = records.filter(r => r.community)
  assert(original.length >= 28)
  for (const record of original) {
    const links = await visit(desktop, record, 'castle')
    assert.deepEqual(await visit(desktop, record, 'site'), links, 'Legacy bookmark mismatch at ' + record.id)
  }
  await desktop.goto('/ruin.html?site=invalid_id')
  await desktop.locator('#missing-ruin').waitFor()
  await desktop.close()

  const mobile = await newPage(true)
  await catalogueChecks(mobile, true)
  await checkRuinActions(mobile)
  if (samples) {
    for (const id of ['sample-planned','sample-guide','sample-preview','valley-abbey','riverside-mill','desert-court','terrace-house']) {
      assert(community.some(record => record.id === id), 'Missing test record ' + id)
    }
    await mobile.goto('/?view=map&q=sample-planned#explore')
    await mobile.getByText(/No public map locations/).waitFor()
    assert(await mobile.locator('#ruin-map').isHidden())
  } else {
    assert(!community.some(record => record.draft), 'Draft on the production site')
    await checkTourLoading(false)
    await checkTourLoading(true)
    for (const id of ['ogmore', 'harlech', 'coity', 'newcastle']) {
      await mobile.goto('/castles/' + id + '/threejs/Guide.html')
      await checkWidth(mobile)
      assert(await mobile.locator('a.scene').count() > 1)
      assert.equal(await mobile.locator('a[href*="template=correction.yml"]').count(), 1)
    }
  }
  for (const record of community) await communityChecks(mobile, record)
  await mobile.close()
  for (const record of community) if (record.guide && record.preview) await fallbacks(record)
  assert.deepEqual(errors, [])
  console.log('PASS', basename(target), original.length, 'bookmark pairs and', community.length,
    'community sites, desktop and touch emulation, offline map, headers and links')
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
