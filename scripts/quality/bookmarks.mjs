// Opening a fragment in a fresh tab can expand a closed <details> around
// an element of the same name. Choosing a tour stop with the picker may not.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {serve} from '../community/server.mjs'
import {root} from '../community/content.mjs'
import {inventory} from './inventory.mjs'

const {chromium}=createRequire(join(root,'castles/ogmore/threejs/package.json'))('playwright-core')
const folder=join(root,'_build/quality'),pages=join(root,'_build/pages')
mkdirSync(folder,{recursive:true})
const sites=await inventory(), results=[]
const server=await serve(pages,0),baseURL='http://127.0.0.1:'+server.address().port
let browser
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--mute-audio']})
  const parser=await browser.newPage()
  await parser.route('**/*',r=>r.abort())
  for(const {id,path,family,stops} of sites){
    // The ward interface is inserted at runtime from the shared template.
    const source=family==='ward'?join(root,'scripts/wards/view.html'):join(pages,path.split(/[?#]/)[0])
    const collisions=await parser.evaluate(({html,stops})=>{
      const doc=new DOMParser().parseFromString(html,'text/html')
      return stops.filter(key=>doc.getElementById(key)).map(key=>({
        key,drawer:!!doc.getElementById(key).closest('details:not([open])')
      }))
    },{html:readFileSync(source,'utf8'),stops})
    const cases=[]
    results.push({id,collisions,cases})
    for(const {key,drawer} of collisions){
      if(!drawer)continue
      for(const phone of [true,false]){
        const mode=phone?'phone':'desktop'
        const page=await browser.newPage({baseURL,viewport:phone?{width:412,height:763}:{width:1280,height:800},
          deviceScaleFactor:phone?1.5:1,isMobile:phone,hasTouch:phone,serviceWorkers:'block',reducedMotion:'reduce'})
        const row={key,mode}
        cases.push(row)
        try{
          await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort())
          await page.goto('/'+path.split('#')[0]+'#'+key,{waitUntil:'domcontentloaded'})
          await page.waitForFunction(()=>document.querySelector('#tour-era [aria-pressed=true]')?.offsetWidth&&
            !document.querySelector('#loading')?.offsetWidth&&(!document.body.hasAttribute('data-tour')||document.body.classList.contains('active')),
            null,{timeout:90000})
          await page.evaluate(()=>document.fonts.ready.then(()=>true))
          Object.assign(row,await page.evaluate(key=>{
            const details=document.getElementById(key)?.closest('details')
            const isOpen=!!details?.open
            const selected=document.querySelector('#stops')?.value??location.hash.slice(1)
            return {selected,isOpen,control:details?.querySelector('summary')?.title,
              error:selected!==key?'Wrong stop':isOpen?'Unexpected open panel':null}
          },key))
          if(row.error)await page.screenshot({path:join(folder,[id,mode,key,'bookmark.png'].join('-'))})
        }catch(e){row.error=e.message.split('\n')[0]}
        finally{await page.close()}
        console.log(id,key,mode,row.error||'OK',row.control||'')
      }
    }
  }
}finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
writeFileSync(join(folder,'bookmarks.json'),JSON.stringify(results,null,2)+'\n')
const flags=results.flatMap(s=>s.cases.filter(c=>c.error))
console.log(results.length,'tours,',results.flatMap(s=>s.collisions).length,'matching ids,',flags.length,'flagged cases')
if(flags.length)process.exitCode=1
