// Rebuild the two local steel reflection probes from a fresh offline build.
// Run after npm run build. Capture empty, linear-lit geometry at eye level.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const capture=`
 window.captureWard=(mode,x,y,z)=>{
  lightAt(mode)
  for(const o of scene.children)if(o.name==='Household')o.visible=false
  const cube=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  const probe=new T.CubeCamera(.1,300,cube)
  probe.position.set(x,y,z)
  probe.update(renderer,scene)
  const map=new T.WebGLRenderTarget(192,96)
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{sky:{value:cube.texture}},
   vertexShader:'varying vec2 p; void main(){ p=uv; gl_Position=vec4(position,1.); }',
   fragmentShader:'varying vec2 p; uniform samplerCube sky; void main(){ float a=(p.x-.5)*6.2831853,h=(p.y-.5)*3.14159265; vec3 ray=vec3(cos(a)*cos(h),sin(h),sin(a)*cos(h)); vec3 c=textureLod(sky,ray,1.75).rgb; gl_FragColor=vec4(pow(max(vec3(.0),c*.5),vec3(1./2.2)),1.); }'
  }))
  const bytes=new Uint8Array(192*96*4)
  renderer.setRenderTarget(map)
  renderer.render(plane,new T.OrthographicCamera(-1,1,1,-1,0,1))
  renderer.readRenderTargetPixels(map,0,0,192,96,bytes)
  renderer.setRenderTarget(null)
  plane.material.dispose(); plane.geometry.dispose()
  map.dispose(); cube.dispose()
  return Array.from(bytes)
 }
`
const app=await readFile('src/app.js','utf8')
const result=await build({stdin:{contents:app.replace('const pass=finish',capture+'\n const pass=finish'),resolveDir:'src'},write:false,bundle:true,minify:true})
const html=await readFile('Ogmore.html','utf8')
const file='work/armour-probe.html'
const start=html.indexOf('/*! ',html.indexOf('window.RESIDENTS='))
assert.ok(start>0)
await writeFile(file,html.slice(0,start)+result.outputFiles[0].text.replaceAll('</script','<\\/script')+html.slice(html.lastIndexOf('</script>')))
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:400,height:300},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
 await page.goto(pathToFileURL(file).href+'?residents=lite#partner')
 await page.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:70000})
 const strips=[]
 for(const pos of [[7.49,10.17,-2.68],[6.75,15.2,13.35]]){
  for(let light=0;light<4;light++){
   const bytes=Buffer.from(await page.evaluate(args=>captureWard(...args),[light,...pos]))
   const image=sharp(bytes,{raw:{width:192,height:96,channels:4}}).removeAlpha().flip()
   assert.ok((await image.stats()).channels[1].stdev>16)
   strips.push({input:await image.png().toBuffer(),top:96*strips.length,left:0})
  }
 }
 assert.deepEqual(errors,[])
 await sharp({create:{width:192,height:768,channels:3,background:'black'}}).composite(strips)
  .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('assets/ward-steel.jpg')
 console.log('Baked eight armour panoramas')
}finally{
 await browser.close()
 await unlink(file)
}
