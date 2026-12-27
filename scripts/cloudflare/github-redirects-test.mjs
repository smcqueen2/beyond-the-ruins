import {records,routesFor} from '../community/content.mjs'
// Run after github-redirects.mjs. No network or browser is required.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const build = fileURLToPath(new URL('../../_build/', import.meta.url))
const output = join(build, 'github-redirects')
const site = 'https://beyond-the-ruins.pages.dev/'
const old = 'https://smcqueen2.github.io/beyond-the-ruins/'
const files = dir => readdirSync(dir, {recursive: true, withFileTypes: true})
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(dir.length + 1).replaceAll('\\', '/'))
  .sort()
const redirects = files(output)
const catalogue = readFileSync(new URL('../../assets/ruins.js', import.meta.url), 'utf8')
const { ruins } = runInNewContext(catalogue + '\n;catalogue', {}, { timeout: 2000 })
const expected=routesFor([...ruins, ...records().map(r=>r.entry)])
assert.equal(redirects.length, 10+expected.length)
for (const page of expected) assert(redirects.includes(page),page)
// Also check parity when testing alongside a full production build locally.
const pages = join(build, 'pages')
if (existsSync(pages)) {
  assert.deepEqual(redirects, files(pages).filter(file => file.endsWith('.html')))
}

function check(file, path, expected) {
  const html = readFileSync(join(output, file), 'utf8')
  const [ , script ] = html.match(/<script>([\s\S]+?)<\/script>/i)
  const location = new URL(path, old)
  const visits = []
  location.replace = href => visits.push(href)
  runInNewContext(script, { URL, location }, { timeout: 1000 })
  assert.deepEqual(visits, [site + expected], path)
  const canonical = file === '404.html' ? site : visits[0].split(/[?#]/)[0]
  assert(html.includes(`<link rel="canonical" href="${canonical}">`))
  assert(html.includes(`<noscript><meta http-equiv="refresh" content="0; url=${canonical}"></noscript>`))
  assert(html.includes(`<a href="${canonical}">`))
}

for (const file of redirects) {
  assert(file.endsWith('.html'))
  if (file === '404.html') continue
  const suffix = '?tour=1&x=a%2Fb&x=c+d#tour-gate%20house'
  const clean = file.endsWith('index.html') ? file.slice(0, -10) : file.slice(0, -5)
  check(file, file + suffix, clean + suffix)
}
check('index.html', '#explore', '#explore')
check('index.html', '?view=map&area=Bridgend+area%2C+South+Wales#explore', '?view=map&area=Bridgend+area%2C+South+Wales#explore')
check('ruin.html', 'ruin.html?site=ogmore', 'ruin?site=ogmore')
check('ruin.html', 'ruin.html?castle=ogmore', 'ruin?castle=ogmore')
const viewer = 'castles/ogmore/threejs/Ogmore'
check(viewer + '.html', viewer + '.html#tour-hall', viewer + '#tour-hall')
check('404.html', 'old/path?fly=1#aerial', 'old/path?fly=1#aerial')
check('404.html', old + '//example.org/x', 'example.org/x')
check('404.html', 'https://smcqueen2.github.io/other/', '')
console.log('GitHub Pages redirects passed route, query, fragment, fallback and host checks')
