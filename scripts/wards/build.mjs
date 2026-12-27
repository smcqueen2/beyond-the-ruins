import {evidence} from './evidence.mjs'
import {chapters} from './chapters.mjs'
import {entranceFor} from './entrances.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {readFile,mkdir,writeFile,copyFile,readdir} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {hash,key} from './bake-key.mjs'
import {offline} from './offline.mjs'
import {generate} from './bake-geometry.mjs'
import {edgeMap} from './edge-map.mjs'
import {validate} from './validate.mjs'
import {loader} from '../journey-loader.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const og=join(root,'castles/ogmore/threejs')
const {build}=createRequire(join(og,'package.json'))('esbuild')
const sharp=createRequire(join(og,'package.json'))('sharp')
const local=process.argv.includes('--local')
const pages=join(root,'_build/pages')
const out=local?root:pages
const runtime=join(out,'assets/ward-runtime')
await mkdir(runtime,{recursive:true})
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+'\n;catalogue',{})
const staged=join(pages,'castles/ogmore/threejs/scene')
const media={},compact={}
for(const file of await readdir(staged)){
  const match=/^(.+)-[a-f0-9]{16}\.(jpg|glb)$/.exec(file)
  if(!match)continue
  media[match[1]]='../../../castles/ogmore/threejs/scene/'+file
  if(local)media[match[1]]='../../../_build/pages/castles/ogmore/threejs/scene/'+file
  // Supply only the selected resolution to a phone. Decoding the desktop
  // texture first and resizing it in the browser still costs peak memory.
  if(match[2]==='jpg'){
    const width=/^kloppenheim|^old_stone/.test(file)?1536:1024
    const data=await sharp(join(staged,file)).resize({width,withoutEnlargement:true})
      .jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer()
    const path=match[1]+'-'+hash(data).slice(0,16)+'.jpg'
    await writeFile(join(runtime,path),data)
    compact[match[1]]='../../../assets/ward-runtime/'+path
  }
}
for(const key of ['old_stone_wall-Diffuse','relief-nor_gl','watchman','walker','carrier'])assert.ok(media[key],key)
const source=join(og,'src')
const input=join(root,'scripts/wards')
const bundle=await build({
  entryPoints:[join(input,'viewer.js')],bundle:true,write:false,minify:true,legalComments:'inline',
  alias:{'@og':source},nodePaths:[join(og,'node_modules')],loader:{'.html':'text'},
  define:{WARD_MEDIA:JSON.stringify(media),WARD_COMPACT:JSON.stringify(compact),WARD_LOCAL:String(local)},plugins:[{
    // Expose the measured construction routines to these views without
    // changing files whose digests authenticate the original light bake.
    name:'castle-library',setup(api){
      api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
      api.onLoad({filter:/[\\/]habitat\.js$/},async ({path})=>{
        if(path===join(source,'habitat.js'))return {contents:await readFile(path,'utf8')+'\nexport {Batch,brush,thinLeaves}'}
      })
      api.onLoad({filter:/[\\/]watchman\.js$/},async ({path})=>({
        contents:await readFile(path,'utf8')+'\nexport {dress,skin}'
      }))
      api.onLoad({filter:/[\\/]architecture\.js$/},async ({path})=>({
        contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'
      }))
    }
  }]
})
const code=bundle.outputFiles[0].contents
const script='ward-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.js'
await writeFile(join(runtime,script),code)
for(const file of ['WATCHMAN-LICENSE.txt','assets/credits.json'])await copyFile(join(og,file),join(runtime,file.split('/').pop()))
const profiles=JSON.parse(await readFile(join(input,'routes.json'),'utf8'))
const pack=process.argv.find(arg=>arg.startsWith('--offline='))?.slice(10)
let count=0,packed=0
for(const {id,name,preview,summary,image,confidence,status,destination} of ruins){
  const file=join(root,'castles',id,'scene.mjs')
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import(pathToFileURL(file))).default
  validate(id,site)
  const terrain=join(root,'castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(terrain,'grid.json'),'utf8'))
  const heights=await readFile(join(terrain,'context.bin'))
  assert.equal(grid.sha256,createHash('sha256').update(heights).digest('hex'),id+' terrain digest')
  assert.equal(heights.length,grid.size*grid.size*2)
  grid.url=id+'-'+grid.sha256.slice(0,16)+'.bin'
  await writeFile(join(runtime,grid.url),heights)
  const dir=join(out,'castles',id,'threejs')
  await mkdir(dir,{recursive:true})
  const original=await readFile(join(root,'castles',id,'threejs','Explore.html'),'utf8')
  const template=original.replace(/<body[^>]*>[\s\S]*?<\/body>/,()=>'<body>'+loader(name,id)+'</body>')
  if(!local){
    await copyFile(join(og,'THREE-LICENSE.txt'),join(dir,'THREE-LICENSE.txt'))
    const hosted=template.replace('launch.js">',`${script}" onerror="document.addEventListener('DOMContentLoaded',()=>window.journey.fail(event,'download'))">`)
    assert.ok(hosted.includes(script)&&hosted.includes('id="loading"'),id+' missing journey shell')
    await writeFile(join(dir,'Explore.html'),hosted)
  }
  const bake=join(root,'castles',id,'threejs/bake')
  const bounce=await readFile(join(bake,'bounce.json'),'utf8').then(JSON.parse).catch(error=>{
    if(error.code==='ENOENT')return null
    throw error
  })
  if(status==='ready'){
    assert.ok(bounce&&site.history,id+' needs a site bake and narrated stops')
    assert.equal(destination,preview+'?tour=1',id+' guided entry')
  }
  if(bounce){
    assert.equal(bounce.id,id)
    assert.equal(bounce.source,await key(id),id+' requires a new bake')
    assert.ok(bounce.engine==='Cycles'&&bounce.charts>0&&bounce.receivers>0)
    for(const name of ['charts.gz','sky.png','sun.png']){
      const entry=bounce.resources[name],bytes=await readFile(join(bake,name))
      assert.equal(hash(bytes),entry.sha256,id+' '+name)
      assert.equal(bytes.length,entry.bytes)
      entry.url=id+'-'+entry.sha256.slice(0,16)+(name==='charts.gz'?'.uv':'.png')
      await writeFile(join(runtime,entry.url),bytes)
    }
  }
  const notes=status==='ready'?await evidence(id,site.views):null
  const record={notes,bounce,id,name,summary,image,confidence,grid,landmarks:site.views.length,...site,entrance:entranceFor(id)}
  const {objects}=generate(record,grid,heights)
  record.arrises=edgeMap(objects)
  if(site.courts?.length&&id!=='skenfrith'){
    // Skenfrith's concentric earth levels are already covered by a turf bank.
    const {courtMap}=await import('./court-map.mjs')
    record.courtLight=courtMap(record,heights,objects)
  }
  if(notes)record.chapters=chapters(record)
  record.shots=profiles[id]
  assert.deepEqual(Object.keys(record.shots),site.views.map(view=>view[0]),id+' camera itinerary')
  await writeFile(join(runtime,id+'.json'),JSON.stringify(record))
  if(pack==='all'||pack===id){
    await offline({root,pages,media,site:record,heights,template,code})
    packed++
  }
  count++
}
if(pack)assert.ok(packed,`Unknown site ${pack}`)
if(local)await writeFile(join(runtime,'launch.js'),code)
console.log('Built',count,'ward tours with',script)
