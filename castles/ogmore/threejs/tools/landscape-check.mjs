// Exercise the source geometry on its own, without a bake or a GPU.
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const land=(await readFile('assets/land.bin')).toString('base64')
const source=await build({stdin:{contents:`
 import {scene,tex,flush,V,axis,span,plan} from './src/model.js'
 import {landscape,surfaceHeight} from './src/land.js'
 import {footprints} from './src/footprints.js'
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
 // The added exterior verge is the tail of the existing grass batch.
 // Inspect every blade, including its leaning tip, against both steps
 // and the gap in the stockade. Check patches by the house and fence.
 const [house,width,depth]=axis(plan.precursor)
 const [gate]=span(plan.outer[5],plan.outer[6])
 const added=(verge.tufts-2892)*7*9
 let houseRoots=0,fenceRoots=0
 for(let j=meadow.index.count-added;j<meadow.index.count;j++){
  const k=meadow.index.getX(j),x=p.getX(k),y=-p.getZ(k)
  const u=Math.abs((x-house.x)*house.c+(y-house.y)*house.s)
  const v=Math.abs((y-house.y)*house.c-(x-house.x)*house.s)
  if((u<width/2&&v<depth/2)||(u<1.13&&v<depth/2+1.1))throw Error('Grass through house or steps')
  if(Math.hypot(x-gate.x,y-gate.y)<2.34)throw Error('Grass across gate')
  if(j%9===0){
   if(u<width/2+2&&v<depth/2+2)houseRoots++
   else fenceRoots++
  }
 }
 if(!houseRoots||!fenceRoots)throw Error('Missing exterior grass')
 // Sample the actual projected contact channels at each step. The house
 // visibility must be independent of the south range, even after stamping.
 const roof={userData:{option:'house'},material:{surfaceId:2},visible:true}
 const rooms={userData:{option:'rangeWalls'},visible:false}
 const traces=footprints({children:[roof,rooms]},tex.contact)
 if(!traces.housePresent.value||traces.roomsPresent.value)throw Error('House layer absent')
 roof.visible=false;rooms.visible=true
 if(traces.housePresent.value||!traces.roomsPresent.value)throw Error('House and rooms linked')
 const ctx=tex.contact.image.getContext('2d')
 function trace({x,y}){return ctx.getImageData(512+x*7,512-y*7,1,1).data}
 for(const sign of [-1,1]){
  const wall=trace(house.sub(2,sign*depth/2))
  const step=trace(house.sub(0,sign*(depth/2+1.2)))
  if(wall[1]>190||wall[2]!==255||step[2]>90)throw Error('Misplaced exterior contact')
 }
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
   if(name==='Branch sprays'){
    // The same crown should be lit on both sides, with wind and cutout
    // shadows following the original cards.
    if(s.fragmentShader.includes('normal *= faceDirection;')||
       s.fragmentShader.includes('#include <normal_fragment_begin>'))throw Error('Inverted leaf normals')
    const n=g.attributes.normal
    for(let i=0;i<n.count;i++){
     const x=n.getX(i),y=n.getY(i),z=n.getZ(i)
     if(y<=0||Math.abs(x*x+y*y+z*z-1)>.00001)throw Error('Invalid branch normal')
    }
    const {map,alphaTest}=mesh.material,{image}=map
    if(image.width!==384||image.height!==384||mesh.customDepthMaterial.map!==map||
       mesh.customDepthMaterial.alphaTest!==alphaTest)throw Error('Mismatched canopy or shadow texture')
    const depth={...ShaderLib.depth,uniforms:{}}
    mesh.customDepthMaterial.onBeforeCompile(depth)
    for(const pass of [s,depth]){
     const f=pass.fragmentShader,filter=f.indexOf('diffuseColor.a*=coverage')
     if(!pass.vertexShader.includes('moving(position)')||!f.includes('uvArea*slender')||
        filter<f.indexOf('#include <map_fragment>')||filter>f.indexOf('alphaTest + feather')||
        f.slice(filter).includes('fwidth( diffuseColor.a )'))throw Error('Leaf edge or shadow filter')
    }
    const rgba=image.getContext('2d').getImageData(0,0,384,384).data
    let area=0
    for(let i=3;i<rgba.length;i+=4)area+=rgba[i]/255
    // The original 384 px leaf cutout covered about 52,600 opaque pixels.
    if(area<48000||area>58000)throw Error('Unexpected canopy cover '+area)
   }
  }
 }
 window.report={counts,verge,floating,movingRoots,exposed,obstructions,units:meadow.index.count/9}
`,resolveDir:process.cwd()},bundle:true,write:false,define:{'ASSETS.land':JSON.stringify(land)}})
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage()
 const result=await page.evaluate(code=>{new Function(code)();return window.report},source.outputFiles[0].text)
 const {counts,floating,movingRoots,units}=result
 assert.deepEqual(result.verge,{tufts:2892+1516,stones:558})
 assert.deepEqual(counts,{shrubs:193,trees:84,grass:18038+result.verge.tufts,rushes:3214,shingle:3697+result.verge.stones})
 assert.equal(result.obstructions,0)
 assert.equal(result.exposed,0)
 assert.equal(units,counts.grass*7+counts.rushes*14)
 assert.equal(movingRoots,0)
 assert.equal(floating,0)
 console.log(result)
}finally{await browser.close()}
