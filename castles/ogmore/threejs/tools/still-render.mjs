import {launch} from './browser.mjs'
import {comparePixels} from './compare-pixels.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=process.argv[2]||'../Ogmore-Three-Phase5C-Complete'
const views=JSON.parse(await fs.readFile('tools/views.json')).map(([index,key])=>[index,0,key])
for(const index of [47,25,27,59,60,61])for(let light=0;light<4;light++)views.push([index,light,'light-'+index+'-'+light])
const report={frames:[]}
await fs.mkdir('work/stills',{recursive:true})
await launch(async({open,take,get,page})=>{
 report.gpu=await page.evaluate(()=>phase1.startup.gpu)
 for(const label of ['reference','new']){
  if(label==='new')await open()
  assert.equal(await page.evaluate(()=>phase1.startup.gpu),report.gpu)
  for(const [index,light,key] of views){
   await take(index,light,0)
   const img=await get(),file='work/stills/'+key+'.png'
   if(label==='reference')await fs.writeFile(file,img)
   else{
    const diff=await comparePixels(await fs.readFile(file),img)
    report.frames.push({key,...diff})
    console.log(key,diff.changed,diff.peak)
   }
  }
 }
},{initial:base+'/Ogmore.html'})
report.exact=report.frames.filter(f=>!f.changed).length
report.maxChanges=Math.max(...report.frames.map(f=>f.changed))
report.maxStep=Math.max(...report.frames.map(f=>f.peak))
console.log(report.exact,report.maxChanges,report.maxStep)
await fs.writeFile('reports/still-render.json',JSON.stringify(report,null,2))
assert.equal(report.frames.length,42)
assert.ok(report.maxChanges<=20&&report.maxStep<=2)
