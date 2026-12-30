import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {groundAt,relief} from './relief.mjs'
import {wetMargins} from './margins.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:`
    export {scene,tex} from '@og/model.js'
    export {breeze} from '@og/breeze.js'
    export {landscape} from './landscape.js'
    export {riverBanks} from './river-banks.js'
    export {meadow} from './meadow.js'`},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'growth',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>{
      if(path===join(og,'src/habitat.js'))return {contents:
        await readFile(path,'utf8')+'\nconst texture=()=>new T.Texture();export {texture as brush,Batch,thinLeaves}'}
    })
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scene,tex,breeze,landscape,meadow,riverBanks}=lib.exports
// Reduce each tile independently. At a distance tips should still
// separate above the foot. A two-pixel blade fan should fade away
// before its atlas neighbours can bleed into the silhouette.
function checkMips(stamp,threshold){
  const {width,data}=stamp.image,n=width/2
  const stride=stamp.format===T.RedFormat?1:4
  for(let tile=0;tile<4;tile++){
    const x0=(tile%2)*n,y0=(tile>>1)*n
    for(const size of [16,2]){
      const step=n/size
      let covered=0,tips=0,foot=0
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        let sum=0
        for(let v=y0+step*y;v<y0+step*(y+1);v++){
          for(let u=x0+step*x;u<x0+step*(x+1);u++)sum+=data[stride*(v*width+u+1)-1]
        }
        const tip=T.MathUtils.smoothstep((y+.5)/size,.11,.58)
        if(sum/(255*step*step)*T.MathUtils.lerp(.76,1.48,tip)<threshold)continue
        covered++
        if(y>=size/2)tips++
        if(y===1)foot++
      }
      if(size===2)assert.equal(covered,0)
      else{
        assert.ok(covered>30&&covered<85,'dense, square cutout or vanishing blades')
        assert.ok(tips>8&&foot>1&&foot<8,'mip lost its tips or broadens at ground level')
      }
    }
  }
}
for(const key of ['rock_pitted_mossy-Diffuse','medieval_wood-Diffuse','leafy_grass-Diffuse',
  'leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[key]=new T.Texture()
const ids=process.argv.length>2?process.argv.slice(2):Object.keys(JSON.parse(await readFile(join(dir,'routes.json'))))
const patterns=new Map()
let peak=0,total=0,layouts=0,low=0
for(const id of ids){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const wet=wetMargins(site)
  function outside(x,y,pad){
    for(const [a,b,c,d,w] of site.paths){
      const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
      assert.ok(Math.hypot(x-a-u*t,y-b-v*t)>w*.5+pad,id+' in path')
    }
  }
  const base=join(dir,'../../castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(base,'grid.json')))
  const bytes=await readFile(join(base,'context.bin'))
  const heights=riverBanks(site,relief(grid,Uint8Array.from(bytes).buffer))
  for(const modest of [true,false]){
    scene.clear()
    const {land}=landscape(site,modest,heights)
    assert.equal(scene.getObjectByName('Meadow grass'),undefined)
    const {position,wear}=land.geometry.attributes
    const before=position.array.slice()
    const axis=Array.from({length:Math.sqrt(position.count)},(_,i)=>position.getX(i))
    const at=groundAt(axis,position.array,wear.array,()=>[])
    const start=performance.now()
    meadow(site,scene,land,modest)
    const elapsed=performance.now()-start
    assert.deepEqual(position.array,before)
    const mesh=scene.getObjectByName('Meadow grass')
    if(site.terrain==='dunes'||id==='swansea'){
      assert.equal(mesh,undefined)
      continue
    }
    assert.ok(mesh&&mesh.receiveShadow&&!mesh.castShadow,id)
    const {position:p}=mesh.geometry.attributes
    const count=p.count/4
    const shoulder=mesh.userData.roadside
    assert.ok(shoulder>=0&&shoulder<=3*scene.getObjectByName('Seed grass').userData.roadside)
    if(modest)assert.equal(shoulder,0)
    low+=shoulder
    assert.ok(count>0&&count<=(modest?1800:5600))
    assert.equal(mesh.geometry.index.count,count*6)
    const stamp=mesh.material.map
    assert.ok(stamp.generateMipmaps)
    assert.equal(stamp.format,modest?T.RGBAFormat:T.RedFormat)
    assert.equal(stamp.image.width,modest?256:512)
    assert.equal(stamp.image.height,stamp.image.width)
    assert.equal(stamp.image.data.byteLength,256*256*4)
    const pattern=patterns.get(modest)
    if(pattern)assert.deepEqual(stamp.image.data,pattern)
    else{
      checkMips(stamp,mesh.material.alphaTest)
      patterns.set(modest,stamp.image.data)
    }
    let near=0
    const [east,north]=site.entrance.eye
    for(let j=0;j<p.count;j+=4){
      const short=j>=4*(count-shoulder)
      if(short)assert.ok(p.getY(j+2)-p.getY(j+1)<.163&&p.getY(j+3)-p.getY(j)<.163)
      const x=(p.getX(j)+p.getX(j+1))*.5,y=-(p.getZ(j)+p.getZ(j+1))*.5
      if((x-east)**2+(y-north)**2<26**2)near++
      if(!short)outside(x,y,.31)
      for(const t of [0,.25,.5,.75,1]){
        const x=p.getX(j)*(1-t)+p.getX(j+1)*t,y=-p.getZ(j)*(1-t)-p.getZ(j+1)*t
        const z=p.getY(j)*(1-t)+p.getY(j+1)*t
        const [ground,w]=at(x,y)
        assert.ok(ground>=z&&ground-z<.062,id+' detached base '+(ground-z))
        assert.ok(w<(short?.481:.12)&&!wet(x,y,ground,.245),id+' plant on worn or wet ground')
        if(short)outside(x,y,.019)
      }
    }
    const shader={...T.ShaderLib.lambert,uniforms:{}}
    let target=null
    mesh.material.onBeforeCompile(shader,{getRenderTarget:()=>target})
    assert.equal(mesh.material.alphaToCoverage,!modest)
    if(!modest){
      const {grassSamples}=shader.uniforms
      assert.equal(grassSamples.value,false)
      target={samples:4}
      assert.equal(grassSamples.value,true)
      target={samples:0}
      assert.equal(grassSamples.value,false)
      assert.ok(shader.fragmentShader.includes('else if(diffuseColor.a<alphaTest)discard'))
    }
    assert.equal(shader.uniforms.clock,breeze.clock)
    assert.ok(shader.vertexShader.includes('gl_VertexID%4>=2'))
    assert.ok(shader.fragmentShader.includes('texture2D(map,vMapUv)'))
    assert.equal(shader.fragmentShader.includes('spray.a=spray.r;'),!modest)
    assert.ok(shader.fragmentShader.includes('diffuseColor.a*=min(1.,spray.a*mix(.76,1.48,tip));'),
      'grass must not signal a screen-space puddle')
    if(id==='raglan'){
      if(!modest)assert.ok(shoulder>0)
      assert.ok(near>100)
      scene.remove(mesh)
      meadow(site,scene,land,modest)
      assert.deepEqual(scene.getObjectByName('Meadow grass').geometry.attributes.position.array,p.array)
    }
    layouts++
    peak=Math.max(peak,count*2)
    total+=count
    console.log(id,modest?'compact':'full',count,'fans',near,'near',elapsed.toFixed(1),'ms')
  }
}
console.log('Checked',ids.length,'sites,',layouts,'planted layouts,',total,'fans and',peak,'peak triangles.')
console.log(low,'shorter desktop fans within the same limit.')
