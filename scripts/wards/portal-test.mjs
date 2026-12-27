import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {generate} from './bake-geometry.mjs'
import site from '../../castles/chepstow/scene.mjs'
import {validate} from './validate.mjs'

const base=new URL('../../castles/chepstow/evidence/terrain/',import.meta.url)
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {Vector3:V,Raycaster}=require('three')
const grid=JSON.parse(await readFile(new URL('grid.json',base)))
const {objects,land}=generate(site,grid,await readFile(new URL('context.bin',base)))
const masonry=objects.filter(o=>[0,1,12,13,20].includes(o.material.surfaceId))
const restored=objects.filter(o=>[3,17].includes(o.material.surfaceId))
const tower=site.towers.find(t=>t[9]?.opening)
validate('chepstow',site)
for(const portal of [{face:4},{opening:[2,3,1,.9]},{opening:[8.4,10.8,8,.9]}]){
  const row=[...tower.slice(0,9),{...tower[9],...portal}]
  assert.throws(()=>validate('chepstow',{...site,towers:[row]}),/portal/)
}
const [,x,y,w,,,tilt]=tower,c=Math.cos(tilt*Math.PI/180),s=Math.sin(tilt*Math.PI/180)
const position=(u,v,z)=>new V(x+c*u-s*v,z,-y-s*u-c*v)
const towards=new V(-c,0,s),down=new V(0,-1,0)
// Probe the complete batches so the backing solids and dress stones are
// checked as well as the two skins. Limit sight lines to the east wall.
function shoot(meshes,v,z){
  return new Raycaster(position(w/2+.84,v,z),towards,0,4.5).intersectObjects(meshes,false)
}
for(const z of [8.45,8.86,9.78,10.4,10.75])for(const v of [-.85,0,.85]){
  assert.equal(shoot(masonry,v,z).length,0,'blocked threshold '+[v,z])
  assert.ok(shoot(restored,v,z).length,'missing timber leaf')
}
for(const v of [-1.75,1.75]){
  assert.equal(shoot(masonry,v,9.78).length,0,'blocked adjacent slit')
  assert.ok(shoot(masonry,v,10.42).length,'missing head over slit')
}
for(const [v,z] of [[-1.16,9.6],[1.16,9.6],[0,10.9],[0,11.45],[0,11.96],[0,12.2]]){
  const front=shoot(masonry,v,z)[0]
  assert.ok(front?.distance<.65,'missing dressed return '+[v,z])
}
const flights=site.paths.filter(p=>p[7]==='staircase')
assert.equal(flights.length,2)
let treads=0
for(const [x,y,X,Y,w,z,Z] of flights){
  const n=Math.round(Math.abs(Z-z)/.171)-1
  let last=z
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,px=x+(X-x)*t,py=y+(Y-y)*t
    const expected=z+(Z-z)*(j+1)/(n+1)
    const samples=new Raycaster(new V(px,expected+.4,-py),down,0,.8).intersectObjects(masonry,false)
    const tread=samples[0]?.point.y
    assert.ok(Math.abs(tread-expected)<.035,'missing or buried step '+[j,tread,expected])
    assert.ok(tread-last>.125&&tread-last<.21,'uneven rise')
    last=tread
    treads++
  }
  assert.ok(Z-last>.125&&Z-last<.21,'uneven landing')
  const p=land.attributes.position
  let count=0
  for(let i=0;i<p.count;i++){
    const dx=X-x,dy=Y-y,u=p.getX(i)-x,v=-p.getZ(i)-y
    const k=Math.min(1,Math.max(0,(dx*u+dy*v)/(dx*dx+dy*dy)))
    if(Math.hypot(u-k*dx,v-k*dy)>w/2+3.8)continue
    assert.ok(p.getY(i)<z-.04,'grading rises above court')
    count++
  }
  assert.ok(count>20)
}
console.log('Chepstow east portal, paired arches, closed leaves, neighbouring slits and',treads,'treads passed')
