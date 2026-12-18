import {pickView} from './browser.mjs'
// Compare the travel renderer on a held orbit at the same lens and pose.
// Isolate stone geometry above the river so wind and reflections don't dominate.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const gpu=process.argv[2]||'intel',results={}
const b=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11',...(gpu==='nv'?['--force_high_performance_gpu']:[])]})
try{
 const p=await b.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,175)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
 await p.goto(pathToFileURL('Ogmore.html').href+'#breeze')
 await p.waitForSelector('body[data-ready]',{timeout:100000})
 results.gpu=await p.evaluate(()=>phase1.startup.gpu)
 const snap=async()=>Buffer.from(await p.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]),'base64')
 const ref=await snap()
 await p.click('#motion')
 await p.mouse.move(600,480)
 await p.mouse.down()
 await p.waitForFunction(()=>performanceStats().mode==='Travel')
 await p.waitForTimeout(6800)
 const {width,height}=await p.evaluate(()=>performanceStats())
 const crop={left:Math.round(width*.272),top:Math.round(height*.19),width:Math.round(width*.112),height:Math.round(height*.26)}
 results.size=[width,height];results.crop=crop
 const decode=img=>sharp(img).resize(width,height,{fit:'fill'}).extract(crop).removeAlpha().raw().toBuffer()
 const truth=await decode(ref)
 const rmse=buf=>Math.sqrt(buf.reduce((sum,v,i)=>sum+(truth[i]-v)**2,0)/buf.length)
 for(const enabled of [false,true]){
  await p.evaluate(on=>document.querySelector('#temporal').checked=on,enabled)
  await p.waitForTimeout(1800)
  const s=await p.evaluate(()=>performanceStats())
  assert.equal(s.temporal,enabled)
  assert.equal(width,s.width)
  const shot=await snap()
  const name=enabled?'temporal':'normal'
  await sharp(shot).resize(820).jpeg({quality:96}).toFile('work/edges-'+gpu+'-'+name+'.jpg')
  results[name]={rmse:rmse(await decode(shot)),history:s.historyFrames}
 }
 await p.mouse.up()
 await p.waitForFunction(()=>performanceStats().mode==='Motion')
 assert.equal(await p.evaluate(()=>performanceStats().historyFrames),0)
 await pickView(p,'3')
 await p.waitForFunction(()=>performanceStats().waterVisible===false)
 await pickView(p,'36')
 await p.waitForFunction(()=>performanceStats().waterVisible===true&&performanceStats().cached)
 assert.deepEqual(errors,[])
 console.log(results)
 fs.writeFileSync('reports/edges-'+gpu+'.json',JSON.stringify(results,null,2))
}finally{await b.close()}
