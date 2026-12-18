import {pickView} from './browser.mjs'
import {launch} from './browser.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {comparePixels} from './compare-pixels.mjs'
const paths=process.argv[2]||'../Ogmore-Three-SouthRange/Ogmore.html'
const shots=[3,36,55,56,58,60,61],refs=[],result={comparison:[]}
await launch(async({page:p,open,get,take})=>{
 const frames=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const stats=()=>p.evaluate(()=>performanceStats())
 const pick=i=>pickView(p,String(i))
 for(const phase of ['reference','current']){
  if(phase==='current')await open('Ogmore.html','#offices')
  for(const i of shots){
   await pick(i);await frames()
   const bytes=await get()
   if(phase==='reference')refs.push(bytes)
   else{
    const difference=await comparePixels(refs.shift(),bytes)
    result.comparison.push({i,...difference})
    console.log(i,difference.changed,difference.peak)
    assert.ok(difference.peak<=1&&difference.changed<60)
   }
  }
 }
 await pick(55)
 await p.click('#motion')
 await p.waitForFunction(()=>performanceStats().cached)
 await p.click('#layers>summary')
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await p.selectOption('#motionSize','1280')
 await p.click('#layers>summary')
 await frames()
 assert.equal((await stats()).width,1280)
 const sizes=await p.evaluate(async()=>{
  const canvas=document.querySelector('canvas'),sizes=new Set()
  const observer=new MutationObserver(()=>sizes.add(canvas.width+'x'+canvas.height))
  observer.observe(canvas,{attributes:true,attributeFilter:['width','height']})
  for(let i=0;i<14;i++){
   canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:i<7?-5:5,bubbles:true,cancelable:true}))
   await new Promise(requestAnimationFrame)
  }
  observer.disconnect()
  return [...sizes]
 })
 assert.deepEqual(sizes,[])
 result.wheelResizes=sizes.length
 await p.waitForFunction(()=>performanceStats().cached)
 await p.click('#fly')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>performanceStats().mode==='Travel')
 await p.waitForTimeout(600)
 result.flight=await stats()
 assert.equal(result.flight.width,1280)
 assert.ok(result.flight.culling.outside>0)
 await p.keyboard.up('d')
 await p.mouse.move(720,410)
 await p.mouse.down();await p.mouse.move(775,390,{steps:5});await p.mouse.up()
 await p.waitForFunction(()=>performanceStats().cached)
 await p.keyboard.press('Escape')
 await p.click('#layers>summary')
 if(!await p.isVisible('#light'))await p.click('.advanced summary')
 await p.check('#temporal')
 await p.click('#layers>summary')
 await p.mouse.move(730,400)
 await p.mouse.down({button:'left'})
 await p.waitForFunction(()=>performanceStats().historyFrames>=3)
 await p.mouse.up()
 await p.waitForFunction(()=>performanceStats().cached&&!performanceStats().temporal)
 await p.click('#layers>summary')
 await p.click('#restore')
 assert.equal(await p.inputValue('#motionSize'),'0')
 await p.keyboard.press('Escape')
 await pick(56)
 for(const mode of ['open','base','none','built']){
  await p.keyboard.press('r')
  await frames()
  assert.equal(await p.inputValue('#range'),mode)
  assert.equal(await p.evaluate(()=>lab.current()),mode==='built'?1:0)
 }
 await p.click('#motion')
 await frames()
 assert.equal((await stats()).live,false)
 result.restored=true
 console.log('Orbit, wheel, flight, history, range states and pause passed')
},{initial:paths,initialHash:"#offices"})
await fs.writeFile('reports/steady-check.json',JSON.stringify(result,null,2))
