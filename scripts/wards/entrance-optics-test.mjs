// Project real entrance landmarks through the viewer's lens at the two
// phone layouts and a portrait tablet. No renderer or layout engine needed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {entranceFor} from './entrances.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('./viewer.js',import.meta.url),'utf8')
const lens=source.slice(source.indexOf('  function optics('),source.indexOf('  let steering='))
const point=(x,y,z)=>new T.Vector3(x,z,-y)
// CSS widths, heights, bottom of the era switch and top of the reading sheet.
const frames=[[320,541,166,296],[320,568,166,318],[375,667,166,399],
  [360,681,189,335],[360,740,189,380],
  [390,844,189,458],[430,932,189,538],[768,1024,189,630]]
for(const id of ['kenfig','criccieth','rhuddlan','harlech']){
  const site={entrance:entranceFor(id)}
  const {eye,look,zoom=.84}=site.entrance
  const {gates}=(await import('../../castles/'+id+'/scene.mjs')).default
  const [x,y,,depth,height,angle=0,z=0,width]=gates[0]
  const bearing=angle*Math.PI/180,d=depth/2
  const camera=new T.PerspectiveCamera(48,1,.08,2000)
  camera.position.copy(point(...eye))
  camera.lookAt(point(...look))
  camera.updateMatrixWorld()
  for(const [w,h,top,bottom] of frames){
    const context={camera,site,id,T,innerWidth:w,innerHeight:h,entrance:true,arrived:false,
      fly:false,walking:false,clearTimeout,ease:t=>t,walkTime:1,walkSeconds:1,move:{to:-1}}
    runInNewContext(lens,context)
    const frame=()=>{
      context.lens()
      assert.equal(camera.aspect,w/h)
      assert.equal(camera.view.offsetX,0)
      assert.deepEqual(camera.position,point(...eye))
      return [camera.zoom,camera.view.offsetY/h]
    }
    const ordinary=Math.min(zoom,Math.max(.47,w/h*1.28))
    const outside=frame()
    if(id==='harlech')assert.deepEqual(outside,[ordinary,.134])
    else{
      const pixel=(level,s=d)=>{
        const p=point(x+s*Math.sin(bearing),y-s*Math.cos(bearing),z+level)
        return h*(1-p.project(camera).y)/2
      }
      // Kenfig's gate merlons, or the outer arch of the taller gatehouses.
      const high=id==='kenfig'?pixel(height+1.688,d+.034):pixel(2.9+width/2+.37,d+.16)
      assert.ok(high>top+3,id+' '+w+'×'+h+' top '+high)
      assert.ok(pixel(0)<bottom-3,id+' '+w+'×'+h+' foot '+pixel(0))
    }
    context.walking=true
    const last=frame()
    context.walking=false
    context.arrived=true
    assert.deepEqual(frame(),last)
    assert.deepEqual(last,[ordinary,.134])
    context.arrived=false
    context.fly=true
    assert.deepEqual(frame(),[1,0])
  }
  const context={camera,site,id,innerWidth:1366,innerHeight:768,entrance:true,arrived:false,fly:false,walking:false,clearTimeout}
  runInNewContext(lens,context)
  context.lens()
  assert.equal(camera.zoom,zoom)
  assert.equal(camera.view.offsetX,-.105*1366)
  assert.equal(camera.view.offsetY,.045*768)
}
console.log('Entrance landmarks clear phone controls. Desktop, flight and interior endpoints preserved.')
