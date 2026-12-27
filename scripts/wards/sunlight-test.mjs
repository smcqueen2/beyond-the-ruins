import assert from 'node:assert/strict'
import {sunlight} from './sunlight.mjs'

const rock={castShadow:true,isMesh:true},figure={castShadow:true,isMesh:true}
const light={castShadow:true},lake={isMesh:true}
let objects=[rock,light,lake]
const scene={traverseVisible:visit=>objects.forEach(visit)}
const sun={shadow:{map:null}},canvas=new EventTarget()
const update=sunlight(scene,sun,canvas)
function frame(expected,time=0,light='1',gate=1,era='ruin'){
  update(time,light,gate,era)
  assert.equal(sun.shadow.autoUpdate,expected,[time,light,gate,era].join('/'))
}
frame(true)
frame(true)
sun.shadow.map={}
frame(false)
frame(true,0,'2')
frame(false,0,'2')
frame(true)
frame(true,0,'1',1,'building')
frame(true,0,'1',1,'building')
frame(true,0,'1',1,'castle')
function castle(expected,time=0,open=1){frame(expected,time,'1',open,'castle')}
castle(false)
objects.push(figure)
castle(true)
castle(false)
objects[3]={...figure}
castle(true)
objects.pop()
castle(true)
castle(false)
castle(true,.5)
castle(true,.9)
castle(false,.9)
castle(true,.9,.5)
castle(true,.9,0)
castle(false,.9,0)
frame(true,.9,'1',0,'section')
frame(true,.9,'1',0,'section')
castle(true,.9,0)
castle(false,.9,0)
canvas.dispatchEvent(new Event('webglcontextrestored'))
castle(true,.9,0)
castle(false,.9,0)
frame(true,.9,'1',0,'ruin')
frame(false,.9,'1',0,'ruin')
console.log('Sun depth refreshes for lighting, time, gates, cuts, era, model swaps and context restoration')
