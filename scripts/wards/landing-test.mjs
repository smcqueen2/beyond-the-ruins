import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {passage} from './passage.mjs'
import scene from '../../castles/castell-y-bere/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {landing} from './landing.js';export {flightGround} from './outcrops.js';export {landscape} from './landscape.js';export {tex} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'landing',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {landing,landscape,flightGround,tex}=lib.exports
for(const name of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[name]=new T.Texture()

const id='castell-y-bere',site={...scene,id,entrance:entranceFor(id)},walk=passage(site)
const [x,y,X,Y,w,z,,,leaf]=site.paths.find(p=>p[7]==='bridge')
const L=Math.hypot(X-x,Y-y)
assert.equal(landing({id:'white-castle'}),undefined)
for(const modest of [false,true]){
  const {land,height}=landscape(site,modest)
  const lip=landing(site,land),floor=flightGround(height,lip)
  assert.equal(lip.material,land.material)
  const pos=lip.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=((pos.getX(i)-x)*(X-x)+(-pos.getZ(i)-y)*(Y-y))/L
    assert.ok(t<L+leaf-1,'Keep clear of the lifting leaf')
    if(t>=0)assert.ok(pos.getY(i)<z)
  }
  // Front faces from props.js and approach.js, allowing for board gaps.
  function check(a,b,c,d,width,offset,bottom,top){
    const length=Math.hypot(c-a,d-b),u=(c-a)/length,v=(d-b)/length
    const samples=Array.from({length:101},(_,i)=>{
      const side=(i/100-.5)*width
      return floor(a+u*offset-v*side,b+v*offset+u*side)
    })
    assert.ok(samples.every(h=>h>=bottom&&h<top-.005),'Continuous contact across sill, deck face clear')
  }
  check(x,y,X,Y,w,.004,z-.173,z)
  const [a,b,h,c,d,,width]=site.entrance.bridge[0]
  check(a,b,c,d,width,.003,h-.038,h+.06)
  let gap=Infinity
  for(let i=0;i<=200;i++){
    const {eye:[e,n,level]}=walk.pose(i/200)
    if(floor(e,n)>height(e,n))gap=Math.min(gap,level-floor(e,n))
  }
  assert.ok(gap>1&&Number.isFinite(gap),'Entrance walk clears the landing')
}


console.log("Castell y Bere bridge landing verified on both terrain grids")
