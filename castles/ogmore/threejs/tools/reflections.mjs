// Observe the matrix supplied to Three.js Water in the delivered viewer.
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
await launch(async({page,open,take})=>{
 await page.addInitScript(()=>{
  const gl=WebGL2RenderingContext.prototype
  const names=new WeakMap(),get=gl.getUniformLocation,set=gl.uniformMatrix4fv
  gl.getUniformLocation=function(program,name){
   const loc=get.call(this,program,name)
   if(loc)names.set(loc,name)
   return loc
  }
  gl.uniformMatrix4fv=function(...args){
   if(names.get(args[0])==='textureMatrix')window.waterProjection=Array.from(args[2])
   return set.apply(this,args)
  }
 })
 await open()
 const matrix=async(frame)=>{
  await take(43,0,frame,[960,540])
  const p=await page.evaluate(()=>window.waterProjection)
  assert.ok(p?.length===16 && p.every(Number.isFinite))
  return p
 }
 const results=[]
 for(const [a,b] of [[0,143],[144,239],[240,359]]){
  const initial=await matrix(a),last=await matrix(b),back=await matrix(a)
  assert.deepEqual(initial,back)
  const delta=Math.max(...initial.map((v,i)=>Math.abs(v-last[i])))
  assert.ok(delta>0.001)
  results.push({a,b,delta,repeat:true})
 }
 console.log(results)
 await fs.writeFile('reports/reflections.json',JSON.stringify(results,null,2))
},{intelOnly:process.argv.includes('--intel')})
