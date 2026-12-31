import assert from 'node:assert/strict'
import {T,recesses} from './geometry-fixture.mjs'

for (const compact of [false,true]) {
  const mesh = name => new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name}))
  const wall = mesh('stone'), water = mesh('water'), base = mesh('grass')
  const render = recesses([wall,water],base,compact)
  const shader = {...T.ShaderLib.standard,uniforms:{}}
  wall.material.onBeforeCompile(shader)
  const {courtDepth,courtLens,courtCentre,courtPass} = shader.uniforms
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
  for (const [dx,dy] of [[0,0],[-.08,0],[0,.11]]) {
    camera.setViewOffset(width,height,dx*width,dy*height,width,height)
    const era = dy ? 'present' : 'past'
    render(renderer,scene,camera,era,reflect)
    restored()
    assert(courtPass.value)
    const {x,y,z,w} = courtLens.value
    const point = new T.Vector3(.26,.52,-4.3)
    const projected = point.clone().project(camera)
    const d = z/(w-(projected.z+1)/2)
    const u = (projected.x+1)/2-courtCentre.value.x
    const v = (projected.y+1)/2-courtCentre.value.y
    assert(new T.Vector3(u*d/x,v*d/y,-d).distanceTo(point)<1e-9)
    width=compact ? 390 : 1280
    height=compact ? 844 : 800
  }
  assert.equal(count,3)
  shouldFail = true
  assert.throws(()=>render(renderer,scene,camera,'present',reflect),/test failure/)
  restored()
}
console.log('PASS centred and shifted depth projection, reflection isolation, size bounds and state restoration')
