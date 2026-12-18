import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export async function launch(task,{software=false,intelOnly=false,initial="Ogmore.html",initialHash=""}={}){
 const args=software?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--enable-gpu','--use-angle=d3d11']
 const browser=await chromium.launch({channel:'msedge',args})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message.slice(0,240));console.error(e.stack?.slice(0,400))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,240));console.log(m.text().slice(0,1500))}})
  await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()})
  page.setDefaultTimeout(150000)
  const probe=await page.evaluate(()=>{
   const g=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
   return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  console.log(probe)
  if(intelOnly)assert.match(probe,/Intel/i)
  if(!software)assert.doesNotMatch(probe,/SwiftShader|Microsoft Basic|llvmpipe/i)
  const open=async(file='Ogmore.html',hash='')=>{
   await page.goto(pathToFileURL(file).href+hash)
   await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('#loading')?.textContent.startsWith('Could not load'))
   assert.deepEqual(errors,[])
  }
  await open(initial,initialHash)
  const get=async()=>Buffer.from(await page.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]),'base64')
  const take=(...a)=>page.evaluate(args=>phase1.take(...args),a)
  await task({page,open,get,take,browser})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}

// Existing performance baselines keep their original, always visible picker.
export async function pickView(page,index){
 const picker=page.locator('#viewpoint')
 if(!await picker.isVisible())await page.click('#layers summary')
 await picker.selectOption(String(index))
}
