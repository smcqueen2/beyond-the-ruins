import {readFileSync} from 'node:fs'
import {emblazon} from './arms.mjs'
import castles from './castles.mjs'
import sites from './sites.mjs'
import provenance, {extraSources} from './provenance.mjs'
import {portraits} from './portrait-sources.mjs'

export const entries = Object.fromEntries(Object.entries({...castles, ...sites}).map(([id,entry])=>{
  const depiction = portraits[entry.portrait]
  const sources = [...entry.sources, ...(extraSources[id] || [])]
  if (depiction?.record) sources.push(depiction.record)
  return [id, {...entry, provenance:provenance[id], sources}]
}))

// Include only this site's art in its existing offline document or scene.
// Unknown sites and examples work without a household record.
export function householdFor(id) {
  if (!Object.hasOwn(entries,id)) return
  const {arms,portrait,...entry} = entries[id]
  if (portrait) {
    if (!/^[a-z]+(-[a-z]+)*$/.test(portrait)) throw Error('Invalid portrait id')
    const bytes = readFileSync(new URL('portraits/'+portrait+'.webp', import.meta.url))
    entry.portrait = 'data:image/webp;base64,' + bytes.toString('base64')
    entry.portraitNote = portraits[portrait].note
    if (portraits[portrait].image) entry.portraitSource = portraits[portrait].image
  }
  return {...entry, ...emblazon(arms)}
}

export function withHousehold(html,id) {
  const record = householdFor(id)
  if (!record) return html
  const data = JSON.stringify(record).replaceAll('<','\\u003c')
  return html.replace('</head>',()=>'<script id="household-data" type="application/json">'+data+'</script></head>')
}
