// Read the same sources as each viewer. Run with --scripts to export plain
// text for recording, or --strict to check a complete narration release.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {legacy,records,root,slug} from '../community/content.mjs'
import {readings as heritage} from '../heritage/tour/readings.mjs'
import {routes} from '../heritage/tour/routes.mjs'
import {readings as wards,wardSite} from '../wards/readings.mjs'
import {chapters as coity} from '../../castles/coity/threejs/src/stories.js'
import {chapters as newcastle} from '../../castles/newcastle/threejs/src/chapters.mjs'
import {opening,stops,paragraphs} from '../../castles/ogmore/threejs/src/stories.js'
import {readings} from './chapters-build.mjs'
import {recordings,hasNarration,sha256} from '../narration.mjs'

const tours = {
  ogmore:[opening,...stops].map(stop=>({key:stop.key,parts:paragraphs(stop)})),
  coity:readings(coity),
  newcastle:readings(newcastle)
}
for (const row of legacy) {
  if (row.preview?.endsWith('/Explore.html') && row.status==='ready')
    tours[row.id]=wards(await wardSite(row))
}
for (const {site,chapters} of records()) {
  if (Object.hasOwn(routes,site.id)) tours[site.id]=heritage(site,chapters)
}

if (process.argv.includes('--scripts')) {
  console.log(JSON.stringify(tours,null,2))
} else {
  const strict=process.argv.includes('--strict')
  const library=join(root,'assets/narration')
  const ogmore=join(root,'castles/ogmore/threejs/audio')
  const hashes=JSON.parse(readFileSync(join(ogmore,'placeholder-sha256.json')))
  const timings=JSON.parse(readFileSync(join(ogmore,'timing.json')))
  const files=new Set(readdirSync(library,{recursive:true}).filter(f=>f.endsWith('.mp3')).map(f=>f.replaceAll('\\','/')))
  let count=0
  for (const [id,tracks] of Object.entries(tours)) {
    const keys=tracks.map(t=>t.key)
    assert.equal(new Set(keys).size,keys.length,id+' duplicate stops')
    for (const {key,parts} of tracks) {
      assert(slug.test(id) && slug.test(key) && parts.every(p=>p.trim()),id+' invalid narration input')
      const name=id+'/'+key+'.mp3', entry=recordings[id]?.[key]
      if (!entry) {
        assert(!strict,'No recording for '+name)
        continue
      }
      if (id==='ogmore') {
        // Personal replacements use the separate Ogmore recording workflow.
        if (strict) assert.equal(sha256(readFileSync(join(ogmore,key+'.mp3'))),hashes[key],name)
      } else {
        assert(files.delete(name),'Missing '+name)
        assert.equal(sha256(readFileSync(join(library,name))),entry.audio,'Unexpected recording for '+name)
      }
      if (!hasNarration(id,key,parts)) {
        assert(!strict,'Changed text for '+name)
        console.warn('Using fallback after transcript edit at '+name)
        continue
      }
      assert(!hasNarration(id,key,[...parts,'changed']),name+' stale text')
      if (id==='newcastle' || (strict && id==='ogmore')) {
        const ends=id==='ogmore' ? timings[key] : entry.ends
        assert.equal(ends.length,parts.length,name+' paragraph count')
        assert(ends.every((t,i)=>Number.isFinite(t) && t>(ends[i-1]??0)),name+' paragraph order')
      }
      count++
    }
  }
  assert.deepEqual([...files],[],'Unreferenced recordings')
  if (strict) {
    assert.equal(Object.values(recordings).reduce((n,r)=>n+Object.keys(r).length,0),count,'Unreferenced entries')
  }
  console.log(count+' matching recordings checked across '+Object.keys(tours).length+' tours')
}
