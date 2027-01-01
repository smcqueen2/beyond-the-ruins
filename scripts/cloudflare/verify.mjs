// node scripts/cloudflare/verify.mjs https://beyond-the-ruins.pages.dev/
// node scripts/cloudflare/verify.mjs --local
// Read-only. Test the curated visitor files, not the large review archive.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { gunzipSync } from 'node:zlib'
import { production, productionBuild, verifiedHome, verification } from './analytics.mjs'

const args = process.argv.slice(2)
const dry = args.includes('--local')
const noindex = args.includes('--preview')
const site = resolve(process.env.PAGES_DIR || fileURLToPath(new URL('../../_build/pages/', import.meta.url)))
const root = new URL(dry ? 'https://local.invalid/' : args.find(a => !a.startsWith('--')) || 'about:blank')
assert(['http:', 'https:'].includes(root.protocol) && root.href === root.origin + '/',
  'Usage: node scripts/cloudflare/verify.mjs https://PROJECT.pages.dev/ [--preview] or --local')
const sha = data => createHash('sha256').update(data).digest('hex')
const read = file => readFileSync(join(site, file))
const files = new Set(readdirSync(site, { recursive: true }).map(f => f.replaceAll('\\', '/'))
  .filter(f => statSync(join(site, f)).isFile()))
const { ruins } = runInNewContext(read('assets/ruins.js') + '\n;catalogue', {}, {timeout: 2000})
assert(ruins.length > 0)
assert.equal(new Set(ruins.map(r => r.id)).size, ruins.length)
const bundles = new Map(), routes = new Map(), assets = new Map(), pages = new Set()
let refs = 0, sceneLinks = 0, wards = 0

function relative(url) {
  assert.equal(url.origin, root.origin)
  return decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith('/') ? 'index.html' : '')
}
function asset(file, query = '') {
  assert(files.has(file), 'Missing asset ' + file)
  if (!assets.has(file)) assets.set(file, new Set())
  // The map and the detail page can request different versions of the same asset.
  if (query) assets.get(file).add(query)
}
function page(file, query = '') {
  assert(files.has(file), 'Missing page ' + file)
  routes.set(file + query, file)
  if (pages.has(file)) return
  pages.add(file)
  const html = read(file).toString()
  assert(!/data-cf-beacon|<script[^>]+src=["']https?:\/\//i.test(html), 'Unexpected external script in '+file)
  const loaders = [...html.matchAll(/<script defer src="([^"]*assets\/analytics\.js)"><\/script>/g)]
  assert.equal(loaders.length, 1, 'Expected a single local analytics check on '+file)
  assert.equal(new URL(loaders[0][1], new URL(file,root)).href, root.href+'assets/analytics.js',file)
  if (file !== 'index.html') assert(!html.includes('google-site-verification'), file)
  // Resolve links relative to the *final* Cloudflare URL, after .html removal.
  const here = new URL(file.replace(/(index)?\.html$/, '') + query, root)
  for (const [, ref] of html.matchAll(/\s(?:href|src|data-src|data-mobile-src|poster)="([^"]+)"/gi)) {
    if (ref.startsWith('#')) continue
    const dest = new URL(ref.replaceAll('&amp;', '&'), here)
    if (dest.origin !== root.origin) continue
    const target = relative(dest)
    assert(files.has(target), file + ' points to missing ' + target)
    if (!target.endsWith('.html')) asset(target, dest.search)
    refs++
  }
  return html
}

const homeHTML = page('index.html')
assert.equal(homeHTML.includes(verification), productionBuild(process.env), 'Search Console build scope')
page('index.html', '?view=map')
page('about.html')
page('credits.html')
asset('sitemap.xml')
asset('robots.txt')
asset('assets/analytics.css')
const publicSite = 'https://beyond-the-ruins.pages.dev/'
const locations = Array.from(read('sitemap.xml').toString().matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1])
const sitemap = new Set(locations)
assert.equal(locations.length, ruins.length + 1, 'Unexpected sitemap entry count')
assert.equal(sitemap.size, locations.length, 'Duplicate sitemap entry')
assert(sitemap.has(publicSite), 'Missing homepage in sitemap')
const directives = read('robots.txt').toString().split(/\r?\n/).filter(line => /^\s*Sitemap:/i.test(line))
assert.deepEqual(directives, ['Sitemap: ' + publicSite + 'sitemap.xml'], 'Unexpected robots.txt sitemap directive')
let legacyPairs = 0, extraPages = 0
for (const { id, name, summary, page:path, destination, image, community, guide:reader, preview, status } of ruins) {
  const canonical = publicSite + path
  assert(sitemap.has(canonical), 'Missing sitemap entry '+id)
  assert(homeHTML.includes('href="'+path+'"'), 'Missing static directory link '+id)
  const detail = page(path+'index.html')
  assert(detail.includes('rel="canonical" href="'+canonical+'"'))
  assert(detail.includes('property="og:url" content="'+canonical+'"'))
  const structured = JSON.parse(detail.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
  assert.equal(structured.url,canonical)
  assert.equal(structured.mainEntity.name,name)
  assert.equal(structured.description,summary)
  if (structured.primaryImageOfPage) {
    assert.equal(structured.primaryImageOfPage.contentUrl,publicSite+image.path)
    assert.equal(structured.primaryImageOfPage.license,image.license.url)
  }
  page('ruin.html', '?site=' + id)
  page('ruin.html', '?castle=' + id)
  if(image) asset(image.path)
  if(community) {
    if(reader) {
      const body = page(reader)
      assert(body.includes('<article id="'), 'Missing chapters '+id)
      if(!preview) assert(!body.includes('class="scene"'), 'Unpublished viewer linked '+id)
      extraPages++
    }
    if(preview) {
      const body = page(preview)
      assert(body.includes('viewer.js'), 'Missing model viewer '+id)
      if(reader) for(const [,key] of read(reader).toString().matchAll(/<article id="([^"]+)"/g))
        assert(body.includes('data-key="'+key+'"'), 'Missing viewer chapter '+key)
      extraPages++
    }
    continue
  }
  if(status!=='ready') continue
  legacyPairs++
  const viewer = new URL(destination, root)
  const file = relative(viewer)
  const html = page(file, viewer.search)
  const guide = page(relative(new URL('Guide.html', viewer)))
  const scenes = [...guide.matchAll(/<a class="scene" href="([^"]+)"/g)]
  assert(scenes.length > 1, 'No scenes in ' + id)
  for (const [, href] of scenes) {
    const target = new URL(href.replaceAll('&amp;', '&'), viewer)
    assert.equal(relative(target), file, 'Wrong scene link at ' + id)
    assert(target.hash, 'Missing scene fragment at ' + id)
    assert.equal(target.search, viewer.search, 'Wrong scene query at ' + id)
    sceneLinks++
  }
  const src = html.match(/<script[^>]*\ssrc="([^"]+(?:ward|viewer)-([a-f0-9]{16})\.js)"/)
  assert(src, 'Missing viewer script at ' + file)
  const script = relative(new URL(src[1], viewer))
  assert.equal(sha(read(script)).slice(0, 16), src[2], 'Bundle name mismatch ' + script)
  bundles.set(script, (bundles.get(script) || 0) + 1)
  if (file.endsWith('/Explore.html')) {
    assert.equal(viewer.search, '?tour=1')
    assert.equal(viewer.pathname.split('/').at(-3), id)
    wards++
    const dir = 'assets/ward-runtime/'
    const data = dir + id + '.json'
    asset(data, '?entrance=6')
    const info = JSON.parse(read(data))
    assert.equal(info.id, id)
    for (const entry of [info.grid, ...Object.values(info.bounce.resources)]) {
      const resource = dir + entry.url
      asset(resource)
      assert.equal(sha(read(resource)), entry.sha256, 'Local manifest mismatch ' + resource)
    }
  }
}
const dedicated=legacyPairs-wards
assert.equal(bundles.size, dedicated + Number(wards>0))
assert.equal(pages.size, 4 + ruins.length + 2 * legacyPairs + extraPages)
for (const file of files) {
  if ((file.startsWith('sites/') && !file.endsWith('.html')) || file.startsWith('assets/') || /^castles\/[^/]+\/threejs\/(scene|guide)\//.test(file)) asset(file)
}
for (const file of bundles.keys()) assert(assets.has(file))
const uv = [...assets.keys()].filter(f => f.endsWith('.uv'))
assert.equal(uv.length, wards)
const total = [...pages, ...assets.keys()].reduce((sum, f) => sum + statSync(join(site, f)).size, 0)
console.log('Local manifest', { sites: ruins.length, pages: pages.size, htmlRefs: refs, sceneLinks, assets: assets.size,
  uv: uv.length, MiB: +(total / 1048576).toFixed(2), bundles: Object.fromEntries(bundles) })
if (dry) process.exit(0)

const stats = { redirects: 0, queriesPreserved: 0, html: 0, noindex: 0, missing404: 0,
  assets: 0, uv: 0, matchedCourtPixels: 0, retries: 0, bytes: 0 }
const failures = [], matchedBundles = []
async function get(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(45000) })
      const data = Buffer.from(await res.arrayBuffer())
      if (res.status >= 500 || [408, 429].includes(res.status)) throw Error('HTTP ' + res.status)
      stats.bytes += data.length
      return { res, data }
    } catch (err) {
      if (attempt >= 3) throw Error(err.message + ' ' + (err.cause?.code || ''))
      stats.retries++
      await pause(800 * 2 ** attempt)
    }
  }
}
function same(file, actual) {
  // A local build omits the ownership tag. Still require a byte-for-byte
  // match, including the exact production tag, on the live homepage.
  const expected = file === 'index.html' && root.href === production && !homeHTML.includes(verification)
    ? Buffer.from(verifiedHome(homeHTML)) : read(file)
  if (actual.equals(expected)) return
  // Node's gzip header may encode a different OS on Linux than on Windows.
  // Accept only if the uncompressed light-map pixels and all other fields match.
  if (/^assets\/ward-runtime\/[^/]+\.json$/.test(file)) {
    const normalize = buf => {
      const data = JSON.parse(buf)
      if (!data.courtLight?.pixels) return null
      data.courtLight.pixels = sha(gunzipSync(Buffer.from(data.courtLight.pixels, 'base64')))
      return sha(JSON.stringify(data))
    }
    const local = normalize(expected)
    if (local && local === normalize(actual)) {
      stats.matchedCourtPixels++
      return
    }
  }
  throw Error('Expected ' + expected.length + ' bytes / ' + sha(expected).slice(0, 16) +
    ', got ' + actual.length + ' bytes / ' + sha(actual).slice(0, 16))
}
function htmlResponse(res) {
  assert.match(res.headers.get('content-type') || '', /^text\/html\b/i)
  const blocked = /\bnoindex\b/i.test(res.headers.get('x-robots-tag') || '')
  if (blocked) stats.noindex++
  assert.equal(blocked, noindex, noindex ? 'Missing noindex on preview' : 'Unexpected noindex on production')
}
async function verifyPage([request, file]) {
  const start = new URL(request, root)
  const { res: redirect } = await get(start)
  assert([301, 302, 307, 308].includes(redirect.status), 'Expected redirect, got HTTP ' + redirect.status)
  const location = redirect.headers.get('location')
  assert(location, 'No Location header')
  const dest = new URL(location, start)
  const expected = new URL(start)
  expected.pathname = start.pathname.replace(/(index)?\.html$/, '')
  assert.equal(dest.href, expected.href, 'Redirect to ' + dest.href + ' instead of ' + expected.href)
  stats.redirects++
  if (start.search) stats.queriesPreserved++
  const { res, data } = await get(dest)
  assert.equal(res.status, 200, 'Final HTTP ' + res.status)
  htmlResponse(res)
  same(file, data)
  stats.html++
}
async function verifyAsset([file, query]) {
  const { res, data } = await get(new URL(file + query, root))
  assert.equal(res.status, 200, 'HTTP ' + res.status)
  const mime = (res.headers.get('content-type') || '').split(';')[0].trim()
  assert.notEqual(mime, 'text/html', 'Unexpected HTML fallback')
  const types = { js: /^(text|application)\/(java|ecma)script$/i, css: /^text\/css$/i,
    mp3: /^audio\/(mpeg|mp3)$/i, mp4: /^video\/mp4$/i }
  const expectedType = types[file.split('.').at(-1)]
  if (expectedType) assert.match(mime, expectedType)
  same(file, data)
  if (bundles.has(file)) matchedBundles.push([file, sha(data).slice(0, 16)])
  if (file.endsWith('.uv')) stats.uv++
  stats.assets++
}
async function verify404([file]) {
  const { res, data } = await get(new URL(file, root))
  assert.equal(res.status, 404, 'Expected HTTP 404, got ' + res.status)
  if (files.has('404.html')) same('404.html', data)
  stats.missing404++
}
async function batch(entries, verify) {
  const queue = [...entries]
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (queue.length) {
      const entry = queue.shift()
      try { await verify(entry) }
      catch (err) {
        const failure = entry[0] + ' ' + err.message
        failures.push(failure)
        if (failures.length <= 12) console.error('FAILED', failure)
      }
    }
  }))
}
console.log('Checking', root.href, noindex ? '(noindex required)' : '(indexing allowed)')
// Fail quickly on an unavailable deployment instead of timing out on every file.
const home = await get(root)
assert.equal(home.res.status, 200, 'Homepage HTTP ' + home.res.status)
htmlResponse(home.res)
same('index.html', home.data)
await batch([['missing-ruins-check'], ['assets/ward-runtime/missing-ruins-check.uv']], verify404)
await batch(routes, verifyPage)
console.log('HTML checks', stats.html, 'of', routes.size, 'finished, validating assets…')
const requests = [...assets].flatMap(([file, queries]) => queries.size
  ? [...queries].map(query => [file, query])
  : [[file, '']])
await batch(requests, verifyAsset)
console.log('Live results', { ...stats, bundles: Object.fromEntries(matchedBundles), failed: failures.length })
if (failures.length) process.exitCode = 1
else {
  assert.equal(matchedBundles.length, bundles.size)
  assert.equal(stats.uv, wards)
  console.log('PASS', ruins.length, 'sites,', stats.queriesPreserved, 'redirects with query strings,',
    stats.assets, 'assets and two genuine 404s')
}
