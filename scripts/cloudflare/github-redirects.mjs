// The old project URL belongs to GitHub. Publish only small redirect pages there.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const site = 'https://beyond-the-ruins.pages.dev/'
const output = fileURLToPath(new URL('../../_build/github-redirects/', import.meta.url))
const catalogue = readFileSync(new URL('../../assets/ruins.js', import.meta.url), 'utf8')
const { ruins } = runInNewContext(catalogue + '\n;catalogue', {}, { timeout: 2000 })

const routes = [
  'index.html', 'about.html', 'ruin.html', '404.html',
  'castles/coity/threejs/Review.html',
  'castles/coity/threejs/src/view.html',
  'castles/ogmore/threejs/Motion.html',
  'castles/ogmore/threejs/Review.html',
  'castles/ogmore/threejs/review/household/index.html',
  'castles/ogmore/threejs/review/realism/ground/index.html'
]
for (const { id, destination } of ruins) {
  const viewer = destination.split(/[?#]/)[0]
  assert.match(id, /^[a-z0-9-]+$/)
  assert(viewer.startsWith('castles/' + id + '/threejs/'))
  assert.match(viewer, /^castles\/[a-z0-9-]+\/threejs\/[a-zA-Z]+\.html$/)
  routes.push(viewer, 'castles/' + id + '/threejs/Guide.html')
}
assert.equal(new Set(routes).size, routes.length)

// Use Cloudflare's final, extensionless URL to avoid a second redirect.
// For an unlisted bookmark GitHub serves 404.html at the original URL.
// Assign only the pathname so even a path starting with // cannot change hosts.
for (const route of routes) {
  const missing = route === '404.html'
  const url = site + (missing ? '' : route.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''))
  const fallback = missing ? `
    const prefix = '/beyond-the-ruins/'
    if (location.pathname.startsWith(prefix)) {
      target.pathname = location.pathname.slice(prefix.length).replace(/^\\/+/, '')
    }` : ''
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Beyond the Ruins has moved</title>
  <link rel="canonical" href="${url}">
  <script>
    const target = new URL('${url}')${fallback}
    target.search = location.search
    target.hash = location.hash
    location.replace(target.href)
  </script>
  <noscript><meta http-equiv="refresh" content="0; url=${url}"></noscript>
</head>
<body>
  <p>Beyond the Ruins has moved. <a href="${url}">Continue to the new site</a>.</p>
</body>
</html>
`
  const file = join(output, route)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}
console.log(`Generated ${routes.length - 1} GitHub Pages redirects and a 404 fallback`)
