import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadModel } from './model.mjs'
import { surfaceCredits, packSurfaces } from './surfaces.mjs'
import { tourPlan } from './plan.mjs'
import { householdAssets, householdPlugin } from './household-assets.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const deps = join(here, '../../castles/ogmore/threejs')
const escape = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function exampleModel() {
  // A small roofed shelter. Three walls and the platform survive in part.
  return {
    ground: '#8f996c',
    parts: [
      {type:'floor', at:[0,0,-.2], size:[8,5,.4]},
      {type:'wall', at:[0,2,.2], size:[7,.4,3]},
      {type:'wall', at:[-3.3,0,.2], size:[.4,3.6,3]},
      {type:'wall', at:[3.3,0,.2], size:[.4,3.6,1]},
      {type:'wall', at:[3.3,0,1.2], size:[.4,3.6,2], phase:'past'},
      {type:'column', at:[0,-1.65,.2], size:[.45,.45,3], material:'timber', phase:'past'},
      {type:'roof', at:[0,0,3.2], size:[7.8,4.9,1.7], phase:'past'}
    ],
    views:[{eye:[9,-12,7], look:[0,0,1.5]}, {eye:[-3,-7,1.7], look:[0,1,1.8]}]
  }
}

export async function validateModel(dir, site, chapters = []) {
  return (await loadModel(dir, chapters)).scene
}

let bundle
function viewerBundle() {
  const { build } = createRequire(join(deps, 'package.json'))('esbuild')
  bundle ??= build({
    entryPoints:[join(here,'viewer.js')], bundle:true, minify:true, write:false,
    legalComments:'inline', target:'es2020', nodePaths:[join(deps,'node_modules')], plugins:[householdPlugin]
  }).then(result => result.outputFiles[0].contents)
  return bundle
}

export async function buildViewer({site, dir, out, chapters = [], sharedSurfaces}) {
  assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(site.id), 'Invalid site id')
  const {scene, glb, terrain} = await loadModel(dir, chapters)
  await mkdir(out, {recursive:true})
  const castle = scene.finish === 'castle'
  const residents = castle && chapters.some(c=>c.encounter) && await householdAssets(out,!!sharedSurfaces)
  if (castle) await (sharedSurfaces ? sharedSurfaces() : packSurfaces(join(out,'surfaces'),hasCourses(scene)))
  const put = (file, contents) => writeFile(join(out, file), contents)
  await Promise.all([
    put('Explore.html', render(site, chapters, scene, terrain, castle && sharedSurfaces, residents)),
    put('viewer.js', await viewerBundle()),
    put('scene.json', JSON.stringify(scene)),
    copyFile(join(here, 'viewer.css'), join(out, 'viewer.css')),
    copyFile(join(deps, 'THREE-LICENSE.txt'), join(out, 'THREE-LICENSE.txt')),
    glb && put('model.glb', glb),
    terrain && put('terrain.json', JSON.stringify(terrain))
  ])
}

function hasCourses(scene) {
  return !!scene.parts?.some(p => p.material === 'coursed')
}

function render(site, chapters, scene, terrain, shared, residents) {
  const hasGuide = chapters.length > 0
  const guided = scene.finish === 'castle' && chapters.length > 1
  const plan = guided && tourPlan(scene,chapters)
  const compare = scene.model || scene.parts?.some(part => part.pastColour || part.phase && part.phase !== 'both')
  const stops = hasGuide ? chapters : [{key:'overview', title:site.name, text:site.summary}]
  const articles = stops.map(s => [
    '<article lang="' + escape(site.language || 'en-GB') + '" dir="auto" data-key="' + escape(s.key) + '">',
    '<h2>' + escape(s.title) + '</h2>',
    '<p>' + escape(s.text) + '</p>',
    s.encounter ? '<p data-encounter="' + escape(JSON.stringify(s.encounter)) + '"><strong>Imagined scene. </strong>' +
      escape(s.encounter.text) + '</p>' : '',
    guided && s.sources?.length ? '<ul class="records">' + s.sources.map(({url,label}) =>
      '<li><a target="_blank" rel="noopener noreferrer" href="' + escape(url) + '">' + escape(label) + ' ↗</a></li>'
    ).join('') + '</ul>' : '',
    hasGuide ? '<a class="guide" href="Guide.html#' + encodeURIComponent(s.key) + '">Read this stop in the guide →</a>' : '',
    '</article>'
  ].join('')).join('\n')
  const options = stops.map((s, i) => '<option value="' + i + '">' + (i+1) + '. ' + escape(s.title) + '</option>').join('')
  const controls = [
    ['left', 'Move left', '←'], ['forward', 'Move forward', '↑'], ['right', 'Move right', '→'],
    ['up', 'Move up', '＋'], ['back', 'Move back', '↓'], ['down', 'Move down', '−']
  ].map(([dir, label, icon]) => '<button data-move="' + dir + '" aria-label="' + label + '" title="' + label + '">' + icon + '</button>').join('')
  return [
    '<!doctype html><html lang="en-GB"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    '<title>' + escape(site.name) + ' · Explore in 3D | Beyond the Ruins</title>',
    '<link rel="icon" href="../../assets/gate.png" type="image/png">',
    '<link rel="stylesheet" href="viewer.css"><script defer src="viewer.js"></script></head>',
    '<body' + (residents ? ' data-residents="'+escape(JSON.stringify(residents))+'"' : '') +
      (shared ? ' data-shared-surfaces' : '') + (guided ? ' data-guided' : '') + '><header><a href="../../ruin.html?site=' + site.id + '">← Site history</a>',
    '<h1>' + escape(site.name) + '</h1><span>' + escape(site.period) + '</span></header>',
    '<main><div id="fallback"><p id="message">Read the tour below or enable JavaScript and WebGL 2 to explore in 3D.</p>',
    '<button id="retry" hidden>Try again</button></div>',
    '<section id="stage" aria-label="3D reconstruction" hidden>',
    '<canvas tabindex="0" aria-label="Explore the model" aria-describedby="help"></canvas>',
    '<div id="bar">',
    residents ? '<button id="ambience" hidden aria-label="Courtyard sound" aria-pressed="false"></button>' +
      '<button id="motion" hidden aria-label="Household movement" aria-pressed="false"></button>' : '',
    '<button id="home">Reset view</button><button id="flight" aria-pressed="false">Free flight</button>',
    guided ? '<button id="expand" aria-label="Hide controls" title="Hide controls (H)" aria-keyshortcuts="H">' +
      '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">' +
      '<path d="M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5"/></svg></button>' : '',
    '</div>',
    compare ? '<div id="eras" role="group" aria-label="Compare eras"><button id="present" aria-pressed="false">Present day</button><button id="past" aria-pressed="true">Reconstruction</button></div>' : '',
    '<div id="pad" hidden>' + controls + '</div>',
    '<div id="help">Drag to orbit · Pinch or scroll to zoom</div></section>',
    '<section id="tour" aria-label="Guided tour"><div id="navigation" hidden>',
    '<div class="choice">',
    guided ? '<label for="jump">Tour stops <span aria-hidden="true">⌄</span></label>' : '',
    '<select id="jump" aria-label="Choose a stop">' + options + '</select>',
    guided ? '<div id="track" aria-hidden="true"></div><span id="position"></span></div><div class="actions">' +
      (plan ? '<button id="plan" aria-haspopup="dialog">Plan</button>' : '') +
      '<button id="sources" aria-haspopup="dialog">Sources</button>' +
      '<button id="listen" hidden aria-pressed="false" title="Read this stop aloud using a voice on this device">' +
      '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="currentColor">' +
      '<path d="M2 7h3l5-4v14l-5-4H2z"/><path d="M13 7q3 3 0 6M15.5 4Q21 10 15.5 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg><span>Listen</span></button>' : '',
    '</div>',
    '<div class="row"><button id="prev" aria-label="Previous stop" title="Previous stop">←' + (guided ? '' : ' Prev') + '</button>',
    guided ? '<button id="play" aria-pressed="false">Play tour</button>' : '<span id="position"></span>',
    '<button id="next">Next →</button></div></div>',
    guided ? '<div id="pane" role="region" aria-label="Chapter" tabindex="0"><p id="speech" role="status"></p>' : '',
    '<div id="reading" aria-live="polite" aria-atomic="true">' + articles + '</div>',
    '<details><summary>Controls and credits</summary>',
    '<p>Drag to orbit and pinch or scroll to zoom. In free flight drag to look around and pinch to travel. Use the six buttons or W A S D to travel, Q and E to descend and rise. Use the arrow keys on the model to look around. Escape returns to the tour.</p>',
    guided ? '<p>Outside the model, use ← and → to change stops. Press H to hide or show the controls. Play tour advances automatically, reading aloud when a local voice is available. Stop tour lets you take your time. Listen reads just one stop.</p>' : '',
    '<p>This model is an interpretation. See the site history for evidence and uncertainties.</p>',
    residents ? '<p>The people, clothing, conversations, objects and sounds are imagined to show scale and possible uses. Only the reconstruction includes them. Select a visit beneath a chapter title for a closer look.</p>' +
      '<p>Faces adapted from Microsoft Rocketbox via bassem chagra and Google GNM. <a href="' + escape(residents.notice) +
      '">Character credits and licences</a>. Courtyard voices from <a href="https://freesound.org/people/brunoboselli/sounds/695295/">brunoboselli, Pirate Tavern</a>, CC0, edited loop.</p>' : '',
    terrain ? '<p>Terrain · ' + escape(terrain.source) + ' · ' + escape(terrain.licence) + '</p>' : '',
    hasCourses(scene) ? '<p>The courses and joints use a pattern generated for this model. Their sizes and positions are illustrative.</p>' : '',
    scene.finish === 'castle' ? '<p>Illustrative surfaces and sky · <a href="https://polyhaven.com/license">Poly Haven, CC0 1.0</a>. Resized and recompressed from the Ogmore collection.</p><ul>' +
      surfaceCredits.map(c => '<li><a href="'+escape(c.source)+'">'+escape(c.name.replaceAll('_',' '))+'</a> · '+escape(c.authors.join(', '))+'</li>').join('')+'</ul>' : '',
    '<a href="THREE-LICENSE.txt">Three.js licence</a></details>' + (guided ? '</div>' : '') + '</section></main>',
    guided ? '<dialog id="explore" aria-labelledby="heading"><form method="dialog"><button aria-label="Close" autofocus>×</button></form>' +
      '<small id="kicker"></small><h2 id="heading"></h2>' +
      '<div id="evidence"><div id="references"></div><a href="../../ruin.html?site=' + site.id +
      '#historical-confidence">Historical confidence →</a></div>' + plan +
      '<div id="ending"><p>' + escape(site.condition) + '</p>' +
      '<div><button id="replay">Tour again</button><button id="fly">Explore freely</button></div>' +
      '<div><a href="Guide.html">Read the guide</a><a href="../../#explore">All ruins →</a></div></div></dialog>' : '',
    '</body></html>'
  ].join('\n')
}
