import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../_build/pages/', import.meta.url))
const files = readdirSync(root, {recursive: true})
  .filter(file => statSync(join(root, file)).isFile())

for (const name of ['404.html', '_headers', 'index.html', 'ruin.html', 'about.html']) {
  assert(files.includes(name), 'Missing ' + name)
}
assert(files.length <= 20_000, 'Cloudflare Pages Free file count exceeded')
let largest = 0
for (const file of files) {
  const bytes = statSync(join(root, file)).size
  assert(bytes <= 25 * 1024 * 1024, file + ' exceeds 25 MiB')
  largest = Math.max(largest, bytes)
}
console.log(`Cloudflare trial: ${files.length} files, largest ${largest} bytes`)
