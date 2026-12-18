import {pickView} from './browser.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [gpu='intel',variant='live']=process.argv.slice(2)
const before=variant==='before'
const b=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11',...(gpu==='nv'?['--force_high_performance_gpu']:[])]})
try{
 const p=await b.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
 const errors=[],rows=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,175)))
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,220));console.log(errors.at(-1))}})
 await p.route(/^https?:/,r=>{errors.push('network');return r.abort()})
 await p.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,bind=proto.bindFramebuffer
  let target=null
  window.ticks=[]
  proto.bindFramebuffer=function(which,f){if(which!==this.READ_FRAMEBUFFER)target=f;return bind.apply(this,arguments)}
  proto.drawElements=function(mode,count){
   const v=draw.apply(this,arguments)
   if(!target&&count===6)ticks.push(performance.now())
   return v
  }
 })
 const url=pathToFileURL(before?'../Ogmore-Three-Phase5C-Plus/Ogmore.html':'Ogmore.html').href
 await p.goto(url+'?'+variant+'=full#breeze')
 await p.waitForSelector('body[data-ready]',{timeout:105000})
 await p.click('#motion')
 const adapter=await p.evaluate(()=>phase1.startup.gpu)
 console.log(adapter)
 assert.ok(!/SwiftShader|Basic Render|llvmpipe/.test(adapter))
 for(const [index,label] of [[3,'ward'],[36,'river']]){
  await pickView(p,String(index))
  await p.waitForTimeout(1600)
  await p.click('#fly')
  const result=await p.evaluate(async ({label,before,variant})=>{
   const rows=[]
   let last=null,missed=0
   let k='d',swap=performance.now()
   const dispatch=type=>document.body.dispatchEvent(new KeyboardEvent(type,{key:k,bubbles:true}))
   const run=async ms=>{
    const start=performance.now()
    while(performance.now()-start<ms){
     await new Promise(r=>requestAnimationFrame(r))
     const now=performance.now()
     const current=performanceStats()
     if(last&&current.seenCount>last.seenCount&&current.mirrorUpdates<=last.mirrorUpdates)missed++
     last=current
     if(now-swap>540){dispatch('keyup');k=k==='d'?'a':'d';dispatch('keydown');swap=now}
    }
   }
   dispatch('keydown')
   await run(5200)
   const control=document.querySelector('#temporal')
   const initial=control?.checked
   for(const test of variant==='live'?['default','alternate','repeat']:['default','repeat']){
    if(control)control.checked=test==='alternate'?!initial:initial
    await run(900)
    const s=performanceStats()
    missed=0
    ticks.length=0
    await run(4400)
    const times=ticks.slice(),e=performanceStats()
    const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    rows.push({label,test,missed,aa:!!e.temporal,width:e.width,height:e.height,draws:e.draws,mode:e.mode,frames:times.length,
     fps:+(1000*dt.length/(times.at(-1)-times[0])).toFixed(2),p95:Math.round(dt[Math.floor(dt.length*.95)]),
     triangles:e.triangles,mirrorWidth:e.mirrorWidth,shadowSize:e.shadowSize,mirrors:e.mirrorUpdates-s.mirrorUpdates,
     queries:e.queryCount-s.queryCount,visible:e.seenCount-s.seenCount,history:e.historyFrames})
   }
   dispatch('keyup')
   return rows
  },{label,before,variant})
  rows.push(...result)
  console.log(label,result.map(r=>[r.aa,r.fps,r.mirrors,r.queries,r.visible,r.width]))
  await p.keyboard.press('Escape')
  await p.waitForTimeout(1300)
  if(!before){
   const s=await p.evaluate(()=>performanceStats())
   assert.ok(!s.temporal&&s.mirrorWidth===1280&&s.cached)
  }
 }
 assert.deepEqual(errors,[])
 for(const r of rows){
  assert.ok(r.frames>6&&r.mode==='Travel')
  if(before)continue
  // Continuous keyboard travel varies with browser scheduling. A few frames
  // may reveal water. Every positive query must refresh in that same draw.
  assert.equal(r.missed,0)
  if(r.label==='ward')assert.ok(r.queries>0&&r.mirrors<r.frames*.5)
  else assert.ok(r.visible>0&&r.mirrors>=r.frames*.9)
 }
 fs.writeFileSync('reports/travel-'+gpu+'-'+variant+'.json',JSON.stringify({adapter,rows},null,2))
}finally{await b.close()}
