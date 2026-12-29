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
    export {Batch} from '@og/habitat.js'
    export {landscape} from './landscape.js'
    export {riverBanks} from './river-banks.js'
    export {corridors,countryside} from './countryside.js'
    export {scrub} from './scrub.js'`},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'hill',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/landscape\.js$/},async({path})=>({contents:
      (await readFile(path,'utf8')).split('  const land=new T.Mesh(g,mat)')[0]+'  return {geometry:g}\n}'}))
    api.onLoad({filter:/countryside\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {corridors}'}))
    api.onLoad({filter:/habitat\.js$/},async({path})=>({contents:path===join(og,'src/habitat.js')?
      (await readFile(path,'utf8'))+'\nexport {Batch,thinLeaves}':'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {scene,tex,Batch,landscape,riverBanks,corridors,countryside,scrub}=lib.exports
for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl'])tex[key]=new T.Texture()
const routes=JSON.parse(await readFile(join(dir,'routes.json')))
const ids=process.argv.length>2?process.argv.slice(2):Object.keys(routes)
let peak=0,total=0,coasts=0
for(const id of ids){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  site.shots=routes[id]
  site.landmarks=site.views.length
  const wet=wetMargins(site),clear=corridors(site)
  const base=join(dir,'../../castles',id,'evidence/terrain')
  const grid=JSON.parse(await readFile(join(base,'grid.json')))
  const bytes=await readFile(join(base,'context.bin'))
  const sample=riverBanks(site,relief(grid,Uint8Array.from(bytes).buffer))
  const counts=[]
  for(const modest of [true,false]){
    const land=landscape(site,modest,sample)
    const {position:p,wear}=land.geometry.attributes
    const axis=Array.from({length:Math.sqrt(p.count)},(_,i)=>p.getX(i))
    const at=groundAt(axis,p.array,wear.array,()=>[])
    // One treeline without shrubs and one mixed coastal stand. Include
    // the distant groups which have no directional shadow receiver.
    if(id==='kenfig'||id==='criccieth'){
      scene.clear()
      const trees=new T.Mesh()
      trees.name='Woodland'
      trees.material.map=new T.Texture()
      scene.add(trees)
      land.geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(p.count*3).fill(255),3,true))
      countryside(site,scene,{land,height:(x,y)=>at(x,y)[0]??0},modest)
      const mesh=scene.getObjectByName('Grove canopy')
      assert.ok(mesh&&mesh.material.map===trees.material.map)
      const n=mesh.geometry.attributes.normal
      for(let j=0;j<n.count;j++){
        assert.ok(n.getY(j)>0,id+' downward-facing spray')
        assert.ok(Math.abs(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))-1)<.0001)
      }
      const shader={...T.ShaderLib.lambert,uniforms:{}}
      mesh.material.onBeforeCompile(shader)
      assert.ok(shader.fragmentShader.includes('float sliver='))
      assert.ok(!shader.fragmentShader.includes('normal *= faceDirection;'))
      scene.clear()
    }
    const canopy=new Batch(),patches=[]
    const crowns=[]
    const field={shadow:(...args)=>patches.push(args),crown:(...args)=>crowns.push(args)}
    scrub(site,land,modest,canopy,field,clear)
    const {vertices,indices}=canopy,count=patches.length
    counts.push(count)
    assert.equal(crowns.length,count,id+' one sun receiver per shrub')
    if(site.terrain==='dunes'||id==='swansea'){
      assert.equal(count+vertices.length,0)
      continue
    }
    if(['raglan','tenby','chepstow'].includes(id))assert.ok(count>60,id+' insufficient growth')
    assert.ok(count<=(modest?380:920))
    assert.equal(vertices.length,48*count)
    assert.equal(indices.length,24*count)
    for(const [i,[x,y,r]] of patches.entries()){
      const [h,w]=at(x,y)
      const [east,north,root,rise,radius]=crowns[i]
      assert.deepEqual([east,north,root],[x,y,h],id+' receiver root')
      const tip=(i*16+12)*3+1
      assert.ok(Math.abs(root+rise-(vertices[tip]+vertices[tip+6])*.5)<.0001,id+' spray height')
      const fold=vertices[tip]+vertices[tip+6]-vertices[tip+3]-vertices[tip+9]
      assert.ok(fold>.5*rise&&fold<.87*rise,id+' upper spray lost its fold')
      assert.ok(radius>0&&radius<r*.5,id+' canopy inside base shade')
      assert.ok(w<=.01&&!wet(x,y,h,1),id+' on path or under water')
      assert.ok(Math.hypot(x-site.entrance.eye[0],y-site.entrance.eye[1])>=14)
      assert.ok(r>0&&r<4.5)
      assert.ok(clear(x,y,h))
      for(const [a,b,c,d,width] of site.paths){
        const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
        assert.ok(Math.hypot(x-a-t*u,y-b-t*v)>=width*.5+3,id+' crossing blocked')
      }
      for(let j=0;j<16;j++){
        const k=i*48+j*3,u=vertices[k],v=-vertices[k+2],z=vertices[k+1]
        assert.ok(Math.hypot(u-x,v-y)<3)
        assert.ok(Number.isFinite(z)&&z-h<2.52)
        if(j<12&&j%4<2){
          assert.ok(z<at(u,v)[0],id+' lifted shrub')
        }
      }
    }
    if(id==='raglan'){
      const directions=new Set(patches.map(([x,y])=>Math.floor(Math.atan2(y,x)*18/Math.PI)))
      assert.ok(directions.size>21,'Shrubs align on too few bearings')
      const copy=new Batch()
      scrub(site,land,modest,copy,{shadow(){},crown(){}},clear)
      assert.deepEqual(copy.vertices,vertices)
    }
    if(site.terrain==='coast')coasts+=count
    total+=count
    peak=Math.max(peak,indices.length/3)
  }
  console.log(id,...counts)
}
console.log(ids.length,'sites,',total,'shrubs,',coasts,'on coastal sites,',peak,'peak triangles.')
