import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {householdAssets} from '../household-assets.mjs'
import {tourPlan} from '../plan.mjs'
import {surfaceCredits} from '../surfaces.mjs'
import {hasNarration} from '../../narration.mjs'
import {readings} from './readings.mjs'
import {routes} from './routes.mjs'

// Both readers share the same text and links. Only a route defined here in
// the project can supply an introduction with links to its source records.
export function chapterParagraphs(site,route,{key,text},esc) {
  if (key==='entrance' && route?.introductionText) return route.introductionText(site,esc)
  return text.split(/\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')
}

export async function guidedTour({site,chapters,scene,terrain,out,shared,escape:esc}) {
  const {id,name,period} = site
  const route = routes[id]
  const {opening,features,credits,reflection,entrance,portraitDistance,approaches,present,conclusion} = route
  assert(!chapters.some(c=>c.key==='entrance'), 'Reserved tour key')
  const template = await readFile(new URL('view.html',import.meta.url),'utf8')
  const residents = await householdAssets(out,shared)
  const link = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
  const household = site.confidence.find(c=>c.feature==='Imagined household visits')
  const tracks = new Set(readings(site,chapters)
    .filter(({key,parts})=>hasNarration(id,key,parts)).map(s=>s.key))
  const recording = key=>tracks.has(key) ? ` data-narration="../../assets/narration/${id}/${esc(key)}.mp3"` : ''
  const articles = [opening,...chapters].map(({key,title,text,sources,encounter}) => {
    const note = site.confidence.find(c=>c.feature===features[key])
    assert(note,'Missing '+id+' evidence for '+key)
    const links = [...(sources || [])]
    for (const s of note.sources) if (!links.some(link=>link.url===s.url)) links.push(s)
    const guide = 'Guide.html#'+key
    return `<article lang="en-GB" data-key="${esc(key)}"${recording(key)}>
      <h2 id="title-${esc(key)}">${esc(title)}</h2>
      <div class="chapter" tabindex="0" role="region" aria-labelledby="title-${esc(key)}">
        ${chapterParagraphs(site,route,{key,text},esc)}
        ${encounter ? `<section class="encounter"${recording(key+'-visit')}><h3>${esc(encounter.label)}</h3>
          <small>Imagined scene</small><p>${esc(encounter.text)}</p></section>` : ''}
        <a class="guide" href="${esc(guide)}">Read the illustrated guide →</a>
        <details class="evidence"><summary>Sources for this stop</summary>
          <small>${esc(note.level)}</small><h3>${esc(note.feature)}</h3><p>${esc(note.basis)}</p>
          ${encounter && household ? `<small>Imagined scene</small><p>${esc(household.basis)}</p>` : ''}
          <ul>${links.map(s=>'<li>'+link(s.url,s.label)+'</li>').join('')}</ul>
          <a href="../../ruin.html?site=${id}#historical-confidence">All evidence and uncertainties →</a>
        </details>
      </div>
    </article>`
  }).join('\n')
  const fields = {
    id, name:esc(name), period:esc(period), reflection:esc(reflection),
    firstLight:id==='newport' ? 'Morning' : 'Raking light',
    credits:esc(credits || 'Rooflines, weathering, vegetation, distant scenery and lighting are illustrative. Both views simplify the modern surroundings. Clothes and tools illustrate imagined scenes. The same garments appear at different dates and are especially uncertain for sixteenth-century households.'),
    visit:site.visit ? link(site.visit,site.visit.includes('cadw.gov.wales/') ? 'Cadw visitor guide' : 'Visitor information') : '',
    route:esc(JSON.stringify({entrance,portraitDistance,portraitWidth:route.portraitWidth,approaches,present,conclusion})),
    newport:id==='newport' ? 'data-newport' : '',
    activities:id==='newport' ? `
      <button id="tide" title="Compare two illustrative water levels on the Usk" hidden>Lower tide</button>
      <button id="boat" title="Try the boat beneath the arch" hidden>Dock boat</button>
      <button id="follow" title="Travel through the water gate into the courtyard" hidden>Follow boat</button>` : '',
    articles, plan:tourPlan({...scene,views:[{...entrance,key:'entrance'},...scene.views]},[opening,...chapters]),
    shared:shared ? 'data-shared-surfaces' : '',
    residents:esc(JSON.stringify(residents)),
    visits:esc(JSON.stringify(chapters.flatMap(c=>c.encounter || []))),
    terrain:esc(terrain.source+' · '+terrain.licence),
    notice:link(residents.notice,'Character credits and licences'),
    surfaces:surfaceCredits.map(c=>'<li>'+link(c.source,c.name.replaceAll('_',' '))+' · '+esc(c.authors.join(', '))+'</li>').join('')
  }
  return template.replace(/{{(\w+)}}/g, (_,name) => {
    assert(Object.hasOwn(fields,name),'Unknown tour field '+name)
    return fields[name]
  })
}
