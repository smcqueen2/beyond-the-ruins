import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'

const root=fileURLToPath(new URL('../../',import.meta.url)),og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:join(root,'scripts/wards'),contents:"export {stonework} from './stone.js';export {reveal} from './restoration.js';export {surfaces} from '@og/surfaces.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'wards',setup(api){
    api.onLoad({filter:/restoration[.]js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {reveal}'}))
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(root,'scripts/wards/level.js')}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {stonework,surfaces,reveal}=lib.exports
const tex={}
for(const name of ['old_stone_wall-Diffuse','old_stone_wall-nor_gl','relief-nor_gl','rock_pitted_mossy-Diffuse','white_plaster_rough_01-Diffuse'])tex[name]=new T.Texture()
const material=new T.MeshStandardMaterial({map:tex['old_stone_wall-Diffuse'],normalMap:tex['old_stone_wall-nor_gl']})
const scale=2.98
Object.assign(material,{surfaceId:0,scaleM:scale})
const scene=new T.Scene(),g=new T.BoxGeometry(),wall=new T.Mesh(g,material),floor=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())

scene.add(wall)
surfaces(scene,tex)
stonework({towers:[],gates:[]},[wall],tex)
function compile(m){
  const shader={...T.ShaderLib.standard,uniforms:{}}
  m.onBeforeCompile(shader)
  return shader
}
const original=compile(material),uniforms={restored:{value:0}}
reveal(material,true,uniforms)
const visual=compile(material)
const fragment=visual.fragmentShader
assert.equal(visual.uniforms.restored,uniforms.restored)
assert.equal(visual.uniforms.grainMap.value,original.uniforms.grainMap.value)
assert.equal(Object.keys(visual.uniforms).length,Object.keys(original.uniforms).length+1)
for(const line of ['belowLip=crest-ruinPoint.y','float mossCover=0.','float colonies=','float pale=','roughnessFactor=mix(roughnessFactor,.97,mossCover)']){
  assert.ok(fragment.includes(line),line)
}
assert.ok(!fragment.includes('floor(ruinPoint*18.)'))
assert.ok(fragment.indexOf('float mossCover')>fragment.indexOf('float seam='))
assert.ok(fragment.indexOf('roughnessFactor=mix')>fragment.indexOf('float mossCover'))
assert.ok(fragment.indexOf('float mossCover')<fragment.indexOf('float colonies'))
assert.equal((fragment.match(/if\(restored<1\.\)/g)||[]).length,2)
for(const [mat,stone] of [[floor.material,true],[new T.MeshDepthMaterial(),true],[new T.MeshStandardMaterial(),false]]){
  reveal(mat,stone,uniforms)
  const pass=compile(mat)
  assert.ok(!pass.fragmentShader.includes('mossCover'))
  assert.equal(pass.uniforms.restored,uniforms.restored)
  assert.ok(pass.fragmentShader.includes('if(ruinPoint.y>mix(crest,upperLimit,restored))discard;'))
}
console.log('Filtered lichen uses the existing wall scan and leaves the stone depth cut and other materials unchanged.')
