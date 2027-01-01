// Deny only WebGL, then check that the actual visitor fallback is usable.
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {serve} from '../community/server.mjs'
import {root} from '../community/content.mjs'
import {inventory} from './inventory.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const folder=join(root,'_build/quality')
mkdirSync(folder,{recursive:true})
const sites=await inventory()
const server=await serve(join(root,'_build/pages'),0)
const baseURL='http://127.0.0.1:'+server.address().port
const results=[]
let browser
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio']})
  const page=await browser.newPage({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    serviceWorkers:'block',reducedMotion:'reduce'})
  await page.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.abort())
  page.setDefaultTimeout(30000)
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,options){
      return kind.includes('webgl')?null:get.call(this,kind,options)
    }
  })
  for(const {id,path,family,stops} of sites){
    const result={id}
    results.push(result)
    try{
      await page.goto('/'+path,{waitUntil:'domcontentloaded'})
      if(family==='newport'||family==='heritage'){
        await page.locator('#retry:visible').waitFor()
        assert.deepEqual(await page.locator('#reading article:visible').evaluateAll(els=>els.map(el=>el.dataset.key)),stops)
        result.reading=stops.length
      }else{
        if(id==='ogmore')await page.getByText(/Could not load the 3D scene/).first().waitFor()
        else{
          await page.locator('#loading[data-error] .recovery:visible').waitFor()
          const still=page.locator('#loading .stills img')
          await still.waitFor()
          const before=await still.getAttribute('src')
          await page.locator('#loading .compare').tap()
          await page.waitForFunction(url=>{
            const img=document.querySelector('#loading .stills img')
            return img.src!==new URL(url,location.href).href&&img.complete&&img.naturalWidth>0
          },before)
          result.stills=2
        }
        const guide=page.locator('a.plainGuide:visible').first()
        await guide.waitFor()
        const url=new URL(await guide.getAttribute('href'),page.url())
        assert.equal(url.origin,baseURL)
        const history=url.pathname==='/ruin.html'
        if(history)assert.equal(url.searchParams.get('castle'),id)
        else assert.equal(url.pathname,'/castles/'+id+'/threejs/Guide.html')
        const response=await page.goto(url.href,{waitUntil:'domcontentloaded'})
        assert.equal(response.status(),200)
        assert.ok((await page.locator('body').innerText()).length>400,'empty reading fallback')
        if(history)await page.locator('#ruin-name:visible').waitFor()
        result.reading=history?'history':'guide'
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'reading overflow')
      console.log(id,'passed')
    }catch(e){
      result.error=e.message.split('\n')[0].slice(0,140)
      console.log(id,result.error)
      await page.screenshot({path:join(folder,id+'-fallback.jpg')}).catch(()=>{})
    }
    writeFileSync(join(folder,'fallback.json'),JSON.stringify(results,null,2)+'\n')
  }
}finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
if(results.some(r=>r.error))process.exitCode=1
