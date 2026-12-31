import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {householdAssets} from '../household-assets.mjs'
import {tourPlan} from '../plan.mjs'
import {surfaceCredits} from '../surfaces.mjs'

// An invitation before the existing 13 guide chapters. Keep #usk as a
// direct route to the first reconstructed view, including from Guide.html.
const opening = {
  key:'entrance', title:'Newport Castle today',
  text:'Look for the arch at the foot of the middle tower. At high tide a boat could slip inside the castle. Step beyond the ruins to see where it would have taken you around 1450.\n\n' +
    'All three towers still stand beside the Usk. Roads and the railway now crowd the castle. We’ve left the city out of this view so you can follow the line of the surviving walls.'
}

// Identify confidence records by feature, independently of their order.
const features = {
  entrance:'Three towers beside the Usk', usk:'Newport around 1450',
  tide:'A court with two land gates', gate:'The lost landward defences',
  steward:'The north tower and the accounts', undercroft:'A vaulted cellar below the hall',
  hall:'Hall windows and hearth', stair:'The water gate and the room above',
  dock:'The water gate and the room above', vault:'Receiving guests',
  gallery:'A passage inside the wall', kitchen:'An oven in the kitchens',
  lodgings:'Roofs, fittings and daily life', crossing:'The trestles and the boat'
}

export async function newportTour({site,chapters,scene,terrain,out,shared,escape:esc}) {
  const template = await readFile(new URL('view.html',import.meta.url),'utf8')
  const residents = await householdAssets(out,shared)
  const link = (url,label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
  const articles = [opening,...chapters].map(({key,title,text,sources,encounter}) => {
    const note = site.confidence.find(c=>c.feature===features[key])
    assert(note,'Missing Newport evidence for '+key)
    const links = sources || note.sources
    const guide = key==='entrance' ? 'Guide.html' : 'Guide.html#'+key
    return `<article lang="en-GB" data-key="${esc(key)}">
      <h2 id="title-${esc(key)}">${esc(title)}</h2>
      <div class="chapter" tabindex="0" role="region" aria-labelledby="title-${esc(key)}">
        ${text.split(/\n\s*\n/).map(p=>'<p>'+esc(p)+'</p>').join('')}
        ${encounter ? `<section class="encounter" hidden><h3>${esc(encounter.label)}</h3>
          <small>Imagined scene</small><p>${esc(encounter.text)}</p></section>` : ''}
        <a class="guide" href="${esc(guide)}">Read the illustrated guide →</a>
        <details class="evidence"><summary>Sources for this stop</summary>
          <small>${esc(note.level)}</small><h3>${esc(note.feature)}</h3><p>${esc(note.basis)}</p>
          <ul>${links.map(s=>'<li>'+link(s.url,s.label)+'</li>').join('')}</ul>
          <a href="../../ruin.html?site=newport#historical-confidence">All evidence and uncertainties →</a>
        </details>
      </div>
    </article>`
  }).join('\n')
  const fields = {
    articles, plan:tourPlan(scene,chapters),
    shared:shared ? 'data-shared-surfaces' : '',
    residents:esc(JSON.stringify(residents)),
    visits:esc(JSON.stringify(chapters.flatMap(c=>c.encounter || []))),
    terrain:esc(terrain.source+' · '+terrain.licence),
    notice:link(residents.notice,'Character credits and licences'),
    surfaces:surfaceCredits.map(c=>'<li>'+link(c.source,c.name.replaceAll('_',' '))+' · '+esc(c.authors.join(', '))+'</li>').join('')
  }
  return template.replace(/{{(\w+)}}/g, (_,name) => {
    assert(Object.hasOwn(fields,name),'Unknown Newport field '+name)
    return fields[name]
  })
}
