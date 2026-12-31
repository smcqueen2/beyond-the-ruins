// Run after npm run build. Check the linked terrain program even on GPUs
// that support more than WebGL 2's minimum of 16 fragment texture units.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {serve} from '../community/server.mjs'

const root=join(import.meta.dirname,'../..')
const require=createRequire(join(root,'castles/ogmore/threejs/package.json'))
const {chromium}=require('playwright-core')
const server=await serve(join(root,'_build/pages'),0)
let browser
try{
  browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',m=>{
    if(m.type()==='error'||/texture units|INVALID_OPERATION|shader error/i.test(m.text()))errors.push(m.text())
  })
  await page.addInitScript(()=>{
    // Preserve this test's first frame so a blank canvas cannot pass just
    // because a program linked. Read the canvas itself, without HTML overlays.
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,options){
      return get.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options)
    }
    const GL=WebGL2RenderingContext,seen=new WeakSet(),use=GL.prototype.useProgram
    const types=new Set(Object.keys(GL).filter(k=>/SAMPLER_(2D|3D|CUBE)/.test(k)).map(k=>GL[k]))
    window.terrain=[]
    GL.prototype.useProgram=function(program){
      use.call(this,program)
      if(!program||seen.has(program))return
      seen.add(program)
      const uniforms=Array.from({length:this.getProgramParameter(program,this.ACTIVE_UNIFORMS)},
        (_,i)=>this.getActiveUniform(program,i))
      if(!uniforms.some(u=>u.name==='sward'))return
      // Counting both stages gives a conservative upper bound for the
      // fragment stage. A texture array is one sampler, a sampler array is N.
      window.terrain.push(uniforms.filter(u=>types.has(u.type)).map(u=>[u.name,u.size]))
    }
  })
  await page.goto('http://127.0.0.1:'+server.address().port+'/castles/harlech/threejs/Explore.html',
    {waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>document.body.dataset.ready||document.querySelector('#loading[data-error]'),
    null,{timeout:90000})
  const result=await page.evaluate(()=>{
    const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2')
    const ctx=new OffscreenCanvas(32,18).getContext('2d')
    ctx.drawImage(canvas,0,0,32,18)
    const green=ctx.getImageData(0,0,32,18).data.filter((_,i)=>i%4===1)
    return {terrain:window.terrain,bake:document.body.dataset.bake,ready:document.body.dataset.ready,
      contrast:Math.max(...green)-Math.min(...green),limit:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),error:gl.getError()}
  })
  assert.deepEqual(errors,[])
  assert.equal(result.ready,'yes')
  assert.equal(result.bake,'cycles')
  assert.equal(result.error,0)
  assert.ok(result.contrast>20,'Blank or flat WebGL canvas')
  assert.ok(result.terrain.some(row=>row.some(([name])=>name.startsWith('directionalShadowMap'))),
    'Missing full terrain program with directional shadows')
  const count=Math.max(...result.terrain.map(row=>row.reduce((sum,[,size])=>sum+size,0)))
  assert.ok(count<=16,JSON.stringify(result.terrain))
  console.log('Harlech terrain:',count,'active samplers on a',result.limit,'unit GPU, full lighting and nonblank WebGL frame')
}finally{
  await browser?.close()
  server.close()
}
