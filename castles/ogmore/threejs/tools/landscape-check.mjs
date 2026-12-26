// Exercise the source geometry on its own, without a bake or a GPU.
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const land=(await readFile('assets/land.bin')).toString('base64')
const source=await build({stdin:{contents:`
 import {scene,tex,flush,V,axis,plan} from './src/model.js'
 import {landscape,surfaceHeight} from './src/land.js'
 import {ShaderLib,Texture} from 'three'
 for(const key of ['leafy_grass','stony_dirt_path','medieval_wood','rock_pitted_mossy']){
  tex[key+'-Diffuse']=new Texture()
  tex[key+'-nor_gl']=new Texture()
 }
 landscape(V(0,0,1));flush()
 const counts=scene.userData.habitat
 const meadow=scene.getObjectByName('Meadow and rushes').geometry
 const {position:p,leverage}=meadow.attributes
 let floating=0,movingRoots=0
 for(let j=0;j<meadow.index.count;j+=9){
  const a=meadow.index.getX(j),b=meadow.index.getX(j+1)
  if(leverage.getX(a)||leverage.getX(b))movingRoots++
  const x=(p.getX(a)+p.getX(b))/2,y=-(p.getZ(a)+p.getZ(b))/2
  if(p.getY(a)>surfaceHeight(x,y)+.001)floating++
 }
 // Verify the new rubble actually beds into the slope. Each seven-sided
 // pebble has a centre and a pair of vertices per side, lower one last.
 const verge=scene.userData.verges
 const shingle=scene.getObjectByName('Waterworn shingle').geometry.attributes.position
 const [deck]=axis(plan.bridge)
 let exposed=0,obstructions=0
 for(let i=shingle.count-verge.stones*15;i<shingle.count;i+=15){
  const x=shingle.getX(i)-deck.x,y=-shingle.getZ(i)-deck.y
  if(Math.abs(x*deck.c+y*deck.s)<8.9&&Math.abs(y*deck.c-x*deck.s)<2.34)obstructions++
  for(let k=i+2;k<i+15;k+=2){
   if(shingle.getY(k)>=surfaceHeight(shingle.getX(k),-shingle.getZ(k)))exposed++
  }
 }
 const groups={'Meadow and rushes':9,'Grass seed heads':3,'Waterworn shingle':63,
  'Branch sprays':18,'Branching trees':6,'Outer leaves':6}
 for(const [name,stride] of Object.entries(groups)){
  const mesh=scene.getObjectByName(name),g=mesh.geometry
  if(g.index.count%stride||g.index.array.some(i=>i>=g.attributes.position.count))throw Error(name+' indices')
  for(const attr of Object.values(g.attributes)){
   if(attr.count!==g.attributes.position.count||!attr.array.every(Number.isFinite))throw Error(name+' attributes')
  }
  if(name==='Meadow and rushes'||name==='Branch sprays'){
   const s={...ShaderLib.lambert,uniforms:{}}
   mesh.material.onBeforeCompile(s)
   if(!s.fragmentShader.includes('float through=')||!s.fragmentShader.includes('centroid varying')||
      !s.vertexShader.includes('moving(position)'))throw Error(name+' shader patches')
  }
 }
 window.report={counts,verge,floating,movingRoots,exposed,obstructions,units:meadow.index.count/9}
`,resolveDir:process.cwd()},bundle:true,write:false,define:{'ASSETS.land':JSON.stringify(land)}})
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage()
 const result=await page.evaluate(code=>{new Function(code)();return window.report},source.outputFiles[0].text)
 const {counts,floating,movingRoots,units}=result
 assert.deepEqual(result.verge,{tufts:2892,stones:558})
 assert.deepEqual(counts,{shrubs:193,trees:84,grass:18038+result.verge.tufts,rushes:3214,shingle:3697+result.verge.stones})
 assert.equal(result.obstructions,0)
 assert.equal(result.exposed,0)
 assert.equal(units,counts.grass*7+counts.rushes*14)
 assert.equal(movingRoots,0)
 assert.equal(floating,0)
 console.log(result)
}finally{await browser.close()}
