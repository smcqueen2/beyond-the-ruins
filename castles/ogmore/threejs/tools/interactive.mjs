import {pickView} from './browser.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const [label,device='default']=process.argv.slice(2)
const before=label==='before',file=before?'../Ogmore-Three-Phase5C-Plus/Ogmore.html':'Ogmore.html'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11',...(device==='fast'?['--force_high_performance_gpu']:[])]})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
 p.on('pageerror',e=>errors.push(e.message.slice(0,180)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 await p.route(/^https?:/,r=>{errors.push('network');return r.abort()})
 await p.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,bind=proto.bindFramebuffer
  let target=null
  window.ticks=[]
  proto.bindFramebuffer=function(which,f){if(which!==this.READ_FRAMEBUFFER)target=f;return bind.apply(this,arguments)}
  proto.drawElements=function(mode,count){
   const v=draw.apply(this,arguments)
   if(!target&&count===6)ticks.push([performance.now(),this.drawingBufferWidth,this.drawingBufferHeight])
   return v
  }
 })
 await p.goto(pathToFileURL(file).href+'#breeze')
 await p.waitForSelector('body[data-ready]',{timeout:150000})
 const gpu=await p.evaluate(()=>phase1.startup.gpu)
 console.log(gpu)
 assert.ok(!/SwiftShader|Basic Render|llvmpipe/.test(gpu))
 const report={gpu,label,device,rows:[]}
 const measure=async(name)=>{
  const r=await p.evaluate(async()=>{
   const nap=ms=>new Promise(r=>setTimeout(r,ms))
   await nap(2500)
   ticks.length=0
   const start=performance.now()
   await nap(5200)
   const list=ticks.slice()
   const dt=list.slice(1).map((v,i)=>v[0]-list[i][0]).sort((a,b)=>a-b)
   return {fps:+(1000*dt.length/(list.at(-1)[0]-list[0][0])).toFixed(2),frames:list.length,medianMs:Math.round(dt[dt.length>>1]),p95Ms:Math.round(dt[Math.floor(.95*dt.length)]),size:list.at(-1).slice(1),ms:Math.round(performance.now()-start),detail:window.performanceStats?.()}
  })
  assert.ok(r.frames>5)
  report.rows.push({name,...r})
  console.log(name,r.fps,r.size,r.detail?.triangles)
  fs.writeFileSync('reports/'+label+'-'+device+'.json',JSON.stringify(report,null,2))
 }
 await p.click('#motion')
 await measure('Ewenny breeze')
 await p.click('#fly')
 // Hold the right travel key for the same duration in each run.
 await p.keyboard.down('d')
 await measure('Flight right')
 await p.keyboard.up('d')
 await pickView(p,'3')
 await measure('Inner ward')
 assert.deepEqual(errors,[])
}finally{await browser.close()}

