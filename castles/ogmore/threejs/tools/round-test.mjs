// Check explicit entry, reduced motion and stepping through the three
// added contacts on the actual local or hosted viewer.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const base=process.argv[2]||pathToFileURL('Ogmore.html').href
 const errors=[]
 for(const reducedMotion of ['reduce','no-preference']){
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
  const url=new URL(base)
  url.hash=reducedMotion==='reduce'?'partner':'helm'
  for(const [k,v] of Object.entries({play:'1',round:'3',residents:'full'}))url.searchParams.set(k,v)
  await p.goto(url.href,{timeout:90000})
  await p.waitForFunction(()=>document.body.dataset.drill==='full'&&document.body.dataset.partner==='full',null,{timeout:80000})
  const pressed=()=>p.getAttribute('#motion','aria-pressed')
  const still=()=>p.evaluate(()=>document.querySelector('canvas').toDataURL('image/webp'))
  if(process.argv[3])assert.ok(await p.evaluate(key=>performance.getEntriesByType('resource').some(r=>r.name.includes(key)),process.argv[3]))
  await p.waitForTimeout(750)
  assert.equal(await pressed(),String(reducedMotion!=='reduce'))
  if(reducedMotion==='reduce'){
   const seen=new Set([await still()])
   for(let i=0;i<4;i++){
    await p.tap('#strike')
    await p.waitForTimeout(480)
    seen.add(await still())
    await p.screenshot({path:'work/round-stop-'+i+'.jpg',quality:92})
    assert.equal(await pressed(),'false')
   }
   assert.equal(seen.size,5)
  }else{
   const first=await still()
   await p.waitForTimeout(1600)
   assert.notEqual(first===await still(),true)
   await p.tap('#motion')
   await p.waitForTimeout(600)
   const pause=await still()
   await p.waitForTimeout(450)
   assert.ok(pause===await still())
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('Third round, four sequential stops, reduced motion, requested playback and pause passed')
}finally{await browser.close()}
