import {newportEnvironment} from '../newport-environment.js'
import {newportHousehold} from '../newport-household.js'
import {runTour} from '../tour/viewer.js'
import {dock} from './dock.js'

runTour(newportEnvironment,newportHousehold,(reduced,request)=>
  dock(document.getElementById('tide'),document.getElementById('boat'),reduced,request))
