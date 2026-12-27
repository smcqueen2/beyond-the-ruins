// Each invocation launches a fresh Edge profile. Time from a real link
// activation, including the interval before navigation commits.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const [base='https://smcqueen2.github.io/beyond-the-ruins/', speed='0', castle='ogmore'] = process.argv.slice(2)
const browser = await chromium.launch({channel:'msedge',args:['--enable-gpu']})
try {
  const page = await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  await page.addInitScript(()=>{
    const times=window.startupTimes={stages:[],longTasks:[]}
    const now=()=>Math.round(performance.now())
    new PerformanceObserver(list=>{
      for(const task of list.getEntries()) if(task.duration>100)times.longTasks.push([Math.round(task.startTime),Math.round(task.duration)])
    }).observe({type:'longtask',buffered:true})
    new MutationObserver(()=>{
      const phase=document.querySelector('#phase')||document.querySelector('#loading, #status')
      const label=phase?.innerText?.trim()
      if(label && times.stages.at(-1)?.[1]!==label)times.stages.push([now(),label.slice(0,80)])
      if(!times.ready && (document.body?.dataset.ready||phase?.hidden)){
        times.ready=now()
        requestAnimationFrame(()=>requestAnimationFrame(()=>times.frame=now()))
      }
    }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ready','hidden']})
  })
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await page.goto(new URL('ruin.html?castle='+castle,base).href)
  if(+speed)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:+speed*125000,uploadThroughput:1250000})
  const button=page.locator('#ruin-viewer:visible, #ruin-preview:visible')
  await button.evaluate(a=>a.addEventListener('click',()=>sessionStorage.profileClick=performance.timeOrigin+performance.now(),{capture:true}))
  await button.click({noWaitAfter:true})
  // Cloudflare Pages redirects the viewer to its extensionless URL.
  await page.waitForURL(url=>/\/threejs\/[^/]+$/.test(url.pathname),{waitUntil:'commit'})
  await page.waitForFunction(()=>window.startupTimes?.frame)
  const stats=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0]
    const shift=performance.timeOrigin-Number(sessionStorage.profileClick)
    const ms=t=>Math.round(t+shift)
    return {clickToNavigation:ms(0),firstByte:ms(nav.responseStart),documentEnd:ms(nav.responseEnd),
      firstPaint:ms(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      documentBytes:nav.encodedBodySize,decoded:nav.decodedBodySize,
      stages:startupTimes.stages.map(([t,label])=>[ms(t),label]),
      ready:ms(startupTimes.ready),frame:ms(startupTimes.frame),
      longTasks:startupTimes.longTasks,resourceBytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.encodedBodySize,0),
      marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('ogmore-')).map(m=>[m.name,ms(m.startTime)]),lighting:window.lab?.current()}
  })
  console.log(JSON.stringify({base,castle,mbps:+speed,...stats}))
  assert.deepEqual(errors,[])
  if(castle==='ogmore')assert.equal(stats.lighting,1)
} finally { await browser.close() }
