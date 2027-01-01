import {mkdir,writeFile,readFile,copyFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {legacy,root,source,detailPath} from './content.mjs'
import {publishDetails} from './details.mjs'
import {validateModel,buildViewer} from '../heritage/build.mjs'
import {chapterParagraphs} from '../heritage/tour/build.mjs'
import {packSurfaces} from '../heritage/surfaces.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(href,label)=>'<a href="'+esc(href)+'" rel="noopener noreferrer">'+esc(label)+'</a>'
const credit=c=>link(c.source,c.title)+' · '+esc(c.author)+' · '+link(c.license.url,c.license.label)+' · '+esc(c.changes)
const repo='https://github.com/smcqueen2/beyond-the-ruins'
const correction=id=>link(repo+'/issues/new?template=correction.yml&site='+id,'Suggest a correction').replace('<a ', '<a target="_blank" ')
function guide({site,entry,chapters,files},route) {
  // The invitation is part of the transcript but has no chapter number.
  // Only include it when the viewer was built with the matching camera.
  const articles = [...chapters]
  if (route) {
    const note=site.confidence.find(n=>n.feature===route.features.entrance)
    articles.unshift({...route.opening,pictures:[],sources:note.sources})
  }
  const parts=articles.map(c=>[
    '<article id="'+c.key+'"><h2>'+esc(c.title)+'</h2>',
    ...c.pictures.map(p=>'<figure><img loading="lazy" src="'+p.path+'" alt="'+esc(p.alt)+'"><figcaption>'+credit(files.get(p.path))+'</figcaption></figure>'),
    chapterParagraphs(site,route,c,esc),
    c.encounter ? '<aside><h3>'+esc(c.encounter.label)+' · Imagined scene</h3><p>'+esc(c.encounter.text)+'</p></aside>' : '',
    '<details><summary>Sources for this stop</summary><ul>'+c.sources.map(s=>'<li>'+link(s.url,s.label)+'</li>').join('')+'</ul></details>',
    entry.preview?'<a class="scene" href="Explore.html#'+c.key+'">Explore this stop in 3D →</a>':'',
    '</article>'
  ].join('\n')).join('\n')
  return [
    '<!doctype html><html lang="'+esc(site.language||'en-GB')+'"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(site.name)+' · Beyond the Ruins</title>',
    '<link rel="stylesheet" href="../../assets/reading.css"></head><body><main>',
    '<header><a href="../../'+detailPath(entry)+'">← Site history</a><p>'+esc(site.area)+' · '+esc(site.period)+'</p>',
    '<h1>'+esc(site.name)+'</h1><p>'+esc(site.summary)+'</p></header>',
    '<nav aria-label="Chapters">'+(route ? '<p>'+link('#entrance','Introduction · '+route.opening.title)+'</p>' : '')+
      '<ol>'+chapters.map(c=>'<li>'+link('#'+c.key,c.title)+'</li>').join('')+'</ol></nav>',
    parts,
    route ? '<section><h2>'+esc(route.conclusion)+'</h2><p>'+esc(route.reflection)+'</p></section>' : '',
    '<footer>',esc((site.contributors||[]).join(' · ')),'<p>'+correction(site.id)+' · '+link(repo+'/blob/main/LICENSE-CONTENT.md','Credits and reuse')+'</p></footer>',
    '</main></body></html>'
  ].join('\n')
}

export async function verifyRecords(records) {
  const sharp = require('sharp')
  for(const r of records) {
    if(r.model) await validateModel(r.dir,r.site,r.chapters)
    for(const [name] of r.files) {
      if(name==='model.glb') continue
      const meta=await sharp(join(r.dir,name),{limitInputPixels:25000000}).metadata()
      const format=name.split('.').at(-1).replace(/^jpg$/,'jpeg')
      assert(meta.format===format && !meta.exif && !meta.xmp && !meta.iptc && (meta.pages??1)===1, 'Strip private metadata and check file type: '+name)
    }
  }
}
// Generate the credits from the same validated records as the catalogue.
// The list remains accessible without scripts and includes non-GitHub contributors.
async function listCredits(records,output,isolated) {
  const path=join(output,'credits.html')
  const credits=await readFile(path,'utf8').catch(e=>{if(e.code!=='ENOENT') throw e})
  if (credits===undefined) return // standalone publishing test without the page shell
  assert(credits.includes('<!-- site-credits -->'),'Missing contributor list in credits.html')
  const sites=[...(isolated?[]:legacy), ...records.map(r=>({...r.site,community:true}))]
  const items=sites.sort((a,b)=>a.name.localeCompare(b.name,'en')).map(site=>{
    const people=(site.contributors||[]).map(esc)
    if(site.image) people.push(credit({changes:'Resized and converted to WebP. Display crop varies.',...site.image}))
    for (const item of site.media||[]) people.push(credit(item))
    const name=link(detailPath(site),site.name)
    return '<li><strong>'+name+'</strong><br>'+people.join('<br>')+'</li>'
  })
  const list='<details class="site-credits"><summary>Credits by site ('+items.length+')</summary><ul>'+items.join('\n')+'</ul></details>'
  await writeFile(path,credits.replace('<!-- site-credits -->',()=>list))
}
export async function publish(records,output,{isolated=false}={}) {
  let packed
  const sharedSurfaces=()=>packed??=packSurfaces(join(output,'assets','castle-surfaces'))
  await verifyRecords(records)
  await listCredits(records,output,isolated)
  const periods={ogmore:'Around 1280',coity:'Around 1500',newcastle:'Around 1190'}
  for(const {id,preview} of legacy) if(preview?.endsWith('/Explore.html'))
    periods[id]=(await import('../../castles/'+id+'/scene.mjs')).default.period
  const entries=[
    ...(isolated ? [] : legacy.map(entry=>({...entry,country:'United Kingdom',type:'Castle',period:periods[entry.id]}))),
    ...records.map(r=>r.entry)
  ].map(entry=>({...entry,page:detailPath(entry)}))
  const data=source+(isolated?'\ncatalogue.ruins.splice(0)':'')+'\nfor(const entry of catalogue.ruins){entry.country="United Kingdom"; entry.type="Castle"; entry.period='+JSON.stringify(periods)+'[entry.id]; entry.page="castles/"+entry.id+"/"}\n'+
    entries.filter(entry=>entry.community).map(entry=>'catalogue.ruins.push('+JSON.stringify(entry).replaceAll('<','\\u003c')+');').join('\n')+'\n'
  await mkdir(join(output,'assets'),{recursive:true})
  await writeFile(join(output,'assets/ruins.js'),data)
  await publishDetails(entries,output)
  for(const r of records) {
    const {site,entry,dir,files,chapters}=r
    const out=join(output,'sites',site.id)
    await mkdir(out,{recursive:true})
    for(const [file] of files) if(file!=='model.glb') await copyFile(join(dir,file),join(out,file))
    let route
    if(entry.preview) {
      route=await buildViewer({site,dir,out,chapters,sharedSurfaces})
      if(files.has('model.glb')) {
        const viewer=join(out,'Explore.html')
        await writeFile(viewer,(await readFile(viewer,'utf8')).replace('</details>',()=>'<p>'+credit(files.get('model.glb'))+'</p></details>'))
      }
    }
    if(entry.guide) await writeFile(join(out,'Guide.html'),guide(r,route))
  }
}

// Staged only. Keep checked-in offline snapshots and portable guides unchanged.
export async function linkGuides(output) {
  for (const {id,status} of legacy) if(status==='ready') {
    const file=join(output,'castles',id,'threejs/Guide.html')
    const html=await readFile(file,'utf8')
    await writeFile(file,html.replace('</body>',()=>'<p style="text-align:center;padding:1.5em">'+correction(id)+'</p></body>'))
  }
}
