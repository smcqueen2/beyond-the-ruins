import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,readdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {entries,householdFor,withHousehold} from './build.mjs'
import {evidenceURL} from './evidence.mjs'
import {portraits as depictions} from './portrait-sources.mjs'
import provenance, {extraSources} from './provenance.mjs'
import {legacy,records,root} from '../community/content.mjs'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const sharp = require('sharp')
const pages = join(root,'_build/pages')
const read = file=>readFileSync(join(pages,file),'utf8')
const built = process.argv.includes('--built')
const tours = new Map([...legacy.map(s=>[s.id,(s.preview || s.destination).split(/[?#]/)[0]]),
  ...records().filter(({entry})=>entry.guide && entry.preview).map(({entry})=>[entry.id,entry.preview])])
const portraits = new Set(), shields = new Set()
assert.deepEqual(Object.keys(provenance).sort(),Object.keys(entries).sort(),'An arms history for each household')
for (const id of Object.keys(extraSources)) assert(Object.hasOwn(entries,id),'Unknown heraldry source '+id)
assert.deepEqual([...tours.keys()].sort(),Object.keys(entries).sort(),'Check all tour households')
const citation = 'https://example.org/guide.pdf?id=12&lang=en#page=5'
assert.equal(evidenceURL(citation),citation)
for (const invalid of [null,[citation],'guide.pdf','//example.org','https://','http://example.org',
  'data:text/plain,example','javascript:','https://user@example.org/']) {
  assert.equal(evidenceURL(invalid),undefined)
}
let illustrated = 0, referenced = 0, citations = 0
for (const [id,entry] of Object.entries(entries)) {
  const file = tours.get(id)
  assert(file, 'No tour for '+id)
  const record = householdFor(id)
  for (const field of ['name','story','role','blazon','provenance']) assert(record[field]?.trim(),id+' '+field)
  assert.notEqual(record.story,record.provenance,id+' separate biography')
  assert.notEqual(record.blazon,record.provenance,id+' separate arms history')
  assert(record.sources.length>=2,id+' needs evidence for the household and arms')
  assert.equal(new Set(record.sources.map(s=>s[1])).size,record.sources.length,id+' duplicate source')
  for (const [label,href] of record.sources) {
    assert(label.trim() && evidenceURL(href),id+' needs a public HTTPS source')
    citations++
  }
  shields.add(entry.arms)
  const images = [record.shield]
  if (entry.portrait) {
    illustrated++
    const depiction = depictions[entry.portrait]
    assert(record.portraitNote?.trim() && record.portraitNote===depiction.note,id+' portrait caption')
    assert.deepEqual(record.portraitSource,depiction.image,id+' source image')
    if (record.portraitSource) {
      const [label,url] = record.portraitSource
      assert(label.trim() && evidenceURL(url),id+' needs a public image page')
      referenced++
    }
    portraits.add(entry.portrait+'.webp')
    images.push(record.portrait)
  } else {
    assert.equal(entry.portrait,null,id+' must explicitly opt out of a portrait')
    assert.equal(record.portrait,undefined)
    assert.equal(record.portraitSource,undefined)
    assert.equal(record.portraitNote,undefined)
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
assert.deepEqual([...portraits].sort(),Object.keys(depictions).map(key=>key+'.webp').sort())
assert.match(householdFor('newport').portraitSource[0],/Bond.*1798/)
assert.equal(householdFor('holt').portraitSource,undefined,'A rejected attribution is not a source image')
assert.equal(withHousehold('<head></head>','unknown'),'<head></head>')
assert.equal(householdFor('constructor'),undefined)
console.log(Object.keys(entries).length+' households, '+illustrated+' illustrated, '+shields.size+' shields, '+
  portraits.size+' portraits, '+referenced+' tours with source images and '+citations+' other references'+(built?' checked in production files':''))
