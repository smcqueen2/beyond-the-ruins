import {records,routesFor} from '../community/content.mjs'
// Run after github-redirects.mjs and github-redirects-test.mjs.
// Check every published forwarding page against the tested HTML.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const github = 'https://smcqueen2.github.io/beyond-the-ruins/'
const trial = 'https://beyond-the-ruins-trial.pages.dev/'
const destination = 'https://beyond-the-ruins.pages.dev/'
const dir = fileURLToPath(new URL('../../_build/github-redirects/', import.meta.url))
const files = readdirSync(dir, {recursive: true})
  .filter(f => f.endsWith('.html') && f !== '404.html')
  .map(f => f.replaceAll('\\', '/'))
const { ruins } = runInNewContext(readFileSync(new URL('../../assets/ruins.js', import.meta.url), 'utf8') +
  '\n;catalogue', {}, {timeout: 2000})
// Same eleven fixed pages as github-redirects-test.mjs, excluding 404.html.
assert.equal(files.length, 10 + routesFor([...ruins, ...records().map(r=>r.entry)]).length)
const links = files.map(f => [f, f])
for (const file of files) if (/^(?:castles|sites)\/[^/]+\/index\.html$/.test(file))
  links.push([file.slice(0,-10),file])
links.push(['', 'index.html'], ['castles/ogmore/threejs/review/household/', 'castles/ogmore/threejs/review/household/index.html'])
links.push(['castles/ogmore/threejs/review/realism/ground/', 'castles/ogmore/threejs/review/realism/ground/index.html'], ['?view=map', 'index.html'])
for (const {id, destination: viewer} of ruins) {
  links.push(['ruin.html?castle=' + id, 'ruin.html'])
  if (viewer?.includes('?')) links.push([viewer.split('#')[0], viewer.split('?')[0]])
}
links.push(['castles/ogmore/threejs/Ogmore.html?fly=1&release=check', 'castles/ogmore/threejs/Ogmore.html'])
const tasks = []
const failures = []
const request = url => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) })

if (!process.argv.includes('--trial-only')) {
  for (const [path, file] of [...links, ['unknown-bookmark', '404.html']]) {
    tasks.push(async () => {
      const r = await request(github + path)
      assert.equal(r.status, file === '404.html' ? 404 : 200, r.url + ' HTTP ' + r.status)
      assert(readFileSync(join(dir, file)).equals(Buffer.from(await r.arrayBuffer())), 'Incorrect redirect ' + r.url)
    })
  }
}
if (!process.argv.includes('--github-only')) {
  const paths = new Set(links.map(([path]) => path))
  for (const path of [...paths]) paths.add(path.replace(/\.html(?=\?|$)/, ''))
  for (const path of paths) {
    tasks.push(async () => {
      const r = await request(trial + path)
      await r.body?.cancel()
      assert.equal(r.status, 301, r.url + ' HTTP ' + r.status)
      assert.equal(r.headers.get('location'), destination + path, r.url)
    })
  }
}
assert(tasks.length)
const count = tasks.length
await Promise.all(Array.from({length: 4}, async () => {
  while (tasks.length) {
    const task = tasks.shift()
    try { await task() } catch (e) { failures.push(e.message) }
  }
}))
console.log('Verified', count - failures.length, 'of', count, 'old URLs')
if (failures.length) {
  console.error(failures.slice(0, 10))
  process.exitCode = 1
}
