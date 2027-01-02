import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {position} from '../architecture.js'
import {householdWidth} from '../placement.mjs'

export function viewpoint(canvas,model,invalidate,{entrance,portraitDistance,portraitWidth={},approaches},placements) {
  const newport = document.body.hasAttribute('data-newport')
  const camera = new T.PerspectiveCamera(48,1,newport ? .13 : .045,model.radius*100)
  const control = new OrbitControls(camera,canvas)
  control.enablePan = false
  control.minDistance = .28
  const maxDistance = Math.max(310,model.radius*6)
  const views = new Map(model.views.map(v=>[v.key,v]))
  views.set('entrance',entrance)
  let key, visit, moved = false, orbiting = false
  const {target} = control
  const eye = camera.position
  control.addEventListener('start',()=>{orbiting = moved = true})
  control.addEventListener('change',()=>{
    if (orbiting) {
      const floor = model.terrainHeight(eye)+.42
      if (eye.y < floor) {
        eye.y = floor
        camera.lookAt(target)
      }
    }
    invalidate()
  })
  control.addEventListener('end',()=>{orbiting = false; invalidate()})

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
    const fit = !close && subject(name)
    const span = householdWidth(view,cast,fit ? fit.offset.x : shift(name,false).x)
    const horizontal = close ? .84 : Math.max(minimum,span,portrait ? portraitWidth[name] || 0 : 0)
    const scale = fit ? fit.scale : Math.max(1,close ? visitWindow().scale : 0,horizontal/(camera.aspect*(1-2*margin(close))))
    const fov = 2*Math.atan(Math.tan(Math.PI*24/180)*scale)*180/Math.PI
    if (portrait && !close) {
      const distance = portraitDistance[name]
      if (distance) from.sub(look).multiplyScalar(distance).add(look)
    }
    return {from,look,fov}
  }
  // Fit the requested landmarks between the controls without moving an
  // eye, target or flight path. During a journey the destination article
  // has no layout yet. Reserve the collapsed reader, including the first
  // stop's household card, then respect actual safe areas and wrapped text.
  function subject(name) {
    const guide = views.get('entrance').frames?.[name]
    if (!guide) return
    const {clientWidth:w,clientHeight:h,ownerDocument:doc} = canvas
    const phone = w<=780 && h>510
    if (phone ? guide.side : guide.phone) return
    const current = doc?.body.dataset.stop===name && !doc.body.classList.contains('expanded')
    const sheet = current && doc.getElementById('tour').getBoundingClientRect()
    const controls = doc?.getElementById('eras').getBoundingClientRect()
    const small = h<=700
    const intro = name==='entrance'
    const inset = Math.min(16,w*.03)
    let left,right,top,bottom
    if (phone) {
      const copy = small ? .11*h : Math.min(.14*h,150)
      const reader = copy+(small ? 179 : 200)+(intro ? 0 : 78)+(guide.tall ? 38 : 0)
      left = inset
      right = w-inset
      top = Math.max(controls?.bottom || 0,small ? 150 : 169)+10
      bottom = Math.min(sheet.top || h,h-reader)-10
    } else {
      const edge = T.MathUtils.clamp(w*.0365,26,88)
      const panel = h<=510 ? Math.min(.44*w,435)+8 : Math.min(542,w-2*edge-344)+edge-16
      left = Math.max(sheet.right || 0,panel)+inset
      right = w-inset
      top = Math.max(controls?.bottom || 0,h<=510 ? 100 : 150)+10
      bottom = h-(h<=510 ? 73 : 104)
    }
    const [x0,y0,x1,y1] = guide.box
    // Retain a little surrounding landscape and avoid extreme lenses if
    // text or a very short screen leaves almost no room for the picture.
    const minimum = phone ? newport ? .74 : intro ? 1.05 : .87 : 0
    const scale = Math.max(1,minimum*h/w,(x1-x0)*h/Math.max(.25*w,right-left),
      (y1-y0)*h/Math.max(.16*h,bottom-top))
    const offset = new T.Vector2(
      (w-left-right+(x0+x1)*h/scale)/(2*w),
      (h-top-bottom+(y0+y1)*h/scale)/(2*h))
    return {scale,offset}
  }
  function margin(close) {
    if (!close || canvas.clientWidth<=780 && canvas.clientHeight>510) return 0
    const right = document.getElementById('tour').getBoundingClientRect().right
    return Math.min(.27,.5*right/canvas.clientWidth)
  }
  function shift(name,close) {
    const {clientWidth:w,clientHeight:h} = canvas
    if (close) return new T.Vector2(-margin(close),visitWindow().y)
    const fit = subject(name)
    if (fit) return fit.offset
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
    control.maxDistance = visit ? maxDistance : entrance.orbitLimits?.[key] ?? maxDistance
    eye.copy(from)
    target.copy(look)
    frame(fov)
    control.update()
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
  // An optional guided activity can end at an orbitable view of the same stop.
  // Treat it like an orbit so later journeys never assume the original eye.
  function pose({eye:from,look,fov}) {
    moved = true
    eye.copy(position(from))
    target.copy(position(look))
    frame(fov)
    camera.lookAt(target)
  }
  return {camera,control,set,resize,journey,pose,get moving(){return orbiting}}
}
