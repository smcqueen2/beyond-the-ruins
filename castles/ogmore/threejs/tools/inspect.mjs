import {pickView} from './browser.mjs'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const fast=process.argv.includes('--fast'),label=fast?'fast':'default'
fs.mkdirSync('work',{recursive:true})
const b=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11',...(fast?['--force_high_performance_gpu']:[])]})
const errors=[]
try{
 const page=await b.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'})
 page.on('pageerror',e=>{errors.push(e.message.slice(0,180));console.log(errors.at(-1))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,215));console.log(errors.at(-1))}})
 await page.route(/^https?:/,r=>{errors.push('network');return r.abort()})
 await page.goto(pathToFileURL('Ogmore.html').href+'?stats=1#breeze')
 await page.waitForSelector('body[data-ready]',{timeout:150000})
 const $=q=>page.locator(q)
 const report={}
 const gpu=await page.evaluate(()=>phase1.startup.gpu)
 assert.ok(!/SwiftShader|Basic Render|llvmpipe/.test(gpu))
 console.log(gpu)
 async function grab(k){
  const a=await page.evaluate(()=>{
   phase1.sync()
   return {...window.performanceStats(),pixels:document.querySelector('canvas').toDataURL()}
  })
  await sharp(Buffer.from(a.pixels.split(',')[1],'base64')).resize(820).jpeg({quality:94}).toFile('work/'+label+'-'+k+'.jpg')
  delete a.pixels;report[k]=a
  console.log(k,a.mode,a.width,a.cached,a.waterVisible)
 }
 await $('#motion').click()
 await page.waitForTimeout(3900)
 await grab('river')
 await page.screenshot({path:'work/'+label+'-hud.jpg',quality:88})
 await page.keyboard.press('p')
 assert.ok(await $('#stats').isHidden())
 await $('#motion').click()
 await page.waitForTimeout(750)
 await grab('pause')
 await $('#motion').click()
 await $('#fly').click()
 await page.keyboard.down('d')
 await page.waitForFunction(()=>performanceStats().mode==='Travel')
 await page.waitForTimeout(1300)
 await grab('flight')
 await page.keyboard.up('d')
 await page.waitForFunction(()=>performanceStats().mode==='Motion'&&performanceStats().cached)
 await grab('settled')
 assert.ok(report.flight.mirrorWidth>=320&&report.flight.mirrorWidth<=960)
 const single=/Intel.*HD Graphics [45]\d{3}/i.test(gpu)
 assert.equal(report.flight.temporal,single)
 assert.equal(await $('#temporal').isChecked(),single)
 if(single)assert.ok(report.flight.historyFrames>1)
 assert.equal(report.settled.historyFrames,0)
 assert.equal(report.settled.mirrorWidth,1280)
 assert.equal(report.settled.cached,true)
 for(const [index,name] of [[3,'ward'],[16,'turret'],[45,'bank'],[2,'bridge']]){
  await pickView(page,index)
  await page.waitForTimeout(1700)
  await grab(name)
  if(name==='ward'){
   assert.equal(report.ward.waterVisible,false)
   await page.waitForTimeout(650)
   assert.equal(await page.evaluate(()=>performanceStats().mirrorUpdates),report.ward.mirrorUpdates)
  }
 }
 await $('#layers>summary').click()
 if(!await page.isVisible('#light'))await page.click('.advanced summary')
 await $('#light').click()
 await page.waitForTimeout(900)
 await grab('morning')
 await $('#auto').uncheck()
 await page.waitForTimeout(800)
 await grab('original')
 assert.equal(report.original.live,false)
 await $('#auto').check()
 if(!await page.isVisible('#light'))await page.click('.advanced summary')
 await $('#native').check()
 await page.waitForTimeout(800)
 await grab('native')
 assert.equal(report.native.live,false)
 assert.ok(report.native.width>1440)
 await $('#restore').click()
 await $('#layers>summary').click()
 await page.waitForTimeout(1500)
 await grab('restored')
 assert.equal(report.restored.live,true)
 assert.equal(await $('#temporal').isChecked(),single)
 assert.equal(report.pause.live,false)
 assert.equal(report.river.cached,true)
 assert.equal(report.river.waterVisible,true)
 assert.equal(await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError()),0)
 assert.deepEqual(errors,[])
 fs.writeFileSync('reports/quality-'+label+'.json',JSON.stringify(report,null,2))
}finally{await b.close()}
