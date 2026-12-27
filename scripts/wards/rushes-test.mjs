import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {relief} from './relief.mjs'

const dir=fileURLToPath(new URL('.',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {scene,tex} from '@og/model.js';export {landscape} from './landscape.js';export {riverBanks} from './river-banks.js';export {rushes} from './rushes.js';export {fitBanks} from './water.js';export {moatBoundary,riverCuts} from './margins.mjs'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'growth',setup(api){
    api.onLoad({filter:/landscape\.js$/},async({path})=>({contents:
      (await readFile(path,'utf8')).replace('habitat(site,contact,modest)','()=>{}')}))
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>({contents:path===join(og,'src/habitat.js')?
      (await readFile(path,'utf8'))+'\nexport {brush,Batch,thinLeaves}':await readFile(path,'utf8')}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scene,tex,landscape,riverBanks,rushes,fitBanks,moatBoundary,riverCuts}=lib.exports
for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[key]=new T.Texture()

// Sample the boundary edges of the actual horizontal mesh. Internal
// triangulation and the ends of the river outside the site don't count.
function inspect(plane,height,id){
  plane.updateMatrixWorld()
  const {index,attributes}=plane.geometry,edges=new Map()
  for(let j=0;j<index.count;j+=3)for(let k=0;k<3;k++){
    const a=index.getX(j+k),b=index.getX(j+(k+1)%3)
    const key=Math.min(a,b)*index.count+Math.max(a,b)
    if(edges.has(key))edges.delete(key)
    else edges.set(key,[a,b])
  }
  const point=i=>new T.Vector3().fromBufferAttribute(attributes.position,i).applyMatrix4(plane.matrixWorld)
  let count=0,drop=0
  for(const [a,b] of edges.values()){
    const u=point(a),v=point(b),p=new T.Vector3(),n=Math.ceil(20*u.distanceTo(v))
    for(let i=0;i<n;i++){
      p.lerpVectors(u,v,i/n)
      if(Math.abs(p.x)>190||Math.abs(p.z)>190)continue
      if(id!=='white-castle'&&Math.hypot(p.x,p.z)>166)continue
      drop=Math.max(drop,p.y-height(p.x,-p.z))
      count++
    }
  }
  assert.ok(count>2000,id+' sample count')
  return [count,drop]
}
// Keep water in the same two plan bearings for both mesh resolutions.
const ids=Object.keys(JSON.parse(await readFile(join(dir,'routes.json'))))
const active=new Set('kenfig candleston pennard llanblethian kidwelly dinefwr white-castle skenfrith raglan chepstow cilgerran rhuddlan'.split(' '))
let total=0,checked=0
for(const id of ids){
  if(!active.has(id)){
    assert.equal(rushes({id}),undefined)
    continue
  }
  const record=(await import('../../castles/'+id+'/scene.mjs')).default
  const site=moatBoundary({...record,id,entrance:entranceFor(id)})
  if(site.pool)assert.equal(site.pool[1],record.pool[1])
  site.bounce=JSON.parse(await readFile(join(dir,'../../castles',id,'threejs/bake/bounce.json')))
  const base=join(dir,'../../castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(base,'grid.json')))
  const bytes=await readFile(join(base,'context.bin'))
  const heights=riverBanks(site,relief(grid,Uint8Array.from(bytes).buffer))
  const datum=site.water?.[3]??site.pool[1]
  for(const modest of [true,false]){
    scene.clear()
    const {land,height}=landscape(site,modest,heights)
    const cuts=riverCuts(id)
    if(cuts.length||id==='white-castle'){
      const plane=scene.children.find(m=>m!==land&&(cuts.length?m.material.userData.clock:true))
      if(cuts.length)fitBanks(plane,cuts)
      const [count,depth]=inspect(plane,height,id)
      checked+=count
      assert.ok(depth<.001,id+' surface ends '+depth+' m above the bank')
    }
    const mesh=rushes(site,land,modest)
    assert.equal(mesh.castShadow,false)
    assert.equal(mesh.receiveShadow,true)
    const {position:p,blade,normal}=mesh.geometry.attributes
    assert.ok(p.count>35&&p.count%35===0&&p.count<=35*(modest?225:565))
    assert.ok(normal.array.every(Number.isFinite))
    assert.equal(blade.count,p.count)
    const s={...T.ShaderLib.lambert,uniforms:{}}
    mesh.material.onBeforeCompile(s)
    assert.ok(s.vertexShader.includes('movement(position)'))
    for(let j=0;j<p.count;j+=5){
      const z=p.getY(j)
      assert.ok(z>=datum-.24&&z<=datum+.09)
      assert.equal(blade.getX(j+4),-blade.getX(j+2))
      for(let k=j;k<j+2;k++){
        assert.equal(blade.getX(k),0)
        assert.ok(p.getY(k)<=height(p.getX(k),-p.getZ(k)),id+' floating blade '+k)
      }
    }
    total+=p.count/35
  }
}
console.log(active.size,'sites on both layouts,',total,'rooted clumps,',checked,'ditch edge samples.')
