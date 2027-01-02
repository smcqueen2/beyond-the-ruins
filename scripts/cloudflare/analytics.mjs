import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {legacy, routesFor} from '../community/content.mjs'

// A public ownership tag is meaningful on *any* site serving it. Don't give
// the original site's owner Search Console access to an independent fork.
export const production = 'https://beyond-the-ruins.pages.dev/'
export const verification = '<meta name="google-site-verification" content="HDvFgRKypTf41fbI9HKVBcu2X9B5NBly21naFAh4yZw" />'
export function productionBuild(env) {
  return env.CF_PAGES === '1' && env.CF_PAGES_BRANCH === 'main' &&
    /^https:\/\/(?:[a-z0-9-]+\.)?beyond-the-ruins\.pages\.dev\/?$/.test(env.CF_PAGES_URL)
}

export function verifiedHome(html) {
  assert(html.includes('</head>') && !html.includes('google-site-verification'))
  return html.replace('</head>', '  '+verification+'\n</head>')
}

// Only the public package gets the local preference check. Keep download
// sources, redirects, review pages, 404s and standalone guides untouched.
export async function prepareAnalytics(records, output) {
  const routes = routesFor([...legacy, ...records.map(r => r.entry)])
  for (const file of ['index.html', 'about.html', 'credits.html', 'ruin.html', ...routes]) {
    const path = join(output, file)
    let html = await readFile(path, 'utf8')
    assert(html.includes('</head>') && !html.includes('assets/analytics.js'), file)
    const prefix = '../'.repeat(file.split('/').length - 1)
    const loader = '<script defer src="'+prefix+'assets/analytics.js"></script>'
    html = html.replace('</head>', loader+'\n</head>')
    if (file === 'index.html' && productionBuild(process.env)) html = verifiedHome(html)
    await writeFile(path, html)
  }
}
