import {welshEnvironment} from '../welsh-environment.js'
import {visits} from '../visits.js'
import {runTour} from './viewer.js'

const {tour,route} = document.body.dataset
runTour(welshEnvironment(tour,JSON.parse(route).entrance),visits)
