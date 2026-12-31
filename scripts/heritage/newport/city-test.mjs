import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {approaches,entrance,portraitDistance} from './entrance.mjs'
import {period} from './routes.mjs'
import {centre} from './roads.mjs'

const require = createRequire(new URL('../../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const {OBB} = require('three/addons/math/OBB.js')
const bundle = require('esbuild').buildSync({
  entryPoints:[import.meta.dirname+'/city.js'],
  bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {newportCity} = library.exports
const {views} = require('../../../sites/newport/scene.json')
const shots = [{key:'entrance',...entrance},...views]
const position = ([x,y,z])=>new T.Vector3(x,z,-y)

// Sweep a 20 cm margin along the camera spline. Group nearby boxes to
// skip distant triangles. Also check the line of sight at each stop.
const checks = [], rays = []
function clearance(label,points) {
  const around = list=>new T.Box3().setFromPoints(list).expandByScalar(.2)
  for(let i=0;i<points.length;i+=32) {
    const nearby = points.slice(i,i+33)
    const bounds = around(nearby)
    const boxes = nearby.slice(1).map((p,j)=>around([nearby[j],p]))
    checks.push({label,bounds,boxes:boxes.length ? boxes : [bounds]})
  }
}

for(const portrait of [false,true]) {
  const screen = portrait ? 'portrait' : 'desktop'
  const eyes = new Map()
  for(const {key,eye,look} of shots) {
    const scale = portrait ? portraitDistance[key]??1 : 1
    const target = position(look), from = target.clone().lerp(position(eye),scale)
    const ray = new T.Ray(from,target.clone().sub(from).normalize())
    eyes.set(key,from)
    const bounds = new T.Box3().setFromPoints([from,target])
    rays.push({label:screen+' '+key,ray,bounds,length:from.distanceTo(target)})
    clearance(screen+' '+key,[from])
  }
  for(const [key,via] of Object.entries(approaches)) {
    const [a,b] = key.split('-')
    const curve = new T.CatmullRomCurve3([eyes.get(a),...via.map(position),eyes.get(b)])
    clearance(screen+' '+key,curve.getSpacedPoints(Math.ceil(curve.getLength()/.4)))
  }
}

const tour = new T.Box3()
for(const {bounds} of [...checks,...rays])tour.union(bounds)

// Check actual vehicle poses, including the bus and the wrap between trips.
// Work in road coordinates for lane checks and world space for tour cameras.
function trafficTest(city,mode) {
  const vehicles=[]
  for(const mesh of city.children.filter(m=>m.isInstancedMesh)) {
    mesh.geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++) vehicles.push({
      mesh,i,label:mesh.name+' '+i,box:new T.Box3(),body:new OBB(),previous:new T.Vector3()
    })
  }
  assert(vehicles.some(v=>v.mesh.name==='Cars') && vehicles.some(v=>v.mesh.name==='Bus'))
  const matrix=new T.Matrix4(),p=new T.Vector3(),world=new T.Box3()
  const [x,y]=centre
  let entries=0,exits=0
  const onRing=p=>p.y>2 && Math.hypot(p.x-x,p.z+y)<34
  for(let frame=0;frame<=period*20;frame++) {
    city.traffic(frame/20)
    let ring=false,bridge=false,cutting=false
    for(const v of vehicles) {
      const {mesh,i,box,body,previous,label}=v
      mesh.getMatrixAt(i,matrix)
      p.setFromMatrixPosition(matrix)
      if(onRing(p)) ring=true
      if(p.x>0 && p.x<134 && p.y>2) bridge=true
      if(p.y<0 && Math.abs(p.z+y)<34) cutting=true
      if(!frame) v.first=matrix.clone()
      else {
        const step=p.distanceTo(previous)
        const wrap=step>100 && Math.min(p.length(),previous.length())>120
        assert(wrap || step>.04 && step<.9,label+' stopped or jumped at '+frame/20)
        if(onRing(p) && !onRing(previous)) entries++
        if(!onRing(p) && onRing(previous)) exits++
        if(onRing(p) && onRing(previous))
          assert((p.x-x)*(p.z-previous.z)>(p.z+y)*(p.x-previous.x),label+' wrong way at Old Green')
      }
      if(frame===period*20) assert(matrix.equals(v.first),label+' loop changed')
      previous.copy(p)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
      // Vehicle origins sit at road level. Rotate the offset to the centre
      // of the body as well as the axes when driving up a gradient.
      body.fromBox3(mesh.geometry.boundingBox)
      body.center.applyMatrix4(matrix)
      body.rotation.setFromMatrix4(matrix)
      world.copy(box).applyMatrix4(city.matrixWorld)
      if(!world.intersectsBox(tour))continue
      for(const {bounds,boxes,label:shot} of checks)
        if(world.intersectsBox(bounds)) assert(!boxes.some(b=>b.intersectsBox(world)),label+' touches '+shot)
      for(const {bounds,ray,label:shot} of rays)
        if(world.intersectsBox(bounds)) assert(!ray.intersectsBox(world),label+' blocks '+shot)
    }
    assert(ring && bridge && cutting,'Empty road at '+frame/20)
    vehicles.sort((a,b)=>a.box.min.x-b.box.min.x)
    for(let i=0;i<vehicles.length;i++) for(let j=i+1;j<vehicles.length;j++) {
      const a=vehicles[i],b=vehicles[j]
      if(b.box.min.x>a.box.max.x) break
      if(a.box.intersectsBox(b.box)) assert(!a.body.intersectsOBB(b.body),
        a.label+' overlaps '+b.label+' at '+frame/20)
    }
  }
  assert(entries>0 && entries===exits,'Expected arrivals and departures at Old Green')
  console.log('PASS',mode,vehicles.length,'moving vehicles,',entries,'Old Green entries and exits')
}

for(const lite of [false,true]) {
  const city = newportCity(lite)
  city.updateMatrixWorld()
  const mode = lite ? 'lite' : 'full'
  trafficTest(city,mode)
  let triangles = 0
  city.traverse(mesh=>{
    if(!mesh.isMesh || mesh.isInstancedMesh) return
    const {index,attributes} = mesh.geometry
    const tri = new T.Triangle(), bounds = new T.Box3(), hit = new T.Vector3()
    const corners = [tri.a,tri.b,tri.c]
    const count = index ? index.count : attributes.position.count
    triangles += count/3
    for(let i=0;i<count;i+=3) {
      for(let j=0;j<3;j++) {
        const id = index ? index.getX(i+j) : i+j
        corners[j].fromBufferAttribute(attributes.position,id).applyMatrix4(mesh.matrixWorld)
      }
      bounds.setFromPoints(corners)
      if(!tour.intersectsBox(bounds))continue
      for(const check of checks) {
        if(!bounds.intersectsBox(check.bounds)) continue
        assert(!check.boxes.some(b=>bounds.intersectsBox(b) && b.intersectsTriangle(tri)),
          mode+' '+check.label+' touches '+mesh.name)
      }
      for(const sight of rays) {
        if(!bounds.intersectsBox(sight.bounds)) continue
        if(!sight.ray.intersectTriangle(tri.a,tri.b,tri.c,true,hit)) continue
        assert(hit.distanceTo(sight.ray.origin)>sight.length,
          mode+' '+sight.label+' sightline blocked by '+mesh.name)
      }
    }
  })
  assert(triangles>0,mode+' city missing')
}
console.log('PASS Newport city sightlines and camera clearance, full and lite, desktop and portrait')
