import * as T from 'three'
import {guidedTour} from './tour.js'
import {architecture, position} from './architecture.js'
import {household} from './household.js'
import {visits} from './visits.js'
import {furnish} from './objects.js'

const $ = id => document.getElementById(id)
const stage = $('stage'), canvas = stage.querySelector('canvas')
const articles = [...document.querySelectorAll('article')]
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 730
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let stopped = false
let visit
let stopNarration = () => {}
$('retry').onclick = () => location.reload()

function fallback() {
  stopped = true
  stopNarration()
  visit?.stop()
  for (const note of document.querySelectorAll('[data-encounter]')) note.hidden=false
  $('explore')?.close()
  document.body.classList.remove('active')
  stage.hidden = true
  $('navigation').hidden = true
  $('fallback').hidden = $('retry').hidden = false
  $('message').textContent = 'This browser could not show the 3D model. The text is available below.'
  articles.forEach(a => a.hidden = false)
}

async function start() {
  $('message').textContent = 'Preparing the reconstruction…'
  const context = canvas.getContext('webgl2',{alpha:true, antialias:true, powerPreference:'low-power'})
  if (!context) return fallback()
  canvas.addEventListener('webglcontextlost', fallback)
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  const scene = new T.Scene()
  const model = await architecture(scene, mobile)
  if (stopped) return
  const {center, radius, views} = model
  if (model.detailed) document.body.dataset.finish = model.textured ? 'castle' : 'lite'
  const camera = new T.PerspectiveCamera(48,1,Math.max(.01, radius/3000),radius*140)
  const target = new T.Vector3()
  const keys = new Map(), pointers = new Map()
  let flight = false, index = 0, drag = null, dirty = true, frame = 0
  let previous = 0, era = 'past', moved = false
  let time = 0, timer
  const placements = [...document.querySelectorAll('[data-encounter]')].map(note=>JSON.parse(note.dataset.encounter))
  const cast = model.textured && placements.length && household(scene,placements,model.terrainHeight,mobile,invalidate,model.decks)
  const furniture = cast && furnish(scene,placements)
  for (const note of document.querySelectorAll('[data-encounter]')) note.hidden=true
  if (cast) {
    visit = visits(placements,reduced,invalidate,restore,()=>stopNarration())
    document.addEventListener('visibilitychange',invalidate)
  }

  function invalidate() {
    if (!frame && !stopped) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    clearTimeout(timer)
    if (stopped) return
    if (keys.size) {
      const amount = Math.min(.05, (now-previous)/1000 || .016)
      for (const action of new Set(keys.values())) act(action, amount)
    }
    try {
      const animate = visit?.frame(camera.position,era) && !document.hidden && !document.body.hasAttribute('data-reading')
      if (animate) time += Math.min(.12,(now-previous)/1000)
      previous = now
      if (model.time) model.time.value=time
      const moving = cast && cast.update(camera,era,time,animate)
      if (cast?.shadowDirty) renderer.shadowMap.needsUpdate = true
      if (model.shelter) renderer.toneMappingExposure = 1.1 + 1.26*model.shelter(era,camera.position)
      if (model.contact) model.contact(renderer,scene,camera,era,model.reflect)
      else model.reflect?.(renderer,scene,camera,era)
      renderer.render(scene,camera)
      // Keep distant views idle and leave time for input between poses.
      if (moving && !frame) timer=setTimeout(invalidate,mobile ? 68 : 38)
    } catch (error) {
      console.error(error)
      fallback()
    }
  }

  function size() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2, Math.sqrt(3500000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    if (!moved) restore()
    invalidate()
  }
  function restore() {
    const key = articles[index].dataset.key
    const close = visit?.view()
    // Widen the lens for a full-height portrait or short landscape stage.
    // Backing away to fit both people can put the camera through a wall.
    const height = Math.max(1,stage.clientHeight)
    const minAspect = placements.length ? .91 : 0
    const padding = close ? Math.max(1,.8/camera.aspect,
      Math.min(1.75,Math.max(450/height,.8*height/Math.max(1,height-140)))) : Math.max(1,minAspect/camera.aspect)
    camera.fov = T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(24))*padding))
    camera.updateProjectionMatrix()
    const view = close || views.find(v => v.key === key) || views.filter(v => !v.key)[index]
    const bias = close ? 1 : Math.max(1,1/Math.max(minAspect,camera.aspect))
    if (view) {
      target.copy(position(view.look))
      camera.position.copy(position(view.eye)).sub(target).multiplyScalar(bias).add(target)
    } else {
      target.copy(center)
      const angle = .62 + index * 2.4
      const eye = new T.Vector3(Math.sin(angle),.55,Math.cos(angle)).normalize()
      camera.position.copy(center).addScaledVector(eye,2.8*radius*bias)
    }
    camera.lookAt(target)
    moved = false
    invalidate()
  }
  function compare(value) {
    const leaving = visit?.view() && value!==era
    if (leaving) stopNarration()
    era = value
    model.era(era)
    if (furniture) furniture.visible = era==='past'
    if (!visit?.view() || leaving) visit?.update(articles[index],era,flight)
    if (leaving) restore()
    renderer.shadowMap.needsUpdate = true
    if ($('eras')) for (const id of ['present','past']) $(id).setAttribute('aria-pressed',id === era)
    invalidate()
  }
  function mode(value) {
    stopNarration()
    tour?.mode(value)
    keys.clear()
    pointers.clear()
    flight = value
    visit?.update(articles[index],era,flight)
    $('pad').hidden = !flight
    $('flight').textContent = flight ? 'Back to tour' : 'Free flight'
    $('flight').setAttribute('aria-pressed',flight)
    if ($('eras')) $('eras').hidden = flight || !model.compare
    $('help').textContent = flight ? 'Drag to look · Pinch to travel' : 'Drag to orbit · Pinch or scroll to zoom'
    if (!flight) restore()
    else compare('past')
  }
  function navigate(number, write = true) {
    index = number
    mode(false)
    articles.forEach((a,i) => a.hidden = i !== index)
    $('position').textContent = (index+1) + ' / ' + articles.length
    $('jump').value = String(index)
    $('prev').disabled = index === 0
    $('next').textContent = index+1 < articles.length ? 'Next →' : 'Restart'
    $('tour').scrollTop = 0
    tour?.visit(index)
    if (write) history.replaceState(null,'','#'+encodeURIComponent(articles[index].dataset.key))
    if (!reduced.matches && canvas.animate && !dirty) {
      canvas.animate([{opacity:.5},{opacity:1}], {duration:250, easing:'ease-out'})
    }
    dirty = false
  }
  function bookmark() {
    const found = articles.findIndex(a => '#' + encodeURIComponent(a.dataset.key) === location.hash)
    navigate(Math.max(0,found),false)
  }

  // A short upwards drag at the King's Gate used to send the eye under
  // the approach. Raise the orbit angle just enough to keep the eye above
  // the actual ground triangle. Preserve the bearing and orbit radius.
  // Explicit viewpoints, below-ground starts and free flight stay authored.
  function orbit(offset) {
    const eye = target.clone().add(offset)
    const terrain = model.terrainHeight
    if (terrain && camera.position.y >= terrain(camera.position) && eye.y < terrain(eye)+.55) {
      const angle = new T.Spherical().setFromVector3(offset)
      const clear = phi => {
        angle.phi = phi
        eye.setFromSpherical(angle).add(target)
        return eye.y >= terrain(eye)+.55
      }
      let low = .025, high = angle.phi
      if (!clear(low)) return
      for (let i=0;i<14;i++) {
        const mid = (low+high)/2
        if (clear(mid)) low=mid
        else high=mid
      }
      clear(low)
    }
    camera.position.copy(eye)
    camera.lookAt(target)
  }
  function turn(dx,dy) {
    const offset = flight ? target.clone().sub(camera.position) : camera.position.clone().sub(target)
    const sphere = new T.Spherical().setFromVector3(offset)
    sphere.theta -= dx
    sphere.phi = T.MathUtils.clamp(sphere.phi + (flight ? dy : -dy),.025,Math.PI-.025)
    offset.setFromSpherical(sphere)
    if (flight) {
      target.copy(camera.position).add(offset)
      camera.lookAt(target)
    } else orbit(offset)
    moved = true
    invalidate()
  }
  function move(x,y,z) {
    const forward = camera.getWorldDirection(new T.Vector3())
    const right = new T.Vector3().crossVectors(forward,camera.up).normalize()
    const delta = forward.multiplyScalar(z).addScaledVector(right,x)
    delta.y += y
    if (camera.position.clone().add(delta).distanceTo(center) > radius*64) return
    camera.position.add(delta)
    target.add(delta)
    moved = true
    invalidate()
  }
  function zoom(amount) {
    if (flight) return move(0,0,amount*radius*.75)
    const offset = camera.position.clone().sub(target)
    offset.setLength(T.MathUtils.clamp(offset.length()*Math.exp(-amount), .15, radius*48))
    orbit(offset)
    moved = true
    invalidate()
  }
  function act(action, dt) {
    const step = (model.detailed ? Math.min(radius*.42,8) : Math.max(radius*.42,2))*dt
    switch (action) {
      case 'ArrowLeft': turn(-dt*1.65,0); break
      case 'ArrowRight': turn(dt*1.65,0); break
      case 'ArrowUp': turn(0,-dt*1.65); break
      case 'ArrowDown': turn(0,dt*1.65); break
      case 'forward': move(0,0,step); break
      case 'back': move(0,0,-step); break
      case 'up': move(0,step,0); break
      case 'down': move(0,-step,0); break
      case 'left': move(-step,0,0); break
      case 'right': move(step,0,0); break
      case 'in': zoom(dt); break
      case 'out': zoom(-dt); break
    }
  }
  function measure() {
    const [a,b] = pointers.values()
    return a && (b ? {distance:Math.hypot(a.x-b.x,a.y-b.y)} : a)
  }
  canvas.onpointerdown = e => {
    if (!e.button && pointers.size < 2) {
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      drag = measure()
    }
  }
  canvas.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const point = measure()
    if (pointers.size === 1) {
      const scale = 3.4/Math.max(260,Math.min(stage.clientWidth,stage.clientHeight))
      turn((point.x-drag.x)*scale,(point.y-drag.y)*scale)
    } else if (drag.distance > 5 && point.distance > 5) zoom(Math.log(point.distance/drag.distance))
    drag = point
  }
  canvas.onlostpointercapture = e => {
    pointers.delete(e.pointerId)
    drag = measure()
  }
  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    zoom(T.MathUtils.clamp(-e.deltaY*.002,-.6,.6))
  },{passive:false})

  const controls = {KeyW:'forward', KeyS:'back', KeyA:'left', KeyD:'right', KeyE:'up', KeyQ:'down'}
  addEventListener('keydown', e => {
    if (stopped || $('explore')?.open || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return
    if (e.key === 'Escape' && document.body.hasAttribute('data-clean')) return
    if (e.key === 'Escape' && flight) return mode(false)
    const action = flight && controls[e.code] || (e.target === canvas &&
      (e.key.startsWith('Arrow') ? e.key : {'+':'in','=':'in','-':'out'}[e.key]))
    if (!action) return
    e.preventDefault()
    keys.set(e.code,action)
    invalidate()
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())
  for (const b of $('pad').querySelectorAll('button')) {
    b.onpointerdown = e => {
      b.setPointerCapture(e.pointerId)
      keys.set(e.pointerId,b.dataset.move)
      invalidate()
    }
    b.onlostpointercapture = e => keys.delete(e.pointerId)
    b.onclick = () => act(b.dataset.move,.06)
  }

  const tour = guidedTour(articles, navigate, () => mode(true), invalidate)
  if (tour) stopNarration = tour.stop
  $('flight').onclick = () => mode(!flight)
  $('home').onclick = restore
  $('jump').onchange = e => navigate(Number(e.target.value))
  $('prev').onclick = () => navigate(Math.max(0,index-1))
  $('next').onclick = tour?.next ?? (() => navigate((index+1)%articles.length))
  if ($('eras')) {
    $('present').onclick = () => compare('present')
    $('past').onclick = () => compare('past')
  }
  $('fallback').hidden = true
  $('navigation').hidden = articles.length < 2
  stage.hidden = false
  document.body.classList.add('active')
  size()
  bookmark()
  compare(era)
  if (new URLSearchParams(location.search).has('explore')) mode(true)
  addEventListener('hashchange',bookmark)
  new ResizeObserver(size).observe(stage)
}

start().catch(error => {
  console.error(error)
  fallback()
})
