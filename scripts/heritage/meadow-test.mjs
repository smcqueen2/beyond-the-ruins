import assert from 'node:assert/strict'
import {T,meadow,movePlants,woodland} from './geometry-fixture.mjs'

// A closed court, a diagonal track, one pool in each era, and a steep bank.
const surface = x => .075*x + Math.max(0,x-27)
const grid = {step:1,size:81,heights:Array.from({length:81*81},(_,i)=>surface(i%81-40))}
const views = [{eye:[0,-16,2],look:[0,0,1]}]
const parts = [
  ...[-1,1].flatMap(sign=>[
    {type:'wall',at:[sign*8,0,-1],size:[1,17,4]},
    {type:'wall',at:[0,sign*8,-1],size:[17,1,4]}
  ]),
  {type:'box',at:[0,-17,0],size:[36,2,.3],rotate:45,material:'path'},
  {type:'floor',at:[-19,0,1],size:[10,46,.5],material:'water',phase:'past'},
  {type:'floor',at:[19,0,3],size:[10,46,.5],material:'water',phase:'present'}
]

// The old folded fan could expose only narrow slivers to a visitor.
// Test the actual planes after the lean and taper of each instance.
function checkCrown(mesh,mobile) {
  const {index,attributes:{position,normal,uv}} = mesh.geometry
  assert.equal(mesh.count,mobile ? 9 : 11) // one near tree and one distant
  assert.equal(index.count,18)
  assert(mesh.instanceMatrix.array.every(Number.isFinite))
  const local = i=>new T.Vector3().fromBufferAttribute(position,i)
  const axes = []
  for (let i=0;i<index.count;i+=6) {
    const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2)
    // The wind shader holds the centre of each spray at the fork.
    assert(local(a).add(local(c)).length()<1e-6)
    assert.equal(uv.getX(a)+uv.getX(c),1)
    assert.equal(uv.getY(a)+uv.getY(c),1)
    axes.push(new T.Triangle(local(a),local(b),local(c)).getNormal(new T.Vector3()))
  }
  for (let i=0;i<normal.count;i++) {
    const n = new T.Vector3().fromBufferAttribute(normal,i)
    assert(n.z>0 && Math.abs(n.lengthSq()-1)<1e-5)
  }
  const stems = new T.Matrix4(), eye = new T.Vector3()
  for (let i=0;i<mesh.count;i++) {
    mesh.getMatrixAt(i,stems)
    const normals = new T.Matrix3().getNormalMatrix(stems)
    const faces = axes.map(a=>a.clone().applyNormalMatrix(normals))
    for (let j=0;j<128;j++) {
      eye.setFromSphericalCoords(1,Math.acos(1-2*j/127),j*2.4)
      assert(faces.some(n=>Math.abs(n.dot(eye))>.44),'All sprays edge-on')
    }
  }
}

function inspect(mobile,detailed = false) {
  const scene = new T.Scene(), layers = []
  const grass = meadow(scene,grid,parts,views,mobile,layers,undefined,detailed)
  assert.deepEqual(layers.map(o=>o.userData.phase),['past','present'])
  assert.equal(scene.children.length,3)
  const roots = new Set()
  let sprays = 0
  for (const mesh of scene.children) {
    assert(mesh.receiveShadow && !mesh.castShadow)
    assert(mesh.material.transparent && !mesh.material.depthWrite && mesh.material.forceSinglePass)
    assert.equal(mesh.material,grass)
    const {position:p,uv,plantBend} = mesh.geometry.attributes
    assert.equal(plantBend.array.byteLength,p.count)
    assert.ok(plantBend.normalized)
    for (let i=0;i<p.count;) {
      if (uv.getX(i)<0) {
        assert.ok(detailed)
        for (let j=i;j<i+30;j+=5) {
          assert.equal(uv.getX(j+4),-1)
          assert.ok(p.getY(j)<surface(p.getX(j)))
          assert.ok(p.getY(j+4)>surface(p.getX(j+4)))
          assert.equal(plantBend.getX(j),0)
          assert.equal(plantBend.getX(j+1),0)
          assert.ok(plantBend.getX(j+2)>0 && plantBend.getX(j+2)<plantBend.getX(j+4))
          assert.equal(plantBend.getX(j+2),plantBend.getX(j+3))
        }
        sprays++
        i+=30
        continue
      }
      const x = (p.getX(i)+p.getX(i+2))/2, y = -(p.getZ(i)+p.getZ(i+2))/2
      assert(x<27 && (Math.abs(x)>8 || Math.abs(y)>8))
      if (Math.abs(x+y+17)<18*Math.SQRT2) assert(Math.abs(y+17-x)>Math.SQRT2)
      if (Math.abs(y)<23 && Math.abs(Math.abs(x)-19)<5) {
        assert.equal(mesh.userData.phase,x<0 ? 'present' : 'past')
      }
      for (const foot of [i,i+2]) {
        assert(p.getY(foot)<surface(p.getX(foot)))
        assert(p.getY(foot+1)>surface(p.getX(foot+1)))
        assert.equal(plantBend.getX(foot),0)
        assert.ok(Math.abs(plantBend.getX(foot+1)-(p.getY(foot+1)-p.getY(foot)))<.002)
      }
      roots.add([x,y,mesh.userData.phase].join(','))
      i+=4
    }
  }
  assert(roots.size>100 && roots.size<=(mobile ? 2300 : 7200))
  assert.equal(sprays,detailed ? Math.ceil(roots.size/7) : 0)
  if (detailed) {
    const canopy = woodland(scene,[[4,9,1,8,17],[148,120,23,14,132]],mobile,.22)
    checkCrown(canopy,mobile)
    const {map,alphaTest} = canopy.material
    const {data,width:n} = map.image
    assert.equal(n,384)
    assert.equal(map.colorSpace,T.SRGBColorSpace)
    // Keep holes between the shoots without losing the outline at a
    // distance. Sample a box-filtered mip at each of three scales.
    for (const step of [1,16,64]) {
      let area = 0
      for (let y=0;y<n;y+=step) for (let x=0;x<n;x+=step) {
        let alpha = 0
        for (let i=0;i<step;i++) for (let j=0;j<step;j++) alpha += data[4*(x+i+(y+j)*n)+3]
        if (alpha>step*step*255*alphaTest) area += step*step
      }
      assert.ok(area>n*n*.3 && area<n*n*.55)
    }
    const time = {value:0}
    movePlants(grass,canopy,time,.73)
    const compile = material=>{
      const pass = {...T.ShaderLib.lambert,uniforms:{}}
      material.onBeforeCompile(pass)
      assert.equal(pass.uniforms.plantSeconds,time)
      assert.equal(pass.uniforms.plantStrength.value,.73)
      return pass
    }
    const blades = compile(grass), leaves = compile(canopy.material)
    assert.match(blades.vertexShader,/plantBend\*sway/)
    assert.match(leaves.vertexShader,/sway\(instanceMatrix/)
    assert.match(leaves.fragmentShader,/scatter\)\*directLight.color/)
  }
  return roots
}

const full = inspect(false), small = inspect(true)
assert.deepEqual(inspect(false,true),full)
assert.deepEqual(inspect(true,true),small)
for (const root of small) assert(full.has(root))
console.log('PASS meadow ground contact, slope, angled track, closed court, both water levels, phone placement, shared gusts and crown mip coverage')
