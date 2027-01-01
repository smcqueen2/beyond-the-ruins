import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'

const dir=import.meta.dirname,og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const {outputFiles}=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:`
    export {ground} from './ground.js'
    export {rainOnTracks} from './rain-on-tracks.js'
    export {drift} from './track-bends.js'`},
  alias:{'@og':join(og,'src')},bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const lib={}
new Function('module','require',outputFiles[0].text)(lib,require)
const {ground,rainOnTracks,drift}=lib.exports

// Check the complete surface hook, including the separate gravel floors.
// The test patch sits well below the roads so no stones are scattered.
const geometry=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2).translate(0,-100,0)
const positions=geometry.attributes.position.array.slice()
function shader(material){
  const s={...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(s)
  return s
}
const ids=Object.keys(require(join(dir,'routes.json')))
for(const id of ids){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const scene=new T.Scene()
  scene.fog=new T.FogExp2(0xb9c6d0,.00365)
  for(const lite of [false,true]){
    const land=new T.Mesh(geometry,new T.MeshStandardMaterial())
    const floor=new T.Mesh(geometry,new T.MeshStandardMaterial())
    floor.material.surfaceId=21
    const lanes=ground(site,land,lite)
    rainOnTracks(site,scene,land,[floor],{},{modest:lite,lite,screen:!lite})
    const {uniforms,fragmentShader:f}=shader(land.material)
    assert.equal(uniforms.lanes.value,lanes)
    // The same road projection must reach the foreground in both tiers.
    // In particular, do not specialise the fragment program on the
    // oblique approach that turned the grass black on Denbigh's lite view.
    if(id==='denbigh'){
      assert.deepEqual(uniforms.vergePath.value,[42.2,-77.6372,.5,-.866])
      assert.equal(uniforms.vergeHalf.value,1.65)
      assert.match(f,/dot\(landPos\.xz-vergePath\.xy,vergePath\.zw\)/)
      assert.match(f,/vec2\(-vergePath\.w,vergePath\.z\)/)
      assert.doesNotMatch(f,/77\.6372/)
    }
    assert.equal(f.includes('uniform vec4 vergePath'),!!uniforms.vergePath)
    assert.equal(f.includes('uniform float vergeHalf'),!!uniforms.vergePath)
    assert(lanes.image.data.some((x,k)=>!(k%2)&&x>220),id)
    assert.deepEqual(geometry.attributes.position.array,positions)
    assert.doesNotMatch(shader(floor.material).fragmentShader,/wheelCover|sodLight/)
    assert.equal(f.includes('wheelCover'),!lite)
    assert.equal(f.includes('sodLight'),!lite)
    if(lite)continue
    // Wet soil and broken grass share a continuous boundary, including
    // where the broad road trace extends beyond the wheel impressions.
    const margin=f.indexOf('float closeLane='),water=f.indexOf('float levelBed=')
    assert(margin>f.indexOf('vec3 body=mix(')&&water>margin)
    assert(f.indexOf('vec2 sodStep=')<f.indexOf('if(earthReach>'))
    const shoulder=f.slice(margin,water)
    assert.match(shoulder,/max\(earthWear,clamp\(trace.x,0\.,1\.\)\*endWear\)/)
    assert.match(shoulder,/tilt\+=.*lipShade/)
    assert.doesNotMatch(shoulder,/texture|uniform|dFdx|dFdy/)
    assert.match(f,/mix\(moss,mud,tread\)\*sodLight,earthReach/)
    const start=f.indexOf('float wheelSpan='),stop=f.indexOf('#include <lights_physical_fragment>')
    assert(start>f.indexOf('normal=normalize(mix(normal,poolN,earthPool))')&&stop>start)
    const part=f.slice(start,stop)
    assert.match(part,/earthReach\*endWear\*\(1\.-earthPool\)/)
    assert.match(part,/vec3\(tilt.x,0\.,-tilt.y\)/)
    assert.equal(part.match(/textureLod\(lanes,/g)?.length,4)
    assert.doesNotMatch(part,/uniform|dFdx|dFdy|texture2D/)
  }
}

// Sample the real quantised wheel map in plan metres. Both edges of a
// groove must tilt toward its centre, and the outer lip must turn away.
let edges=0
for(const [c,s] of [[1,0],[0,1],[-.8,.6]]){
  const a=-20*c,b=-20*s
  const site={id:'lane',terrain:'hill',radius:[50,50],gates:[],paths:[[a,b,-a,-b,4]]}
  const material=new T.MeshStandardMaterial()
  const {width:n,data}=ground(site,{material}).image
  const {x,y,z}=shader(material).uniforms.boundsXY.value
  const at=(i,j)=>data[2*(i+n*j)]/255
  function sample(e,north){
    const u=(e-x)*n/z-.5,v=(north-y)*n/z-.5,i=Math.floor(u),j=Math.floor(v)
    const row=k=>at(i,k)*(1-u+i)+at(i+1,k)*(u-i)
    return row(j)*(1-v+j)+row(j+1)*(v-j)
  }
  for(let along=10;along<=30;along++)for(const side of [-1,1])for(const edge of [-1,1]){
    const centre=.73*side-drift(a,b,along)
    function tilt(offset){
      const u=a+c*along+s*(centre+offset),v=b+s*along-c*(centre+offset)
      const dx=sample(u+.085,v)-sample(u-.085,v),dy=sample(u,v+.085)-sample(u,v-.085)
      return edge*(s*dx-c*dy)*(.182*sample(u,v)-.047)/.17
    }
    assert(tilt(.127*edge)<-.1)
    assert(tilt(.26*edge)>0)
    edges++
  }
}
console.log(ids.length,'sites on both profiles and',edges,'rolling shoulders on axial and oblique tracks.')
