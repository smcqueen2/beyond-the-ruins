import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {watchOrbit} from '../../orbit-clearance.js'
import {position} from '../architecture.js'
import {householdWidth} from '../placement.mjs'

export function viewpoint(canvas,model,invalidate,{entrance,portraitDistance,portraitWidth={},approaches},placements) {
  const newport = document.body.hasAttribute('data-newport')
  const camera = new T.PerspectiveCamera(48,1,.045,model.radius*100)
  const control = new OrbitControls(camera,canvas)
  control.enablePan = false
  control.minDistance = .28
  control.maxDistance = Math.max(310,model.radius*6)
  const views = new Map(model.views.map(v=>[v.key,v]))
  views.set('entrance',entrance)
  let key, visit, moved = false, orbiting = false
  const {target} = control
  const eye = camera.position
  const floor = point=>model.terrainHeight(point)+.42
  control.addEventListener('start',()=>{orbiting = moved = true})
  control.addEventListener('change',()=>{
    if (orbiting) {
      const ground = floor(eye)
      if (eye.y < ground) {
        eye.y = ground
        camera.lookAt(target)
      }
    }
    invalidate()
  })
  control.addEventListener('end',()=>{orbiting = false; invalidate()})
  // During an era change both batches can be visible. Respect the same
  // moving cut as the restoration shader, including on the way back.
  const {syncCamera,recover} = watchOrbit(control,model.masonry,undefined,(mesh,point)=>{
    const cut = mesh.material.clippingPlanes?.[0]
    return !cut || cut.distanceToPoint(point)>=0
  },floor)

  // Reserve the unobstructed space between era controls and the reader.
  // Zoom out optically in small rooms rather than placing a camera through
  // the wall. Leave space over hats and below boots on short phone screens.
  function visitWindow() {
    const {clientWidth:w,clientHeight:h} = canvas
    const card = w<=780 && h>510 ? '#tour' : '.navigation'
    // Hidden controls have no bounds during a rotation. Frame the whole
    // canvas until the visitor restores the reader.
    if (!document.querySelector(card).clientHeight || !document.querySelector('header').clientHeight)
      return {scale:1,y:0}
    // In a short landscape view the era controls sit above the text column.
    const top = document.querySelector(h<=510 ? '.tools' : '#eras').getBoundingClientRect().bottom+10
    const bottom = document.querySelector(card).getBoundingClientRect().top-10
    const extent = Math.max(.23,(bottom-top)/h)
    return {scale:2.48/(3.25*2*Math.tan(24*Math.PI/180)*extent),y:.5-(top+bottom)/(2*h)}
  }
  function shot(name,close) {
    const view = close || views.get(name)
    const look = position(view.look), from = position(view.eye)
    const portrait = camera.aspect < .94
    // Widen the lens inside instead of pulling the eye through a wall.
    const cast = placements.find(p=>p.key===name)
    const minimum = name==='kitchen' || name==='entrance' && !newport ? 1.05 : .87
    const span = householdWidth(view,cast,shift(name,false).x)
    const horizontal = close ? .84 : Math.max(minimum,span,portrait ? portraitWidth[name] || 0 : 0)
    const scale = Math.max(1,close ? visitWindow().scale : 0,horizontal/(camera.aspect*(1-2*margin(close))))
    const fov = 2*Math.atan(Math.tan(Math.PI*24/180)*scale)*180/Math.PI
    if (portrait && !close) {
      const distance = portraitDistance[name]
      if (distance) from.sub(look).multiplyScalar(distance).add(look)
    }
    return {from,look,fov}
  }
  function margin(close) {
    if (!close || canvas.clientWidth<=780 && canvas.clientHeight>510) return 0
    const right = document.getElementById('tour').getBoundingClientRect().right
    return Math.min(.27,.5*right/canvas.clientWidth)
  }
  function shift(name,close) {
    const {clientWidth:w,clientHeight:h} = canvas
    if (close) return new T.Vector2(-margin(close),visitWindow().y)
    if (w<=780 && h>510) return new T.Vector2(0,.105)
    if (newport && name==='entrance') return new T.Vector2(-.082,.066)
    // Keep the southern mouth of Newport's moat left of the era switch.
    if (newport && name==='tide' && h<=510) return new T.Vector2(-.035,-.02)
    const x = h<=510 ? -.085 : name==='usk' ? -.035 : -.08
    return new T.Vector2(x,h<=510 ? -.02 : .007)
  }
  function frame(fov,offset=shift(key,visit)) {
    camera.fov = fov
    const {clientWidth:w,clientHeight:h} = canvas
    camera.setViewOffset(w,h,offset.x*w,offset.y*h,w,h)
  }
  function set(name,close) {
    key = name
    visit = close
    moved = false
    const {from,look,fov} = shot(key,visit)
    eye.copy(from)
    target.copy(look)
    frame(fov)
    const held = orbiting
    orbiting = false
    syncCamera()
    orbiting = held
    invalidate()
  }
  function resize(flying) {
    camera.aspect = canvas.clientWidth / canvas.clientHeight
    if (!flying && !moved) set(key,visit)
    else frame(camera.fov,flying ? new T.Vector2() : shift(key,visit))
  }

  function journey(name) {
    const first = eye.clone(), focus = target.clone(), lens = camera.fov
    const {from,look,fov} = shot(name)
    const start = shift(key,visit), end = shift(name,false), offset = new T.Vector2()
    const forward = approaches[key+'-'+name]
    const reverse = approaches[name+'-'+key]
    const nodes = !moved && !visit && (forward || reverse?.slice().reverse())
    const route = nodes && new T.CatmullRomCurve3([first,...nodes.map(position),from])
    const ease = x => x*x*(3-2*x)
    const arrive = from.clone().lerp(look,.035)
    const leave = first.clone().lerp(focus,.035)
    // The long straight descent from Newport Bridge needs the full journey.
    const duration = !route ? 1150 : nodes.length || newport ? 4100 : 2450
    return {duration, tick(t) {
      const u = ease(t)
      if (route) {
        route.getPointAt(u,eye)
        target.lerpVectors(focus,look,u)
        frame(T.MathUtils.lerp(lens,fov,u),offset.lerpVectors(start,end,u))
      } else {
        // Keep the dark frame between the shots. Neither camera leaves
        // its own room while the visitor changes floors.
        const entering = t>=.5
        const fade = ease(2*Math.abs(.5-t))
        canvas.style.opacity = fade
        eye.lerpVectors(entering ? arrive : leave,entering ? from : first,fade)
        target.copy(entering ? look : focus)
        frame(entering ? fov : lens,entering ? end : start)
      }
      camera.lookAt(target)
    }}
  }
  return {camera,control,set,resize,journey,recover,get moving(){return orbiting}}
}
