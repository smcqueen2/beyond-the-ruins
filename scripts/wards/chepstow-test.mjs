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
  stdin:{resolveDir:here,contents:"export {wye} from './chepstow.js';export {landscape} from './landscape.js';export {tex} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'esm',bundle:true,write:false,minify:true,
  nodePaths:[join(og,'node_modules')],plugins:[{name:'terrain',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const {landscape,wye,tex}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'))
const T=require('three')
for(const id of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[id]=new T.Texture()
assert.equal(wye(site,null),null)
assert.equal(wye({...site,id:'tenby'},sample),sample)
const [,y,,level,width]=site.water
for(const modest of [false,true]){
  const before=landscape(site,modest,sample).land.geometry
  const after=landscape(site,modest,wye(site,sample)).land.geometry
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
