// After stage-viewers.mjs and wards/build.mjs, run with Node 22+.
// Default: stall and fail every catalogue viewer except Ogmore, then exercise
// one real startup and restoration per runtime. Pass IDs to restrict the run,
// --all to exercise every scene, --shell to skip WebGL, --desktop for a mouse,
// --loss to exercise context loss and a lighter restart after the first frame.
// SITE_URL may point at a hosted site, including a repository subdirectory.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {extname,join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {runInNewContext} from 'node:vm'

const root=fileURLToPath(new URL('../../',import.meta.url))
const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+'\n;catalogue')
const viewers=ruins.filter(r=>r.id!=='ogmore'&&r.preview?.endsWith('.html'))
assert.ok(viewers.length>=27,'Expected at least 27 viewers beyond Ogmore')
const args=process.argv.slice(2)
const ids=args.filter(a=>!a.startsWith('--'))
for(const id of ids)assert.ok(viewers.some(r=>r.id===id),'Unknown viewer '+id)
const selected=ids.length?viewers.filter(r=>ids.includes(r.id)):viewers
const mobile=!args.includes('--desktop')
const viewport=mobile?{width:390,height:844}:{width:1100,height:720}
const pages=join(root,'_build/pages')
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.json':'application/json',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.mp3':'audio/mpeg'}

async function serve(){
  const server=createServer(async (req,res)=>{
    try{
      const path=resolve(pages,decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1)))
      assert.ok(path.startsWith(pages+sep))
      const data=await readFile(path).catch(error=>{
        // Pages copies this directory separately from the generated bundles.
        if(error.code!=='ENOENT'||!path.startsWith(join(pages,'assets/entrances')+sep)||extname(path)!=='.webp')throw error
        return readFile(join(root,path.slice(pages.length)))
      })
      res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream')
      res.end(data)
    }catch{res.writeHead(404);res.end()}
  })
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
  return server
}

async function exposed(locator){
  assert.ok(await locator.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
      &&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),locator+' outside viewport or behind another layer')
}

async function checkPanel(page,error=false){
  const panel=page.locator('#loading')
  assert.equal(await panel.count(),1,'Expected exactly one loading panel')
  assert.ok(await panel.isVisible())
  const problems=await panel.evaluate(el=>{
    const failures=[]
    const r=el.getBoundingClientRect()
    if(r.left>0||r.top>0||r.right<innerWidth-1||r.bottom<innerHeight-1||
        getComputedStyle(el).position!=='fixed')failures.push('not a full-screen fixed panel')
    for(const x of [2,innerWidth/2,innerWidth-2])for(const y of [2,innerHeight/2,innerHeight-2]){
      if(!el.contains(document.elementFromPoint(x,y)))failures.push('uncovered at '+x+','+y)
    }
    for(const control of document.querySelectorAll('a[href],button,summary,select,input,textarea,[tabindex]')){
      if(el.contains(control)||control.closest('[inert]'))continue
      if(control.checkVisibility({visibilityProperty:true})&&control.getClientRects().length)
        failures.push('exposed '+control.tagName+'#'+control.id)
    }
    return failures
  })
  assert.deepEqual(problems,[])
  const phase=panel.locator('#phase')
  assert.ok(await phase.isVisible()&&(await phase.innerText()).trim(),'Missing phase text')
  if(!error){
    assert.equal(await panel.getAttribute('data-error'),null)
    const bar=panel.getByRole('progressbar',{name:/\S/})
    assert.ok(await bar.isVisible()&&await panel.locator('progress').isVisible(),'Missing labelled progress')
    assert.ok(await bar.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.width>80&&r.height>=2&&r.top>0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth
    }),'Clipped or collapsed progress bar')
  }
  await page.keyboard.press('Tab')
  assert.ok(await panel.evaluate(el=>document.activeElement===document.body||el.contains(document.activeElement)),
    'Focus escaped into a covered control')
}

async function failure(page,id,reason){
  const panel=page.locator('#loading[data-error]')
  await panel.waitFor({state:'visible'})
  assert.equal(await panel.getAttribute('data-error'),reason)
  await checkPanel(page,true)
  assert.ok(await panel.locator('progress').isHidden())
  const retry=panel.getByRole('button',{name:/retry|try again/i})
  const still=panel.locator('img')
  async function picture(era,label){
    const url=new URL('assets/entrances/'+id+'-'+era+'.webp',base)
    await page.waitForFunction(src=>{
      const img=document.querySelector('#loading img')
      return img?.src===src&&img.complete
    },url.href)
    assert.ok(await still.evaluate(img=>img.naturalWidth>0),'Missing '+url)
    assert.ok(await still.isVisible()&&(await still.getAttribute('alt'))?.includes(label),'Unlabelled '+url)
  }
  await picture('ruin','Present day')
  if(reason==='download'){
    const compare=panel.getByRole('button',{name:/show reconstruction/i})
    await exposed(compare)
    if(mobile)await compare.tap()
    else await compare.click()
    await picture('castle','Reconstruction')
  }
  const light=panel.locator('a.light')
  await exposed(light)
  const lite=new URL(page.url())
  lite.searchParams.set('lite','1')
  assert.equal(await light.getAttribute('href'),lite.href)
  await exposed(retry)
  assert.ok(await retry.isEnabled())
  for(const [selector,destination] of [['a.home','index.html#explore'],['a.plainGuide','ruin.html?castle='+id]]){
    const link=panel.locator(selector)
    await exposed(link)
    assert.equal(new URL(await link.getAttribute('href'),page.url()).href,new URL(destination,base).href)
  }
  return retry
}

async function enter(page,id,stepThrough=true){
  await page.waitForFunction(()=>!document.getElementById('loading')||document.querySelector('#loading[data-error]'),
    null,{timeout:90000})
  assert.equal(await page.locator('#loading').count(),0,'Loader stayed after retry')
  await page.locator('body[data-era=ruin]').waitFor({state:'attached'})
  assert.equal(await page.locator('#year').textContent(),'Present day')
  const step=page.locator(id==='coity'?'#later':'#step')
  assert.match(await step.innerText(),/step beyond the ruins/i)
  await exposed(step)
  const canvas=page.locator('canvas:visible').first()
  assert.ok(await canvas.evaluate(c=>c.width>1&&c.height>1&&!!c.getContext('webgl2')),'Missing WebGL scene')
  if(!stepThrough)return
  if(mobile)await step.tap()
  else await step.click()
  await page.locator('body[data-era=castle]').waitFor({state:'attached'})
  if(await page.locator('#year').isVisible())assert.match(await page.locator('#year').textContent(),/^c\. \d{4}$/)
  assert.equal(await page.locator('#loading').count(),0)
}

async function contextLoss(page,url,id){
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await enter(page,id,false)
  assert.equal(await page.locator('#sound-toggle').getAttribute('aria-pressed'),'true')
  await page.locator('canvas:visible').first().evaluate(canvas=>{
    const extension=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    if(!extension)throw Error('Context loss simulation is not supported')
    extension.loseContext()
  })
  await failure(page,id,'graphics')
  assert.equal(await page.locator('#sound-toggle').getAttribute('aria-pressed'),'false')
  assert(await page.locator('#castle-score').evaluate(score=>score.paused))
  const light=page.locator('#loading .light')
  const navigation=page.waitForEvent('domcontentloaded')
  await Promise.all([navigation,mobile?light.tap():light.click()])
  assert.equal(new URL(page.url()).searchParams.get('lite'),'1')
  await enter(page,id)
}

// A stalled defer script delays DOMContentLoaded. Observe the parsed page
// after a paint opportunity and only then release the request as a 503.
async function download(page,url,id,deep){
  const hold=Promise.withResolvers()
  const script=/\/(?:ward|viewer)-[\da-f]+\.js(?:\?.*)?$/
  await page.route(script,async route=>{
    await hold.promise
    await route.fulfill({status:503,contentType:'text/plain',body:'Viewer unavailable'})
  },{times:1})
  try{
    const [,response]=await Promise.all([page.waitForRequest(script),page.goto(url,{waitUntil:'commit'})])
    assert.ok(response.ok(),url+' returned '+response.status())
    await page.waitForFunction(()=>document.readyState!=='loading')
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    await checkPanel(page)
    assert.equal(await page.locator('#loading img[src]').count(),0,'Fallback should only load on failure')
  }finally{hold.resolve()}
  await page.waitForLoadState('domcontentloaded')
  const retry=await failure(page,id,'download')
  if(!deep)return
  // Record values at animation frames so updating the bar without ever
  // yielding to paint cannot satisfy the progress check.
  await page.addInitScript(()=>{
    window.startupFrames=[]
    function sample(){
      const bar=document.querySelector('#loading progress')
      if(bar)window.startupFrames.push(bar.position)
      if(bar||document.readyState==='loading')requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  const navigation=page.waitForEvent('domcontentloaded')
  await Promise.all([navigation,mobile?retry.tap():retry.click()])
  await enter(page,id)
  const samples=await page.evaluate(()=>window.startupFrames.filter(p=>p>=0))
  assert.ok(new Set(samples).size>=2&&samples.every((p,i)=>!i||p>=samples[i-1]),'Progress stalled or went backwards: '+samples)
}

async function unavailable(page,url,id,scenario){
  if(scenario==='WebGL'){
    await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        if(/webgl/i.test(type)){window.deniedWebGL=true;return null}
        return original.call(this,type,...args)
      }
    })
    await page.goto(url,{waitUntil:'domcontentloaded'})
  }else{
    // Coity and Newcastle embed their diffuse maps. Send just the first
    // required JPEG or WebP (embedded or hosted) through a real image 404.
    await page.addInitScript(()=>{
      const image=HTMLImageElement.prototype,src=Object.getOwnPropertyDescriptor(image,'src')
      Object.defineProperty(image,'src',{...src,set(value){
        if(!window.missingTexture&&/^(data:image\/(jpeg|webp);)|\.jpg($|\?)/i.test(value)){
          window.missingTexture=true
          value='missing-texture.jpg'
        }
        src.set.call(this,value)
      }})
    })
    const hold=Promise.withResolvers(),missing='**/missing-texture.jpg'
    await page.route(missing,async route=>{
      await hold.promise
      await route.fulfill({status:404,body:''})
    })
    try{
      await Promise.all([page.waitForRequest(missing),page.goto(url,{waitUntil:'domcontentloaded'})])
      // Now the runtime has installed its own controls. They must still
      // be hidden and unreachable while a required image is outstanding.
      await checkPanel(page)
    }finally{hold.resolve()}
  }
  await failure(page,id,scenario==='WebGL'?'graphics':'assets')
  assert.ok(await page.evaluate(s=>s==='WebGL'?window.deniedWebGL:window.missingTexture,scenario),
    scenario+' was never requested')
}

const server=process.env.SITE_URL?null:await serve()
const base=new URL(server?'http://127.0.0.1:'+server.address().port+'/':process.env.SITE_URL.replace(/\/?$/,'/'))
let browser
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,
    args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  for(const {id,destination} of selected){
    const deep=!args.includes('--shell')&&(ids.length>0||args.includes('--all')||['coity','newcastle','swansea'].includes(id))
    const url=new URL(destination,base).href
    const scenarios=args.includes('--loss')?['loss']:deep?['download','image','WebGL']:['download']
    for(const scenario of scenarios){
      const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
      page.setDefaultTimeout(25000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      try{
        if(scenario==='loss')await contextLoss(page,url,id)
        else if(scenario==='download')await download(page,url,id,deep)
        else await unavailable(page,url,id,scenario)
        assert.deepEqual(errors,[],'Uncaught errors: '+errors.join(', '))
        console.log(id,scenario,deep&&scenario==='download'?'retry and step passed':'passed')
      }catch(error){
        const phase=await page.locator('#phase').allTextContents().catch(()=>[])
        throw new Error(id+' '+scenario+' ('+phase.join(' ')+')',{cause:error})
      }finally{await page.close()}
    }
  }
  console.log(selected.length,'viewer loading panels passed',mobile?'touch':'desktop')
}finally{
  await browser?.close()
  server?.close()
}
