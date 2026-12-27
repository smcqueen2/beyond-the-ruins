import * as T from 'three'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'

globalThis.ASSETS={land:readFileSync('assets/land.bin').toString('base64')}
const code=buildSync({stdin:{contents:`
 export {exposure} from './src/shutter.js'
 export {exercise,practiceDuration} from './src/drill.js'
 export {hinge} from './src/joints.js'
`,resolveDir:process.cwd()},platform:'node',bundle:true,packages:'external',write:false})
const mod={}
new Function('module','require',code.outputFiles[0].text)(mod,createRequire(import.meta.url))
const {exposure,exercise,practiceDuration,hinge}=mod.exports
const camera=new T.PerspectiveCamera(48,16/9,.13,2350)
camera.position.set(4.23,9.78,-2.58)
camera.lookAt(7.52,9.72,-2.62)
const shutter=exposure(camera)
const {shutterOpen,blades}=shutter.uniforms
const field=(t,speed)=>{
 shutter.update(t,speed)
 assert.equal(shutterOpen.value,speed>0)
 assert.ok(blades.value.every(p=>p.toArray().every(Number.isFinite)))
 return blades.value
}
const root=new T.Object3D()
const tip=t=>exercise(t,root,hinge).sides[1].tip.applyMatrix4(root.matrix)
let peak=0,worst=0
const dt=1e-5
// The recorded samples are 50 ms apart. Test continuity of blade
// velocity on both sides of each key, leaving release and contact intact.
for(let i=1;i<146;i++){
 const t=i/20
 const kink=tip(t+dt).add(tip(t-dt)).addScaledVector(tip(t),-2).length()/dt
 worst=Math.max(worst,kink)
}
for(let i=0;i<practiceDuration*60;i++){
 const t=i/60
 const p=field(t,1)
 const travel=p[5].distanceTo(p[1])
 peak=Math.max(peak,travel)
 const same=p.map(q=>q.clone())
 field(t,.25)
 if(travel>.035)assert.ok(p[5].distanceTo(p[1])<travel*.32)
 field(t+practiceDuration,1)
 assert.ok(p.every((q,j)=>q.distanceTo(same[j])<1e-6))
}
field(1.43,0)
// Shared wards move the entire performance to another courtyard and
// shift the framing around the reading panel. Compare with a world point.
const yard=new T.Vector3(-14,-8,25)
camera.position.add(yard)
camera.setViewOffset(1200,700,-204,22,1200,700)
shutter.update(1.43,1,yard)
const projected=tip(1.43-1/120).add(yard).project(camera)
assert.ok(Math.abs(blades.value[1].x-(.5+.5*projected.x))<1e-6)
assert.ok(Math.abs(blades.value[1].y-(.5+.5*projected.y))<1e-6)
console.log({peak,worst})
assert.ok(peak>.02&&worst<.025)
