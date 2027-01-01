import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {join} from 'node:path'

const og=join(import.meta.dirname,'../castles/ogmore/threejs')
const {build}=createRequire(join(og,'package.json'))('esbuild')
const bundle=await build({stdin:{resolveDir:import.meta.dirname,contents:`
  export {Mesh,PerspectiveCamera,PlaneGeometry,Vector3} from 'three'
  export {OrbitControls} from 'three/addons/controls/OrbitControls.js'
  export {sweepWalls,watchOrbit} from './orbit-clearance.js'
`},nodePaths:[join(og,'node_modules')],platform:'node',format:'esm',bundle:true,write:false})
const {Mesh,PerspectiveCamera,PlaneGeometry,Vector3,OrbitControls,sweepWalls,watchOrbit}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const point=(...xyz)=>new Vector3(...xyz)
const near=(a,b)=>assert(Math.abs(a-b)<.005,`Expected ${b}, got ${a}`)
const side=x=>new Mesh(new PlaneGeometry(16,8).rotateY(Math.PI/2).translate(x,0,0))
const wall=new Mesh(new PlaneGeometry(12,8))
const move=sweepWalls([wall])

// Fast gestures must not tunnel, even from the back of a single triangle.
// Keep the tangential component and let the visitor back away immediately.
for(const sign of [1,-1]){
  const origin=point(1,0,8*sign),goal=point(3,0,-14*sign)
  assert(move(origin,goal))
  near(goal.z,sign*.24)
  near(goal.x,3)
  assert.equal(origin.z,8*sign)
  const back=point(3,0,sign)
  move(goal,back)
  near(back.z,sign)
}
const corner=point(-2,0,-3)
assert(sweepWalls([wall,side(0)])(point(2,0,2),corner))
near(corner.x,.24)
near(corner.z,.24)

// The eye fits through a one metre doorway. Its edge can brush the jamb
// even when a ray through its centre misses the masonry.
const jambs=[-2.5,2.5].map(x=>new Mesh(new PlaneGeometry(4,6).translate(x,0,0).toNonIndexed()))
const gate=sweepWalls(jambs)
const clear=point(0,0,-2)
assert.equal(gate(point(0,0,2),clear),false)
assert.deepEqual(clear,point(0,0,-2))
const graze=point(.35,0,0)
assert(gate(point(.35,0,2),graze))
assert(Math.hypot(.5-graze.x,graze.z)>=.239)

// Both mesh visibility and a cut through the wall can change mid-session.
const cut=sweepWalls([wall],(mesh,p,i)=>{
  assert.equal(mesh,wall)
  assert(Number.isInteger(i)&&i>=0&&i<mesh.geometry.attributes.position.count)
  return p.y<1
})
const cross=y=>cut(point(0,y,2),point(0,y,-2))
assert(cross(0))
// The eye descends below the cut after the first contact with the sphere.
const descending=point(2,.2,-1)
assert(cut(point(2,3,3),descending))
near(descending.z,.24)
assert(!cross(2))
wall.visible=false
assert(!cross(0))
wall.visible=true
assert(cross(0))

// Exercise the shipped controls with real pointer and wheel event ordering.
const canvas=Object.assign(new EventTarget(),{style:{},ownerDocument:new EventTarget(),
  clientWidth:960,clientHeight:600,setPointerCapture(){},releasePointerCapture(){}})
const camera=new PerspectiveCamera(48,1.6,.08,2000)
const eye=camera.position.set(0,0,5)
const control=new OrbitControls(camera,canvas)
control.minDistance=.46
let enabled=true
const {syncCamera}=watchOrbit(control,[side(-1),new Mesh(new PlaneGeometry(8,8).translate(0,0,3))],()=>enabled)
function pointer(type,x=0,button=0,pointerType='mouse'){
  const target=type==='down'?canvas:canvas.ownerDocument
  target.dispatchEvent(Object.assign(new Event('pointer'+type),{pointerId:1,pointerType,button,
    clientX:x,clientY:300,pageX:x,pageY:300}))
}
function home(offset=0){
  control.target.setScalar(offset)
  eye.copy(control.target).add(point(0,0,5))
  control.update()
  camera.updateMatrixWorld()
}
for(const type of ['mouse','touch']){
  // OrbitControls re-normalises an off-origin target on each update.
  // A rounding error must not turn a blocked rotation into a pan.
  home(.1)
  pointer('down',0,0,type)
  pointer('move',36,0,type)
  near(eye.x,-.76)
  near(control.target.x,.1)
  assert(camera.getWorldDirection(point()).distanceTo(control.target.clone().sub(eye).normalize())<1e-6)
  pointer('move',24,0,type)
  assert(eye.x>-.5)
  pointer('move',0,0,type)
  near(eye.x,.1)
  near(eye.z,5.1)
  pointer('up',0,0,type)
}
home()
pointer('down',0,2)
pointer('move',200,2)
near(eye.x,-.76)
near(control.target.x,eye.x)
pointer('up',200,2)
home()
const wheel=deltaY=>canvas.dispatchEvent(Object.assign(new Event('wheel',{cancelable:true}),{deltaY,deltaMode:0}))
wheel(-1800)
near(eye.z,3.24)
wheel(300)
assert(eye.z>3.5)
enabled=false
wheel(-1800)
assert(eye.z<3)
enabled=true
home()
pointer('down')
eye.z=1
syncCamera()
near(eye.z,1)
eye.z=5
syncCamera()
near(eye.z,5)
pointer('move',36)
near(eye.x,-.76)
pointer('up')
eye.set(0,0,1)
syncCamera()
wheel(3000)
near(eye.z,2.76)
control.dispose()
console.log('Orbit clearance passed for walls, openings, corners, visibility, pointer gestures, pan and wheel zoom.')
