import {WebGLRenderTarget} from 'three'
import {newportEnvironment} from '../newport-environment.js'
import {newportHousehold} from '../newport-household.js'
import {runTour} from '../tour/viewer.js'
import {dock} from './dock.js'
import {newportCity} from './city.js'
import {courtyard} from './courtyard.js'
import {detail} from './detail.mjs'

runTour(newportEnvironment,newportHousehold,(reduced,request,model,{scene,renderer,mobile,lens,travel})=>{
  const city = newportCity(!model.textured)
  model.addCity(city)
  const quality = model.textured && detail({mobile,cores:navigator.hardwareConcurrency,
    memory:navigator.deviceMemory,limit:renderer.capabilities.maxTextureSize})
  const shadow = scene.getObjectByProperty('isDirectionalLight',true)?.shadow
  const {camera} = lens, eye = camera.position.clone(), rotation = camera.quaternion.clone()
  // The river uses linear colours. Its shaders differ from the screen
  // versions even when rendering exactly the same people and lighting.
  let linear
  model.preparePortrait = async mesh => {
    await renderer.compileAsync(mesh,camera,scene)
    if (mobile || !model.reflect || !renderer.extensions.has('EXT_color_buffer_float')) return
    const target = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(linear ??= new WebGLRenderTarget(1,1))
      return renderer.compileAsync(mesh,camera,scene)
    } finally {
      renderer.setRenderTarget(target)
    }
  }
  let settle
  return {
    ...dock(document.getElementById('tide'),document.getElementById('boat'),reduced,request,
      document.getElementById('follow'),lens,travel),
    inFlight() {
      if (eye.equals(camera.position) && rotation.equals(camera.quaternion)) return false
      eye.copy(camera.position)
      rotation.copy(camera.quaternion)
      // Restore the stationary buffer even when animation is paused.
      clearTimeout(settle)
      settle = setTimeout(request,160)
      return true
    },
    budget(dt,moving,crossing) {
      if (!quality) return
      model.crossing = crossing
      const tier = quality.sample(dt,moving)
      if (model.tier!==tier) {
        model.tier = tier
        document.body.dataset.detail = ['low','medium','high'][tier]
        const size = Math.min(renderer.capabilities.maxTextureSize,
          (mobile ? [768,1024,1536] : [1024,2048,3072])[tier])
        if (shadow && shadow.mapSize.x!==size) {
          shadow.normalBias *= shadow.mapSize.x/size
          shadow.mapSize.set(size,size)
          shadow.map?.dispose()
          shadow.map = null
        }
        renderer.shadowMap.needsUpdate = true
      }
      return quality.pixels(moving)
    },
    surfaces:courtyard({scene,model,renderer,mobile}),
    animatePresent:city.traffic,
    deferMirror:true
  }
})
