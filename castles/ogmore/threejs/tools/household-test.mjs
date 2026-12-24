import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import * as T from 'three'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const source=buildSync({stdin:{contents:`
 export {household} from './src/household.js'
 export {axis,plan} from './src/model.js'
 export {station,heading} from './src/watchman.js'
 export {surfaceHeight} from './src/land.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',source.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {household,station,heading,axis,plan,surfaceHeight}=mod.exports
const scene=new T.Scene(),pose=household(scene)
const [bridge,length]=axis(plan.bridge)
const [round,cloth]=scene.children
const matrix=new T.Matrix4()
function centre(batch,i){
 batch.getMatrixAt(i,matrix)
 return new T.Vector3().setFromMatrixPosition(matrix)
}
function along(p){return (p.x-bridge.x)*bridge.c-(p.z+bridge.y)*bridge.s}
function deck(p){
 const i=Math.round(along(p)*77/length)
 return 9.243+Math.min(0,i*length/77+3)*.113
}
const minLeaf=JSON.parse(readFileSync('reports/drawbridge-clearance.json')).minX
const margin=minLeaf-(along(station)+.53)
assert.ok(margin>2,'Guard envelope overlaps the lifting deck')
pose(0)
const colors=scene.children.map(m=>m.instanceColor.array.slice())
const counts=scene.children.map(m=>m.count)
const shaft=centre(cloth,cloth.count-5)
assert.ok(Math.abs(shaft.y-1.06-deck(shaft))<.001)
for(const side of [-1,1]){
 const boot=new T.Vector3(.13*side,0,.05*side).applyAxisAngle(new T.Vector3(0,1,0),heading).add(station)
 assert.ok(Math.abs(boot.y-deck(boot))<.001)
}
for(let i=0;i<=140;i++){
 const t=i/10,angle=Math.sin(t)**2
 pose(t,angle)
 const grip=centre(round,round.count-7)
 assert.ok(Math.hypot(grip.x-shaft.x,grip.z-shaft.z)<.002)
 const matrices=scene.children.map(m=>m.instanceMatrix.array.slice())
 pose(t,angle,true)
 for(const [j,m] of scene.children.entries()){
  assert.ok(m.count<counts[j]&&counts[j]<=m.instanceMatrix.count)
  assert.deepEqual(m.instanceColor.array,colors[j])
  assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),matrices[j].slice(0,m.count*16))
 }
 if(t===5){
  const basket=centre(cloth,8)
  assert.ok(Math.abs(basket.y-.155*.97-surfaceHeight(basket.x,-basket.z))<.001)
 }
}
console.log({counts,margin,poses:141,contact:'boots, shaft, grip, basket',stableColours:true})
