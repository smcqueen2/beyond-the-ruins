import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {generate,charts} from './bake-geometry.mjs'
import {key,hash} from './bake-key.mjs'
import {validate} from './validate.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const sharp=createRequire(join(root,'castles/ogmore/threejs/package.json'))('sharp')
const blender=process.env.BLENDER||(process.platform==='win32'?'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe':'blender')
const scratch=join(root,'_build/lighting')
await mkdir(scratch,{recursive:true})
const slugs=process.argv.slice(2)
assert.ok(slugs.length)
for(const id of slugs){
  assert.match(id,/^[a-z][a-z-]+$/)
  const start=Date.now()
  const dir=join(root,'castles',id),base=join(scratch,id),out=join(dir,'threejs/bake')
  const source=await key(id)
  const current=await readFile(join(out,'bounce.json'),'utf8').then(JSON.parse).catch(()=>null)
  if(current?.source===source&&!process.env.FORCE_BAKE){console.log('Current',id);continue}
  const site=(await import(pathToFileURL(join(dir,'scene.mjs')))).default
  validate(id,site)
  const grid=JSON.parse(await readFile(join(dir,'evidence/terrain/grid.json')))
  const terrain=await readFile(join(dir,'evidence/terrain/context.bin'))
  assert.equal(grid.sha256,hash(terrain))
  const {meta,model,packing}=charts(generate(site,grid,terrain),2.85)
  meta.samples=64
  console.log('Tracing',id,meta.width,meta.height,meta.faces,meta.charts,meta.coverage)
  await writeFile(base+'.json',JSON.stringify(meta))
  await writeFile(base+'.mesh',model)
  await new Promise((resolve,reject)=>{
    const job=spawn(blender,['-b','--factory-startup','--python-exit-code','1','--python','scripts/wards/cycles.py','--',base],{cwd:root,windowsHide:true,stdio:['ignore','inherit','inherit']})
    job.once('error',reject)
    job.once('exit',status=>status===0?resolve():reject(Error('Cycles exit '+status+' on '+id)))
  })
  const summary=JSON.parse(await readFile(base+'.result'))
  const files={}
  for(const [pass,scale] of [['sky',1],['sun',2]]){
    const data=await readFile(base+'.'+pass)
    const width=meta.width/scale,height=meta.height/scale
    assert.equal(data.length,width*height*3)
    const pixels=sharp(data,{raw:{width,height,channels:3}})
    const stats=await pixels.clone().stats()
    assert.ok(stats.channels.every(c=>c.max>0&&c.stdev>1))
    // The first row in memory is the bottom row of Blender's UV space.
    // PNG and the lookup shader both preserve that order.
    files[pass+'.png']=await pixels.png({compressionLevel:9}).toBuffer()
  }
  files['charts.gz']=gzipSync(packing,{level:6})
  assert.equal(await key(id),source,'Source changed during bake')
  await mkdir(out,{recursive:true})
  const resources={}
  for(const [name,data] of Object.entries(files)){
    resources[name]={sha256:hash(data),bytes:data.length}
    await writeFile(join(out,name),data)
  }
  await writeFile(join(out,'bounce.json'),JSON.stringify({id,source,...meta,...summary,geometry:hash(model),resources},null,2)+'\n')
  for(const ext of ['.json','.mesh','.sky','.sun','.result'])await unlink(base+ext)
  console.log('Baked',id,(Date.now()-start)/1000,'seconds',Object.values(resources).reduce((sum,v)=>sum+v.bytes,0),'bytes')
}
