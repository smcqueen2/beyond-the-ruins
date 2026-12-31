import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {approaches,entrance,portraitDistance} from './entrance.mjs'

const require = createRequire(new URL('../../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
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
for(const lite of [false,true]) {
  const city = newportCity(lite)
  city.updateMatrixWorld()
  const mode = lite ? 'lite' : 'full'
  let triangles = 0
  city.traverse(mesh=>{
    if(!mesh.isMesh) return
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
