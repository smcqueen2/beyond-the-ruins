// Export reviewed *model views*, never guide photographs or publisher output.
// Run after compare/build.mjs, or pass the same ids as a focused review.mjs run.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {lstat, mkdir, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {records, root} from '../../community/content.mjs'
import {captures, checkCaptures} from './build.mjs'

const sharp = createRequire(join(root,'castles/ogmore/threejs/package.json'))('sharp')
const selected = process.argv.slice(2)
const refresh = id => !selected.length || selected.includes(id)
const gallery = join(root,'docs/realism/welsh-castles')
const source = new Map(records().map(row => [row.site.id,row]))
const from = selected.length ? captures : join(root,'_build/overnight-preview/castle-review')
const {sites, views} = selected.length ? await checkCaptures(source.values(), selected)
  : JSON.parse(await readFile(join(from,'compare.json'),'utf8'))
const detail = 'scripts/reconstructions/README.md'
const relief = new Set(['conwy','caernarfon','beaumaris','dolbadarn','oystermouth'])
const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const md = s => xml(s).replace(/([\\[\]|*_])/g,'\\$1').replace(/\s+/g,' ')
const number = n => String(n).padStart(2,'0')
const order = ['conwy','caernarfon','beaumaris']
const rank = s => order.includes(s.id) ? order.indexOf(s.id) : order.length
sites.sort((a,b)=>rank(a)-rank(b) || a.id.localeCompare(b.id,'en'))
assert(sites.length && sites.reduce((n,s)=>n+s.chapters.length,0)===views)
let kept = 0
let visits = 0
await folder(gallery)
for (const {id,name,period,chapters} of sites) {
  const row = source.get(id)
  assert(row && row.site.name===name && row.site.period===period, 'Refresh comparison for '+id)
  assert.deepEqual(chapters.map(c=>[c.key,c.title]),row.chapters.map(c=>[c.key,c.title]))
  visits += row.chapters.filter(c=>c.encounter).length
  // Verify the retained plates before writing any image, link or index.
  if (refresh(id)) continue
  const dir = join(gallery,id)
  assert((await lstat(dir)).isDirectory(), 'Missing or linked review directory for '+id)
  for (const {key,encounter} of row.chapters) for (const mode of (encounter ? ['desktop','phone','visit'] : ['desktop','phone'])) {
    const path = join(dir,key+'-'+mode+'.webp')
    const info = await lstat(path)
    assert(info.isFile() && info.size, 'Missing or empty review plate '+path)
    if (mode!=='visit') kept++
  }
}

async function folder(dir) {
  await mkdir(dir,{recursive:true})
  assert((await lstat(dir)).isDirectory(), 'Refusing linked review directory')
}
async function save(path, data) {
  const old = await lstat(path).catch(error => {if(error.code!=='ENOENT') throw error})
  if (old) assert(old.isFile() && old.nlink===1,'Refusing linked review file')
  if (old && typeof data==='string' && await readFile(path,'utf8')===data) return
  await writeFile(path,data)
}

// Keep the full stage, including the era selection. The two inputs must have
// matching dimensions. Label both sides even when the image is viewed alone.
async function pair(id,period,key,mode) {
  const phone = mode==='phone'
  const buffers = await Promise.all(['past','present'].map(era =>
    readFile(join(from,[id,mode,key,era].join('-')+'.jpg'))))
  const [a,b] = await Promise.all(buffers.map(buf=>sharp(buf).metadata()))
  assert(a.width===b.width && a.height===b.height && a.width>300 && a.height>300,id+' '+key)
  const w = Math.min(a.width,phone ? 390 : 648)
  const h = Math.round(w*a.height/a.width)
  const gap = 4, band = phone ? 32 : 38, width = w*2+gap
  const fontsize = phone ? 16 : 19
  const titles = ['Reconstruction · '+period.toLowerCase(),'Present day · model']
  const header = '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+band+'">'+
    titles.map((name,i)=>'<text x="'+(16+i*(w+gap))+'" y="'+(band-11)+'" font-family="Arial, sans-serif" font-size="'+fontsize+'" fill="#fffdf5">'+xml(name)+'</text>').join('')+'</svg>'
  const layers = await Promise.all(buffers.map(async (buf,i) => {
    const {data,info} = await sharp(buf).resize(w,h).raw().toBuffer({resolveWithObject:true})
    return {input:data,raw:info,top:band,left:i*(w+gap)}
  }))
  return sharp({create:{width,height:h+band,channels:3,background:'#193932'}})
    .composite([{input:Buffer.from(header),top:0,left:0},...layers])
    .webp({quality:76,effort:4}).toBuffer()
}

const credit = prefix => 'AI-assisted studies by Beyond the Ruins, awaiting human review. '+
  '[Original model content and renders]('+prefix+'LICENSE-CONTENT.md) · CC BY-SA 4.0. '+
  '[Surface maps and sky]('+prefix+'scripts/heritage/README.md#castle-studies) · Poly Haven, CC0 1.0. '+
  '[Character sources and notices]('+prefix+'castles/ogmore/threejs/WATCHMAN-LICENSE.txt).'

// Show the entire visit UI at both sizes. The source under the chapter title
// is the same one used by the accessible guide, rather than a separate script.
async function visit(id,key) {
  const frames = await Promise.all(['desktop','phone'].map(async mode=>{
    const file=join(captures,[id,mode,key,'visit'].join('-')+'.jpg')
    const stamp=(await lstat(file)).mtimeMs
    assert(stamp >= (await lstat(join(captures,[id,mode,key,'past'].join('-')+'.jpg'))).mtimeMs &&
      stamp <= (await lstat(join(captures,id+'-'+mode+'.json'))).mtimeMs,'Refresh visit at '+file)
    return sharp(await readFile(file)).resize({height:800}).raw().toBuffer({resolveWithObject:true})
  }))
  const left=frames[0].info.width+6
  return sharp({create:{width:left+frames[1].info.width,height:800,channels:3,background:'#e5d9c3'}})
    .composite(frames.map(({data,info},i)=>({input:data,raw:info,top:0,left:i?left:0})))
    .webp({quality:83,effort:4}).toBuffer()
}
const terrain = prefix => '[Modern ground data and adjustments]('+prefix+'scripts/reconstructions/relief/README.md) · Welsh Government and Natural Resources Wales. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).'
const index = [
  '# Welsh castles · comparison gallery','',
  'Choose a castle to compare all its stops. Each pair shows the reconstruction on the left and a model of the surviving fabric on the right. Both use the same viewpoint. Open **Phone comparison** under any pair to see the emulated phone view.','',
  '**'+sites.length+' castles · '+views+' stops · '+views*4+' era frames · '+visits+' visits at both sizes**','',
  'These are interpretations in progress. The guide and research notes at each castle explain what is documented, inferred or speculative.','',
  '[Compare the tours with Ogmore](../welsh-tours.md). The household scenes are imaginary. Each uses the same camera for the desktop and emulated phone close-ups. Clothing, objects, gestures and occupations illustrate possible uses of the space.','',
  '| Castle | Earlier view | Stops | Opening view | Household close-up |','| --- | --- | ---: | --- | --- |'
]
let count=0, closeups=0, bytes=0
for (const [i,{id,name,summary,period,chapters}] of sites.entries()) {
  const row=source.get(id)
  const dir=join(gallery,id)
  await folder(dir)
  const adjacent = (pos,label) => sites[pos] ? '['+label+' · '+md(sites[pos].name)+'](../'+sites[pos].id+'/README.md)' : ''
  const navigation = [adjacent(i-1,'Previous'),'[All castles](../README.md)',adjacent(i+1,'Next')].filter(Boolean).join(' · ')
  const prefix='../../../../'
  const guide=prefix+'sites/'+id+'/'
  const page = [
    navigation,'','# '+md(name),'',md(summary),'',
    '**'+md(period)+' and present day** · '+chapters.length+' matched stops · [Guide and sources]('+guide+'guide.md) · [Research notes and credits]('+guide+'README.md)','',
    'Open a pair to enlarge it. These are rendered interpretations. Phone views use browser emulation.',''
  ]
  let first=''
  for (const [j,{key,title}] of chapters.entries()) {
    const label=number(j+1)+' · '+md(title)
    page.push('## '+label,'')
    for (const mode of ['desktop','phone']) {
      const phone=mode==='phone'
      const filename=key+'-'+mode+'.webp'
      if (refresh(id)) {
        const data=await pair(id,period,key,mode)
        await save(join(dir,filename),data)
        bytes+=data.length
        count++
      }
      if(phone)page.push('<details>','<summary>Phone comparison</summary>','')
      page.push('[!['+md(name)+' · '+label+' · '+md(period)+' and present day · '+mode+']('+filename+')]('+filename+')','')
      if(phone)page.push('</details>','')
    }
    const cue=row.chapters[j].encounter
    if(cue) {
      const file=key+'-visit.webp'
      if(refresh(id)) {
        const data=await visit(id,key)
        await save(join(dir,file),data)
        bytes+=data.length
        closeups++
      }
      if(!first) first='['+md(cue.label)+']('+id+'/'+file+')'
      page.push('**'+md(cue.label)+'** · Imagined scene','',md(cue.text),'',
        '[!['+md(name)+' · '+md(cue.label)+' on desktop and emulated phone]('+file+')]('+file+')','')
    }
  }
  page.push('---','',navigation,'',credit(prefix),'')
  if(relief.has(id))page.push(terrain(prefix),'')
  await save(join(dir,'README.md'),page.join('\n'))
  index.push('| [**'+md(name)+'**]('+id+'/README.md) | '+md(period)+' | '+chapters.length+' | '+md(chapters[0].title)+' | '+first+' |')
  if (refresh(id)) console.log(name, chapters.length, 'paired stops at both sizes')
}
assert.equal(count+kept,2*views)
index.push('','## How to review','',
  'Desktop captures use a 1280 × 800 browser window. Phone captures use a 390 × 844 viewport with touch emulation. The plates show the 3D stage resized for GitHub. Select a pair to see the larger version.','',
  '[Run the interactive comparison locally](../../../'+detail+'#rebuild-and-review) for a draggable divider, the guide text, citations and links into each 3D stop.','',
  credit('../../../'),'',
  '**Conwy, Caernarfon, Beaumaris, Dolbadarn and Oystermouth**','',terrain('../../../'),'')
await save(join(gallery,'README.md'),index.join('\n'))
console.log(count,'era pairs and',closeups,'visit pairs from',(count+closeups)*2,'frames,',(bytes/1048576).toFixed(2),'MiB')
if (kept) console.log(kept,'existing plates retained')
