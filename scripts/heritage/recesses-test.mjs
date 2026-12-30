import assert from 'node:assert/strict'
import {T,recesses} from './geometry-fixture.mjs'

for (const compact of [false,true]) {
  const mesh = name => new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name}))
  const wall = mesh('stone'), water = mesh('water'), base = mesh('grass')
  const render = recesses([wall,water],base,compact)
  const shader = {...T.ShaderLib.standard,uniforms:{}}
  wall.material.onBeforeCompile(shader)
  const {courtDepth,courtLens,courtPass} = shader.uniforms
  assert(!water.layers.isEnabled(1))
  assert(wall.layers.isEnabled(1) && base.layers.isEnabled(1))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48,1.5,.04,12000)
  const material = scene.overrideMaterial = new T.MeshBasicMaterial()
  const previous = {}
  let target = previous, width = 1920, height = 1080, shouldFail = false
  const renderer = {
    shadowMap:{enabled:true},
    getRenderTarget:()=>target,
    setRenderTarget:v=>{target=v},
    getDrawingBufferSize:v=>v.set(width,height),
    render() {
      assert.equal(camera.layers.mask,2)
      assert.equal(renderer.shadowMap.enabled,false)
      assert(!courtPass.value)
      assert.equal(target.depthTexture,courtDepth.value)
      assert(target.width*target.height < (compact ? 183000 : 467000))
      assert.equal(scene.overrideMaterial.colorWrite,false)
      if (shouldFail) throw new Error('test failure')
    }
  }
  let count = 0
  function reflect() {
    assert(!courtPass.value)
    assert.equal(target,previous)
    count++
  }
  function restored() {
    assert.equal(camera.layers.mask,1)
    assert.equal(renderer.shadowMap.enabled,true)
    assert.equal(scene.overrideMaterial,material)
    assert.equal(target,previous)
  }
  for (const era of ['past','present']) {
    render(renderer,scene,camera,era,reflect)
    restored()
    assert(courtPass.value)
    const {x,y,z,w} = courtLens.value
    const point = new T.Vector3(.26,.52,-4.3)
    const projected = point.clone().project(camera)
    const d = z/(w-(projected.z+1)/2)
    assert(new T.Vector3(projected.x*d/(2*x),projected.y*d/(2*y),-d).distanceTo(point)<1e-9)
    width=390
    height=450
    camera.aspect=width/height
    camera.updateProjectionMatrix()
  }
  assert.equal(count,2)
  shouldFail = true
  assert.throws(()=>render(renderer,scene,camera,'present',reflect),/test failure/)
  restored()
}
console.log('PASS depth projection, reflection isolation, size bounds and state restoration')
