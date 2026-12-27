import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {relief} from './relief.mjs'
import record from '../../castles/cilgerran/scene.mjs'

const here=fileURLToPath(new URL('./',import.meta.url))
const castle=join(here,'../../castles/cilgerran'),og=join(here,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const grid=await json(join(castle,'evidence/terrain/grid.json'))
const data=await readFile(join(castle,'evidence/terrain/context.bin'))
const sample=relief(grid,Uint8Array.from(data).buffer)
const bounce=await json(join(castle,'threejs/bake/bounce.json'))
const site={...record,id:'cilgerran',grid,bounce}
const output=await require('esbuild').build({
  stdin:{resolveDir:here,contents:[
    "export {riverBanks} from './river-banks.js'",
    "export {landscape} from './landscape.js'",
    "export {tex} from '@og/model.js'",
    "export {teifiBank} from './teifi.js'",
    "export {flightGround} from './outcrops.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  plugins:[{name:'terrain',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const mod={}
new Function('module','require',output.outputFiles[0].text)(mod,require)
const {landscape,riverBanks,teifiBank,tex,flightGround}=mod.exports
for(const id of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[id]=new T.Texture()
assert.equal(teifiBank({...site,id:'chepstow'}),undefined)
assert.equal(teifiBank({...site,bounce:null}),undefined)
const level=site.water[3],guard=bounce.ground.bound+10
for(const modest of [false,true]){
  const land=landscape(site,modest,riverBanks(site,sample))
  const scene=new T.Scene(),g=land.land.geometry
  const {position:p,normal:n}=g.attributes
  const original=n.array.slice(),faces=g.index.array.slice()
  const samples=['position','wear','uv'].map(key=>[key,g.attributes[key].array.slice()])
  const shelf=teifiBank(site,scene,land)
  assert.equal(scene.children.length,1)
  assert.equal(shelf.material,land.land.material)
  assert.deepEqual(g.index.array,faces)
  for(const [key,values] of samples)assert.deepEqual(g.attributes[key].array,values)
  const edge=(p,i)=>Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))
  const changed=i=>n.getY(i)!==original[3*i+1]||n.getX(i)!==original[3*i]||n.getZ(i)!==original[3*i+2]
  const [cx,cy,bearing,,width]=site.water
  const a=bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  // Occupy only the far shore. No modifications on the castle bank
  // or around the distant bends.
  function farShore(p,i){
    const x=p.getX(i)-cx,y=-p.getZ(i)-cy
    const u=Math.abs(x*c+y*s),v=x*s-y*c
    assert.ok(u>=39.99&&u<=156.01)
    assert.ok(v>width*.3&&v<width+32)
  }
  let corrections=0
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    if(!changed(a)&&!changed(b)&&!changed(c))continue
    assert.ok(Math.min(edge(p,a),edge(p,b),edge(p,c))>guard)
    for(const k of [a,b,c])if(changed(k)){
      farShore(p,k)
      assert.ok(Math.abs(Math.hypot(n.getX(k),n.getY(k),n.getZ(k))-1)<1e-5)
    }
    corrections++
  }
  assert.ok(corrections>0)
  const {position:q,normal:m}=shelf.geometry.attributes
  const {color,wear,uv}=shelf.geometry.attributes
  for(const attr of [color,wear,uv,m])assert.equal(attr.count,q.count)
  for(const value of color.array)assert.ok(value>.8&&value<=1)
  for(let i=0;i<q.count;i++){
    assert.ok(edge(q,i)>guard)
    farShore(q,i)
    assert.ok(m.getY(i)>0)
    assert.ok(q.getY(i)<level+2.1)
  }
  assert.ok(shelf.geometry.index.count<=3*2400)
  // The actual flight query must find no raised ground at any original
  // vertex. A supplementary surface may appear only between samples.
  const at=flightGround(()=>-Infinity,shelf)
  let matches=0
  for(let i=0;i<p.count;i++){
    const y=at(p.getX(i),-p.getZ(i))
    if(!Number.isFinite(y))continue
    assert.ok(p.getY(i)>=level&&y<=p.getY(i)+.0001)
    matches++
  }
  assert.ok(matches>300)
  console.log(modest?'Compact':'Desktop',p.count,'unchanged heights,',matches,'shelf intersections below the original vertices')
}
