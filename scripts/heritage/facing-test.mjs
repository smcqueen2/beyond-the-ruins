import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{contents:`export {facing} from './facing.js'
    export {dressJoinery} from './carpentry.js'
    export {restoration} from './restoration.js'`, resolveDir:import.meta.dirname},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {facing,restoration} = library.exports

function wall(name,x=0,phase='both',turn=false) {
  const group = new T.Group()
  group.position.x=x
  group.userData.phase = phase
  const mat = new T.MeshStandardMaterial({name})
  mat.userData.fabricColour = new T.Color('#a99c82')
  const g = new T.BoxGeometry(turn ? .5 : 2,3,turn ? 2 : .5)
  const mesh = new T.Mesh(g,mat)
  mesh.position.y=1.5
  group.add(mesh)
  return group
}

const material = name=>new T.MeshStandardMaterial({name})
const sample = ()=> (u,v)=>.23+.11*Math.cos(21*u+9*v)
function dress(raw,turn=false,mobile=false) {
  const views = [-1,1].map(s=>({eye:turn ? [s*3,0,1.5] : [0,s*3,1.5],look:[0,0,1.5]}))
  facing(raw,views,mobile,material,sample)
  raw.updateMatrixWorld()
  return raw
}

for (const name of ['stone','coursed']) for (const turn of [true,false]) for (const mobile of [true,false]) {
  const original=wall(name,0,'past',turn)
  const extent=new T.Box3().setFromObject(original)
  const raw=dress(new T.Group().add(original),turn,mobile)
  assert.equal(original.children.length,3)
  assert.deepEqual(new T.Box3().setFromObject(original),extent)
  for (const mesh of original.children.slice(1)) {
    const {position,normal}=mesh.geometry.attributes
    for (const attr of Object.values(mesh.geometry.attributes)) {
      assert(attr.array.every(Number.isFinite))
      assert.equal(attr.count,position.count)
    }
    for (let i=0;i<position.count;i++) {
      assert(Math.abs(new T.Vector3().fromBufferAttribute(normal,i).length()-1)<.00001)
    }
    const box=new T.Box3().setFromObject(mesh)
    const axis=turn ? 'x' : 'z'
    assert(Math.max(Math.abs(box.min[axis]),Math.abs(box.max[axis]))<=.25)
    assert(Math.min(Math.abs(box.min[axis]),Math.abs(box.max[axis]))>=.22)
  }
  for (const s of [-1,1]) {
    const dir=turn ? new T.Vector3(s,0,0) : new T.Vector3(0,0,s)
    const start=new T.Vector3(.21,1.63,-.14).addScaledVector(dir,-3)
    const hits=new T.Raycaster(start,dir).intersectObject(raw)
    assert(hits.length>0)
    assert(Math.abs(hits[0].point[turn?'x':'z']+.25*s)<.031)
  }
}

// A surviving doorway must remain open right to the corner of each reveal.
// Both copies of a recoloured wall receive identical relief in both eras.
for (const name of ['stone','coursed']) {
  const left=wall(name,-1.5), right=wall(name,1.5,'present'), past=wall(name,1.5,'past')
  const raw=dress(new T.Group().add(left,right,past))
  for (const x of [-.499,0,.499]) for (const z of [-1,1]) {
    const ray=new T.Raycaster(new T.Vector3(x,1,z*3),new T.Vector3(0,0,-z))
    assert.equal(ray.intersectObject(raw).length,0)
  }
  assert.deepEqual(right.children[1].geometry.attributes.position.array,
    past.children[1].geometry.attributes.position.array)
  const meshes=[]
  raw.traverse(o=>{
    if (!o.isMesh) return
    o.userData.phase=o.parent.userData.phase
    o.layers.enable(1)
    meshes.push(o)
  })
  const reveal=restoration(meshes)
  for (const t of [0,.3,1,.3,0]) {
    reveal(t<.5?'present':'past',t)
    assert(left.children.every(m=>m.visible && !m.material.clippingPlanes))
    assert(right.children.every(m=>m.visible===(t<1)))
    assert(past.children.every(m=>m.visible===(t>0)))
    assert(right.children.every(m=>m.layers.isEnabled(1)===(t===0 || t===1)))
  }
}
console.log('PASS coursed and rubble relief, both axes, extents, opening rays, reversible phases and compact geometry')
