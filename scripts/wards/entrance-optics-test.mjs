// Project real entrance landmarks through the viewer's lens at each
// reader breakpoint. No renderer or layout engine needed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {entranceFor} from './entrances.mjs'
import {passage} from './passage.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('./viewer.js',import.meta.url),'utf8')
const lens=source.slice(source.indexOf('  function optics('),source.indexOf('  let steering='))
const point=(x,y,z)=>new T.Vector3(x,z,-y)
// CSS widths, heights, bottom of the era switch and top of the reading sheet.
const frames=[[320,541,166,296],[320,568,166,318],[375,667,166,399],
  [360,681,189,335],[360,740,189,380],
  [412,763,189,397],[390,844,189,458],[430,932,189,538],
  [768,1024,189,630],[500,660,166,394],[820,650,166,386]]
const {ruins}=runInNewContext(await readFile(new URL('../../assets/ruins.js',import.meta.url),'utf8')+';catalogue',{})
const template=await readFile(new URL('./view.html',import.meta.url),'utf8')
// Navigating to a matching id inside a details element opens it, hiding the stop.
const menus=template.match(/<details\b[\s\S]*?<\/details>/g).join(' ')
const sites=ruins.filter(r=>r.preview?.endsWith('/Explore.html'))
for(const {id} of sites){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  for(const [key] of site.views)assert.ok(!menus.includes('id="'+key+'"'),id+' #'+key+' bookmark collision')
  const {eye,look,zoom=.84}=site.entrance
  const {at,front,h:height,width}=passage(site)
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
      assert.deepEqual(camera.position,point(...eye))
      return [camera.zoom,camera.view.offsetY/h]
    }
    const ordinary=Math.min(zoom,Math.max(.47,w/h*1.28))
    frame()
    function visible(name,coords){
      const p=point(...coords).project(camera)
      const x=w*(1+p.x)/2,y=h*(1-p.y)/2
      assert.ok(x>3&&x<w-3&&y>top+3&&y<bottom-3,id+' '+w+'×'+h+' '+name+' at '+[x,y])
    }
    visible('threshold',at(0,front,0))
    visible('crown',id==='kenfig'?at(0,front-.034,height+1.688):
      at(0,front-.16,Math.min(height,2.9+width/2+.37)))
    if(id==='chepstow'){
      const drums=site.towers.filter(t=>t[1]>109)
      assert.equal(drums.length,2)
      for(const [,x,y,diameter] of drums){
        const r=diameter/2
        for(let i=0;i<32;i++){
          const a=i*Math.PI/16
          visible('drums',[x+r*Math.cos(a),y+r*Math.sin(a),5])
        }
      }
    }
    if(id==='harlech')visible('wood to stone',[53.7,0,0])
    context.walking=true
    const last=frame()
    context.walking=false
    context.arrived=true
    assert.deepEqual(frame(),last)
    assert.deepEqual(last,w>=h?[zoom,.045]:[ordinary,.134])
    context.arrived=false
    context.fly=true
    assert.deepEqual(frame(),[1,0])
    assert.equal(camera.view.offsetX,0)
    // At two later stops the features are well away from the sight line.
    const detail=id==='candleston'?['cellar',[[15,-14.26,.55],[16.92,-14.26,1.45],
      [18.55,-11.16,.74],[18.55,-13.08,1.48]]]:
      id==='kidwelly'?['lodgings',[[12.74,-25.83,0],[12.74,-35.36,7.6],
        [5.9,-35.7,0],[5.9,-35.7,15.14]]]:null
    if(detail){
      const [key,anchors]=detail,index=site.views.findIndex(v=>v[0]===key)
      const [,,from,target]=site.views[index]
      const empty=new Map()
      Object.assign(context,{index,views:site.views,site:{...site,landmarks:site.views.length},
        entrance:false,fly:false,porter:{},handlers:empty,wagons:empty,exchange:null,
        document:{body:{classList:{contains:()=>false}}}})
      camera.position.copy(point(...from))
      camera.lookAt(point(...target))
      camera.updateMatrixWorld()
      context.lens()
      for(const coord of anchors)visible(key,coord)
      camera.position.copy(point(...eye))
      camera.lookAt(point(...look))
      camera.updateMatrixWorld()
    }
  }
  const context={camera,site,id,innerWidth:1366,innerHeight:768,entrance:true,arrived:false,fly:false,walking:false,clearTimeout}
  runInNewContext(lens,context)
  context.lens()
  assert.equal(camera.zoom,zoom)
  assert.equal(camera.view.offsetX,-.105*1366)
  assert.equal(camera.view.offsetY,.045*768)
}
console.log(sites.length,'entrances ×',frames.length,'reader layouts. Desktop, flight and interior endpoints preserved.')
