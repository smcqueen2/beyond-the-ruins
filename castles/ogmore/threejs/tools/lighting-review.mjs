// Diagnostic only. Never edit or publish the production bundle. Insert a
// switch in the mapped material path of a disposable copy beside the viewer.
import {readFile,writeFile,unlink,mkdir} from 'node:fs/promises'
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const [viewer='Ogmore.html',out='work/after']=process.argv.slice(2)
const scratch='Light-study-'+process.pid+'.html'
const source=await readFile(viewer,'utf8')
const anchor='}\n#include <lights_fragment_end>`'
assert.equal(source.split(anchor).length,2)
await mkdir(out,{recursive:true})
await writeFile(scratch,source.replace(anchor,
 '}\nif(mapped && technique==4)irradiance=vec3(0.);\n#include <lights_fragment_end>`'),{flag:'wx'})
try{
 await launch(async({page,take,get})=>{
  const save=async name=>sharp(await get()).webp({quality:92}).toFile(out+'/'+name+'.webp')
  for(const [name,mode] of [['neutral',1],['indirect',2],['direct',4],['finished',1]]){
   await page.evaluate(([value,grey])=>{lab.choose(value);lab.clay(grey)},[mode,name==='neutral'])
   await take(7,0,0,[1280,720])
   await save(name)
  }
  await page.evaluate(()=>{phase1.rig.cameras[2]=['Delivery',[2.35,21.1,9.93],[3.9,17,9],49]})
  for(const t of [0,3,5,9]){
   await take(2,0,0,[1280,720],t)
   await save('basket'+t)
  }
 },{initial:scratch,initialHash:'#tour-entrance'})
}finally{await unlink(scratch)}
