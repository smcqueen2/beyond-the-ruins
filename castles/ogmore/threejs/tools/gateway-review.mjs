import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
const [root='http://127.0.0.1:8188/pages/',out='work/after']=process.argv.slice(2)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 for(const site of ['Coity','Newcastle']){
  const c=site==='Coity'
  const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'})
  page.on('pageerror',e=>console.log(e.message))
  await page.goto(root+'castles/'+site.toLowerCase()+'/threejs/'+site+'.html')
  await page.waitForSelector(c?'#status':'#loading',{state:'hidden',timeout:90000})
  for(const light of c?['daylight','diffuse']:['sun','overcast']){
   await page.selectOption(c?'#light':'#daylight',light,{force:true,timeout:5000})
   console.log(site,light,await page.evaluate(()=>document.querySelector('#gate-light-state')?.dataset.mode||document.querySelector('.stage')?.dataset.gatewayLight))
   for(const view of c?['portal','gate-passage','gate-reverse']:['gateway','ward']){
    await page.evaluate(v=>location.hash=v,view)
    await page.waitForTimeout(550)
    for(const side of [0,1]){
     if(side){
      await page.mouse.move(630,392)
      await page.mouse.down()
      await page.mouse.move(657,392,{steps:6})
      await page.mouse.up()
      await page.waitForTimeout(600)
     }
     await sharp(await page.screenshot()).webp({quality:91}).toFile(out+'/'+view+'-'+light+side+'.webp')
    }
   }
  }
  await page.close()
 }
}finally{await browser.close()}
