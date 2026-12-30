import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {errands} from './errands.mjs'
import {loadFor} from './duties.mjs'
import {linenJoints} from './linen.mjs'

// Exercise the costume without loading a head, environment or renderer.
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('people.js',import.meta.url),'utf8')
const file=require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {identity,costume}',resolveDir:fileURLToPath(new URL('./',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',file.outputFiles[0].text)(lib,require)
const {identity,costume}=lib.exports
const index=errands.kenfig.findIndex(([role])=>role==='porter')
let seed=2166136261
for(const c of 'kenfig/route/'+index)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
const duty=loadFor('kenfig',index,errands.kenfig)
assert.equal(duty.kind,'fruit')

for(const close of [false,true]){
  const make=duty=>costume(T,{...identity('porter',seed),walking:true,duty},close)
  const {body,bones}=make(duty)
  assert.equal(bones.length,17)
  assert.equal(make({site:'kenfig',kind:'cloth'}).bones.length,16)
  assert.equal(make({site:'chepstow',kind:'fruit'}).bones.length,16+linenJoints)
  // Montgomery uses the same seven apples with no handoff. Holding the
  // costume seed fixed lets us compare every original vertex and face.
  const fixed=make({site:'montgomery',kind:'fruit'})
  assert.equal(fixed.bones.length,16)
  const a=body.geometry,b=fixed.body.geometry
  assert.deepEqual(a.index.array,b.index.array)
  for(const [name,attr] of Object.entries(a.attributes)){
    if(name!=='skinIndex')assert.deepEqual(attr.array,b.attributes[name].array,name)
  }
  const {skinIndex,skinWeight,_surface}=a.attributes
  const fruit=[],counts={}
  for(let i=0;i<skinIndex.count;i++){
    const joint=skinIndex.getX(i)
    if(joint===16){
      assert.equal(skinWeight.getX(i),1)
      const kind=_surface.getX(i)
      counts[kind]=(counts[kind]??0)+1
      fruit.push(i)
    }
    for(let k=0;k<4;k++){
      const j=skinIndex.array[4*i+k]
      assert.equal(j===16?5:j,b.attributes.skinIndex.array[4*i+k])
    }
  }
  assert.deepEqual(counts,close?{1:88,7:16,0:18}:{1:36})
  // Move once, then replace it exactly. A duplicate apple left in the
  // pile, or a leaf still bound to the palm, would fail these checks.
  const wrist=bones[5],apple=bones[16],p=new T.Vector3(),q=new T.Vector3()
  wrist.position.set(-.226,.98,.332)
  wrist.rotation.set(-.31,0,0)
  const centre=new T.Vector3(0,.98+.112,.332+.005)
  const lift=new T.Vector3(.08,.17,.21)
  for(const amount of [0,1,0]){
    apple.position.copy(wrist.position).addScaledVector(lift,amount)
    apple.quaternion.copy(wrist.quaternion)
    body.updateMatrixWorld(true)
    for(const i of fruit){
      p.fromBufferAttribute(a.attributes.position,i).applyMatrix4(wrist.matrixWorld)
      assert.ok(p.distanceTo(centre)<(_surface.getX(i)===1?.047:.081),'wrong apple')
      p.addScaledVector(lift,amount)
      assert.ok(body.getVertexPosition(i,q).distanceTo(p)<1e-6)
    }
  }
  console.log(close?'full':'compact',fruit.length,'movable vertices, unchanged rest geometry')
}
