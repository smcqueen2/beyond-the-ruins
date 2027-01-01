// Build once with npm run build, then run from the repository root.
// One browser, one active tour, fresh storage for each case.
import {createRequire} from 'node:module'
import {mkdirSync,existsSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {root} from '../community/content.mjs'
import {serve} from '../community/server.mjs'
import {inventory} from './inventory.mjs'
import {observe,settle,platform,daylight} from './probe.mjs'
import {walk} from './walk.mjs'

const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium}=require('playwright-core'),sharp=require('sharp')
const out=join(root,'_build/quality'),pages=join(root,'_build/pages')
const args=process.argv.slice(2)
const ids=args.filter(s=>!s.startsWith('--'))
const sites=await inventory()
for(const id of ids)assert(sites.some(s=>s.id===id),'Unknown id '+id)
const plan=ids.length?ids.map(id=>sites.find(s=>s.id===id)):sites
const modes={phone:[412,763,1.5],desktop:[1280,800,1],lite:[390,844,1]}
for(const s of args.filter(s=>s.startsWith('--')))assert(s==='--resume'||Object.hasOwn(modes,s.slice(2)),'Unknown switch '+s)
const selected=Object.keys(modes).filter(mode=>args.includes('--'+mode))
const digest=buffer=>createHash('sha256').update(buffer).digest('hex')
const folder=join(out,'samples')
mkdirSync(folder,{recursive:true})
const server=await serve(pages,0),baseURL='http://127.0.0.1:'+server.address().port
let browser,context
const failures=[]
const choice=era=>'#tour-era [data-era='+era+']'

async function capture(site,mode){
  const {id,path,family}=site
  const mobile=mode!=='desktop',lite=mode==='lite'
  const [width,height,deviceScaleFactor]=modes[mode]
  const url=new URL(path,baseURL)
  assert.equal(url.origin,baseURL)
  if(lite)url.searchParams.set('lite','1')
  const key=id+'-'+mode,filename=join(out,key+'.json')
  const hash=digest(readFileSync(join(pages,url.pathname)))
  if(args.includes('--resume')&&existsSync(filename)){
    const old=JSON.parse(readFileSync(filename))
    if(old.hash===hash&&old.complete&&['present','past'].every(e=>existsSync(join(out,key+'-'+e+'.webp'))))return
  }
  // Share compiled shaders within a mode. Clear visitor state on each load.
  context??=await browser.newContext({baseURL,viewport:{width,height},deviceScaleFactor,
    isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'})
  const page=await context.newPage()
  const result={id,mode,hash,browser:browser.version(),width:null,height:null,issues:[],checks:0,rows:[]}
  const issue=text=>{if(!result.issues.includes(text)) result.issues.push(text)}
  const save=()=>writeFileSync(filename,JSON.stringify(result,null,2)+'\n')
  const start=performance.now()
  try{
    page.setDefaultTimeout(90000)
    page.on('pageerror',error=>issue(error.message))
    page.on('console',m=>{if(m.type()==='error'||/shader error|INVALID_OPERATION/i.test(m.text()))issue(m.text().slice(0,180))})
    page.on('response',r=>{if(r.status()>=400)issue(r.status()+' '+new URL(r.url()).pathname)})
    await page.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(u.origin===baseURL)return r.continue()
      issue('external request '+u.hostname)
      return r.abort()
    })
    await page.addInitScript(observe)
    await page.addInitScript(()=>{localStorage.clear();sessionStorage.clear()})
    await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000})
    await page.waitForFunction(()=>document.querySelector('#tour-era [aria-pressed=true]')?.offsetWidth&&
      !document.querySelector('#loading')?.offsetWidth&&(!document.body.hasAttribute('data-tour')||document.body.classList.contains('active')))
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    await page.evaluate(settle)
    result.readyMs=Math.round(performance.now()-start)
    Object.assign(result,await page.evaluate(platform))
    if(!result.reduced)issue('motion setting')
    if(['heritage','newport'].includes(family)&&result.finish!==(lite?'lite':'castle'))issue('unexpected surface mode')
    const shot=async era=>{
      const data=await page.screenshot({animations:'disabled',type:'png'})
      await sharp(data).webp({quality:86}).toFile(join(out,key+'-'+era+'.webp'))
    }
    const sample=async era=>{
      const {pixels,problems,active,...rest}=await page.evaluate(()=>window.tourSample())
      if(active!==era)issue('expected '+era+' got '+active)
      for(const p of problems)issue(era+' '+p)
      result.checks++
      return rest
    }
    Object.assign(result,await sample('ruin'))
    await shot('present')
    if(!lite){
      const cycle=result.light=await page.evaluate(daylight)
      if(!cycle) issue('no daylight control')
      else{
        if(!cycle.returned||cycle.returnDelta>2)issue('light restoration')
        if(cycle.delta<.5||cycle.base===cycle.alternate)issue('similar lighting')
        for(const p of cycle.problems)issue('daylight '+p)
      }
    }
    const press=async era=>{
      const loc=page.locator(choice(era))
      if(mobile)await loc.tap({timeout:45000})
      else {
        await loc.focus()
        if(!await loc.evaluate(b=>document.activeElement===b))issue('keyboard focus '+era)
        await page.keyboard.press('Enter')
      }
      await page.waitForFunction(selector=>document.querySelector(selector+'[aria-pressed=true]')?.offsetWidth,
        choice(era),{timeout:45000})
      await page.evaluate(settle)
    }
    await press('castle')
    result.past=await sample('castle')
    await shot('past')
    await press('ruin')
    result.return=await sample('ruin')
    if(result.past.key!==result.return.key)issue('lost stop on return')
    if(!lite){
      save()
      const {rows,issues,optional}=await page.evaluate(walk,{family,stops:site.stops})
      result.optional=optional
      for(const note of issues)issue(note)
      for(const row of rows){
        for(const era of ['ruin','castle']){
          const state=row[era]
          assert(/^[a-z0-9-]+$/.test(row.key))
          writeFileSync(join(folder,key+'-'+row.key+'-'+era+'.jpg'),Buffer.from(state.thumb,'base64'))
          delete state.thumb
          result.checks++
        }
        if(row.inside!==undefined)result.checks++
      }
      result.rows=rows
      for(const stop of site.stops.slice(1))if(!rows.some(r=>r.key===stop))issue('missing stop '+stop)
    }
    result.complete=true
  }catch(error){
    issue(error.message.split('\n')[0].slice(0,220))
    await page.screenshot({path:join(folder,key+'-failure.jpg'),timeout:4000}).catch(()=>{})
  }finally{
    await page.close().catch(()=>{})
    save()
    if(result.issues.length||!result.complete)failures.push(key)
    console.log(key,result.complete?'done':'INCOMPLETE',result.checks,'samples',result.rows.length,'pairs',
      Math.round(performance.now()-start)+'ms',result.issues.join(' | '))
  }
}
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--mute-audio']})
  for(const mode of (selected.length?selected:Object.keys(modes))){
    for(const site of plan)await capture(site,mode)
    await context?.close()
    context=null
  }
}finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
if(failures.length){
  console.error('Inspect flagged cases:',failures.join(', '))
  process.exitCode=1
}
