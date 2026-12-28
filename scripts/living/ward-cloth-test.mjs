import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {key} from '../wards/bake-key.mjs'
import {entranceFor} from '../wards/entrances.mjs'
import {relief} from '../wards/relief.mjs'
import {cast} from './cast.mjs'

// Use the same geometry and restoration adapters as wards/wells-test.
// Keep both terrain tessellations and use the real fixed receivers.
const root=fileURLToPath(new URL('../../',import.meta.url))
const wards=join(root,'scripts/wards'),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const code=await require('esbuild').build({
  stdin:{resolveDir:wards,contents:[
    "export {construct} from './fabric.js'",
    "export {landscape} from './landscape.js'",
    "export {restoration} from './restoration.js'",
    "export {scene,tex} from '@og/model.js'",
    "export {wardCloth} from '../living/ward-cloth.js'",
    "export {scenes,viewpoints} from '../living/company.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  plugins:[{name:'cloth',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(wards,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
    api.onLoad({filter:/[\\/]approach\.js$/},()=>({contents:'export function approach(){return ()=>{}}'}))
    api.onLoad({filter:/[\\/]broken-crowns\.js$/},()=>({contents:'export function brokenCrowns(){return ()=>{}}'}))
  }}]
})
const initialize=new Function('module','require','document','cancelAnimationFrame',code.outputFiles[0].text)
const doc={body:{dataset:{}},getElementById:()=>({style:{setProperty(){}}})}
let covers=0,sites=0,probes=0,eyes=0
const peak=[0,0]
for(const id of Object.keys(cast)){
  if(['coity','ogmore','newcastle'].includes(id))continue
  const dir=join(root,'castles',id)
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const items=(site.details||[]).filter(([kind])=>kind==='tent'||kind==='market')
  if(!items.length){
    const lib={}
    initialize(lib,require,doc,()=>{})
    assert.deepEqual(lib.exports.wardCloth(T,site),[])
    continue
  }
  const meta=JSON.parse(await readFile(join(dir,'threejs/bake/bounce.json'),'utf8'))
  assert.equal(meta.source,await key(id),id+' bake')
  const grid=JSON.parse(await readFile(join(dir,'evidence/terrain/grid.json'),'utf8'))
  const sample=relief(grid,Uint8Array.from(await readFile(join(dir,'evidence/terrain/context.bin'))).buffer)
  sites++
  for(const modest of [false,true]){
    const lib={}
    initialize(lib,require,doc,()=>{})
    const {scene,tex,construct,landscape,wardCloth,restoration,scenes,viewpoints}=lib.exports
    for(const k of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl',
      'medieval_wood-Diffuse','medieval_wood-nor_gl'])tex[k]=new T.Texture()
    construct(site)
    const model=scene.children.filter(m=>m.isMesh)
    const fixed=model.filter(m=>!m.userData.option),planes=[new T.Plane()]
    for(const m of model){
      m.geometry.computeBoundingBox()
      m.material.clippingPlanes=planes
    }
    const ranges=()=>fixed.map(m=>[m.material.surfaceId,m.geometry.attributes.position.count,m.geometry.index.count])
    const before=ranges()
    const {height}=landscape(site,modest,sample)
    const extra=wardCloth(T,site,scene,fixed,height,tex,modest)
    assert.deepEqual(ranges(),before)
    assert.equal(extra.length,3)
    const triangles=extra.reduce((n,m)=>n+m.geometry.index.count/3,0)/items.length
    peak[+modest]=Math.max(peak[+modest],triangles)
    for(const m of extra){
      assert.equal(m.parent,scene)
      assert.equal(m.material.clippingPlanes,planes)
      assert.ok(m.material.clipShadows&&m.geometry.boundingBox)
      assert.ok(!fixed.includes(m))
      for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite),id)
    }
    const eyePoints=site.views.map(([key,,eye])=>({key,eye})).concat(viewpoints(scenes(id,height)))
    for(const [kind,x,n,a=0,h=0] of items){
      const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
      const at=(u,y,v)=>new T.Vector3(x+c*u+s*v,y+h,-n-s*u+c*v)
      const ray=(p,d)=>new T.Raycaster(p,d).intersectObjects(extra,false)
      for(const sign of [-1,1]){
        for(const u of [-1.48,-.872,-.2,.5,1.117]){
          for(const z of [.04,.64,1.199]){
            const y=2.83-.77*z/1.29
            const hit=ray(at(u,y+.25,sign*z),new T.Vector3(0,-1,0))[0]
            assert.ok(hit&&hit.distance>.184&&hit.distance<.249,id+' roof lining')
            probes++
          }
          if(kind!=='tent')continue
          const d=new T.Vector3(sign*s,0,sign*c)
          for(const y of [.37,1.09,1.77]){
            const outer=ray(at(u,y,1.19*sign),d.clone().negate())[0]
            const inner=ray(at(u,y,0),d)[0]
            assert.ok(outer&&outer.distance<.126&&inner&&inner.distance<1.029,id+' side lining')
            probes++
          }
        }
      }
      if(kind==='tent')for(const z of [-.59,0,.59]){
        const hits=ray(at(-1.83,1.72,z),new T.Vector3(c,0,-s))
        assert.ok(!hits.length||hits[0].distance>3.66,id+' clear aisle')
      }
      for(const {key,eye:[e,b,k]} of eyePoints){
        const u=c*(e-x)+s*(b-n),v=s*(e-x)-c*(b-n)
        assert.ok(k>h+3.08||Math.abs(u)>1.95||Math.abs(v)>1.5,id+' '+key+' camera at '+u+', '+v)
        eyes++
      }
      covers++
    }
    const era=restoration(site,scene,model.concat(extra),()=>{},true,modest)
    for(const t of [0,.174,1,0,1]){
      era.compare(t,t===0||t===1)
      for(const m of extra){
        assert.equal(m.visible,t>0)
        assert.ok(m.customDepthMaterial)
      }
    }
  }
}
assert.ok(sites>=6&&covers>=20)
assert.ok(peak[0]<14000&&peak[1]<3600,'Canvas geometry budget per shelter')
console.log({sites,covers,probes,eyes,peak})
