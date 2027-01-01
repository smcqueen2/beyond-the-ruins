// Detail pages share ruin.html with the original query-string bookmarks.
// Generate only into the staged site. No client rendering or <base> is needed.
import assert from 'node:assert/strict'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {confidenceLevels, detailPath} from './content.mjs'

const origin = 'https://beyond-the-ruins.pages.dev/'
const repo = 'https://github.com/smcqueen2/beyond-the-ruins'
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>'
const changes = image => image.changes || 'Resized and converted to WebP. Display crop varies.'
const stages = {ready:'Ready to explore', 'in-progress':'Reconstruction in progress', researching:'Researching', planned:'Planned'}

function metadata(entry) {
  const {name,summary,image,language,aliases} = entry
  const canonical = origin + detailPath(entry)
  const title = name+' | Beyond the Ruins'
  const page = {
    '@context':'https://schema.org', '@type':'WebPage', url:canonical,
    name:title, description:summary, inLanguage:language || 'en-GB',
    mainEntity:{'@type':'Place',name,alternateName:aliases?.length ? aliases : undefined}
  }
  const tags = [
    '<title>'+esc(title)+'</title>',
    '<link rel="canonical" href="'+canonical+'">',
    '<meta name="description" content="'+esc(summary)+'">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Beyond the Ruins">',
    '<meta property="og:url" content="'+canonical+'">',
    '<meta property="og:title" content="'+esc(title)+'">',
    '<meta property="og:description" content="'+esc(summary)+'">'
  ]
  // Reference the exact credited catalogue file. Do not derive new crops or
  // advertise an image under unknown terms in a third-party sharing preview.
  if (image && /^https:\/\/creativecommons\.org\/licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)\/$/.test(image.license.url)) {
    const url = origin+image.path
    const credit = image.author+' · '+image.license.label
    page.primaryImageOfPage = {
      '@type':'ImageObject', contentUrl:url, name:image.title, caption:image.alt,
      creditText:credit,
      license:image.license.url, isBasedOn:image.source, description:changes(image)
    }
    tags.push('<meta property="og:image" content="'+esc(url)+'">',
      '<meta property="og:image:alt" content="'+esc(image.alt+' · '+credit)+'">',
      '<meta name="twitter:card" content="summary_large_image">')
  }
  tags.push('<script type="application/ld+json">'+JSON.stringify(page).replaceAll('<','\\u003c')+'</script>')
  return tags.join('\n  ')
}

function facts(entry) {
  const location = !entry.location ? 'Location withheld or unknown' : entry.approximate ? 'Approximate location' : ''
  const lines = [
    ['Also known as',entry.aliases?.join(', ')], ['Building',entry.type], ['Period',entry.period],
    ['Phases',entry.phases?.join(' · ')], ['Use',entry.purpose], ['Condition',entry.condition],
    ['Map',location], ['Contributors',entry.contributors?.join(', ')]
  ]
  return lines.filter(([,value])=>value).map(([key,value])=>'<dt>'+key+'</dt><dd>'+esc(value)+'</dd>').join('\n')
}

const legend = Object.entries(confidenceLevels).map(([level,{label,description}])=>
  '<div><dt class="confidence-level" data-level="'+level+'">'+esc(label)+'</dt><dd>'+esc(description)+'</dd></div>').join('\n')

function notes(entry) {
  return entry.confidence.map(({feature,level,basis,sources})=>{
    const refs = sources.map(s=>'<li>'+link(s.url,s.label)+'</li>').join('')
    return '<li><details class="confidence-note"><summary><span class="confidence-feature">'+esc(feature)+'</span>'+
      '<span class="confidence-level" data-level="'+esc(level)+'">'+esc(confidenceLevels[level].label)+'</span></summary>'+
      '<div class="confidence-basis"><p>'+esc(basis)+'</p>'+(refs?'<ul class="confidence-sources">'+refs+'</ul>':'')+
      '</div></details></li>'
  }).join('\n')
}

export function detailHTML(template,entry) {
  const {id,name,community,area,status,image,preview,destination,language} = entry
  // Rebase only local shell paths, before inserting any contributor content.
  let html = template
    .replace(/(href|src)="(?!https?:|#)(?:\.\/)?/g, '$1="../../')
    .replace(/<section id="missing-ruin" hidden>[\s\S]*?<\/section>/,'')
    .replace(/<template id="confidence-note">[\s\S]*?<\/template>/,'')
  // Match fixed template slots once. A renamed slot should stop the build.
  function insert(slot,value) {
    assert(html.includes(slot),'Missing ruin.html slot '+slot)
    html = html.replace(slot,()=>value)
  }
  function slot(key,render) {
    const tag = html.match(new RegExp('<[^<>]+ id="'+key+'"[^<>]*>'))?.[0]
    assert(tag,'Missing ruin.html element #'+key)
    insert(tag,render(tag))
  }
  const reveal = key => slot(key,tag=>tag.replace(' hidden',''))
  const fill = (key,value,lang=false) => slot(key,tag=>
    (lang && language?tag.slice(0,-1)+' lang="'+esc(language)+'">':tag)+value)
  const href = (key,path) => slot(key,tag=>tag.slice(0,-1)+' href="'+esc(path)+'">')
  insert('<body>','<body data-site="'+id+'" data-root="../../">')
  insert('<title>Site details | Beyond the Ruins</title>',metadata(entry))
  insert('<noscript><p>Enable JavaScript to view this ruin.</p></noscript>','')
  reveal('ruin-detail')
  fill('ruin-area',esc(community?[area,entry.country].filter(Boolean).join(' · '):area))
  fill('ruin-name',esc(name),true)
  insert('id="ruin-status">','id="ruin-status" data-stage="'+esc(status)+'">'+esc(stages[status]))
  fill('ruin-summary',esc(entry.summary),true)
  if (entry.significance) {
    reveal('ruin-significance')
    fill('ruin-significance',esc(entry.significance),true)
  }
  if (id==='ogmore') reveal('crossing')
  insert('<dl class="site-facts" hidden></dl>','<dl class="site-facts">'+facts(entry)+'</dl>')

  const guided = community && entry.guide && preview
  const viewer = guided || destination
  const guide = entry.guide || (!community && status==='ready' && 'castles/'+id+'/threejs/Guide.html')
  const explore = guided ? preview+'?explore=1' : !community && preview ?
    preview+(preview.endsWith('/Explore.html')?'?explore=1':'#overview') : preview!==destination && preview
  let primary = true
  for (const [key,path] of [['ruin-viewer',viewer],['ruin-guide',guide],['ruin-preview',explore]]) {
    if (!path) continue
    reveal(key)
    href(key,'../../'+path)
    if (primary) slot(key,tag=>tag.replace('class="ruin-action"','class="ruin-action primary"'))
    primary = false
  }
  const label = guided ? (destination?'Take the 3D tour':'Preview the 3D tour') :
    entry.viewerAction || (community?'Explore in 3D':'Fly through in 3D')
  insert('>Fly through in 3D<','>'+esc(label)+'<')
  if (guide) html = html.replace(/(<a [^>]*id="ruin-guide"[^>]*>[\s\S]*?<\/svg>)/,
    icon=>icon+'<span>'+(community?'Read the guide':'Illustrated guide')+'</span>')
  if (explore && (guided || !community)) insert('>Preview the 3D reconstruction<','>Explore freely<')
  if (entry.visit) {
    reveal('ruin-visit')
    href('ruin-visit',entry.visit)
  }
  if (image) {
    fill('ruin-photo','<img src="../../'+esc(image.path)+'" alt="'+esc(image.alt)+'" decoding="async">')
    reveal('ruin-credit')
    fill('ruin-credit',link(image.source,image.title)+' · '+esc(image.author)+' · '+
      link(image.license.url,image.license.label)+' · '+esc(changes(image)))
  } else {
    insert('<article id="ruin-detail">','<article id="ruin-detail" class="text-only">')
    insert('<figure>','<figure hidden>')
  }
  if (!community && (preview || destination)) {
    reveal('credits')
    if (id==='ogmore') reveal('ogmore-data')
    href('three-license','../../castles/'+id+'/threejs/THREE-LICENSE.txt')
  }
  reveal('historical-confidence')
  fill('confidence-legend',legend)
  fill('confidence-notes',notes(entry))
  const params = new URLSearchParams({template:'correction.yml', title:'[Correction] '+name, site:name+' ('+id+')'})
  href('suggest-correction',repo+'/issues/new?'+params)
  href('site-research',repo+'/tree/main/'+(community?'sites/'+id:'castles/'+id+'/evidence'))
  reveal('improve')
  return html
}

export async function publishDetails(entries,output) {
  const read = file => readFile(join(output,file),'utf8')
  const template = await read('ruin.html').catch(error=>{
    if (error.code!=='ENOENT') throw error
  })
  if (!template) return // unit tests can publish a standalone record without a shell
  const urls = [origin]
  const links = []
  for (const entry of entries.toSorted((a,b)=>a.name.localeCompare(b.name,'en-GB'))) {
    const path = detailPath(entry)
    const folder = join(output,path)
    await mkdir(folder,{recursive:true})
    await writeFile(join(folder,'index.html'),detailHTML(template,entry))
    urls.push(origin+path)
    links.push('<li>'+link(path,entry.name)+'</li>')
  }
  let home = await read('index.html')
  const fallback = '<p>Enable JavaScript to browse the collection.</p>'
  assert(home.includes(fallback),'Missing homepage catalogue fallback')
  home = home.replace(fallback,()=>'<ul class="site-directory">\n'+links.join('\n')+'\n</ul>')
  if (!entries.some(entry=>entry.id==='ogmore')) home = home.replace(/<a\b[^>]*id="hero-tour"[^>]*>[\s\S]*?<\/a>/,'')
  await writeFile(join(output,'index.html'),home)
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(url=>'  <url><loc>'+esc(url)+'</loc></url>'),'</urlset>','']
  await writeFile(join(output,'sitemap.xml'),sitemap.join('\n'))
  await writeFile(join(output,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'sitemap.xml\n')
}
