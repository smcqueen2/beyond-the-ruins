// After staging Pages, run node scripts/mobile-flight-test.mjs [ruin IDs...].
// Set SITE_URL for a hosted build and RELEASE for a cache-busting revision.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'

const root=new URL('../',import.meta.url)
const {chromium}=createRequire(new URL('castles/ogmore/threejs/package.json',root))('playwright-core')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+'\n;catalogue')
const ids=process.argv.length>2?process.argv.slice(2):['ogmore','coity','newcastle','harlech']
const base=process.env.SITE_URL?.replace(/\/?$/,'/')||'http://127.0.0.1/'

// Inspect the main camera in the shipped WebGL program. Ignore orthographic
// shadow maps and screen-space effects, which also write a view matrix.
function watchCamera(){
  const gl=WebGL2RenderingContext.prototype
  const lookup=gl.getUniformLocation,write=gl.uniformMatrix4fv
  const uniforms=new WeakMap(),perspective=new WeakSet()
  gl.getUniformLocation=function(program,name){
    const location=lookup.call(this,program,name)
    if(location&&(name==='projectionMatrix'||name==='viewMatrix'))uniforms.set(location,{program,name})
    return location
  }
  gl.uniformMatrix4fv=function(location,transpose,values,...rest){
    const uniform=uniforms.get(location)
    if(uniform?.name==='projectionMatrix'){
      if(values[11]===-1)perspective.add(uniform.program)
      else perspective.delete(uniform.program)
    }else if(uniform&&perspective.has(uniform.program))window.flightView=Array.from(values)
    return write.call(this,location,transpose,values,...rest)
  }
}

async function pose(page){
  const v=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
    requestAnimationFrame(()=>done(window.flightView)))))
  assert.ok(v,'Missing perspective camera')
  const eye=[0,4,8].map(i=>-v.slice(i,i+3).reduce((sum,x,j)=>sum+x*v[12+j],0))
  return {eye,forward:[-v[2],-v[6],-v[10]],right:[v[0],v[4],v[8]]}
}
const difference=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
function straight(from,to,sign,gesture){
  const distance=from.forward.reduce((sum,x,i)=>sum+x*(to.eye[i]-from.eye[i]),0)
  assert.ok(sign*distance>.01,gesture+' moved in the wrong direction or did not move')
  const expected=from.eye.map((x,i)=>x+distance*from.forward[i])
  assert.ok(difference(expected,to.eye)<.001,gesture+' drifted off the sightline')
  assert.ok(difference(from.forward,to.forward)<.001,gesture+' turned the camera')
}

async function check(page,id){
  const site=ruins.find(r=>r.id===id)
  assert.ok(site,'Unknown ruin '+id)
  const url=new URL(site.destination,base)
  if(url.pathname.endsWith('/Explore.html'))url.search='?explore=1'
  else url.hash=id==='ogmore'?'aerial':'overview'
  if(process.env.RELEASE)url.searchParams.set('release',process.env.RELEASE)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(watchCamera)
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
  await page.locator('#loading').waitFor({state:'hidden',timeout:150000})
  const fly=page.locator('#fly')
  await fly.tap()
  assert.equal(await fly.getAttribute('aria-pressed'),'true')
  const cdp=await page.context().newCDPSession(page)
  const touch=(type,xs,y=422)=>cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:xs.map((x,id)=>({x,y,id}))
  })
  async function drag(start,end,dy=0){
    await touch('touchStart',start)
    for(let i=1;i<=4;i++)await touch('touchMove',start.map((x,j)=>x+(end[j]-x)*i/4),422+dy*i/4)
    await touch('touchEnd',[])
    return pose(page)
  }
  const initial=await pose(page)
  // On this 390 px viewport each 260 px swipe should turn a quarter
  // circle. Check intermediate headings as well as the return to start.
  for(let n=1;n<=4;n++){
    const view=await drag([65],[325])
    const cosine=initial.right.reduce((sum,v,i)=>sum+v*view.right[i],0)
    assert.ok(Math.abs(cosine-Math.cos(n*Math.PI/2))<.012,'Stopped short of quarter turn '+n)
    assert.ok(difference(initial.eye,view.eye)<.001,'Turning moved the camera')
  }
  const turned=await drag([165],[225])
  assert.ok(difference(initial.right,turned.right)>.01,'A horizontal drag must change the heading')
  const tilted=await drag([195],[195],-42)
  assert.ok(Math.abs(turned.forward[1]-tilted.forward[1])>.005,'A vertical drag must change the pitch')
  const reset=await drag([225],[165],42)
  for(const view of [turned,tilted,reset]){
    assert.ok(difference(initial.eye,view.eye)<.001,'Looking around moved the camera')
  }
  assert.ok(difference(initial.forward,reset.forward)<.03,'Reversing the drag must restore the view')

  // Deliberately pinch off-centre and shift the midpoint. Only the
  // distance between the fingers should affect the camera.
  const near=[88,184],far=[64,224]
  const parallel=await drag(near,[148,244])
  assert.ok(difference(reset.eye,parallel.eye)<.001&&difference(reset.forward,parallel.forward)<.001,
    'A parallel two-finger drag changed the view')
  const closer=await drag(near,far)
  straight(parallel,closer,1,'Spreading')
  const farther=await drag(far,near)
  straight(closer,farther,-1,'Pinching')
  assert.equal(await page.evaluate(()=>visualViewport.scale),1,'The page zoomed')
  // Let the viewer finish its 300 ms transition back to still quality
  // and Chromium finish suppressing taps immediately after a swipe.
  await page.waitForTimeout(350)
  const pad=page.locator('#pad')
  for(const name of [/forward/i,/back/i,/left/i,/right/i]){
    assert.ok(await pad.getByRole('button',{name}).isVisible(),'Missing navigation button '+name)
  }
  await pad.getByRole('button',{name:/forward/i}).tap()
  straight(farther,await pose(page),1,'Forward button')
  await fly.tap()
  assert.equal(await fly.getAttribute('aria-pressed'),'false')
  assert.deepEqual(errors,[])
  console.log(id,'passed 360° look in place, parallel drag, spread, pinch, arrow controls and exit')
}

const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',
  args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
  for(const id of ids){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    if(!process.env.SITE_URL)await page.route(base+'**',route=>{
      const path=new URL(route.request().url()).pathname.slice(1)
      const file=path.startsWith('assets/')&&!path.startsWith('assets/ward-runtime/')?path:'_build/pages/'+path
      return route.fulfill({path:fileURLToPath(new URL(file,root))})
    })
    try{await check(page,id)}
    catch(error){throw new Error(id+' mobile flight failed',{cause:error})}
    finally{await page.close()}
  }
}finally{await browser.close()}
