import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,readdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {entries,householdFor,withHousehold} from './build.mjs'
import {evidenceURL} from './evidence.mjs'
import {legacy,records,root} from '../community/content.mjs'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const sharp = require('sharp')
const pages = join(root,'_build/pages')
const read = file=>readFileSync(join(pages,file),'utf8')
const built = process.argv.includes('--built')
const tours = new Map([...legacy.map(s=>[s.id,(s.preview || s.destination).split(/[?#]/)[0]]),
  ...records().filter(({entry})=>entry.guide && entry.preview).map(({entry})=>[entry.id,entry.preview])])
const portraits = new Set(), shields = new Set()
const citation = 'https://example.org/guide.pdf?id=12&lang=en#page=5'
assert.equal(evidenceURL(citation),citation)
for (const invalid of [null,[citation],'guide.pdf','//example.org','https://','http://example.org',
  'data:text/plain,example','javascript:','https://user@example.org/']) {
  assert.equal(evidenceURL(invalid),undefined)
}
let illustrated = 0, citations = 0
for (const [id,entry] of Object.entries(entries)) {
  const file = tours.get(id)
  assert(file, 'No tour for '+id)
  const record = householdFor(id)
  for (const field of ['name','story','role','blazon']) assert(record[field]?.trim(),id+' '+field)
  assert(record.sources.length>=2,id+' needs evidence for the household and arms')
  for (const [label,href] of record.sources) {
    assert(label.trim() && evidenceURL(href),id+' needs a public HTTPS source')
    citations++
  }
  shields.add(entry.arms)
  const images = [record.shield]
  if (entry.portrait) {
    illustrated++
    portraits.add(entry.portrait+'.webp')
    images.push(record.portrait)
  } else {
    assert.equal(entry.portrait,null,id+' must explicitly opt out of a portrait')
    assert.equal(record.portrait,undefined)
  }
  for (const uri of images) {
    const bytes = Buffer.from(uri.split(',')[1],'base64')
    const {info} = await sharp(bytes).raw().toBuffer({resolveWithObject:true})
    assert(info.width>=120 && info.height>=144,id+' too small')
  }
  if (!built) continue
  const doc = read(file)
  if (file.startsWith('sites/')) {
    const data = doc.match(/<script id="household-data" type="application\/json">([^<]+)<\/script>/)
    assert(data,id+' embedded record')
    assert.deepEqual(JSON.parse(data[1]),record)
    assert(read(join(dirname(file),'viewer.js')).includes('household-card'),id)
  } else if (file.endsWith('/Explore.html')) {
    assert.deepEqual(JSON.parse(read('assets/ward-runtime/'+id+'.json')).household,record)
    const src = doc.match(/src="[^"]*\/(ward-[a-f0-9]+\.js)"/)[1]
    assert(read('assets/ward-runtime/'+src).includes('household-card'))
  } else {
    const src = doc.match(/src="(scene\/viewer-[a-f0-9]+\.js)"/)[1]
    const code = read(join(dirname(file),src))
    for (const token of ['household-card',...images]) assert(code.includes(token),id+' missing from bundle')
  }
}
assert.deepEqual([...portraits].sort(),readdirSync(new URL('./portraits/',import.meta.url)).sort())
assert.equal(withHousehold('<head></head>','unknown'),'<head></head>')
assert.equal(householdFor('constructor'),undefined)
console.log(Object.keys(entries).length+' households, '+illustrated+' illustrated, '+shields.size+' shields, '+
  portraits.size+' portraits and '+citations+' source references'+(built?' checked in production files':''))
