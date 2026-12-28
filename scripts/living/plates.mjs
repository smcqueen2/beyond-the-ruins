// Run from the repository root with the staged site served on 127.0.0.1:8795.
// node scripts/living/plates.mjs [--before] [output-directory] [castle-id ...]
// Only the selected viewer's own rendered canvas contributes to a card.
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {cast} from './cast.mjs'

const host='http://127.0.0.1:8795'
const individual={coity:'Coity',newcastle:'Newcastle',ogmore:'Ogmore'}
// Most opening stops describe their location well. Among similar subjects,
// show other parts of the settlement and include a moving rider at rest.
const stops={'carreg-cennen':3,chepstow:3,denbigh:'ride',dolforwyn:2,
  grosmont:3,rhuddlan:3,swansea:4,'white-castle':3}
export function plateKey(id){
  const stop=stops[id]||1
  return stop==='ride'?'daily-ride':stop===1?'daily-life':'daily-life-'+stop
}

// Fraction of canvas height, then horizontal and vertical positions
// within the remaining margin. Coity has a short inset canvas. Leave
// room for the groom and gardener in front of their work, and show
// the full figure where a customer stands in front of a stall.
function framing(id){
  if(id==='coity')return [.82,.5,.5]
  if(id==='dinefwr')return [.78,.5,.93]
  if(id==='laugharne')return [.7,.06,.77]
  const stop=stops[id]||1
  const kind=stop==='ride'?'ride':cast[id][3+stop][0].split(':')[0]
  if(['bread','fish','cloth','produce','pottery'].includes(kind))return [.79,.5,.62]
  return [.7,.5,.5]
}

async function capture(browser,sharp,id,output,before){
  const file=individual[id]||'Explore'
  const key=plateKey(id)
  const url=host+'/castles/'+id+'/threejs/'+file+'.html?explore=1'+(before?'&life=off':'')+'#'+key
  const page=await browser.newPage({
    viewport:{width:1400,height:880},reducedMotion:'reduce',serviceWorkers:'block'
  })
  const faults=[]
  page.on('pageerror',e=>faults.push(e.message))
  page.on('response',r=>{if(r.status()>=400)faults.push(r.status()+' '+new URL(r.url()).pathname)})
  page.on('console',m=>{if(/distance costume/.test(m.text()))faults.push(m.text())})
  try{
    await page.route('**/*',route=>new URL(route.request().url()).origin===host?
      route.continue():route.abort('blockedbyclient'))
    await page.routeWebSocket('**/*',socket=>socket.close())
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
    await page.waitForFunction(([id,key,title,expected])=>{
      const state=document.body.dataset
      if(state.dailyLife!==expected)return false
      if(id==='coity')return document.querySelector('#view')?.value===key
      if(id==='newcastle')return document.querySelector('[aria-pressed=true][data-view]')?.dataset.view===key
      if(id==='ogmore')return state.ready&&document.querySelector('#viewpoint option:checked')?.textContent.includes(title)
      return state.ready&&state.view===key
    },[id,key,cast[id][0],before?'off':'castle'],{timeout:60000})
    // The ward viewers' built-in clean mode also recentres the camera.
    if(file==='Explore')await page.evaluate(()=>document.querySelector('#hide').click())
    await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
    await page.waitForLoadState('networkidle')
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    const png=await page.locator('canvas:visible').first().screenshot({animations:'disabled'})
    if(faults.length)throw new Error(faults.join(', '))
    const {width,height}=await sharp(png).metadata()
    const [coverage,x,y]=framing(id)
    const h=Math.min(Math.floor(width/2),Math.round(height*coverage)),w=2*h
    if(w<850)throw new Error('Unexpected canvas size '+width+' × '+height)
    const left=Math.floor((width-w)*x),top=Math.floor((height-h)*y)
    const webp=await sharp(png).extract({width:w,height:h,left,top})
      .resize(850,425).webp({quality:89,effort:5}).toBuffer()
    await writeFile(join(output,id+(before?'-before':'')+'.webp'),webp)
    console.log(id,key,webp.length)
  }finally{await page.close()}
}

if(import.meta.main){
  const before=process.argv.includes('--before')
  const [directory='_build/pages/life',...selection]=process.argv.slice(2).filter(arg=>arg!=='--before')
  const output=resolve(directory)
  const ids=selection.length?selection:Object.keys(cast)
  for(const id of ids)if(!Object.hasOwn(cast,id))throw new Error('Unknown castle '+id)
  const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
  const {chromium}=require('playwright-core'),sharp=require('sharp')
  await mkdir(output,{recursive:true})
  const browser=await chromium.launch({channel:'msedge',headless:true,args:[
    '--enable-webgl','--ignore-gpu-blocklist','--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'
  ]})
  try{
    for(const id of ids){
      try{await capture(browser,sharp,id,output,before)}
      catch(error){console.error(id,error.message);process.exitCode=1}
    }
  }finally{await browser.close()}
}
