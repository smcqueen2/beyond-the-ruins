import {pickView} from './browser.mjs'
// Standalone A/B. Use the same light, camera, canvas and pointer path.
// Read pixels only in the separate stillness check, never in the timing loop.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const [tag='steady',gpu='intel',file='Ogmore.html',flags='']=process.argv.slice(2)
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11',...(gpu==='nv'?['--force_high_performance_gpu']:[])]})
const errors=[],report={tag,rows:[]}
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
 page.on('pageerror',e=>{console.log(e.message.slice(0,200));errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,350))}})
 await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
 await page.addInitScript(()=>{
  const P=WebGL2RenderingContext.prototype,draw=P.drawElements,bind=P.bindFramebuffer
  let target=null
  window.ticks=[]
  P.bindFramebuffer=function(which,f){if(which!==this.READ_FRAMEBUFFER)target=f;return bind.apply(this,arguments)}
  P.drawElements=function(mode,count){
   const v=draw.apply(this,arguments)
   if(!target&&count===6)ticks.push(performance.now())
   return v
  }
 })
 await page.goto(pathToFileURL(file).href+'?light=2&'+flags+'#offices')
 await page.waitForSelector('body[data-ready]',{timeout:115000})
 report.gpu=await page.evaluate(()=>performanceStats().gpu)
 console.log(report.gpu)
 assert.doesNotMatch(report.gpu,/SwiftShader|Basic Render|llvmpipe/i)
 const capture=async()=>Buffer.from(await page.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]),'base64')
 const crop=img=>sharp(img).resize(1440,810,{fit:'fill'}).extract({left:263,top:225,width:910,height:305}).removeAlpha().raw().toBuffer()
 const rmse=(a,b)=>Math.sqrt(a.reduce((sum,v,i)=>sum+(v-b[i])**2,0)/a.length)
 const ref=await crop(await capture())
 await page.click('#motion')
 await page.waitForTimeout(1600)
 const status=()=>page.evaluate(()=>performanceStats())
 report.rest=await status()
 await page.mouse.move(710,445);await page.mouse.down()
 await page.waitForTimeout(3700)
 report.held=await status()
 const stills=[]
 for(let i=0;i<6;i++){
  const bytes=await capture()
  if(!i)await sharp(bytes).resize(1440,810).extract({left:565,top:254,width:536,height:280}).png().toFile('work/'+tag+'-'+gpu+'-detail.png')
  stills.push(await crop(bytes))
  await page.evaluate(()=>new Promise(requestAnimationFrame))
 }
 report.drift=stills.slice(1).map((buf,i)=>+rmse(buf,stills[i]).toFixed(3))
 report.referenceError=stills.map(s=>+rmse(s,ref).toFixed(3))
 console.log('held',report.held.width,report.held.height,report.drift,report.referenceError)
 await page.mouse.up()
 for(const [i,label] of [[55,'offices'],[3,'ward'],[36,'river']]){
  await pickView(page,String(i))
  await page.waitForTimeout(900)
  await page.mouse.move(700,405);await page.mouse.down()
  const data=await page.evaluate(async()=>{
   const canvas=document.querySelector('canvas')
   const run=async ms=>{
    const start=performance.now(),sizes=new Set(),counts=[]
    do{
     await new Promise(requestAnimationFrame)
     const now=performance.now()
     const dx=36*Math.sin((now-start)*Math.PI/1300)
     canvas.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',pointerId:1,clientX:700+dx,clientY:405,buttons:1,bubbles:true}))
     sizes.add(canvas.width+'x'+canvas.height)
     counts.push(performanceStats().triangles)
    }while(performance.now()-start<ms)
    return {sizes:[...sizes],counts}
   }
   await run(3000)
   ticks.length=0
   const {sizes,counts}=await run(4500)
   const samples=ticks.slice(),s=performanceStats()
   const dt=samples.slice(1).map((t,j)=>t-samples[j]).sort((a,b)=>a-b)
   return {width:s.width,height:s.height,sizes,temporal:s.temporal,mode:s.mode,frames:samples.length,
    fps:+(1000*dt.length/(samples.at(-1)-samples[0])).toFixed(2),p95:Math.round(dt[Math.floor(dt.length*.95)]),
    triangles:counts.sort((a,b)=>a-b)[Math.floor(counts.length/2)],draws:s.draws,visible:s.waterVisible,culling:s.culling}
  })
  await page.mouse.up()
  assert.ok(data.frames>4)
  console.log(label,JSON.stringify(data))
  report.rows.push({label,...data})
 }
 await page.waitForTimeout(1100)
 report.settled=await status()
 assert.deepEqual(errors,[])
 if(tag==='steady'){
  assert.ok(Math.max(...report.drift)<1)
  assert.ok(report.rows.every(r=>r.sizes.length===1&&!r.temporal&&r.mode==='Travel'))
  assert.equal(report.rest.width,report.held.width)
  assert.ok(report.settled.cached)
 }
 await fs.writeFile('reports/'+tag+'-'+gpu+'.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
