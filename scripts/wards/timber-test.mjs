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
  stdin:{resolveDir:input,contents:"export {approach} from './approach.js';export {timber} from './timber.js';export {tex} from '@og/model.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'bridge',setup(api){
    api.onLoad({filter:/watchman\.js$/},()=>({contents:'export const steelLight={value:0}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {approach,timber,tex}=lib.exports
for(const name of ['medieval_wood-Diffuse','medieval_wood-nor_gl','old_stone_wall-Diffuse','old_stone_wall-nor_gl','relief-nor_gl'])tex[name]=new T.Texture()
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
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
  material.onBeforeCompile(shader)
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
