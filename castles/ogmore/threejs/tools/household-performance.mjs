import {chromium} from 'playwright-core'
import fs from 'node:fs'
const id=process.argv[2]||'pages'
if(!/^[a-z0-9_-]+$/i.test(id))throw Error('Specify a directory under _build')
const output='work/'+id+'-'+Date.now()+'.jsonl'
console.log(output)
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try {
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('pageerror',e=>console.log(e.message))
page.setDefaultTimeout(120000)
for(let j=0;j<3;j++){
await page.goto('http://127.0.0.1:8188/'+id+'/castles/ogmore/threejs/Ogmore.html'+(j===2?'?stats=1':''))
await page.waitForFunction(()=>document.body.dataset.ready)
let info=await page.evaluate(async()=>{
await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
let entries=[...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')]
return {frame:Math.round(performance.now()),transfer:entries.reduce((a,b)=>a+b.transferSize,0),bytes:entries.reduce((a,b)=>a+b.encodedBodySize,0),gpu:phase1.startup.gpu,lighting:lab.current(),textures:phase1.startup.allocatedTextures,sourceMiB:phase1.startup.sourceMaps.reduce((s,[w,h])=>s+w*h*16/3,0)/1048576,atlas:[GATE_LIGHT.w,GATE_LIGHT.h],guard:document.body.dataset.guard,stats:performanceStats()}
})
console.log(browser.version(),info)
fs.appendFileSync(output,JSON.stringify(info)+'\n')
if(j!==1)continue
await page.locator('#later').click()
await page.waitForFunction(()=>document.body.dataset.era==='castle')
await page.waitForTimeout(3200)
for(let i=0;i<5;i++){
const result=await page.evaluate(()=>new Promise(resolve=>{
const a=[],calls=[]
let start,last
function step(t){
if(last){a.push(t-last);calls.push(performanceStats().draws)}
start??=t;last=t
if(t-start<20000)return requestAnimationFrame(step)
a.sort((a,b)=>a-b);calls.sort((a,b)=>a-b)
resolve({frames:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.ceil(a.length*.95)-1],minCalls:calls[0],maxCalls:calls.at(-1),guard:document.body.dataset.guard,stats:performanceStats()})
}
requestAnimationFrame(step)
}))
console.log(result)
fs.appendFileSync(output,JSON.stringify(result)+'\n')
}
}
} finally{await browser.close()}
