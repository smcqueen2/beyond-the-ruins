import assert from 'node:assert/strict'
import {existsSync, lstatSync, readFileSync, readdirSync} from 'node:fs'
import {join, dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'

export const root = fileURLToPath(new URL('../../', import.meta.url))
// Standalone tools use the current build. The full build passes only the
// temporary directory name to its child processes, never a free-form path.
const stage=process.env.BTR_BUILD_STAGE
if(stage) assert(/^build-[a-zA-Z0-9]{6}$/.test(stage),'Invalid build stage')
export const buildRoot=stage?join(root,'_build/.history/pages',stage):join(root,'_build')
export const source = readFileSync(join(root,'assets/ruins.js'),'utf8')
export const legacy = runInNewContext(source + '\n;catalogue.ruins', {}, {timeout: 1500})
export const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function checkID(id) {
  assert(typeof id === 'string' && slug.test(id) && id.length <= 72 &&
    !/^(con|prn|aux|nul|com\d|lpt\d|constructor|prototype)$/i.test(id), 'Use a short lower-case site-id with hyphens')
}
function words(value,label) {
  assert(typeof value === 'string' && value.trim() && !value.includes('\0'), 'Missing or invalid '+label)
}
function url(value) {
  words(value,'reference URL')
  const u = new URL(value)
  assert(u.protocol === 'https:' && !u.username && !u.password, 'Use a public HTTPS source')
}
function reference(item) {
  words(item?.label,'source label')
  url(item.url)
}
function file(dir,name) {
  const path = join(dir,name)
  const stat = lstatSync(path)
  assert(stat.isFile() && stat.size <= 25*1024*1024, 'Expected a regular file of at most 25 MiB: '+name)
  return path
}
export function readJSON(dir, name) {
  return JSON.parse(readFileSync(file(dir,name),'utf8'))
}

// Only these two Markdown constructs become markup. Body text is always escaped.
export function parseGuide(md) {
  const chunks = md.replaceAll('\r\n','\n').trim().split(/^## /m)
  assert(chunks.shift() === '' && chunks.length, 'Begin each chapter with ## stop-id | Title')
  const seen = new Set()
  return chunks.map(chunk => {
    const [heading, ...body] = chunk.trim().split('\n')
    const match = /^([a-z0-9-]+) \| (.+)$/.exec(heading)
    assert(match && slug.test(match[1]) && !seen.has(match[1]), 'Expected a unique ## stop-id | Title, found '+heading)
    const [,key,title] = match
    seen.add(key)
    const sources=[], pictures=[], lines=[]
    for (const line of body) {
      const link = /^- \[([^\]]+)\]\((https:\/\/\S+)\)$/.exec(line)
      const img = /^!\[([^\]]+)\]\(([a-z0-9_-]+\.(?:webp|jpg|jpeg|png))\)$/.exec(line)
      if (link) {
        url(link[2])
        sources.push({label:link[1],url:link[2]})
      } else if (img) pictures.push({alt:img[1],path:img[2]})
      else {
        assert(!/^(?:- \[|!\[|#)/.test(line), 'Invalid source, picture or heading at '+key)
        lines.push(line)
      }
    }
    const text = lines.join('\n').trim()
    words(text,'chapter text in '+key)
    assert(sources.length, 'Add a source as - [Label](https://...) in '+key)
    return {key,title,text,sources,pictures}
  })
}

export function siteRecord(dir, {draft=false}={}) {
  assert(lstatSync(dir).isDirectory(), 'Expected site directory')
  const site = readJSON(dir,'site.json')
  const {id,location,image,confidence,status} = site
  checkID(id)
  assert.equal(join(dirname(dir),id),dir,'The folder name must match the site id')
  assert(!legacy.some(r=>r.id===id), 'This site ID is already in the founding collection')
  for (const k of Object.keys(site)) assert(['id','name','country','area','type','period','aliases','summary','significance','condition','purpose','contributors','status','location','approximate','image','confidence','visit','media','phases','language','draft'].includes(k), 'Unknown site field '+k)
  for (const k of ['name','country','area','type','period','summary','significance','condition','purpose']) words(site[k],id+' '+k)
  for (const k of ['aliases','contributors','phases']) if (site[k] !== undefined) {
    assert(Array.isArray(site[k]),'Expected an array for '+k)
    site[k].forEach(v=>words(v,k))
  }
  if (site.language) assert(/^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(site.language),'Use a language tag')
  if (site.visit !== undefined) url(site.visit)
  if (location != null) {
    assert(Number.isFinite(location.lat) && Math.abs(location.lat)<=85.051129 &&
      Number.isFinite(location.lng) && Math.abs(location.lng)<=180, 'Expected a valid map point or null')
  }
  if (site.approximate!==undefined) assert.equal(typeof site.approximate,'boolean')
  assert(['planned','researching','in-progress','ready'].includes(status),'Unknown publication stage')
  assert(draft || !site.draft, id+' is a draft. Replace sample content and remove draft before publishing.')
  assert(Array.isArray(confidence) && confidence.length,'Add historical confidence notes')
  for(const note of confidence) {
    words(note.feature,'feature'); words(note.basis,'basis')
    assert(['documented','inferred','speculative'].includes(note.level),'Unknown confidence level')
    assert(Array.isArray(note.sources) && (note.sources.length || note.level==='speculative'), 'Provide sources for documented and inferred claims')
    note.sources.forEach(reference)
  }
  const has = name=>existsSync(join(dir,name))
  const chapters=has('guide.md') ? parseGuide(readFileSync(file(dir,'guide.md'),'utf8')) : []
  if (!draft) {
    const example = /https:\/\/(?:www\.)?example\.(org|com|net)(?:[\/\s"]|$)/i
    assert(!example.test(JSON.stringify([site,chapters])) && !['Your country','Your region'].includes(site.area) && site.country!=='Your country', 'Replace sample sources and placeholder details')
    const boilerplate=['Describe what survives here.','Explain why this site matters.','Describe the remains.',
      'Sample geometry for local study. Replace with evidence for this site.',
      'Describe a feature that a visitor can identify and distinguish it from the reconstructed elements.']
    const submitted=[site.summary,site.significance,site.condition,...confidence.map(n=>n.basis),...chapters.map(c=>c.text)]
    assert(!submitted.some(value=>boilerplate.includes(value.trim())), 'Replace all sample narrative, evidence and assumptions before publication')
    assert(chapters.length || confidence.some(n=>n.sources.length), 'Add at least one verifiable source')
  }
  const model=has('scene.json')||has('model.glb')
  if (has('household.json')) {
    const scenes=readJSON(dir,'household.json')
    const scene=has('scene.json') && readJSON(dir,'scene.json')
    assert(scene.finish==='castle' && scene.terrain && scene.parts?.length && chapters.length>1 &&
      Array.isArray(scenes) && scenes.length>0 && scenes.length<=6,
      'Supply 1–6 encounters in a guided castle with terrain and building parts')
    for (const item of scenes) {
      assert(item && Object.keys(item).every(k=>['key','at','rotate','task','goods','offset','label','text'].includes(k)),
        'Unexpected household field')
      const chapter=chapters.find(c=>c.key===item.key)
      assert(chapter && !chapter.encounter && scene.views?.some(v=>v.key===item.key),
        'Each household scene needs a different guide stop and camera')
      assert(Array.isArray(item.at) && item.at.length===3 && item.at.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)
        && Number.isFinite(item.rotate),'Invalid household location')
      assert(['watch','provisions','archery','counsel'].includes(item.task),'Unknown household activity')
      if(item.goods!==undefined || item.offset!==undefined) assert(
        ['casks','writing','bread','pottery','arrows','chest'].includes(item.goods) &&
        Number.isFinite(item.offset) && item.offset>=.42 && item.offset<=1.5,'Invalid household objects')
      words(item.label,'encounter label')
      words(item.text,'encounter text')
      assert(item.label.length<=48 && item.text.length<=850,'Keep encounter text short')
      chapter.encounter=item
    }
  }
  assert(status!=='ready' || (model && chapters.length), 'Ready sites need both a guide and reconstruction')
  const showModel=model && (draft || status==='ready' || status==='in-progress')
  const media=site.media??[]
  assert(Array.isArray(media),'Expected media credits')
  const files = new Map()
  for (const credit of [...media,...(image===null?[]:[image])]) {
    assert(credit && /^(?:[a-z0-9_-]+\.(?:webp|jpg|jpeg|png)|model\.glb)$/.test(credit.path), 'Supply an image credit or image: null')
    assert(!files.has(credit.path),'Duplicate credit '+credit.path)
    file(dir,credit.path)
    for(const k of ['author','title','changes']) words(credit[k],credit.path+' '+k)
    url(credit.source); reference(credit.license)
    if(credit===image) {
      assert(credit.path!=='model.glb', 'The catalogue photo must be an image')
      words(credit.alt,'photo alt text')
    }
    files.set(credit.path,credit)
  }
  for(const chapter of chapters) for(const picture of chapter.pictures)
    assert(files.has(picture.path),'Missing photo rights for '+picture.path)
  for(const name of readdirSync(dir)) {
    const stat=lstatSync(join(dir,name))
    assert(stat.isFile() && stat.size<=25*1024*1024, 'No subfolders, linked files or large assets in '+dir)
    assert(['site.json','guide.md','scene.json','terrain.json','household.json','README.md'].includes(name) || files.has(name), 'Unregistered asset '+name)
  }
  const base='sites/'+id+'/'
  const entry={...site,community:true,image:image?{...image,path:base+image.path}:null}
  delete entry.media
  if(chapters.length) entry.guide=base+'Guide.html'
  if(showModel) entry.preview=base+'Explore.html'
  if(status==='ready') entry.destination=entry.preview
  return {site,dir,entry,chapters,files,model}
}

export function records(base=join(root,'sites'),options) {
  if (!existsSync(base)) return []
  assert(lstatSync(base).isDirectory(),'Invalid sites directory')
  return readdirSync(base).filter(name=>name!=='README.md').sort().map(id=>{
    checkID(id)
    try { return siteRecord(join(base,id),options) }
    catch(err) { throw Error(id+': '+err.message,{cause:err}) }
  })
}

export function routesFor(entries) {
  return entries.flatMap(({id,preview,destination,community,guide,status})=>{
    checkID(id)
    const viewer=(preview||destination||'').split(/[?#]/)[0]
    const pages=[]
    if(viewer.startsWith('castles/') || viewer.startsWith('sites/')) {
      assert(new RegExp('^(?:castles/'+id+'/threejs|sites/'+id+')/[A-Za-z]+\\.html$').test(viewer),'Invalid viewer route')
      pages.push(viewer)
      if(!community && status==='ready') pages.push('castles/'+id+'/threejs/Guide.html')
    }
    if(guide) { assert.equal(guide,'sites/'+id+'/Guide.html'); pages.push(guide) }
    return pages
  })
}
