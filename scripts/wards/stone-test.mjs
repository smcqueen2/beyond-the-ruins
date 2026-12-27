import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {rings} from './coursing.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url)),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three'),sharp=require('sharp')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:join(root,'scripts/wards'),contents:"export {stonework} from './stone.js';export {bindBounce} from './bounce.js';export {surfaces} from '@og/surfaces.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'wards',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(root,'scripts/wards/level.js')}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {stonework,surfaces,bindBounce}=lib.exports
const tex={}
for(const name of ['old_stone_wall-Diffuse','old_stone_wall-nor_gl','relief-nor_gl','rock_pitted_mossy-Diffuse','white_plaster_rough_01-Diffuse'])tex[name]=new T.Texture()
const material=new T.MeshStandardMaterial({map:tex['old_stone_wall-Diffuse'],normalMap:tex['old_stone_wall-nor_gl']})
const scale=2.98
Object.assign(material,{surfaceId:0,scaleM:scale})
const scene=new T.Scene(),g=new T.BoxGeometry(),wall=new T.Mesh(g,material),floor=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
const {position,uv}=g.attributes,original=uv.array.slice()
scene.add(wall)
surfaces(scene,tex)
stonework({towers:[],gates:[]},[wall],tex)
function compile(m){
  const shader={...T.ShaderLib.standard,uniforms:{}}
  m.onBeforeCompile(shader)
  return shader
}
// Compile against the actual Ogmore material so changed injection points,
// extra texture lookups or mismatched normal and relief blends fail here.
const plain=compile(material),fs=plain.fragmentShader
assert.equal(plain.uniforms.grainMap.value,tex['rock_pitted_mossy-Diffuse'])
assert.equal(plain.uniforms.reliefMap.value,tex['relief-nor_gl'])
assert.equal(fs.match(/textureLod\(grainMap,/g).length,2)
assert.equal(fs.match(/texture2D\(reliefMap,/g).length,4)
assert.equal(fs.match(/float areaMix=/g).length,1)
for(const pair of ['leftBed,rightBed','wallA,wallB','texture2D(normalMap,stoneUV),texture2D(normalMap,patched)']){
  assert.ok(fs.includes('mix('+pair+',areaMix)'))
}
// Check the branch selected for the wall. The object-space branch comes
// first in Three's shader chunk and is not used for these tangent maps.
assert.equal(material.normalMapType,T.TangentSpaceNormalMap)
const tangent=fs.split('#elif defined( USE_NORMALMAP_TANGENTSPACE )')[1].split('#elif')[0]
assert.match(tangent,/vec3 mapN = mix\(texture2D\(normalMap,stoneUV\),texture2D\(normalMap,patched\),areaMix\)/)
assert.doesNotMatch(tangent,/vNormalMapUv/)
assert.ok(fs.includes('normalScale*(1.-.61*wash)')&&fs.includes('nearStone*(1.-wash)'))
assert.ok(fs.includes('stoneUV=vMapUv+runShift')&&fs.includes('patched=vMapUv+vec2(.406+.046*p.x,.173+.072*vMapUv.y)-runShift'))
assert.doesNotMatch(fs,/skyFace/)
const atlas=new Uint16Array(2*position.count).fill(310)
const meta={width:32,height:32,ranges:[[0,position.count,g.index.count]],ground:{x:1,y:1,width:6,bound:10}}
const maps={meta,uv:atlas,sky:new T.Texture(),sun:new T.Texture()}
const bounce=bindBounce(maps,[wall],floor)
const {uniforms,fragmentShader}=compile(material)
assert.equal(uniforms.wardSky.value,maps.sky)
assert.equal(uniforms.wardBounce.value,maps.sun)
assert.match(fragmentShader,/if\(wardMix>0[.] && wardCoord.z>.999\)[^}]*normal-nonPerturbedNormal[^}]*energy\*=[^}]*float bounce=dot\(solar\*solar,wardSun\)/)
assert.doesNotMatch(compile(floor.material).fragmentShader,/skyFace/)
bounce.set(0,1)
assert.equal(uniforms.wardMix.value,0)
assert.deepEqual(uniforms.wardSun.value.toArray(),[0,1,0])
assert.deepEqual(g.attributes.energyUV.array,atlas)
assert.deepEqual(uv.array,original)

// A bilinear colour derivative is affine within each mip cell. Its
// maximum norm is bounded by the four corners, including wrap seams.
// Compare the two shifts with the original UV gradient in repeats/metre.
const routes=JSON.parse(await readFile(join(root,'scripts/wards/routes.json')))
let limit=1/(scale*Math.SQRT2) // plan + course height on oblique reveals
for(const id of Object.keys(routes)){
  const site=(await import(new URL('../../castles/'+id+'/scene.mjs',import.meta.url))).default
  for(const e of rings(site,scale))limit=Math.min(limit,e.frequency)
}
const large=await sharp(join(og,'assets/rock_pitted_mossy-Diffuse.jpg')).resize({width:2048,withoutEnlargement:true}).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer()
const compact=await sharp(large).resize({width:1024,withoutEnlargement:true}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer()
const linear=Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(new T.Color(i/255,0,0),T.SRGBColorSpace).r)
const n=32
assert.ok(fs.includes('courseHeight=2.98*vMapUv.y')&&fs.includes('textureSize(grainMap,0).x>1024?6.:5.'))
assert.ok(fs.includes('spreading-grain.g+.125*(rightBed.r-leftBed.r)+.17*(salt-.56)+.05*(rough-.342)'))
assert.ok(fs.includes('vec2(.058*P.x+.026*P.z-.021*courseHeight,.054*P.z-.022*P.x+.071*courseHeight)'))
assert.ok(fs.includes('runShift=(grain-vec2(.56,.342))*vec2(.20,.12)'))
for(const data of [large,compact]){
  const {data:pixels,info:{width,height}}=await sharp(data).flip().raw().toBuffer({resolveWithObject:true})
  assert.ok(width===height&&[1024,2048].includes(width))
  const k=width/n,r=new Float64Array(n*n),g=new Float64Array(n*n)
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const i=Math.floor(y/k)*n+Math.floor(x/k),j=3*(y*width+x)
    r[i]+=linear[pixels[j]]/(k*k)
    g[i]+=linear[pixels[j+1]]/(k*k)
  }
  const mean=a=>a.reduce((v,s)=>v+s)/a.length
  assert.ok(Math.abs(.17*(mean(r)-.56)+.05*(mean(g)-.342))<.001)
  let peak=0
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(const i of [0,1])for(const j of [0,1]){
    function slope(a,shift){
      const at=(u,v)=>a[((y+v)%n)*n+(x+u)%n]
      const u=n*shift*(at(1,j)-at(0,j)),v=n*shift*(at(i,1)-at(i,0))
      return [.058*u-.022*v,.026*u+.054*v,-.021*u+.071*v]
    }
    const [a,b,c]=slope(r,.20),d=slope(g,.12)
    peak=Math.max(peak,Math.hypot(a,b,c,...d),Math.hypot(.046*.82-a,.046*.59-b,c,...d))
  }
  assert.ok(peak<limit*.9)
  console.log(data===large?'Desktop':'Compact','stone shift',peak.toFixed(3),'below',limit.toFixed(3),'repeats/m')
}
