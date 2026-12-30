// Run from the repository root with the staged site served on 127.0.0.1:8795.
// node scripts/living/plates.mjs [--before] [--activities] [output-directory] [castle-id ...]
// Only the selected viewer's own rendered canvas contributes to a card.
import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {careView} from './horse-care.mjs'
import {roadView} from './road.mjs'
import {linenView,marketView,rootsView} from './market-view.mjs'
import {meeting,patrols} from './riding-party.mjs'
import {cast} from './cast.mjs'
import {errands} from './errands.mjs'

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

// One photograph per filter. In the gardens with two plots, show the
// other bed when filtering. Riding takes the visitor aboard the horse.
export const filters=[
  ['All castles',''],['Knights','mount patrol'],['Riders at rest','meeting'],['On patrol','patrol'],
  ['Stables','stable'],['Stable hands','rail'],['Packhorses','pack'],['Pack handlers','bridle'],
  ['Riding','rider'],['Carts and carriages','cart carriage'],['Carters','carter'],['At the door','welcome'],['Passengers','passenger'],
  ['Trades','bread pottery fish cloth produce smith'],['Workshops','workshop'],['Under the mallet','mallet'],
  ['Gardens','garden glasshouse'],
  ['Cooking','kitchen'],['Over the pot','pot'],['Falconry','falcon'],['Hounds','hound'],['Farmyard birds','poultry'],['Portraits','portrait'],['At work','craft'],['Deliveries','delivery'],['Exchanges','exchange']
]

export function subjects(id){
  const scenes=cast[id].slice(4).map(([line],i)=>({
    key:'daily-life'+(i?'-'+(i+1):''),kind:line.split(':')[0]
  }))
  if(id==='kenfig')scenes.push({...marketView})
  if(id==='coity')scenes.push({...rootsView})
  if(id==='chepstow')scenes.push({...linenView})
  // Derive the care views from the same order as the viewer, even
  // when a castle has several stalls or both kinds of horse.
  for(const {kind,key} of scenes.slice()){
    const view=careView({id,kind,key})
    if(view)scenes.push(view)
  }
  if(scenes.some(s=>s.kind==='mount'))scenes.push(meeting(id))
  if(scenes.some(s=>s.kind==='workshop'))scenes.push({key:'daily-mallet',kind:'mallet'})
  if(scenes.some(s=>s.kind==='cart'||s.kind==='carriage'))scenes.push(roadView(id))
  if(scenes.some(s=>s.kind==='carriage'))scenes.push({key:'daily-passenger',kind:'passenger'})
  if(scenes.some(s=>s.kind==='kitchen'))scenes.push({key:'daily-pot',kind:'pot'})
  scenes.push({key:'daily-portrait',kind:'portrait'},{key:'daily-craft',kind:'craft'},
    {key:'daily-errand',kind:'delivery'})
  if(errands[id].some(([role])=>role==='rider')){
    const [label,note]=patrols[id]
    scenes.push({key:'daily-ride',kind:'patrol',label,note},{key:'daily-saddle',kind:'rider'})
  }
  const front=plateKey(id)
  const selected=new Set([front])
  for(const scene of scenes)scene.filters=[]
  for(const [,match] of filters.slice(1)){
    const kinds=match.split(' ')
    const available=scenes.filter(s=>kinds.includes(s.kind))
    if(!available.length)continue
    const pick=available.find(s=>kinds.includes('garden')?s.key!==front:s.key===front)??available[0]
    pick.filters.push(match)
    selected.add(pick.key)
  }
  for(const item of scenes){
    if(selected.has(item.key))item.file=item.key===front?id:id+'-'+item.key
  }
  return scenes
}

// Fraction of canvas height, then horizontal and vertical positions
// within the remaining margin. Coity has a short inset canvas. Leave
// room for the groom and gardener in front of their work, and show
// the full figure where a customer stands in front of a stall.
function framing(id,{kind,key}){
  if(kind==='exchange')return [.79,.5,.41]
  if(kind==='carter')return [.79,.5,['kenfig','rhuddlan','tenby','coity'].includes(id)?.104:.466]
  if(kind==='welcome')return [.79,.5,.578]
  if(kind==='meeting')return [.79,.5,id==='llanblethian'?.58:.77]
  // Leave ground beneath the front hoof, especially on the tight turns.
  if(kind==='patrol')return [.80,.5,.59]
  if(kind==='rail')return [.79,.5,id==='dinefwr'?.65:id==='kidwelly'?.715:.57]
  if(kind==='bridle')return [.79,.5,.38]
  if(kind==='workshop')return [.79,.5,.49]
  // Keep the artisan's head in frame as well as the cutting point.
  if(kind==='mallet'){
    const high=['pennard','montgomery','grosmont'].includes(id)
    return [.79,.5,high?.205:id==='dolforwyn'?.51:.335]
  }
  if(kind==='passenger')return [.79,.5,.47]
  if(kind==='pot')return [.782,.5,.52]
  if(kind==='kitchen')return [.782,.5,.53]
  if(kind==='hound')return [.646,.5,.50]
  if(kind==='falcon')return [.78,.5,.47]
  if(kind==='delivery')return [.955,.5,.64]
  if(key==='daily-saddle')return [.82,.5,1]
  if(kind==='craft')return [.75,.5,.48]
  if(kind==='portrait')return [.78,.5,.07]
  if(id==='coity')return [.82,.5,.5]
  if(id==='dinefwr'&&kind==='stable')return [.78,.5,.93]
  if(id==='laugharne'&&kind==='glasshouse')return [.7,.06,.77]
  if(['bread','fish','cloth','produce','pottery'].includes(kind))return [.79,.5,.62]
  return [.7,.5,.5]
}

async function capture(browser,sharp,id,output,before,activities){
  const file=individual[id]||'Explore'
  const views=subjects(id)
  const selected=views.filter(s=>s.file&&(activities||s.file===id))
  const url=host+'/castles/'+id+'/threejs/'+file+'.html?explore=1'+(before?'&life=off':'')
  // Keep both the load and the people ahead in the wide delivery card.
  const size=shot=>({width:1400,height:shot.kind==='delivery'?724:880})
  const page=await browser.newPage({
    viewport:size(selected[0]),reducedMotion:'reduce',serviceWorkers:'block'
  })
  const faults=[]
  page.on('pageerror',e=>faults.push(e.message))
  page.on('response',r=>{if(r.status()>=400)faults.push(r.status()+' '+new URL(r.url()).pathname)})
  page.on('console',m=>{if(/distance costume|Shader Error|VALIDATE_STATUS false/.test(m.text()))faults.push(m.text().slice(0,450))})
  try{
    await page.route('**/*',route=>new URL(route.request().url()).origin===host?
      route.continue():route.abort('blockedbyclient'))
    await page.routeWebSocket('**/*',socket=>socket.close())
    await page.goto(url+'#'+selected[0].key,{waitUntil:'domcontentloaded',timeout:60000})
    for(const shot of selected){
      const index=views.indexOf(shot),key=shot.key
      if(page.viewportSize().height!==size(shot).height)await page.setViewportSize(size(shot))
      if(shot!==selected[0]){
        // Ogmore uses numbered options. Coity routes through its picker.
        if(id==='ogmore')await page.evaluate(i=>{
          const picker=document.querySelector('#viewpoint')
          picker.value=picker.querySelector('optgroup[label="Daily life"]').children[i].value
          picker.dispatchEvent(new Event('change',{bubbles:true}))
        },index)
        else if(id==='coity')await page.selectOption('#view',key,{force:true})
        else await page.evaluate(k=>location.hash=k,key)
      }
      await page.waitForFunction(([id,key,index,expected])=>{
        const state=document.body.dataset
        if(state.dailyLife!==expected)return false
        if(id==='coity')return document.querySelector('#view')?.value===key
        if(id==='newcastle')return document.querySelector('[aria-pressed=true][data-view]')?.dataset.view===key
        if(id==='ogmore')return state.ready&&document.querySelector('#viewpoint optgroup[label="Daily life"]')?.children[index]?.selected
        return state.ready&&state.view===key
      },[id,key,index,before?'off':'castle'],{timeout:60000})
      if(shot===selected[0]){
        if(file==='Explore')await page.evaluate(()=>document.querySelector('#hide').click())
        await page.addStyleTag({content:'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}'})
      }
      // Allow a fresh scene to request and fit its nearby faces.
      const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      await frames()
      await page.waitForLoadState('networkidle')
      await frames()
      const png=await page.locator('canvas:visible').first().screenshot({animations:'disabled'})
      if(faults.length)throw new Error(faults.join(', '))
      const {width,height}=await sharp(png).metadata()
      const [coverage,x,y]=framing(id,shot)
      const h=Math.min(Math.floor(width/2),Math.round(height*coverage)),w=2*h
      if(w<850)throw new Error('Unexpected canvas size '+width+' × '+height)
      const left=Math.floor((width-w)*x),top=Math.floor((height-h)*y)
      const webp=await sharp(png).extract({width:w,height:h,left,top})
        .resize(850,425).webp({quality:89,effort:5}).toBuffer()
      await writeFile(join(output,shot.file+(before?'-before':'')+'.webp'),webp)
      console.log(id,key,webp.length)
    }
  }finally{await page.close()}
}

if(import.meta.main){
  const before=process.argv.includes('--before'),activities=process.argv.includes('--activities')
  const [directory='_build/pages/life',...selection]=process.argv.slice(2).filter(arg=>arg!=='--before'&&arg!=='--activities')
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
      try{await capture(browser,sharp,id,output,before,activities)}
      catch(error){console.error(id,error.message);process.exitCode=1}
    }
  }finally{await browser.close()}
}
