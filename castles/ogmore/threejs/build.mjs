import {householdFor} from '../../../scripts/households/build.mjs'
import {build} from 'esbuild'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {opening,stops,paragraphs} from './src/stories.js'
import {hasNarration} from '../../../scripts/narration.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
let extra='window.GATE_LIGHT=null;'
if(!process.argv.includes('--no-bake')){
 try{
  const m=JSON.parse(await fs.readFile('bake/manifest.json'))
  for(let [f,expected] of Object.entries(m.sources))if(hash(await fs.readFile(f))!==expected)throw Error('Changed source '+f)
  let map=await fs.readFile('bake/energy.png'),index=await fs.readFile('bake/charts.json')
  if(hash(map)!==m.image||hash(index)!==m.chartIndex)throw Error('Bad lighting digest')
  const solar=[]
  for(const {file,hash:digest} of m.maps.slice(1)){
   const bytes=await fs.readFile('bake/'+file+'.png')
   if(hash(bytes)!==digest)throw Error('Bad solar digest')
   solar.push('data:image/png;base64,'+bytes.toString('base64'))
  }
  extra='window.GATE_LIGHT='+JSON.stringify({...JSON.parse(index),solar,image:'data:image/png;base64,'+map.toString('base64')})+';'
 }catch(e){console.warn('Using the original lighting:',e.message)}
}
const field=JSON.parse(await fs.readFile('bake/banks.json'))
for(const [file,digest] of Object.entries(field.sources))if(hash(await fs.readFile(file))!==digest)throw Error('Refresh terrain map with node tools/banks.mjs after edits to '+file)
await import('./tools/relief.mjs')
const relief=await sharp('work/relief.png').jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer()
const data={'relief-nor_gl':'data:image/jpeg;base64,'+relief.toString('base64'),banks:'data:image/png;base64,'+(await fs.readFile('bake/banks.png')).toString('base64')}
for (let file of await fs.readdir('assets')) {
 if(!file.endsWith('.jpg'))continue
 const sky=file.includes('puresky'), big=file.includes('old_stone_wall')
 const quality=file==='ground-nor_gl.jpg'?86:91
 const bytes=await sharp('assets/'+file).resize({width:sky?4096:big?3072:file.startsWith('medieval_wood')||file.startsWith('roof_')||file.startsWith('rock_')?2048:1024,withoutEnlargement:true}).jpeg({quality,chromaSubsampling:'4:4:4'}).toBuffer()
 data[file.slice(0,-4)]='data:image/jpeg;base64,'+bytes.toString('base64')
}
data.land=(await fs.readFile('assets/land.bin')).toString('base64')
// Offline embeds the four models. Pages splits them into independent, lazy requests.
const models={}
for(const id of ['watchman','walker','carrier','shepherd']){
 const bytes=await fs.readFile('assets/'+id+'.glb')
 models[id]='data:model/gltf-binary;base64,'+bytes.toString('base64')
}
const notice=await fs.readFile('WATCHMAN-LICENSE.txt','utf8')
const guard='window.RESIDENTS='+JSON.stringify(models)+';\n'
// Keep the standalone tour playable without a network connection.
// The Pages staging step splits tracks back out for on-demand playback.
const recordings={}
async function optionalAudio(file,encoding){
 try{return await fs.readFile('audio/'+file,encoding)}
 catch(error){if(error.code!=='ENOENT')throw error}
}
const placeholders=JSON.parse(await optionalAudio('placeholder-sha256.json','utf8')??'{}')
const timing=JSON.parse(await optionalAudio('timing.json','utf8')??'{}')
for(const stop of [opening,...stops,{key:'riverbank'}]){
 const id=stop.key,bytes=await optionalAudio(id+'.mp3')
 if(!bytes?.length)continue
 const digest=hash(bytes),synthetic=placeholders[id]===digest
 if(synthetic && !hasNarration('ogmore',id,paragraphs(stop)))continue
 const track=recordings[id]={synthetic,ends:[],url:'data:audio/mpeg;base64,'+bytes.toString('base64')}
 if(id==='riverbank')continue
 // The supplied timing arrays belong only to the original recordings.
 // A new reading can optionally supply {sha256, ends} for highlighting.
 const cues=timing[id]
 let ends
 if(synthetic&&Array.isArray(cues))ends=cues
 else if(typeof cues?.sha256==='string'&&cues.sha256.toLowerCase()===digest)ends=cues.ends
 if(!ends)continue
 if(Array.isArray(ends)&&ends.length===paragraphs(stop).length&&
    ends.every((t,i)=>Number.isFinite(t)&&t>(ends[i-1]??0)))track.ends=ends
 else console.warn('Ignoring mismatched paragraph timing for '+id)
}
const guide='window.GUIDE_RECORDINGS='+JSON.stringify(recordings)+';\n'
let bundle=await build({entryPoints:['src/app.js'],nodePaths:['node_modules'],bundle:true,minify:true,write:false,define:{TOUR_HOUSEHOLD:JSON.stringify(householdFor('ogmore'))},legalComments:'inline'})
const template=await fs.readFile('src/view.html','utf8')
const html=template.replace('/*BUNDLE*/',()=> extra+'const ASSETS='+JSON.stringify(data)+';\n'+guard+guide+'/*! '+notice+' */\n'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script'))
// The no-bake document lives one folder deeper, including its error links.
if(process.argv.includes('--no-bake')){
 await fs.writeFile('work/missing.html',html.replaceAll('href="../../../','href="../../../../'))
}else await fs.writeFile(process.env.BTR_STAGING ? process.env.BTR_STAGING+'/Ogmore.html' : 'Ogmore.html',html)
if(!process.argv.includes('--no-bake'))await import('./tools/build-guide.mjs')
console.log('Built Ogmore.html')
