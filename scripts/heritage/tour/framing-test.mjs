// Exercise the viewer lens and view offset, including the side and stacked readers.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {Script} from 'node:vm'
import {routes} from './routes.mjs'
import {householdWidth} from '../placement.mjs'

const T = createRequire(new URL('../../../castles/ogmore/threejs/package.json',import.meta.url))('three')
const source = await readFile(new URL('./camera.js',import.meta.url),'utf8')
const lens = new Script(source.slice(source.indexOf('  function shot('),source.indexOf('  function set(')))
const position = ([x,y,z])=>new T.Vector3(x,z,-y)
// CSS width, height, era control bottom, opening sheet top and sidebar right.
const layouts = [[412,763,169,457,0],[360,640,151,380,0],[390,844,169,522,0],
  [768,1024,183,652,0],[1280,800,150,704,574],[844,390,102,329,380],[820,930,155,834,440]]
// Independent points from the models. Include the two gate arches, both western
// towers, the five points at Holt and the Tywi below the castle at Dryslwyn.
const anchors = {
  'llansteffan/entrance': [[.695,36.385,43.83],[12.509,30.973,43.94]],
  'oystermouth/entrance': [[11.264,-34.621,16.26],[20.327,-30.395,16.26]],
  'abergavenny/spur': [[-9.92,-11.509,34.091],[-8,2,33]],
  'ewloe/hollow': [[-46.2,-1.9,23],[0,-4,27]],
  'holt/dee': [[13.999,17.946,24.85],[-14.006,17.946,24.6],[-21.909,-6.981,24.32],
    [.048,-23.539,25.01],[22.046,-7.348,24.97]],
  'dryslwyn/tywi': [[0,0,51],[0,-108,0]],
  'weobley/marsh': [[17.98,-3.963,47],[-10,-12,54]]
}
let corrected = 0, unchanged = 0
for (const [id,{entrance,portraitWidth={},portraitDistance}] of Object.entries(routes)) {
  const {views:list,parts} = JSON.parse(await readFile(new URL('../../../sites/'+id+'/scene.json',import.meta.url)))
  const views = new Map(list.map(v=>[v.key,v]))
  views.set('entrance',entrance)
  // A clear starting eye can still turn through the adjoining chamber.
  // Check the entire orbit against both eras' oriented part bounds.
  if (id==='llawhaden') assert(entrance.orbitLimits?.guests)
  for (const [key,radius] of Object.entries(entrance.orbitLimits??{})) {
    const {eye,look} = views.get(key)
    const distance = position(eye).distanceTo(position(look))
    assert(distance*Math.max(1,portraitDistance[key]??1)<=radius,id+'/'+key+' initial orbit')
    for (const {at,rotate=0,pitch=0,size:[w,d,h]} of parts) {
      const centre = position(look).sub(position(at))
        .applyAxisAngle(new T.Vector3(0,1,0),-rotate*Math.PI/180)
        .applyAxisAngle(new T.Vector3(0,0,1),-pitch*Math.PI/180)
      const bounds = new T.Box3(new T.Vector3(-w/2,0,-d/2),new T.Vector3(w/2,h,d/2))
      assert(bounds.distanceToPoint(centre)>radius+.12,id+'/'+key+' turn near '+at)
    }
  }
  const opening = ['entrance',list[0].key]
  for (const name of Object.keys(entrance.frames??{})) assert(opening.includes(name),id+'/'+name)
  for (const name of opening) for (const [width,height,top,bottom,side] of layouts) {
    const label = id+'/'+name+' '+width+'×'+height
    const guide = entrance.frames?.[name]
    const sheet = bottom-(!side && name!=='entrance' ? 78+(guide?.tall ? 38 : 0) : 0)
    const ownerDocument = {
      body:{dataset:{stop:name},classList:{contains:()=>false}},
      getElementById:key=>({getBoundingClientRect:()=>key==='tour' ? {right:side||width,top:sheet} : {bottom:top}})
    }
    const camera = new T.PerspectiveCamera(48,width/height,.045,15000)
    const ctx = {canvas:{clientWidth:width,clientHeight:height,ownerDocument},T,camera,
      newport:id==='newport',views,placements:[],householdWidth,portraitDistance,portraitWidth,position}
    lens.runInNewContext(ctx)
    const shot = ctx.shot(name)
    const view = views.get(name)
    const expected = position(view.look).lerp(position(view.eye),width/height<.94 ? portraitDistance[name]??1 : 1)
    assert(shot.from.distanceTo(expected)<1e-6 && shot.look.distanceTo(position(view.look))<1e-7,label)
    const offset = ctx.shift(name,false)
    if (!guide || (side ? guide.phone : guide.side)) {
      const x = !side ? 0 : ctx.newport && name==='entrance' ? -.082 : height<=510 ? -.085 : name==='usk' ? -.035 : -.08
      assert.equal(offset.x,x,label)
      unchanged++
      continue
    }
    ctx.frame(shot.fov,offset)
    camera.position.copy(shot.from)
    camera.lookAt(shot.look)
    camera.updateMatrixWorld()
    const visible = point=>{
      const q = point.project(camera)
      const x = (1+q.x)*width/2, y = (1-q.y)*height/2
      assert(x>side+4 && x<width-4 && y>top+4 && y<sheet-4,label+' at '+[x,y])
    }
    const [x0,y0,x1,y1] = guide.box
    const span = 2*Math.tan(24*Math.PI/180)
    for (const x of [x0,x1]) for (const y of [y0,y1])
      visible(new T.Vector3(x*span,-y*span,-1).applyMatrix4(camera.matrixWorld))
    for (const p of anchors[id+'/'+name]??[]) visible(position(p))
    corrected++
  }
}
console.log(corrected+' opening compositions checked, '+unchanged+' original layouts retained.')
