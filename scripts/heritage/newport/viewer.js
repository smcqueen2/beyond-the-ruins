import {newportEnvironment} from '../newport-environment.js'
import {newportHousehold} from '../newport-household.js'
import {runTour} from '../tour/viewer.js'
import {dock} from './dock.js'
import {newportCity} from './city.js'

runTour(newportEnvironment,newportHousehold,(reduced,request,model)=>{
  const city = newportCity(!model.textured)
  model.addCity(city)
  return {
    ...dock(document.getElementById('tide'),document.getElementById('boat'),reduced,request),
    animate(clock,restored) {
      if (restored<.5 && model.time) city.traffic.rotation.y = -clock*.196
    },
    deferMirror:true
  }
})
