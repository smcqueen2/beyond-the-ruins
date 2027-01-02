import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { standIns } from '../../castles/ogmore/threejs/src/stand-ins.js'
import { armPose, cue } from '../../castles/ogmore/threejs/src/gestures.js'
import { bowstring, guardBow } from '../../castles/ogmore/threejs/src/longbow.js'
import { hinge } from '../../castles/ogmore/threejs/src/joints.js'
import { fitResident } from '../../castles/ogmore/threejs/src/residents.js'
import { fitCarrier } from '../../castles/ogmore/threejs/src/carrier.js'
import { fitGuard } from '../../castles/ogmore/threejs/src/watchman.js'
import { dress, skin, tex } from '../../castles/ogmore/threejs/src/resident-materials.js'
import { residentLook } from '../../castles/ogmore/threejs/src/resident-look.mjs'
import { contacts } from '../wards/footing.js'

const v = (...p) => new T.Vector3(...p)
const {sin, cos, PI} = Math
const cast = {
  provisions:['carrier','walker'],
  watch:['guard','walker'],
  archery:['archer','lookout'],
  counsel:['walker','shepherd']
}

// Choose two different dyes from the local placement coordinates. No arms
// or uniform colours are claimed. Retain the linen, leather and gold braid.
const dyes = [0x833e32,0x435b70,0x855a2f,0x647144,0x784858,0x2c6056,0x804834,0x495262]
const hood = {walker:0x435563,carrier:0xdacbab,shepherd:0x4e4a3c}
function clothes(task,at) {
  const seed = at.reduce((h,n) => Math.imul(h^Math.round(n*1000),16777619)>>>0,2166136261)
  return cast[task].map((id,i) => ({
    id,hood:hood[id],bow:id==='archer',portrait:id,
    coat:dyes[(seed+i*(1+2*((seed>>>4)%4)))%dyes.length]
  }))
}

// The authored wool has shading baked into its vertex colours. Identify
// the three base pigments within the cloth channel by hue and transfer
// their relief to the new dye. The guard shader handles its own livery.
function dyeWool(geometry,{id,coat}) {
  const {color,_surface} = geometry.attributes
  const dye = new T.Color(coat)
  for (let i=0;i<color.count;i++) {
    if (_surface.getX(i)>.5) continue
    const r = color.getX(i), g = color.getY(i)
    const tone = id==='walker' && r>2.85*g ? r/.2 :
      id==='shepherd' && g>r*.48 && g<r*.545 ? r/.26 :
      id==='carrier' && g>2*r ? g/.11 : 0
    if (tone) color.setXYZ(i,dye.r*tone,dye.g*tone,dye.b*tone)
  }
}

// Only the build can name a file. Stream close models independently, keeping
// both levels on the same clock, floor and hand targets during a changeover.
function portraits(files) {
  const loader = new GLTFLoader(), cache = new Map()
  let light
  return async actor => {
    const {id,guard,role,frame} = actor
    const file = files[guard ? 'watchman' : id]
    if (!cache.has(file)) cache.set(file,loader.loadAsync(file))
    light ??= new T.TextureLoader().loadAsync(files.light)
    const [source,map] = await Promise.all([cache.get(file),light])
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    tex['ward-steel'] = map
    const mesh = clone(source.scene)
    // The carrier curls her fingers. A second carrier needs her own mutable
    // geometry, even when both baskets come from the same cached model.
    mesh.traverse(o => {
      if (!o.isMesh) return
      o.material = o.material.clone()
      if (o.name === 'Garment') {
        o.geometry = o.geometry.clone()
        dyeWool(o.geometry,role)
      }
    })
    const rig = guard ? fitGuard(mesh,role,residentLook) : fitResident(mesh,id,residentLook)
    if (id === 'carrier') fitCarrier(mesh,rig)
    mesh.traverse(o => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      if (o.name === 'Face') skin(o,guard,residentLook)
      else dress(o,residentLook)
    })
    mesh.position.copy(frame.position)
    mesh.quaternion.copy(frame.quaternion)
    mesh.scale.copy(frame.scale)
    mesh.name = id
    mesh.visible = false
    return {mesh,rig}
  }
}

// Fit the sole to the two terrain triangles under a shoe. On a platform
// the authored floor is the lower bound, so a high post stays on its deck.
function boot(frame,ground,sign) {
  const x = sign*.122, z = sign*.05, pivot = sign*.13
  const c = cos(pivot), s = sin(pivot)
  const level = (u,w) => {
    const p = v(x+c*u+s*w,0,z+c*w-s*u).applyMatrix4(frame.matrix)
    return (ground(p.x,-p.z)-p.y)/frame.scale.y
  }
  const pitch = Math.atan2(level(0,-.08)-level(0,.18),.26)
  const bank = Math.atan2(level(.06,0)-level(-.06,0),.12)
  const turn = new T.Euler(pitch,pivot,bank,'YXZ')
  let height = -Infinity
  for (let i=0; i<16; i++) {
    const a = PI*i/8, u = .067*cos(a), w = .055+.138*sin(a)
    const p = v(u,-.083,w).applyEuler(turn).add(v(x,0,z)).applyMatrix4(frame.matrix)
    height = Math.max(height, (ground(p.x,-p.z)-p.y)/frame.scale.y)
  }
  return {sign,ankle:v(x,height,z),pivot,slope:{pitch,bank}}
}

function resident(group,role,angle,side,centre,ground) {
  const guard = !role.hood, id = role.id
  const frame = new T.Object3D()
  frame.position.copy(centre).add(v(side*.68*cos(angle),0,-side*.68*sin(angle)))
  frame.position.y = ground(frame.position.x,-frame.position.z)
  frame.rotation.y = angle-side*(PI/2-(id==='lookout' ? .19 : .42))
  frame.scale.setScalar(id === 'carrier' ? .966 : side === 1 ? .99 : .974)
  frame.updateMatrix()
  const feet = [-1,1].map(s => boot(frame,ground,s))
  const stance = Math.min(...feet.map(f => f.ankle.y))-.083
  let shaft
  if (guard && !role.bow) {
    // The original watchman has a separate staff. Its tip comes with
    // the rig but both versions still need the ash shaft in the palm.
    shaft = new T.Mesh(new T.CylinderGeometry(.017,.021,2.12,10),
      new T.MeshStandardMaterial({color:0x765033,roughness:.78}))
    shaft.castShadow = shaft.receiveShadow = true
    shaft.name = 'Spear shaft'
    group.add(shaft)
  }
  return {id,guard,role,frame,feet,side,stance,shaft,ground,arm:guard && armPose()}
}

// Each exchange has a call and a response. Keep the poses periodic and
// independent of previous frames so a reduced-motion still is repeatable.
function pose(actor,rig,clock,task) {
  const {id,frame,feet,side,stance,guard,role,arm,shaft} = actor
  const first = side < 0, carrier = id === 'carrier'
  const t = clock%14
  const speak = first ? cue(t,1,1.9,3.6,4.4) : cue(t,4.8,5.6,7,8.1)
  const hear = first ? cue(t,5.5,6.1,7.8,8.4) : cue(t,1.7,2.3,3.9,4.5)
  const point = first ? cue(t,9,10,11.8,13.1) : cue(t,10.2,11.2,12.4,13.6)
  const nod = hear*(.072+.085*sin(clock*5.3))
  const pitch = .031*sin(1.43*clock+side)
  const pick = carrier ? cue(t,4.1,5.05,7.1,8.3) : 0
  const check = carrier ? cue(t,5.1,5.91,6.36,7.03) : 0
  const bow = role.bow ? cue(t,1.55,2.3,4.5,5.37) : 0
  const inspect = role.bow ? cue(t,2.34,2.96,3.99,4.47) : 0
  const study = task === 'provisions' || task === 'archery'
  const offer = role.inspect ? cue(t,role.inspect-1.72,role.inspect-.61,role.inspect+.83,role.inspect+1.86) : 0
  const lean = .03+.017*speak+(carrier ? .105+.04*pick : .065*hear)+.037*offer
  const twist = side*(.083+.18*point-.15*speak)+.11*check
  const sway = .015*sin(clock*.93+side)+side*(.024*hear+.021*point)
  const roll = -.02*side*speak+.016*pick
  const lift = stance-.014+.005*sin(clock*1.9+side)-.023*hear
  const focus = (study ? .31*cue(t,1.9,2.7,6.4,7.8) : 0)+.12*bow+.29*offer
  // A glance towards the visitor precedes the raised arm. Acknowledge the
  // other speaker at different times rather than turning in unison.
  const visitor = first ? cue(t,8.47,9.5,11.02,12.18) : cue(t,9.4,10.48,12.5,13.73)
  const glance = .08*sin(clock*.83+side)+side*(.25-.27*hear-.19*speak)
  const turn = glance+.72*side*visitor+.17*bow+(id==='lookout' ? .21 : 0)
  const tilt = .031+.027*sin(clock*.73+side)
  const carry = stance-.055+.006*sin(clock*1.9+side)
  const signal = task === 'watch' && first ? point : 0
  rig.drape(clock,() => ({angle:frame.rotation.y,spin:0,stride:0}))
  rig.body(lift,lean,turn,0,0,clock,twist,nod+pitch+focus-.18*check,carry,sway,tilt,signal,roll)

  const base = .661+lift+.076*speak
  const reach = .403+.054*speak
  const fruit = v(.002+.135*check,.358+.305*check,-.005+.039*check)
  // Bring the second sentry's spear just inside the shoulder. A grip as
  // wide as the first sentry's would cross the face from the visitor side.
  const {grip,rotation} = role.bow ? guardBow(carry,.36,.45*tilt,bow) : {
    grip:v(id==='lookout' ? .244 : .319,1.218+carry,.313),
    rotation:new T.Quaternion().setFromAxisAngle(v(1,0,0),tilt)
  }
  if (shaft) {
    // The iron socket is .902 m above the palm. Extend to the current
    // ground under the heel of the shaft, including a sloping path.
    const foot = v(0,-grip.y/cos(tilt),0).applyQuaternion(rotation).add(grip).applyMatrix4(frame.matrix)
    const below = (grip.y+(frame.position.y-actor.ground(foot.x,-foot.z))/frame.scale.y)/cos(tilt)
    shaft.position.set(0,(.902-below)/2,0).applyQuaternion(rotation).add(grip).applyMatrix4(frame.matrix)
    shaft.quaternion.multiplyQuaternions(frame.quaternion,rotation)
    shaft.scale.copy(frame.scale)
    shaft.scale.y *= (.902+below)/2.12
  }
  for (const {sign:s,ankle,pivot,slope} of feet) {
    const hip = v(s*.097+sway,.84+lift,0)
    const knee = hinge(hip,ankle,.40,.375,v(s*.11,0,1))
    const shoulder = v(s*.191,.375,0).applyEuler(new T.Euler(lean,twist,roll+.49*sway))
      .add(v(sway,1.015+lift,0))
    const hand = v(s*.279+sway,.8+lift,.067+.02*sin(clock+side))
    let elbow, action = slope, end = slope
    if (guard && s > 0) {
      hand.copy(grip)
      shoulder.set(.177+sway,1.397+lift,-.177*sin(twist))
      const wrist = v(-.011,-.018,-.055).applyQuaternion(rotation).add(grip)
      elbow = hinge(shoulder,wrist,Math.hypot(.071,.295,.025),Math.hypot(.06,.098,.233),v(.24,-1,-.49))
      action = {rotation,wrist,upper:elbow.clone().sub(shoulder).normalize(),forearm:wrist.clone().sub(elbow).normalize()}
    } else if (guard) {
      arm.solve(0,lift,sway,0,clock,0,twist)
      if (inspect) arm.touch(bowstring(.14+.056*sin(clock*3)).applyQuaternion(rotation).add(grip),inspect)
      else if (signal) arm.touch(v(-.36,1.74,.32),signal)
      else if (hear) arm.touch(v(-.115,1.32,.216),hear)
      else if (speak && !role.bow) arm.touch(v(-.24,1.11,.48),speak)
      shoulder.copy(arm.base)
      hand.copy(arm.hand)
      elbow = arm.elbow
      action = arm
    } else if (carrier) {
      hand.set(s*.208+sway,base+.32,reach)
      if (s>0) {
        hand.lerp(v(fruit.x+.029+sway,base+fruit.y+.016,reach+fruit.z-.014),pick)
        hand.y += .098*sin(PI*pick)
      }
      end = rig.grasp?.(s,hand,s>0?pick:0,check)
      elbow = hinge(shoulder,hand,.253,end ? .24 : .298,v(s*.64,-.45,-1))
    } else {
      // Let the visible arm describe a shallow arc across the front of
      // the tunic while the other rests against the chest in reply.
      if (role.offer && s===side) role.offer(frame,hand,side,offer,lift,sway)
      else if (s===side) {
        hand.lerp(v(s*.135,1.1+.085*sin(clock*3.3),.49),speak)
        hand.y += .09*sin(PI*speak)
        hand.lerp(v(s*.37,1.26,.52),point)
      } else hand.lerp(v(s*.11,1.26,.244),hear)
      elbow = hinge(shoulder,hand,.30,.338,v(s*.37,-.33,-1))
    }
    rig.side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,0,lift,0,action,end)
  }
  if (carrier) {
    if (rig.wicker) rig.wicker(sway,base,reach,fruit)
    else {
      rig.basket.position.set(sway,base,reach)
      rig.fold?.(clock)
      const apple = rig.basket.getObjectByName('Apple')
      apple.position.copy(fruit)
      apple.rotation.y = .58*check
    }
  }
}

// On a pitched bridge the terrain may be several metres below the actors.
// Invert the plank's rotation at the upper face before fitting each shoe.
function deckBelow([x,n,z],decks) {
  for (const {at:[a,b,h],size:[w,d,t],rotate=0,pitch} of decks) {
    const angle=T.MathUtils.degToRad(rotate), slope=T.MathUtils.degToRad(pitch)
    const c=cos(angle), s=sin(angle)
    if (Math.abs((n-b)*c-(x-a)*s)>d/2) continue
    const along=(x,n)=>(x-a)*c+(n-b)*s
    if (Math.abs(along(x,n)+t*sin(slope))>w*cos(slope)/2) continue
    const top=(x,n)=>h+(t+along(x,n)*sin(slope))/cos(slope)
    if (Math.abs(top(x,n)-z)<.01) return top
  }
}

function company(scene,row,terrainHeight,index,decks,stage) {
  const {at,rotate=0,task} = row
  const centre = v(at[0],at[2],-at[1]), angle = T.MathUtils.degToRad(rotate)
  const deck = deckBelow(at,decks)
  const onLand = terrainHeight && Math.abs(terrainHeight(centre)-centre.y)<.008
  const point = v()
  function ground(x,n) {
    if (deck) return deck(x,n)
    const y = terrainHeight ? terrainHeight(point.set(x,0,-n)) : centre.y
    return onLand ? y : Math.max(y,centre.y)
  }
  const group = new T.Group()
  group.name = 'Household · '+task
  group.visible = false
  scene.add(group)
  const roles = clothes(task,at)
  const start = stage?.(group,row,roles,ground) ?? index*2.73
  const doubles = standIns(group,roles)
  const shade = contacts(group,ground)
  const stamp = shade.route(v())
  const actors = roles.map((role,i) => resident(group,role,angle,i ? 1 : -1,centre,ground))
  const bounds = new T.Sphere(centre.clone().add(v(0,1.08,0)),1.69)
  const resolve = doubles.replace()
  return {group,bounds,actors,show(camera,clock,close) {
    let replaced = false
    shade.start(camera)
    doubles.begin()
    for (const actor of actors) {
      const detail = close && actor.detail
      if (actor.detail) actor.detail.mesh.visible = !!detail
      const rig = detail ? detail.rig : resolve(actor.id,actor.frame)
      // A paused camera can move without refitting every wool panel.
      // Contact opacity still follows the distance to each grounded shoe.
      if (actor.time!==clock || actor.rig!==rig) {
        replaced ||= actor.rig!==rig
        pose(actor,rig,clock+start,task)
        actor.time = clock
        actor.rig = rig
      }
      for (const {ankle,pivot} of actor.feet) stamp(actor.frame,ankle,pivot)
    }
    doubles.finish()
    doubles.mesh.visible = doubles.mesh.geometry.drawRange.count > 0
    shade.finish()
    return replaced
  }}
}

export function household(scene,placements,terrainHeight,mobile,invalidate,decks=[],stage,{quality,prepare}={}) {
  // Adaptive casts can delay building an optional group until first shown.
  // All groups share the same portrait cache and report one loading state.
  const build = (row,i) => company(scene,row,terrainHeight,i,decks,stage)
  const companies = quality ? [] : placements.map(build)
  const data = globalThis.document?.body.dataset
  const options = new URLSearchParams(globalThis.location?.search)
  const files = data?.residents && JSON.parse(data.residents)
  const load = files && options.get('residents')!=='lite' && portraits(files)
  const frustum = new T.Frustum(), view = new T.Matrix4()
  function request(pair,actor) {
    actor.requested = true
    load(actor).then(async detail => {
      // Keep drawing the compact rig until the portrait shaders are ready.
      if (prepare) await prepare(detail.mesh)
      actor.detail = detail
      pair.group.add(detail.mesh)
      invalidate()
    }).catch(() => {
      actor.failed = true
      invalidate()
    })
  }
  // Refit the sun silhouette on a change of cast, never per gesture.
  let dirty = false
  return {get shadowDirty() {return dirty}, update(camera,era,seconds,animate) {
    dirty = false
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let moving = false, shown = false, near = false, pending = false, failed = false
    for (let i=0;i<placements.length;i++) {
      const row = placements[i], mode = quality?.(row)
      const active = era==='past' && mode!=='hidden'
      if (!active && !companies[i]) continue
      const pair = companies[i] ??= build(row,i)
      const distance = pair.bounds.center.distanceTo(camera.position)
      const visible = active && distance<120 && frustum.intersectsSphere(pair.bounds)
      dirty ||= pair.group.visible!==visible
      pair.group.visible = visible
      if (!pair.group.visible) continue
      shown = true
      const limited = mobile || mode==='near' || mode==='compact'
      const close = load && mode!=='compact' && distance < (limited ? 10 : 16)
      // On a known approach, start streaming before the close-up. Leave
      // distant figures on the compact rig and out of the loading status.
      if (close || load && mode==='approach' && distance<50) {
        near ||= !!close
        for (const actor of pair.actors) {
          if (!actor.requested) request(pair,actor)
          if (!close) continue
          failed ||= !!actor.failed
          pending ||= !actor.detail
        }
      }
      const local = distance < (limited ? 15 : 24)
      moving ||= animate && local
      // The caller owns the paused clock. Keep this pose when the visitor
      // pauses, or when a late portrait arrives after movement has stopped.
      if (pair.show(camera,local ? seconds : 0,close)) dirty = true
    }
    if (data) {
      const state = !shown ? 'hidden' : failed || !near ? 'compact' : pending ? 'loading' : 'detailed'
      if (data.household !== state) data.household = state
    }
    return moving
  }}
}
