import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import record from '../../castles/chepstow/scene.mjs'
import {relief} from './relief.mjs'
import {key} from './bake-key.mjs'

const here=fileURLToPath(new URL('./',import.meta.url))
const castle=join(here,'../../castles/chepstow'),og=join(here,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json'))
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const grid=await json(join(castle,'evidence/terrain/grid.json'))
const data=await readFile(join(castle,'evidence/terrain/context.bin'))
const sample=relief(grid,Uint8Array.from(data).buffer)
const bounce=await json(join(castle,'threejs/bake/bounce.json'))
const site={...record,id:'chepstow',grid,bounce}
assert.equal(await key(site.id),bounce.source)

// Renderer's actual constructor, with empty textures and no planting.
const output=await require('esbuild').build({
  stdin:{resolveDir:here,contents:"export {riverBanks} from './river-banks.js';export {landscape} from './landscape.js';export {tex} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'esm',bundle:true,write:false,minify:true,
  nodePaths:[join(og,'node_modules')],plugins:[{name:'terrain',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const {landscape,riverBanks,tex}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'))
const T=require('three')
for(const id of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[id]=new T.Texture()
assert.equal(riverBanks(site,null),null)
assert.equal(riverBanks({...site,id:'tenby'},sample),sample)
const [,y,,level,width]=site.water
for(const modest of [false,true]){
  const before=landscape(site,modest,sample).land.geometry
  const after=landscape(site,modest,riverBanks(site,sample)).land.geometry
  assert.deepEqual(before.index.array,after.index.array)
  assert.deepEqual(before.attributes.wear.array,after.attributes.wear.array)
  const a=before.attributes.position,b=after.attributes.position,n=Math.sqrt(a.count)
  const gradient=(p,i)=>Math.abs((Math.max(level,p.getY(i+n))-Math.max(level,p.getY(i)))/(p.getZ(i+n)-p.getZ(i)))
  let unchanged=0,oldSlope=0,newSlope=0
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),v=-a.getZ(i)
    assert.equal(x,b.getX(i))
    assert.equal(v,-b.getZ(i))
    assert.equal(a.getY(i)<level,b.getY(i)<level,'changed water coverage')
    if(Math.abs(x)<=bounce.ground.bound+10){
      assert.equal(a.getY(i),b.getY(i),'changed castle-area elevation')
      unchanged++
    }
    if(x< -355&&x> -520&&v>y-30&&v<y+width+30){
      oldSlope=Math.max(oldSlope,gradient(a,i))
      newSlope=Math.max(newSlope,gradient(b,i))
    }
  }
  console.log('Chepstow',modest?'compact':'desktop',unchanged,'protected elevations and',a.count,
    'water checks passed. Maximum cross-bank gradient',oldSlope.toFixed(2),'to',newSlope.toFixed(2))
  assert.ok(newSlope<oldSlope*.5,'steep bank still visible')
}

// Away from the Wye, the river is oblique to the terrain grid. Include both
// directions of flow and both sides of every channel. Retain the exact
// triangle set, water classification and original protected elevations.
for(const id of ['candleston','llanblethian','kidwelly','skenfrith','cilgerran']){
  const dir=join(here,'../../castles',id)
  const grid=await json(join(dir,'evidence/terrain/grid.json'))
  const bytes=await readFile(join(dir,'evidence/terrain/context.bin'))
  const raw=relief(grid,Uint8Array.from(bytes).buffer)
  const bounce=await json(join(dir,'threejs/bake/bounce.json'))
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,bounce,grid}
  const [x,y,bearing,level,width]=site.water
  const c=Math.cos(bearing*Math.PI/180),s=Math.sin(bearing*Math.PI/180)
  const tapered=riverBanks(site,raw)
  let high=0
  for(let u=-800;u<=800;u+=2){
    if(Math.abs(u)<375)continue
    const bend=17*Math.sin(u*.015)+9*Math.sin(u*.022)
    for(const v of [bend-15,bend+width+15]){
      const px=x+u*c+v*s,py=y+u*s-v*c
      const h=raw(px,py),newH=tapered(px,py)
      if(h===null){assert.equal(newH,null);continue}
      if(h-level>12)high++
      assert.ok(newH<=h&&newH-level<6.3,id+' high return beside the river')
    }
  }
  assert.ok(high>0,id+' no high return detected')
  for(const modest of [false,true]){
    const old=landscape(site,modest,raw).land.geometry
    const next=landscape(site,modest,tapered).land.geometry
    const a=old.attributes.position,b=next.attributes.position
    assert.deepEqual(old.index.array,next.index.array)
    assert.deepEqual(old.attributes.wear.array,next.attributes.wear.array)
    let changes=0
    for(let i=0;i<a.count;i++){
      if(a.getY(i)===b.getY(i))continue
      changes++
      assert.ok(Math.max(Math.abs(a.getX(i)),Math.abs(a.getZ(i)))>bounce.ground.bound+10,id+' protection')
      assert.equal(a.getY(i)<level,b.getY(i)<level,id+' water coverage')
      assert.ok(b.getY(i)<a.getY(i),id+' raised elevation')
    }
    assert.ok(changes>0)
    console.log(id,modest?'compact':'desktop',changes,'outside elevations adjusted,',a.count,'water checks')
  }
}
