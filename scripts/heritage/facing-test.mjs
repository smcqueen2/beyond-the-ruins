import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{contents:`export {facing} from './facing.js'
    export {pointing} from './rubble.js'
    export {dressJoinery} from './carpentry.js'
    export {restoration} from './restoration.js'`, resolveDir:import.meta.dirname},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {facing,pointing,dressJoinery,restoration} = library.exports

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
function joints(mobile) {
  const bytes=readFileSync(new URL('./pointing/pointing'+(mobile ? '-small' : '')+'.bin',import.meta.url))
  const sample=pointing(bytes)
  for (let y=0;y<192;y++) for (let x=0;x<192;x++) {
    const green=Math.fround(((bytes[192*y+x]/255+.055)/1.055)**2.4)
    assert.equal(sample((x+.5)/192-1,1-(y+.5)/192),green)
  }
  return sample
}
const fields=[joints(false),joints(true)]
assert.throws(()=>pointing(new Uint8Array(0)),/Invalid pointing/)
function dress(raw,turn=false,mobile=false) {
  const views = [-1,1].map(s=>({eye:turn ? [s*3,0,1.5] : [0,s*3,1.5],look:[0,0,1.5]}))
  facing(raw,views,mobile,material,fields[Number(mobile)])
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
for (const name of ['stone','coursed']) for (const mobile of [true,false]) {
  const left=wall(name,-1.5), right=wall(name,1.5,'present'), past=wall(name,1.5,'past')
  past.children[0].material.userData.fabricColour.set('#f7ecd4')
  past.children[0].material.map = new T.CompressedTexture()
  const raw=dress(new T.Group().add(left,right,past),false,mobile)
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
function joinery(g,name,fabric=true) {
  const beam=new T.Mesh(g,material(name))
  const raw=new T.Group().add(new T.Group().add(beam))
  dressJoinery(raw,fabric)
  const {position,normal,joinery}=beam.geometry.attributes
  assert.equal(position.count,joinery.count)
  for (const attr of Object.values(beam.geometry.attributes)) assert(attr.array.every(Number.isFinite))
  if (beam.geometry!==g) {
    const at=i=>new T.Vector3().fromBufferAttribute(position,i)
    for (let i=0;i<position.count;i+=3) {
      const cross=at(i+1).sub(at(i)).cross(at(i+2).sub(at(i)))
      assert(cross.dot(new T.Vector3().fromBufferAttribute(normal,i))>0)
    }
  }
  return beam.geometry
}

for (const size of [[3,.14,.22],[.21,3,.22],[.21,.21,3]]) {
  const g=new T.BoxGeometry(...size)
  assert.equal(joinery(g,'timber',false),g)
  const shaped=joinery(g,'timber')
  g.computeBoundingBox()
  shaped.computeBoundingBox()
  assert.deepEqual(g.boundingBox,shaped.boundingBox)
  assert.equal(shaped.attributes.position.count,28*3)
  const {position,normal}=shaped.attributes
  for (let i=0;i<position.count;i++) {
    assert(new T.Vector3().fromBufferAttribute(position,i).dot(
      new T.Vector3().fromBufferAttribute(normal,i))>0)
  }
}

for (const h of [1.4,3.7]) {
  const g=new T.ConeGeometry(5,h,32)
  g.userData.cone={size:[10,10,h]}
  const slate=joinery(g,'slate')
  if (h===1.4) {
    assert.equal(slate,g,'Leave the shallow sheet profile intact')
    continue
  }
  const {position,normal,joinery:rows}=slate.attributes
  for (let i=0;i<position.count;i++) {
    const p=new T.Vector3().fromBufferAttribute(position,i)
    assert(Math.hypot(p.x,p.z)<=5*(1-p.y/h)+.00001)
    if (rows.getX(i)===1) assert(normal.getY(i)>0 && rows.getY(i)<0)
    else assert(normal.getY(i)<0)
  }
}
console.log('PASS rubble and course bounds, opening rays, phases, compact geometry, beam cuts and closed roof laps')
