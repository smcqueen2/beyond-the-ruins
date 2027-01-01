// Add visit controls only to hosted narrated tours. Portable viewers run
// separately and do not share storage with the site.
import assert from 'node:assert/strict'
import {appendFile, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {detailPath, legacy, root} from './content.mjs'
import {recordings} from '../narration.mjs'

// The local encodes are mono MPEG-2 Layer III, 24 kHz, with a frame count
// in the Info header. Do not infer time from file size or connection speed.
export function lengthInSeconds(bytes) {
  const info = bytes.indexOf('Info')
  assert(info >= 13 && bytes.readUInt32BE(info - 13) === 0xfff394c0 &&
    (bytes.readUInt32BE(info + 4) & 1), 'Check the narration MP3 format and frame count')
  const frames = bytes.readUInt32BE(info + 8)
  assert(frames > 0)
  return frames * 576 / 24000
}

async function tourInfo(id) {
  const folder = id === 'ogmore' ? 'castles/ogmore/threejs/audio' : 'assets/narration/' + id
  const stops = []
  let seconds = 0
  for (const [key,track] of Object.entries(recordings[id])) {
    // The optional household visits and gate walk are off the main route.
    if (key.endsWith('-visit') || key === 'inside') continue
    const duration = lengthInSeconds(await readFile(join(root,folder,key+'.mp3')))
    seconds += id === 'newcastle' ? track.ends.at(-3) : duration
    const prefix = ['ogmore','coity','newcastle'].includes(id) ? 'tour-' : ''
    const opening = (id==='coity' && key==='entrance') || (id==='newcastle' && key==='ruins')
    stops.push(opening ? 'entrance' : prefix+key)
  }
  assert(Number.isFinite(seconds) && seconds > 0 && stops.length)
  return {minutes: Math.max(1, Math.round(seconds/60)), stops}
}

// Rank public map points by great-circle distance, without asking where
// the visitor is or making any map requests.
function nearest(site, entries) {
  if (!site.location) return
  const {lat,lng} = site.location
  const rad = Math.PI / 180
  let closest, best = Infinity
  for (const other of entries) {
    const p = other.location
    if (!p || other === site) continue
    const d = Math.sin((p.lat-lat)*rad/2)**2 +
      Math.cos(lat*rad)*Math.cos(p.lat*rad)*Math.sin((p.lng-lng)*rad/2)**2
    if (d < best) { closest = other; best = d }
  }
  return closest
}

export async function publishTourInfo(records,output) {
  const entries = [...legacy, ...records.map(r => r.entry)]
    .filter(r => r.destination && Object.hasOwn(recordings,r.id))
  const tours = {}
  for (const site of entries) {
    const {id,community,destination} = site
    const start = community ? '../../' : '../../../'
    const tour = await tourInfo(id)
    const nearby = nearest(site,entries)
    let attributes = ''
    if (nearby) {
      tour.nearby = nearby.id
      const name = nearby.name.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
      attributes = ` data-next="${start}${detailPath(nearby)}" data-name="${name}"`
    }
    tours[id] = tour
    const path = join(output,destination.split(/[?#]/)[0])
    const html = await readFile(path,'utf8')
    assert(html.includes('</head>') && !html.includes('tour-memory.js'), id+' viewer shell')
    const tag = `<script defer src="${start}assets/tour-memory.js" data-castle="${id}" data-stops="${tour.stops.join(' ')}"${attributes}></script>`
    await writeFile(path,html.replace('</head>',()=>tag+'</head>'))
  }
  await appendFile(join(output,'assets/ruins.js'),
    '\n{const tours='+JSON.stringify(tours)+';for (const r of catalogue.ruins) if (Object.hasOwn(tours,r.id)) r.tour=tours[r.id]}\n')
}
