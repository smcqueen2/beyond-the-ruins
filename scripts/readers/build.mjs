import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {buildRoot} from '../community/content.mjs'
import {runInNewContext} from 'node:vm'
import {chapters as coity} from '../../castles/coity/threejs/src/stories.js'
import {chapters as newcastle} from '../../castles/newcastle/threejs/src/chapters.mjs'
import {drawing} from './plans.mjs'

// Build after the standalone and shared 3D viewers. The reader uses the
// exact same words and links, but needs no JS, renderer, audio or network API.
const root = new URL('../../', import.meta.url)
const output = new URL('pages/', pathToFileURL(buildRoot+'/'))
const sharp = createRequire(new URL('castles/ogmore/threejs/package.json',root))('sharp')
const read = url => readFile(url,'utf8')
const {ruins} = runInNewContext(await read(new URL('assets/ruins.js',root))+';catalogue',{})
const template = await read(new URL('guide.html',import.meta.url))
const dedicated = {coity:{chapters:coity,period:'Around 1500'}, newcastle:{chapters:newcastle,period:'Around 1190'}}
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const number = i => String(i).padStart(2,'0')
const external = (href,text,title) => {
  assert.ok(text && title && new URL(href).protocol==='https:', 'Invalid reference '+href)
  return '<a href="'+escape(href)+'" target="_blank" rel="noopener noreferrer" title="'+escape(title)+' (opens in a new tab)">'+escape(text)+'</a>'
}

async function illustration(path, alt, lazy = true) {
  const {width,height} = await sharp(await readFile(new URL(path,root))).metadata()
  return '<img src="../../../'+escape(path)+'" width="'+width+'" height="'+height+'" alt="'+escape(alt)+'"'+(lazy?' loading="lazy"':'')+'>'
}

async function pictures({id,name,image}) {
  const photo = await illustration(image.path,image.alt,false)
  const credit = external(image.source,image.author,image.title)+' · '+external(image.license.url,image.license.label,'Image licence')
  const ruin = await illustration('assets/entrances/'+id+'-ruin.webp','Model of the surviving entrance at '+name)
  const castle = await illustration('assets/entrances/'+id+'-castle.webp','Reconstructed entrance at '+name)
  return [
    '<figure>'+photo+'<figcaption>Photograph by '+credit+'</figcaption></figure>',
    '<fieldset class="compare"><legend>Compare the entrance</legend>'+
      '<input id="now" type="radio" name="era"><label for="now">Present day</label>'+
      '<input id="then" type="radio" name="era" checked><label for="then">Beyond the ruins</label>'+
      '<figure>'+ruin+castle+'<figcaption>Two views of the model from the same angle. The heights of the walls are estimates.</figcaption></figure></fieldset>'
  ]
}

// The ward registers use short labels such as "Plan" and "Listing" in
// their evidence text. Identify the collection in the expanded link list.
const collections = {
  'cadwpublic-api.azurewebsites.net':'Cadw',
  'cadw.gov.wales':'Cadw',
  'www.peoplescollection.wales':'People’s Collection Wales',
  'coflein.gov.uk':'Coflein',
  'medievalheritage.eu':'Medieval Heritage',
  'commons.wikimedia.org':'Wikimedia Commons',
  'upload.wikimedia.org':'Wikimedia Commons',
  'archaeologydataservice.ac.uk':'Archaeology Data Service',
  'www.wessexarch.co.uk':'Wessex Archaeology'
}
function reference(label,url) {
  const collection = collections[new URL(url).hostname]
  return collection && label.length<17 && !label.includes(collection) ? collection+' · '+label : label
}
function words(chapter, note) {
  const {sources, paragraphs, evidence} = chapter
  const refs = new Map(sources.map(([name,url])=>[url,reference(name,url)]))
  const span = part => typeof part==='string' ? escape(part) : external(part.href,part.text,refs.get(part.href))
  const lines = paragraphs.map(parts=>'<p>'+parts.map(span).join('')+'</p>').join('\n')
  const list = [...refs].map(([href,label])=>'<li>'+external(href,label,label)+'</li>').join('')
  const context = note?.paragraphs || (evidence ? [evidence] : [])
  return lines+'\n<details><summary>Sources for this stop</summary>'+
    context.map(p=>'<p>'+escape(p)+'</p>').join('')+'<ul>'+list+'</ul></details>'
}

async function guide(entry) {
  const {name,id,preview,area} = entry
  const directory = new URL('./',new URL(preview,output))
  const site = dedicated[id] || JSON.parse(await read(new URL('assets/ward-runtime/'+id+'.json',output)))
  const {chapters, period} = site
  assert.ok(chapters?.length>1, id+' needs tour chapters')
  const layout = dedicated[id] ? JSON.parse(await read(new URL('castles/'+id+'/threejs/src/Layout.json',root))) : site
  const map = drawing(id,layout)
  const images = await pictures(entry)
  const viewer = preview.split('/').pop() + (dedicated[id] ? '#tour-' : '?tour=1#')
  const size = chapters.reduce((total,c)=>total+c.paragraphs.flat().map(p=>p.text??p).join('').trim().split(/\s+/).length,0)
  const minutes = Math.max(1,Math.round(size/200))
  const contents = chapters.map(({key,title},i)=>'<li><a href="#'+key+'"><span>'+(i?number(i):'–')+'</span>'+escape(title)+'</a></li>').join('\n')
  const articles = chapters.map((chapter,i)=>{
    const {key,title} = chapter
    assert.match(key,/^[a-z0-9-]+$/)
    const date = id==='newcastle' && key==='foundations' ? 'Present day' : period
    const label = i ? 'Stop '+number(i)+' of '+number(chapters.length-1)+' · '+escape(date) : 'Introduction · Present day'
    const scene = '<a class="scene" href="'+viewer+key+'">Open this stop in 3D <span aria-hidden="true">→</span></a>'
    return [
      '<article id="'+key+'" aria-labelledby="heading-'+key+'">',
      '<div class="illustration">'+(images[i]||map.figure(key,number(i)))+'</div>',
      '<div class="words"><div class="label">'+label+'</div>',
      '<h2 id="heading-'+key+'">'+escape(title)+'</h2>',
      words(chapter,site.notes?.[key]),scene,'</div></article>'
    ].join('\n')
  }).join('\n')
  const fields = {name:escape(name),area:escape(area),id,symbol:map.symbol,count:chapters.length-1,minutes,articles,contents}
  const html = template.replace(/{{(\w+)}}/g,(_,key)=>fields[key])
  assert.ok(!/\b(?:undefined|NaN)\b/.test(html), 'Missing reader information at '+id)
  await writeFile(new URL('Guide.html',directory),html)
  if (process.argv.includes('--local')) await writeFile(new URL('Guide.html',new URL(preview,root)),html)
  return chapters.length
}

const entries = ruins.filter(entry=>entry.status==='ready' && entry.id!=='ogmore')
let count=0
for (const entry of entries) count+=await guide(entry)
console.log('Built',entries.length,'illustrated guides with',count,'chapters including introductions')
