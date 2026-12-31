// Run after a complete review.mjs capture.
// This tool deliberately writes outside the production output and CI workflow.
import assert from 'node:assert/strict'
import {copyFileSync, cpSync, lstatSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {records, root} from '../../community/content.mjs'
import {outputDir} from '../../community/build.mjs'
import {loadModel} from '../../heritage/model.mjs'

export const captures = join(root, '_build/castle-review')
const pages = join(root, '_build/pages')
const read = path => readFileSync(path, 'utf8')
const json = path => JSON.parse(read(path))

// A focused plate refresh needs the full catalogue for navigation, but the
// review index must list exactly the frames captured for the requested sites.
export async function checkCaptures(rows, selected = []) {
  for (const dir of [join(root, '_build'), captures, pages]) {
    assert(lstatSync(dir).isDirectory(), 'Expected a local directory at '+dir)
  }
  const index = join(captures, 'index.html')
  const completed = lstatSync(index).mtimeMs
  const frames = []
  const sites = []
  let views = 0
  for (const {site, dir, entry, chapters} of rows) {
    if (!entry.preview) continue
    const {scene, terrain} = await loadModel(dir, chapters)
    if (scene.finish !== 'castle') continue
    const {id, name, summary, confidence, period, area} = site
    const keys = chapters.map(c => c.key)
    assert(keys.length, id+' needs a guide')
    assert.deepEqual(scene.views.map(v => v.key), keys, id+' camera order')
    if (!selected.length || selected.includes(id)) {
      frames.push(...checkSite(id, entry, keys, scene, terrain, completed))
    }
    views += chapters.length
    sites.push({id, name, summary, confidence, period, area,
      chapters:chapters.map(({key, title, text, sources}) => ({key, title, text, sources}))})
  }
  assert(sites.length, 'No castle studies to compare')
  assert.equal(sites.filter(s => selected.includes(s.id)).length, selected.length, 'Unknown or duplicate castle')
  const images = Array.from(read(index).matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g), m => m[1])
  assert.deepEqual(images.sort(), [...frames].sort(), selected.length
    ? 'Run review.mjs with the same site ids' : 'Run a full review before building the comparison')
  return {views, sites, frames}
}

// Use validated guide keys, never a filename or URL supplied by an HTML page.
function checkSite(id, entry, keys, scene, terrain, completed) {
  const frames = []
  const staged = join(pages, 'sites', id)
  assert.deepEqual(json(join(staged, 'scene.json')), scene, id+' preview scene is stale')
  if (terrain) assert.deepEqual(json(join(staged, 'terrain.json')), terrain, id+' preview terrain is stale')
  const guide = read(join(pages, entry.guide))
  const viewer = read(join(pages, entry.preview))
  // Newport shares its unnumbered introduction between guide and viewer.
  // Only the numbered chapters have pairs of camera captures.
  const expected = viewer.includes('data-newport') ? ['entrance',...keys] : keys
  assert.deepEqual(Array.from(guide.matchAll(/<article id="([^"]+)"/g), m => m[1]), expected, id+' guide stops')
  assert.deepEqual(Array.from(viewer.matchAll(/<article [^>]*data-key="([^"]+)"/g), m => m[1]), expected, id+' viewer stops')

  // The viewer writes the inputs at build time. A review writes each
  // card after its last frame, and the index only after every card succeeds.
  const inputs = ['Explore.html', 'viewer.js', 'viewer.css', 'scene.json']
  if (terrain) inputs.push('terrain.json')
  const built = Math.max(...inputs.map(file => lstatSync(join(staged, file)).mtimeMs))
  for (const mode of ['desktop', 'phone']) {
    const label = id+'-'+mode
    const path = join(captures, label+'.json')
    const written = lstatSync(path).mtimeMs
    assert(written <= completed, 'Incomplete review after '+label)
    const card = json(path)
    assert.equal(card.id, id)
    assert.equal(card.mode, mode)
    assert.deepEqual(card.pairs.map(p => p.key), keys, label+' capture order')
    for (const key of keys) for (const era of ['past', 'present']) {
      const file = [label, key, era].join('-')+'.jpg'
      const info = lstatSync(join(captures, file))
      assert(info.isFile() && info.size > 0, 'Missing or empty capture '+file)
      assert(built <= info.mtimeMs && info.mtimeMs <= written, 'Stale or interrupted capture '+file)
      frames.push(file)
    }
  }
  return frames
}

// Keep the production tree free of review files. The normal output helper
// preserves the previous preview and gives us a fresh directory.
if (import.meta.main) {
  const {views, sites, frames} = await checkCaptures(records())
  const preview = outputDir('overnight-preview')
  cpSync(pages, preview, {recursive:true, filter(path) {
    assert(!lstatSync(path).isSymbolicLink(), 'Refusing linked preview input')
    return true
  }})
  const out = join(preview, 'castle-review')
  mkdirSync(out)
  for (const file of [...frames, 'index.html']) copyFileSync(join(captures, file), join(out, file))
  for (const file of ['compare.html', 'compare.css', 'compare.js']) {
    copyFileSync(join(import.meta.dirname, file), join(out, file))
  }
  writeFileSync(join(out, 'compare.json'), JSON.stringify({views, sites})+'\n')
  console.log('Local comparison:', sites.length, 'castles,', views, 'stops,', frames.length, 'frames')
}
