// Use a hosted or staged viewer, with its normal automatic quality policy.
// Sample completed draws independently of the fixed-rate film capture.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

const url=new URL(process.argv[2]||'http://127.0.0.1:8188/pages/castles/ogmore/threejs/Ogmore.html')
const digest=process.argv[3]
if(digest)assert.match(digest,/^[a-f0-9]{16}$/,'Pass the 16-character hosted viewer digest')
url.searchParams.set('round','3')
url.searchParams.set('play','1')
url.hash='partner'
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
 page.setDefaultTimeout(90000)
 await page.goto(url.href)
 await page.waitForFunction(()=>document.body.dataset.ready==='yes')
 if(digest)assert.ok(await page.evaluate(key=>performance.getEntriesByType('resource')
  .some(r=>r.name.endsWith('/viewer-'+key+'.js')),digest),'Wrong practice release')
 await page.waitForFunction(()=>document.body.dataset.partner==='full'&&document.body.dataset.drill==='full'&&
  document.querySelector('#motion').getAttribute('aria-pressed')==='true')
 console.log(browser.version(),await page.evaluate(()=>performanceStats().gpu))
 for(const [name,index] of [['partner',73],['helm',76],['exchange',74]]){
  await page.locator('#viewpoint').evaluate((e,i)=>{
   if(+e.value===i)return
   e.value=String(i)
   e.dispatchEvent(new Event('change',{bubbles:true}))
  },index)
  await page.waitForTimeout(2000)
  const sample=await page.evaluate(async()=>{
   const rates=[]
   for(let i=0;i<9;i++){
    await new Promise(r=>setTimeout(r,1000))
    const {fps}=performanceStats()
    if(document.body.dataset.partner!=='full'||document.body.dataset.drill!=='full')throw Error('Lost a fighter')
    if(document.querySelector('#motion').getAttribute('aria-pressed')!=='true')throw Error('Playback stopped')
    rates.push(fps)
   }
   rates.sort((a,b)=>a-b)
   const {width,height,triangles,draws}=performanceStats()
   return {width,height,triangles,draws,median:rates[4],rates:rates.map(v=>+v.toFixed(1))}
  })
  console.log(name,JSON.stringify(sample))
  assert.ok(sample.median>0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
