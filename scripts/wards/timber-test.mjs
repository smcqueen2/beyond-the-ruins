import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {entranceFor} from './entrances.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url)),input=join(root,'scripts/wards'),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})
const bundle=await require('esbuild').build({
  stdin:{resolveDir:input,contents:`
    export {approach} from './approach.js'
    export {timber} from './timber.js'
    export {dressCourt} from './props.js'
    export {prepare} from '@og/masonry.js'
    export {tex,Frame,surface,flush,scene,option} from '@og/model.js'
    export {surfaces} from '@og/surfaces.js'
  `},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'bridge',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(input,'level.js')}))
    api.onLoad({filter:/watchman\.js$/},()=>({contents:'export const steelLight={value:0}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {approach,timber,tex}=lib.exports
for(const name of ['medieval_wood-Diffuse','medieval_wood-nor_gl','old_stone_wall-Diffuse','old_stone_wall-nor_gl','relief-nor_gl'])tex[name]=new T.Texture()
function checkTread(material){
  const shader={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(shader)
  const f=shader.fragmentShader
  assert.equal(f.split('mapN.y*=sign(fract(vNormalMapUv.y)-.5)').length-1,1,
    'Apply the mirrored grain slope once, including inherited Ogmore timber')
  assert.ok(f.includes('if(kind==4.||kind==7.)'))
  assert.ok(f.includes('float rimWet=')&&f.includes('normal-tbn[0]*cup'))
  assert.ok(!f.slice(f.indexOf('float traffic='),f.indexOf('polish=worn;')).includes('texture'))
  return shader
}
let total=0,mixed=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const entrance=entranceFor(id)
  if(!entrance.bridge.length)continue
  const scene=new T.Scene(),site={id,entrance}
  const paint=approach(site,scene)
  const group=scene.children[0],mesh=group.children[0],material=mesh.material
  const transforms=mesh.instanceMatrix.array.slice()
  timber(site,scene,[],tex,false)
  const shader=checkTread(material)
  assert.ok(shader.vertexShader.includes('normal.y>.5)detail.x=7.'))
  assert.equal(material.map,tex['medieval_wood-Diffuse'],id)
  assert.equal(material.normalMap,tex['medieval_wood-nor_gl'],id)
  if(id==='dolwyddelan'){
    // The two decks and their rails precede all 24 groups of three
    // boxes. Derive this boundary from the actual instance elevations.
    const first=Math.floor(transforms.findIndex((v,i)=>i%16===13&&v>8)/16)
    assert.equal(mesh.count-first,72)
    assert.ok(shader.vertexShader.includes('gl_InstanceID>='+first))
    for(let i=first;i<mesh.count;i++)assert.equal(transforms[16*i+5],Math.fround([1.31,.14,1][(i-first)%3]))
    for(const [name,map] of [['keepMap','old_stone_wall-Diffuse'],['keepNormal','old_stone_wall-nor_gl'],['keepRelief','relief-nor_gl']]){
      assert.equal(shader.uniforms[name].value,tex[map])
      assert.ok(shader.fragmentShader.includes('texture2D('+name+','))
    }
    mixed++
  }else assert.ok(!shader.fragmentShader.includes('keepMap'),id)
  paint(0);assert.ok(group.visible)
  paint(1);assert.ok(!group.visible)
  assert.deepEqual(mesh.instanceMatrix.array,transforms)
  total++
}
assert.equal(mixed,1)
console.log(total,'present-day bridge batches retain oak, only Dolwyddelan adds masonry')

// Make a platform and a lifting leaf with the same thickness as props.js.
// The underside, thin table and narrow rail should not inherit tread wear.
const {Frame,surface,flush,scene,option,surfaces}=lib.exports
const oak=surface('medieval_wood',2.25,0xe0bc99,.72)
oak.surfaceId=3
const frame=new Frame(4,-2,.52)
for(const group of ['', 'deck0']){
  option(group)
  frame.box(oak,0,0,0,.22,2.91,.173)
  frame.box(oak,.228,0,0,.22,2.91,.173)
  frame.box(oak,.456,0,0,.22,2.91,.173)
  // Leave a deliberate break in the run. A tread across a step
  // has the same plan spacing, but a different height.
  frame.box(oak,.684,0,.12,.22,2.91,.173)
  frame.box(oak,1,0,0,.22,2.91,.12)
  frame.box(oak,2,0,0,.22,.35,.173)
}
option()
flush()
surfaces(scene,tex)
const original=scene.children.map(o=>o.geometry.attributes.position.array.slice())
timber({entrance:{bridge:[]}},scene,scene.children,tex,false)
assert.equal(scene.children.length,2)
for(const [i,mesh] of scene.children.entries()){
  const {stock,position}=mesh.geometry.attributes
  assert.deepEqual(position.array,original[i])
  const shader=checkTread(mesh.material)
  assert.ok(shader.vertexShader.includes('if(stock.x==4.)transformed.xz+='))
  assert.ok(shader.fragmentShader.includes('min(.004,rim.x+r)-max(-.004,rim.x-r)'))
  assert.ok(shader.fragmentShader.includes('outgoingLight*=1.-.89*plankJoint;'))
  let pairs=0
  const p=new T.Vector3(),q=p.clone()
  const adjusted=j=>{
    const t=new T.Vector3().fromBufferAttribute(position,j)
    t.x+=(stock.getZ(j)-128)*.00405/127
    t.z+=(stock.getW(j)-128)*.00405/127
    return t
  }
  for(let j=0;j<stock.count;j++){
    assert.equal(stock.getX(j)===4,j<96&&j%24>=20)
    if(stock.getX(j)!==4)continue
    p.fromBufferAttribute(position,j)
    const next=adjusted(j)
    if(p.distanceTo(next)<1e-7)continue
    assert.ok(Math.abs(p.distanceTo(next)-.00405)<.00003)
    const weld=Array.from({length:stock.count},(_,k)=>k).filter(k=>
      stock.getX(k)===4&&k!==j&&next.distanceTo(adjusted(k))<.00016)
    assert.equal(weld.length,1,'one facing edge at this height')
    assert.ok(Math.abs(q.fromBufferAttribute(position,weld[0]).distanceTo(p)-.008)<.00001)
    pairs++
  }
  assert.equal(pairs,8,'two joins, two pairs of corners per join')
}
console.log('Both fixed and hinged decks retain the original geometry and wear only on the tread.')

// Exercise each site's actual bridge plan, including split and reversed
// leaves. A matching edge must remain inside its own timber batch.
let sites=0,boards=0,seams=0,maxExtra=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import('../../castles/'+id+'/scene.mjs')).default
  const paths=site.paths.filter(path=>path[7]==='bridge')
  if(!paths.length)continue
  scene.clear()
  lib.exports.prepare()
  const oak=surface(null,1),dark=surface(null,1),iron=surface(null,1)
  oak.surfaceId=3
  lib.exports.dressCourt({paths},{oak,dark,iron})
  flush()
  const batches=scene.children.filter(o=>o.material===oak)
  timber({entrance:{bridge:[]}},scene,batches,tex,false)
  const before=seams
  let extra=0,count=0
  for(const mesh of batches){
    const {stock,position}=mesh.geometry.attributes
    extra+=2*position.count
    const joined=[]
    for(let j=0;j<stock.count;j++){
      if(stock.getX(j)!==4)continue
      count++
      const x=stock.getZ(j)-128,z=stock.getW(j)-128
      if(!(x||z))continue
      assert.ok(Math.abs(Math.hypot(x,z)-127)<1.5,id+' gap width')
      const point=new T.Vector3().fromBufferAttribute(position,j)
      joined.push(point.add(new T.Vector3(x,0,z).multiplyScalar(.00405/127)))
    }
    for(let j=0;j<joined.length;j++){
      const p=joined[j]
      let matches=0
      for(let i=0;i<joined.length;i++)if(i!==j&&p.distanceToSquared(joined[i])<.0002**2)matches++
      assert.equal(matches,1,id+' crossed bridge boundary')
    }
    assert.equal(joined.length%4,0,id+' partial seam')
    seams+=joined.length/4
  }
  assert.ok(count>0,id)
  assert.ok(seams>before,id+' missing plank gaps')
  assert.ok(seams-before<count/4,id+' bridge end incorrectly joined')
  boards+=count/4
  sites++
  maxExtra=Math.max(maxExtra,extra)
}
console.log(sites,'restored bridge layouts,',boards,'boards,',seams,'paired edges,',maxExtra,'peak extra bytes in bridge oak.')

// Check the integrated width of an 8 mm opening at subpixel offsets.
// This must hold on either side of the seam as the camera turns.
for(const step of [.002,.008,.013,.025,.064])for(const phase of [0,.1,.3,.49,.8]){
  let area=0
  for(let k=-5;k<=5;k++){
    const d=Math.abs((k+phase)*step),r=step/2
    area+=Math.max(0,Math.min(.004,d+r)-Math.max(-.004,d-r))
  }
  assert.ok(Math.abs(area-.008)<1e-8)
}
