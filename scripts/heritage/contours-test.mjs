import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {routes} from './tour/routes.mjs'
import {horizon} from './horizon.mjs'
import {contours} from './contours.mjs'

const size = 61, mid = (size-1)/2
const index = (x,y)=>3*((mid-y)*size+mid+x)
const surface = f=>({size,step:1,heights:Array.from({length:size*size},(_,i)=>f(i%size-mid,mid-Math.floor(i/size)))})
const level = surface(()=>0)
const profile = f=>contours(surface(f),[])
assert.ok(profile((x,y)=>.4*x-1.1*y+5).every(value=>value===0))
const ridge = profile((x,y)=>-Math.abs(x+y))
const hollow = profile((x,y)=>Math.abs(x+y))
assert.ok(ridge[index(0,0)]>90)
assert.notEqual(ridge[index(0,0)],ridge[index(10,10)])
assert.equal(ridge[index(0,0)],-hollow[index(0,0)])

const wall = {type:'box',at:[8,-6,0],size:[10,1,4],rotate:90,phase:'past'}
const tower = {type:'ring',at:[-8,5,-1],size:[14,14,3],thickness:2,phase:'present'}
const above = {...wall,at:[8,-6,.8]}, buried = {...wall,at:[8,-6,-5]}
const ignored = [above,buried,{...wall,pitch:20},{...wall,type:'arch'},{...wall,material:'path'}]
assert.ok(contours(level,ignored).every(value=>value===0))
const contact = contours(level,[wall,tower])
assert.deepEqual(contact,contours(level,[tower,wall]))
const at = (x,y)=>Array.from(contact.slice(index(x,y)+1,index(x,y)+3))
assert.deepEqual(at(8,-10),[127,0])
assert.ok(at(9,-10)[0]<127 && at(9,-10)[0]>at(10,-10)[0])
assert.deepEqual(at(12,-6),[0,0])
assert.deepEqual(at(-8,5),[0,0])
assert.deepEqual(at(-8,11),[0,127])

// The backdrop has no ground survey. The two mesh densities share
// the same near vertices, and everything past their seam is neutral.
const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
let maximum = 0, scenes = 0
for (const id of Object.keys(routes)) {
  const {parts} = require('../../../sites/'+id+'/scene.json')
  const grid = require('../../../sites/'+id+'/terrain.json')
  const regular = contours(grid,parts)
  for (const mobile of [false,true]) {
    const {rings} = id==='newport' ? grid : horizon(id,grid,mobile)
    const count = grid.size**2+(rings?.length || 0)*4*(grid.size-1)
    const field = contours(grid,parts,count)
    assert.deepEqual(field.subarray(0,regular.length),regular,id)
    assert.ok(field.subarray(regular.length).every(v=>v===0),id)
    maximum = Math.max(maximum,field.byteLength)
  }
  for (const [channel,sign] of [[0,1],[0,-1],[1,1],[2,1]]) {
    assert.ok(regular.some((value,i)=>i%3===channel && value*sign>24),id)
  }
  scenes++
}

// Exercise the real grass material with no network or graphics context.
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{contents:"export {groundCover} from './landscape.js'; export {castleFinish} from './finish.js'",
    resolveDir:import.meta.dirname},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
class TextureLoader {
  async loadAsync() { return new T.Texture() }
}
const library = {}
new Function('module','require','document',bundle.outputFiles[0].text)(library,
  id=>id==='three' ? {...T,TextureLoader} : require(id),{body:{hasAttribute:()=>false}})
const {groundCover,castleFinish} = library.exports
const compile = material=>{
  const shader = {...T.ShaderLib.standard,uniforms:{}}
  material.onBeforeCompile(shader)
  return shader
}
for (const fabric of [true,false]) {
  const finish = await castleFinish([],false,null,level,fabric)
  const material = finish.make('grass','#879664')
  const before = compile(material)
  const base = new T.Mesh(new T.PlaneGeometry(60,60,60,60),material)
  const apron = new T.Mesh(new T.PlaneGeometry(),material)
  base.add(apron)
  const era = groundCover(base,level,[tower,wall])
  const after = compile(material)
  assert.deepEqual(base.geometry.attributes.bankCover.array,contact)
  assert.ok(base.geometry.attributes.bankCover.normalized)
  assert.ok(apron.geometry.attributes.bankCover.array.every(v=>v===0))
  assert.match(after.vertexShader,/vBank = vec2/)
  assert.match(after.fragmentShader,/#define BANK_COVER/)
  assert.deepEqual(Object.keys(after.uniforms).sort(),[...Object.keys(before.uniforms),'rebuilt'].sort())
  for (const [phase,t,value] of [['present',undefined,0],['past',.31,.31],['past',undefined,1],['present',.31,.31]]) {
    era(phase,t)
    assert.equal(after.uniforms.rebuilt.value,value)
  }
}
console.log('PASS terrain shoulders, hollows and wall contact at both densities and in both eras',{scenes,maximum})
