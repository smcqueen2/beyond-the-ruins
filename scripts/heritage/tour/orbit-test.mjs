// A short rightward drag at Abergavenny's passage used to put the eye
// inside the upper masonry. Check the real lighter viewer and phase cut.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readJSON,root} from '../../community/content.mjs'
import {court} from '../placement.mjs'

const ogmore = join(root,'castles/ogmore/threejs')
const {buildSync} = createRequire(join(ogmore,'package.json'))('esbuild')
const bundle = buildSync({
  stdin:{resolveDir:import.meta.dirname,contents:`
    export {Scene} from 'three'
    export {architecture,position} from '../architecture.js'
    export {viewpoint} from './camera.js'
  `},
  nodePaths:[join(ogmore,'node_modules')],platform:'node',bundle:true,write:false
})
const source = name=>readJSON(join(root,'sites/abergavenny'),name)
const files = {'scene.json':source('scene.json'),'terrain.json':source('terrain.json')}
const {column} = court(files['scene.json'],files['terrain.json'])
const context = {fillRect(){},getImageData(){return {data:[]}},putImageData(){}}
const doc = {body:{hasAttribute:()=>false},createElement:()=>({getContext:()=>context})}
const lib = {}
new Function('module','document','location','fetch',bundle.outputFiles[0].text)(
  lib,doc,{search:'?lite'},async path=>({ok:true,json:()=>files[path]}))
const {Scene,architecture,position,viewpoint} = lib.exports
const environment = Object.assign(()=>({}),{fabric:true})
const model = await architecture(new Scene(),false,environment)
const canvas = Object.assign(new EventTarget(),{clientWidth:960,clientHeight:600,
  ownerDocument:new EventTarget(),style:{}})
const lens = viewpoint(canvas,model,()=>{},{},[])
const {control,camera:{position:eye}} = lens
const first = position(model.views.find(v=>v.key==='passage').eye)
const inWall = ()=>column(eye.x,-eye.z).some(([lo,hi,m])=>m==='coursed' && eye.y>lo && eye.y<hi)
for (const amount of [1,0,.01,.99,1]) {
  model.era(amount>.5 ? 'past' : 'present',amount)
  lens.set('passage')
  assert(eye.distanceTo(first)<1e-6)
  control.dispatchEvent({type:'start'})
  for (let n=0;n<4;n++) {
    control.rotateLeft(2*Math.PI*7/canvas.clientHeight)
    if (amount>.5) assert(!inWall())
  }
  control.dispatchEvent({type:'end'})
  assert(eye.distanceTo(first)>.05,'The camera can still move along the wall')
  // The same space is open when that wall is hidden or clipped below the eye.
  assert.equal(inWall(),amount<.5)
  if(amount===0){
    model.era('past',1)
    lens.recover()
    assert(!inWall(),'Restoring the passage must leave room for the visitor')
  }
}
console.log('PASS Abergavenny orbit against restored, clipped and absent masonry')
