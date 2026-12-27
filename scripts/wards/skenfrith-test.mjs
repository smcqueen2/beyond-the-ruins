import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import record from '../../castles/skenfrith/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:[
    "export {keepStair,keepBank} from './skenfrith.js'",
    "export {flightGround} from './outcrops.js'",
    "export {landscape} from './landscape.js'",
    "export {construct} from './fabric.js'",
    "export {scene,tex} from '@og/model.js'"
  ].join('\n')},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'keep',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {keepStair,keepBank,construct,flightGround,scene,tex,landscape}=lib.exports
for(const name of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[name]=new T.Texture()
const site={id:'skenfrith',...record},[,x,y]=site.towers[4]
const {start,count,rise,run,top}=site.stair
construct(site)
const fixed=()=>scene.children.filter(o=>o.isMesh&&!o.userData.option)
const baked=fixed()
keepStair(site,scene)
assert.deepEqual(fixed(),baked)
const joinery=scene.children.find(o=>o.userData.option==='keep-stair')
assert.ok(joinery.castShadow&&joinery.receiveShadow)
assert.equal(joinery.geometry.index.count,4*36)
assert.equal(joinery.material.surfaceId,3)

// Test actual top surfaces of the pitched timbers. Their contact at the
// uphill end must stay inside each 140 mm tread on both sides.
const ray=new T.Raycaster()
function heights(dx,dy){
  ray.set(new T.Vector3(x+dx,9,-y-dy),new T.Vector3(0,-1,0))
  return ray.intersectObject(joinery,false).map(h=>h.point.y)
}
let contacts=0
for(const side of [-1,1]){
  for(let i=0;i<count;i++){
    const h=top-i*rise,v=start+i*run
    const stringer=heights(side*.76,v-.146).find(z=>z<=h)
    assert.ok(stringer>h-.14&&stringer<h-.06,'Unhandled tread '+i)
    if(i%4===0||i===count-1){
      const rail=heights(side*.83,v)[0]
      assert.ok(rail>h+.88&&rail<h+.88+.126,'Handrail meets the post')
    }
    contacts++
  }
  for(let i=0;i<=300;i++){
    const v=(count-1)*run*i/300
    const z=heights(side*.83,start+v)[0]
    assert.ok(Math.abs(z-(top+.975-v*rise/run))<.004,'Gap along the rail')
  }
}

let samples=0
for(const modest of [false,true]){
  const ground=landscape(site,modest),bank=keepBank(site,ground)
  const floor=flightGround(ground.height,bank)
  assert.equal(bank.material,ground.land.material)
  for(const [outline,z] of site.courts)for(const [u,v] of outline){
    const rise=floor(u,v)-z
    assert.ok(rise>.004&&rise<.15,'Cover the stepped fill without burying the tower')
    samples++
  }
  for(let i=0;i<96;i++){
    const u=x+10.5*Math.cos(i),v=y+10.5*Math.sin(i)
    assert.equal(floor(u,v),ground.height(u,v))
  }
}
console.log('Skenfrith',contacts,'stringer contacts, 602 rail positions and',samples,'bank edges')
