// Run after npm run build. Optional site IDs restrict a pass to those tours.
// --phone --lite --capture --offline --stop=chapter-key
// --smoke uses a small drawing buffer and checks one restored view.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {legacy,records,root} from './community/content.mjs'
import {serve} from './community/server.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const args=process.argv.slice(2), phone=args.includes('--phone'), lite=args.includes('--lite')
const offline=args.includes('--offline'), capture=args.includes('--capture')
const smoke=args.includes('--smoke')
const stop=args.find(x=>x.startsWith('--stop='))?.slice(7)
const pages=process.env.REVIEW_PAGES||join(root,'_build/pages')
const dir=join(root,'_build/glazing',process.env.REVIEW_LABEL||'after',phone?'phone':'desktop',lite?'lite':'normal')
const specific={coity:'tour-chapel',newcastle:'tour-foundations',ogmore:'tour-hall',
  dryslwyn:'three-lights',llawhaden:'lights',newport:'hall',candleston:'court',harlech:'ward',
  montgomery:'chapel','carreg-cennen':'hall',raglan:'approach',chepstow:'marshal',
  cilgerran:'drums',denbigh:'hall',dinefwr:'north',dolforwyn:'range',dolwyddelan:'gable',
  flint:'chapel',grosmont:'hall',kidwelly:'chapel',laugharne:'hall',rhuddlan:'ranges',
  'white-castle':'chapel',abergavenny:'chamber',aberystwyth:'gathering',beaumaris:'chapel',
  caernarfon:'hall',caerphilly:'hall',carew:'chapel-light',conwy:'chapel','dinas-bran':'lights',
  holt:'lion',llansteffan:'chambers','newcastle-emlyn':'glass',oystermouth:'tracery',
  pembroke:'paired-halls',weobley:'chapel'}
const tours=new Map(legacy.map(({id,destination})=>[id,destination]))
const chapters=new Map()
for(const item of records()){
  if(!item.entry.preview||!item.chapters.length)continue
  tours.set(item.entry.id,item.entry.preview)
  chapters.set(item.entry.id,item.chapters)
}
const ids=args.filter(x=>!x.startsWith('--'))
if(!ids.length)ids.push(...tours.keys())
assert(!offline||ids.every(id=>['coity','ogmore','newcastle'].includes(id)))
if(capture)mkdirSync(dir,{recursive:true})
const server=offline?null:await serve(pages,0)
const base=offline?pathToFileURL(root).href:'http://127.0.0.1:'+server.address().port
let browser
const failures=[]
try {
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',
    args:['--mute-audio','--enable-unsafe-swiftshader']})
  const context=await browser.newContext({viewport:smoke?{width:360,height:640}:phone?{width:570,height:1280}:{width:1280,height:800},
    isMobile:phone,hasTouch:phone,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort())
  for(const id of ids){
    assert(tours.has(id),id)
    const url=new URL(tours.get(id),base)
    const key=stop||specific[id]||chapters.get(id)?.[2]?.key||
      JSON.parse(readFileSync(join(pages,'assets/ward-runtime',id+'.json'))).views[2][0]
    url.hash=key
    if(lite)url.searchParams.set('lite','1')
    const page=await context.newPage(), errors=[]
    page.on('pageerror',e=>errors.push(e.message.slice(0,500)))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
    page.setDefaultTimeout(120000)
    try {
      await page.goto(url.href,{waitUntil:'domcontentloaded'})
      const era=k=>page.locator('#tour-era [data-era='+k+']')
      await era('castle').waitFor()
      await page.waitForSelector('#loading',{state:'hidden'})
      const paint=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const switchTo=async k=>{
        const b=era(k)
        if(await b.getAttribute('aria-pressed')!=='true'){
          if(phone)await b.tap()
          else await b.press('Enter')
        }
        await paint()
        assert.equal(await b.getAttribute('aria-pressed'),'true')
        assert.equal(new URL(page.url()).hash,url.hash)
      }
      const snap=async label=>{
        if(capture)await page.screenshot({path:join(dir,id+'-'+key+'-'+label+'.png')})
      }
      await switchTo('castle')
      if(id==='coity'){
        assert.equal(await page.locator('#gate-light-state').getAttribute('data-mode'),lite?'live':'baked')
        assert.equal(await page.locator('#view').inputValue(),key.slice(5))
      }
      await snap('castle')
      if(!smoke){
        await switchTo('ruin')
        await snap('ruin')
        await switchTo('castle')
      }
      if(capture&&id==='coity'&&process.env.REVIEW_LABEL!=='before'){
        await snap('repeat')
        for(const light of ['diffuse','raking']){
          await page.locator('#light').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))},light)
          await paint()
          await snap(light)
        }
        await page.locator('#highlight').evaluate(el=>el.click())
        await paint()
        await snap('inferred')
      }
      assert(await page.evaluate(()=>[...document.querySelectorAll('canvas')].some(c=>{
        if(c.clientWidth<=250||c.height<=100)return false
        const gl=c.getContext('webgl2')
        return gl&&!gl.isContextLost()&&gl.getError()===gl.NO_ERROR
      })))
      assert.deepEqual(errors,[])
      console.log('PASS',id,url.hash,smoke?'smoke':phone?'phone':'desktop',lite?'lite':'normal')
    }catch(e){
      failures.push(id)
      console.error('FAIL',id,e.message.slice(0,600),errors.slice(0,2))
    }finally{await page.close()}
  }
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
}
assert.deepEqual(failures,[])
