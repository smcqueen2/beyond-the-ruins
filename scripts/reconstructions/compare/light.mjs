// An oblique lighting check for the first household chapter of each study.
// Bundle the review control in memory only. Leave production files intact.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {records,root} from '../../community/content.mjs'
import {serve} from '../../community/server.mjs'
import {householdPlugin} from '../../heritage/household-assets.mjs'

const here=join(root,'scripts/heritage')
const deps=join(root,'castles/ogmore/threejs')
const require=createRequire(join(deps,'package.json'))
const {chromium}=require('playwright-core')
const sharp=require('sharp')
const source=await readFile(join(here,'viewer.js'),'utf8')
const anchor='const model = await architecture(scene, mobile)'
assert(source.includes(anchor))
const contents=source.replace(anchor,anchor+`
  const sun = scene.children.find(o=>o.isDirectionalLight)
  const daylight = sun.position.clone()
  window.reviewLight = low => {
    sun.position.copy(daylight)
    if (low) sun.position.copy(model.center).addScaledVector(new T.Vector3(.63,.78,-1.67),model.radius*2)
    renderer.shadowMap.needsUpdate = true
    invalidate()
  }`)
const built=await require('esbuild').build({
  stdin:{resolveDir:here,contents},bundle:true,minify:true,write:false,
  target:'es2020',nodePaths:[join(deps,'node_modules')],plugins:[householdPlugin]
})
const out=join(root,'_build/castle-light')
await mkdir(out,{recursive:true})
const server=await serve(join(root,'_build/pages'),0)
const baseURL='http://127.0.0.1:'+server.address().port
const args=process.argv.slice(2)
let browser
try {
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']})
  for(const {site:{id},entry,chapters} of records()) {
    const stop=chapters.find(c=>c.encounter)
    if(!stop || args.length&&!args.includes(id))continue
    const page=await browser.newPage({baseURL,viewport:{width:1280,height:800},deviceScaleFactor:1,
      serviceWorkers:'block',reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!==baseURL)return route.abort()
      if(url.pathname.endsWith('/viewer.js'))return route.fulfill({contentType:'text/javascript',body:built.outputFiles[0].text})
      return route.continue()
    })
    await page.goto('/'+entry.preview+'#'+stop.key)
    await page.locator('body.active[data-finish="castle"]').waitFor({timeout:60000})
    const clip=await page.locator('#stage').boundingBox()
    const shots=[]
    for(const angle of [0,1,-1]) {
      await page.locator('#home').click()
      if(angle) {
        const x=clip.x+clip.width/2,y=clip.y+clip.height/2
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x+angle*48,y,{steps:4})
        await page.mouse.up()
      }
      await page.waitForFunction(()=>document.body.dataset.household!=='loading')
      let normal
      for(const low of [false,true,false]) {
        await page.evaluate(low=>new Promise(done=>{
          window.reviewLight(low)
          requestAnimationFrame(()=>requestAnimationFrame(()=>done()))
        }),low)
        const image=await page.screenshot({clip,animations:'disabled'})
        if(!normal) normal=image
        else if(low) assert(!image.equals(normal),id+' light unchanged')
        else {
          assert(image.equals(normal),id+' daylight did not restore')
          break
        }
        const tile=await sharp(image).resize(358).png().toBuffer()
        shots.push({input:tile,left:Math.floor(shots.length/2)*360,top:low?302:0})
      }
    }
    assert.deepEqual(errors,[])
    await writeFile(join(out,id+'.webp'),await sharp({create:{width:1080,height:604,channels:3,background:'#193932'}})
      .composite(shots).webp({quality:85}).toBuffer())
    await page.close()
    console.log('PASS',id,stop.key,'three bearings, two lights, restored daylight')
  }
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
