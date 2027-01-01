// Capture the first restored tour stop and switch back at the same camera.
// Run after npm run build. Accepts optional castle IDs, with Ogmore as the reference.
import {strict as assert} from 'node:assert'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {root} from './community/content.mjs'
import {serve} from './community/server.mjs'

const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium}=require('playwright-core')
const sharp=require('sharp')
const stage=join(root,'_build/pages')
const out=join(root,'_build/visual-quality')
const {ruins}=runInNewContext(await readFile(join(stage,'assets/ruins.js'),'utf8')+'\n;catalogue',{}, {timeout:2000})
const targets=new Map(ruins.filter(r=>r.destination).map(r=>[r.id,r.destination.split('#')[0]]))
const ids=process.argv.slice(2)
const sites=ids.length?ids:['ogmore',...[...targets.keys()].filter(id=>id!=='ogmore').sort()]
for(const id of sites)assert(targets.has(id),'Unknown site '+id)
await mkdir(out,{recursive:true})
const server=await serve(stage,0)
const baseURL='http://127.0.0.1:'+server.address().port
let browser
const frames=async p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))

// Sample only the part above the closed phone chapter or to the right of
// the desktop chapter. A changed pixel can include light and shadow.
async function difference(pair,phone) {
  const crop=phone?{left:20,top:210,width:350,height:184}:{left:600,top:170,width:580,height:440}
  const [now,then]=await Promise.all([pair.ruin,pair.castle].map(png=>
    sharp(png).extract(crop).removeAlpha().raw().toBuffer()))
  assert.equal(now.length,3*crop.width*crop.height)
  assert.equal(then.length,now.length)
  let count=0
  for(let i=0;i<now.length;i+=3){
    const change=Math.max(Math.abs(now[i]-then[i]),Math.abs(now[i+1]-then[i+1]),Math.abs(now[i+2]-then[i+2]))
    if(change>=20)count++
  }
  return (100*count/(crop.width*crop.height)).toFixed(1)
}

async function capture(id,phone) {
  const mode=phone?'phone':'desktop'
  const viewport=phone?{width:390,height:844}:{width:1280,height:800}
  const page=await browser.newPage({baseURL,viewport,deviceScaleFactor:1,
    reducedMotion:'reduce',hasTouch:phone,isMobile:phone,serviceWorkers:'block'})
  try {
    page.setDefaultTimeout(90000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort())
    const button=era=>page.locator('#tour-era [data-era='+era+']')
    await page.goto('/'+targets.get(id),{waitUntil:'domcontentloaded'})
    await page.locator('#loading').waitFor({state:'hidden'})
    await button('ruin').waitFor()
    assert.equal(await button('ruin').getAttribute('aria-pressed'),'true')
    const pair={}
    let matchedStop
    for(const era of ['castle','ruin']){
      if(phone)await button(era).tap()
      else await button(era).press('Enter')
      await page.locator('#tour-era [data-era='+era+'][aria-pressed=true]').waitFor()
      await frames(page)
      await page.waitForFunction(()=>document.body.dataset.household!=='loading')
      await frames(page)
      const view=await page.evaluate(()=>({
        stop:document.body.dataset.stop||document.body.dataset.view||location.hash,
        engine:document.querySelector('canvas[data-engine]')?.dataset.engine,
        overflow:document.documentElement.scrollWidth-innerWidth
      }))
      if(era==='ruin')assert.equal(view.stop,matchedStop,'Tour stop changed when reversing the era')
      matchedStop=view.stop
      assert(view.engine?.startsWith('three.js r') && view.overflow<=0,JSON.stringify(view))
      const png=await page.screenshot()
      // Measure the scene away from navigation at the top and the chapter footer.
      const raw=await sharp(png).extract({left:70,top:200,width:viewport.width-140,height:260}).raw().toBuffer({resolveWithObject:true})
      const stats=await sharp(raw.data,{raw:raw.info}).stats()
      assert(stats.channels.some(c=>c.stdev>5),id+' may have an empty canvas')
      console.log(id,mode,era,JSON.stringify(view))
      pair[era]=png
      await writeFile(join(out,id+'-'+mode+'-'+era+'.png'),png)
    }
    assert.deepEqual(errors,[])
    assert(!pair.castle.equals(pair.ruin),'No change between eras')
    return pair
  }finally{await page.close()}
}

try {
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-webgl']})
  console.log('Browser',browser.version())
  for(const id of sites){
    try{
      const desktop=await capture(id,false)
      const phone=await capture(id,true)
      console.log(id,'changed pixels (%)',await difference(desktop,false),await difference(phone,true))
      // Preserve both full viewports without cropping. Centre the desktop pair vertically.
      const images=[desktop.ruin,desktop.castle,phone.ruin,phone.castle]
      const cells=await Promise.all(images.map((png,i)=>sharp(png).resize({width:i<2?560:202}).png().toBuffer()))
      await sharp({create:{width:1548,height:437,channels:3,background:'#152724'}})
        .composite(cells.map((input,i)=>({input,left:[0,568,1136,1346][i],top:i<2?43:0})))
        .webp({quality:83}).toFile(join(out,id+'.webp'))
    }catch(err){
      console.error('Failed',id,err.message)
      process.exitCode=1
    }
  }
}finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
