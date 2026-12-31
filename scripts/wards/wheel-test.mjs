import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'

// Exercise the viewer's actual orbit handlers and lens reset with the shipped
// controls. A virtual clock avoids timing dependencies and needs no WebGL.
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {OrbitControls}=require('three/addons/controls/OrbitControls.js')
const {PerspectiveCamera}=require('three')
const source=await readFile(new URL('./viewer.js',import.meta.url),'utf8')
const lens=source.slice(source.indexOf('  let wheel='),source.indexOf('  let steering='))
const orbit=source.slice(source.indexOf("  control.addEventListener('change'"),source.indexOf("  $('#tour').onclick"))
const travel=source.match(/const travelling=.*/)[0]
const canvas=Object.assign(new EventTarget(),{style:{},ownerDocument:new EventTarget()})
const camera=new PerspectiveCamera()
camera.position.z=12
const control=new OrbitControls(camera,canvas),timers=new Map()
let id=0,requested=false
const state={
  camera,control,canvas,innerWidth:1366,innerHeight:768,entrance:true,walking:false,moving:false,
  lite:false,stop(){},optics:()=>[1,0,0],request(){requested=true},
  setTimeout(callback,delay){assert(delay>0&&delay<500);timers.set(++id,callback);return id},
  clearTimeout(key){timers.delete(key)}
}
const active=runInNewContext(lens+orbit+'\nfunction active(){'+travel+';return travelling}\nactive',state)
const zoom=()=>canvas.dispatchEvent(Object.assign(new Event('wheel',{cancelable:true}),{deltaMode:0,deltaY:-26}))
for(let i=0;i<14;i++){
  assert.equal(zoom(),false)
  assert(requested&&active())
  assert.equal(timers.size,1)
  requested=false
}
assert(camera.position.z<12)
timers.get(id)()
timers.clear()
assert(requested&&!active())
zoom()
state.lens()
assert(!active()&&!timers.size)
control.enabled=false
zoom()
assert(!active()&&!timers.size)
control.enabled=true
state.lite=true
zoom()
assert(!active()&&!timers.size)
control.dispose()
console.log('Wheel zoom groups preview frames, restores still quality and respects lens changes, flight and lite mode')
