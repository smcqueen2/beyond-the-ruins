import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import record from '../../castles/tenby/scene.mjs'
import {groundAt,relief} from './relief.mjs'
import {marks,shot} from './shots.mjs'
import {entranceFor} from './entrances.mjs'
import {key} from './bake-key.mjs'

const here=fileURLToPath(new URL('./',import.meta.url))
const castle=join(here,'../../castles/tenby'),og=join(here,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json'))
const T=require('three')
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const grid=await json(join(castle,'evidence/terrain/grid.json'))
const data=await readFile(join(castle,'evidence/terrain/context.bin'))
const sample=relief(grid,Uint8Array.from(data).buffer)
const shots=(await json(join(here,'routes.json'))).tenby
const site={...record,id:'tenby',grid,entrance:entranceFor('tenby')}
assert.equal(await key(site.id),(await json(join(castle,'threejs/bake/bounce.json'))).source)

// Run the same terrain constructor as the bake at both visitor resolutions.
// Stop before texture, pool and habitat setup so no browser is required.
const output=await require('esbuild').build({
  stdin:{resolveDir:here,contents:"export {headland} from './tenby.js';export {landscape} from './landscape.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'esm',bundle:true,write:false,minify:true,
  nodePaths:[join(og,'node_modules')],plugins:[{name:'terrain',setup(api){
    api.onLoad({filter:/[\\/]landscape\.js$/},async({path})=>{
      const source=await readFile(path,'utf8')
      return {contents:source.split('  const mat=new T.MeshStandardMaterial')[0]+
        source.slice(source.indexOf('  // Dense near the castle'),source.indexOf('  const land=new T.Mesh(g,mat)'))+
        '  return g\n}'}
    })
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const {landscape,headland}=await import('data:text/javascript;base64,'+Buffer.from(output.outputFiles[0].contents).toString('base64'))
for(const modest of [false,true]){
  const g=landscape(site,modest,sample),p=g.attributes.position
  const axis=Array.from({length:Math.sqrt(p.count)},(_,i)=>p.getX(i))
  const contact=groundAt(axis,p.array,g.attributes.wear.array,()=>[0,0,0])
  const height=(x,y)=>contact(x,y)[0]
  const scene=new T.Scene(),land={height,land:new T.Mesh(g,new T.MeshStandardMaterial())}
  const snapshot=g.clone()
  assert.equal(headland(site,scene,land,null),undefined)
  assert.equal(headland({...site,id:'kenfig'},scene,land,sample),undefined)
  const display=headland(site,scene,land,sample)
  assert.equal(scene.children.length,1)
  assert.deepEqual(g.index.array,snapshot.index.array)
  for(const name of ['position','uv','wear'])assert.deepEqual(g.attributes[name].array,snapshot.attributes[name].array)
  const q=display.geometry.attributes.position
  assert.equal(q.count,p.count)
  for(let i=0;i<q.count;i++){
    assert.ok(q.getY(i)>=p.getY(i),'depth lookup lower than original')
    if(p.getX(i)>=-76)assert.equal(q.getY(i),p.getY(i),'change on Castle Hill')
  }
  for(const attr of Object.values(scene.children[0].geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  let samples=0
  for(const [x,y,u,v,w] of site.paths){
    const length=Math.hypot(x-u,y-v)
    for(let i=0;i<=100;i++)for(let j=-5;j<=5;j++){
      const X=x+(u-x)*i/100+(y-v)*w*j/(length*10)
      const Y=y+(v-y)*i/100+(u-x)*w*j/(length*10)
      assert.equal(land.height(X,Y),height(X,Y),'change in road grade')
      samples++
    }
  }
  const stops=marks(site)
  for(let i=1;i<stops.length;i++){
    const route=shot(stops[i-1],stops[i],shots[site.views[i-1][0]])
    for(let j=0;j<=256;j++){
      const {eye:[x,y,z]}=route.sample(j/256)
      assert.ok(z-land.height(x,y)>.7,'camera below ground')
    }
  }
  for(let y=-90;y<=-7;y+=.5)assert.ok(land.height(-120,y)>site.pool[1],'submerged saddle')
  console.log('Tenby',modest?'compact':'desktop','passed terrain, tour and',samples,'road checks.')
}
