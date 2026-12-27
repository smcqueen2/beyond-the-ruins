import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../_build/pages/', import.meta.url))
const files = readdirSync(root, {recursive: true})
  .filter(file => statSync(join(root, file)).isFile())

for (const name of ['404.html', 'index.html', 'ruin.html', 'about.html']) {
  assert(files.includes(name), 'Missing ' + name)
}
const home = readFileSync(join(root, 'index.html'), 'utf8')
const site = 'https://beyond-the-ruins.pages.dev/'
assert(home.includes('rel="canonical" href="' + site + '"'), 'Unexpected canonical address')
assert(home.includes('property="og:url" content="' + site + '"'), 'Unexpected sharing address')
assert(home.includes('property="og:image" content="' + site + 'assets/'), 'Unexpected sharing image')
assert(!/noindex/i.test(home), 'Production home page must allow indexing')
assert(!files.includes('_redirects'), 'Never publish the trial redirect to production')
if (files.includes('_headers')) {
  assert(!/noindex/i.test(readFileSync(join(root, '_headers'), 'utf8')), 'Check indexing rules')
}
assert(files.length <= 20_000, 'Cloudflare Pages Free file count exceeded')
let largest = 0
for (const file of files) {
  const bytes = statSync(join(root, file)).size
  assert(bytes <= 25 * 1024 * 1024, file + ' exceeds 25 MiB')
  largest = Math.max(largest, bytes)
}
console.log(`Cloudflare Pages: ${files.length} files, largest ${largest} bytes`)
