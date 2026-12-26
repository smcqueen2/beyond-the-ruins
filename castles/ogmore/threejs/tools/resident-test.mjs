// Staged, independently streamed models. Hold the first, fail the second and
// let the third load. Verify a swap while paused does not advance the clock.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const root=process.argv[2]||'http://127.0.0.1:8188/pages/'
const digest=process.argv[3]
const viewer=root+'castles/ogmore/threejs/Ogmore.html?'+(digest?'release='+encodeURIComponent(digest)+'&':'')
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
 page.setDefaultTimeout(60000)
 const requests=[],problems=[]
 page.on('pageerror',error=>problems.push(error.message))
 page.on('console',m=>{if(m.text().includes('Shader Error'))problems.push(m.text())})
 let release
 const delay=new Promise(resolve=>{release=resolve})
 await page.route('**/*.glb',async route=>{
  const match=/scene\/(watchman|walker|carrier|shepherd)-[a-f0-9]{16}\.glb$/.exec(route.request().url())
  if(!match){problems.push('Unexpected URL');return route.abort()}
  requests.push(match[1])
  if(match[1]==='walker')await delay
  if(match[1]==='carrier')return route.abort()
  await route.continue()
 })
 const wait=(id,value)=>page.waitForFunction(([key,v])=>document.body.dataset[key]===v,[id,value])
 async function open(query){
  await page.goto(viewer+query)
  if(digest)assert.ok(await page.evaluate(key=>performance.getEntriesByType('resource')
   .some(r=>r.name.endsWith('/viewer-'+key+'.js')),digest),'Wrong resident release')
 }
 await open('residents=full')
 await wait('ready','yes')
 await wait('era','ruin')
 assert.deepEqual(requests,[])
 await page.click('#later')
 await wait('guard','full')
 const household=['guard','archer','sentry','bowman','lookout']
 assert.ok(requests.includes('watchman')&&requests.every(id=>['watchman','shepherd'].includes(id)))
 const cameras={
  walker:[[3.39,4.51,9.99],[2.62,2.2,9.63]],
  carrier:[[-.18,14.87,9.48],[-1.24,17.76,8.95]],
  shepherd:[[-23.64,-17.25,9.34],[-23.15,-19.8,9.03]]
 }
 const take=id=>page.evaluate(([name,c])=>{
  phase1.rig.cameras[2]=[name,...c,48]
  phase1.take(2,0,0,[1280,720])
 },[id,cameras[id]])
 const pending=page.waitForRequest('**/walker-*.glb')
 await take('walker')
 await pending
 await take('carrier')
 await wait('carrier','failed')
 await take('shepherd')
 await wait('shepherd','full')
 release()
 await page.waitForTimeout(800)
 await wait('walker','lite')
 await take('walker')
 await wait('walker','full')
 const snap=()=>page.evaluate(()=>document.querySelector('canvas').toDataURL('image/webp'))
 const first=await snap()
 await page.waitForTimeout(300)
 assert.ok(first===await snap(),'Paused resident moved')
 await take('carrier')
 await wait('carrier','failed')
 await take('walker')
 await wait('walker','full')
 await page.evaluate(()=>phase1.exit())
 await page.click('#earlier')
 await wait('era','ruin')
 for(const id of ['walker','shepherd',...household])await wait(id,'lite')
 assert.deepEqual(requests.sort(),['carrier','shepherd','walker','watchman'])
 assert.deepEqual(problems,[])
 await page.unroute('**/*.glb')
 let soldierFiles=0
 page.on('request',request=>{if(/\/watchman-[a-f0-9]+\.glb$/.test(request.url()))soldierFiles++})
 for(const [i,id] of ['walker','carrier','shepherd','guard','lookout','archer','bowman','sentry','flock','drill','partner','exchange','lesson','helm'].entries()){
  const hash=id==='guard'?'watchman':id
  soldierFiles=0
  // Default policy should resolve the selected actor on a paused modest GPU.
  await open('shot='+i+'#'+hash)
  await wait('ready','yes')
  await wait('view',String(63+i))
  if(['drill','partner','exchange','lesson','helm'].includes(id)){
   await wait('drill','full')
   await wait('partner','full')
  }else await wait(id,'full')
  await page.screenshot({path:'work/people-'+id+'.jpg'})
 }
 // Visit each patrol in a single session. All seven share the first request.
 for(const id of household){
  const camera={guard:66,lookout:67,archer:68,bowman:69,sentry:70}[id]
  await page.locator('#viewpoint').evaluate((el,i)=>{
   el.value=String(i)
   el.dispatchEvent(new Event('change',{bubbles:true}))
  },camera)
  await wait('view',String(camera))
  await wait(id,'full')
 }
 assert.equal(soldierFiles,1)
 await wait('flock','lite')
 soldierFiles=0
 await open('residents=lite#drill')
 await wait('ready','yes')
 await wait('drill','lite')
 assert.equal(soldierFiles,0)
 assert.deepEqual(problems,[])
 console.log('Fourteen viewpoints, shared garrison, flock, delayed and failed requests, distance, pause and replay passed')
}finally{await browser.close()}
