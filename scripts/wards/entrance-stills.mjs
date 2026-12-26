// Capture the two entrance views for browsers that cannot render WebGL.
// Serve _build/pages locally first and pass its URL and optional site IDs.
import {createRequire} from 'node:module'
import {readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../',import.meta.url))
const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium}=require('playwright-core')
const sharp=require('sharp')
const [base,...ids]=process.argv.slice(2)
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+'\n;catalogue')
const out=join(root,'assets/entrances')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
  const page=await browser.newPage({viewport:{width:1120,height:700},reducedMotion:'reduce'})
  for(const {id,destination,preview} of ruins){
    if(!preview||id==='ogmore'||(ids.length&&!ids.includes(id)))continue
    await page.goto(new URL(destination,base).href,{waitUntil:'domcontentloaded'})
    for(const era of ['ruin','castle']){
      // Newcastle's tour moves immediately to an overview. Its era control
      // switches just the masonry, preserving the entrance camera.
      if(era==='castle')await page.evaluate(selector=>document.querySelector(selector).click(),
        id==='newcastle'?'#tour-era [data-era=castle]':id==='coity'?'#later':'#step')
      await page.waitForSelector('body[data-era='+era+']:not(:has(#loading:not([hidden])))',{state:'attached',timeout:60000})
      if(era==='castle'){
        const dedicated=id==='coity'||id==='newcastle'
        if(dedicated)await page.waitForSelector('body[data-attendant="ready"]',{state:'attached'})
        else if(id!=='candleston')await page.waitForSelector('body[data-guard="full"]',{state:'attached'})
      }
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const shot=await page.locator('canvas').first().screenshot({style:'body:after,body *{visibility:hidden!important}body canvas{visibility:visible!important}'})
      assert.ok(shot.length>30000,'Empty frame at '+id)
      await sharp(shot).resize({width:1024,withoutEnlargement:true}).webp({quality:80}).toFile(join(out,id+'-'+era+'.webp'))
      console.log(id,era)
    }
  }
}finally{await browser.close()}
