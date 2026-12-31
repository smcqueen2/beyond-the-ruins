import assert from 'node:assert/strict'
import {T,dressJoinery,finishJoinery} from './geometry-fixture.mjs'

function dressed(geometry,name,pitch=0) {
  const group = new T.Group()
  group.rotation.z = T.MathUtils.degToRad(pitch)
  const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({name}))
  group.add(mesh)
  dressJoinery(new T.Group().add(group))
  const g = mesh.geometry
  const {joinery,position} = g.attributes
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count,position.count)
    assert(attr.array.every(Number.isFinite))
  }
  assert.equal(joinery.itemSize,4)
  return g
}

function gable(w,d,h) {
  const shape = new T.Shape()
  shape.moveTo(-d/2,0)
  shape.lineTo(0,h)
  shape.lineTo(d/2,0)
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateY(Math.PI/2)
}

for (const dims of [[4,3,1],[15.6,7.66,2.43],[27,15,6],[45,38,10]]) {
  const original = gable(...dims)
  const result = dressed(original,'slate')
  result.computeBoundingBox()
  assert(original.boundingBox.min.distanceTo(result.boundingBox.min)<.00001)
  assert(original.boundingBox.max.distanceTo(result.boundingBox.max)<.00001)
  const {position,normal,joinery} = result.attributes
  const v = i => new T.Vector3().fromBufferAttribute(position,i)
  const kinds = new Set()
  for (let i=0;i<position.count;i+=3) {
    const cross = v(i+1).sub(v(i)).cross(v(i+2).sub(v(i)))
    assert(cross.dot(new T.Vector3().fromBufferAttribute(normal,i))>0,'Inverted or collapsed roof triangle')
    kinds.add(joinery.getX(i))
  }
  assert.deepEqual(kinds,new Set([0,1,2,3]))
}

// The low-pitched planes at Pembroke stand in for sheet metal.
for (const angle of [-11,0,11,-35,35]) {
  const panel = dressed(new T.BoxGeometry(5,.16,15),'slate',angle)
  const {joinery,normal} = panel.attributes
  for (let i=0;i<joinery.count;i++) {
    assert.equal(joinery.getX(i)>0,normal.getY(i)===1 && Math.abs(angle)===35)
  }
}

// Pitching a brace cannot change the grain, the sawn ends or the cut.
const brace = angle => dressed(new T.BoxGeometry(3,.14,.24),'timber',angle).attributes
const {joinery,uv,normal} = brace(0)
for (let i=0;i<joinery.count;i++) {
  assert.equal(joinery.getW(i)<0,Math.abs(normal.getX(i))===1)
  assert(Math.abs((uv.getX(i)*10)%1-.5)<.13)
}
assert.deepEqual(uv.array,brace(36).uv.array)
assert.deepEqual(joinery.array,brace(-36).joinery.array)
assert.deepEqual(brace(36).section.array,brace(-36).section.array)
// A pitched board keeps one centre on every face, including at the sawn
// ends. Plank fields and non-box stock must not acquire concentric rings.
for (const sizes of [[3,.14,.24],[.14,3,.24],[.14,.24,3]]) {
  const {position,section} = dressed(new T.BoxGeometry(...sizes),'timber').attributes
  const axis = sizes.indexOf(3)
  assert.equal(section.itemSize,2)
  assert.equal(section.array.byteLength,4*position.count)
  for (let c=0;c<2;c++) {
    const offset = i=>position.getComponent(i,(axis+c+1)%3)-section.getComponent(i,c)
    for (let i=1;i<position.count;i++) assert(Math.abs(offset(i)-offset(0))<=1/32767)
  }
}
for (const g of [new T.BoxGeometry(6,.2,4),new T.CylinderGeometry(.1,.1,2)]) {
  assert(dressed(g,'timber').attributes.section.array.every(x=>x===0))
}
for (const name of ['timber','slate']) {
  const shader = {...T.ShaderLib.standard}
  finishJoinery(shader,name)
  assert(shader.vertexShader.includes('vCut = joinery'))
  assert.equal(shader.vertexShader.includes('vSection = section'),name==='timber')
  assert.equal(shader.fragmentShader.includes('fwidth(ring)'),name==='timber')
  assert(shader.fragmentShader.includes(name==='timber' ? 'float polish' : 'textureGrad(normalMap'))
  if (name==='slate') {
    const [,row,texture] = shader.fragmentShader.match(/rowHeight = ([\d.]+)\/([\d.]+);/)
    const [,skip,repeat] = shader.fragmentShader.match(/tileUV.y = ([\d.]+)\*rowHeight\+mod\(vMapUv.y,([\d.]+)\*rowHeight\)/)
    assert.equal(Number(repeat)%2,0)
    assert(Number(skip)*row/texture>.09)
    assert((Number(skip)+Number(repeat))*row/texture<.84)
  }
}
console.log('PASS roof bounds and winding, pitched panels, brace grain, sawn ends and shader hooks')
