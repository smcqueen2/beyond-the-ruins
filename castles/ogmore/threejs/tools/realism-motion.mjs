// Sample the viewer's own completed-draw meter, without readback, at rest
// with animation running. Run one browser at a time on the same hardware.
import {launch,pickView} from './browser.mjs'
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
const [initial='Ogmore.html',name='motion',...only]=process.argv.slice(2)
await mkdir('work',{recursive:true})
await launch(async({page})=>{
 await page.setViewportSize({width:1280,height:720})
 const rows={}
 await page.locator('#motion').click()
 for(const [key,id,actor] of [['stronghold',0],['wakes',25],['flock',71,'flock'],['watchman',66,'guard'],['partner',73,'partner']]){
  if(only.length&&!only.includes(key))continue
  await pickView(page,id)
  await page.evaluate(()=>document.querySelector('#layers').open=false)
  if(actor)await page.waitForFunction(k=>document.body.dataset[k]==='full',actor)
  await page.waitForTimeout(2200)
  const row=await page.evaluate(async isolated=>{
   const values=[]
   const samples=isolated?11:5
   for(let i=0;i<samples;i++){
    await new Promise(resolve=>setTimeout(resolve,1100))
    values.push(+performanceStats().fps.toFixed(1))
   }
   const {width,height,mode,gpu}=performanceStats()
   return {width,height,mode,gpu,values,median:[...values].sort((a,b)=>a-b)[Math.floor(samples/2)]}
  },only.length===1)
  assert.equal(row.mode,'Motion')
  assert.ok(row.median>0)
  console.log(key,row.width,row.height,row.median,row.values)
  rows[key]=row
 }
 await writeFile('work/'+name+'.json',JSON.stringify(rows,null,2)+'\n')
},{initial,initialHash:'?residents=full#stronghold'})
