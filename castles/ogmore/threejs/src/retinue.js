import {sentry,ramparts} from './patrols.js'
import {practice} from './drill.js'
import {partner} from './partner.js'
import {standIns} from './stand-ins.js'

export function retinue(scene,activity,pasture){
 const {begin,replace,finish}=standIns(scene,[sentry,...ramparts,practice,partner,'walker','shepherd'],pasture)
 function update(time,angle,guard,resident,graze,stamp){
  const flock=begin(graze)
  activity(time,angle,replace(guard),replace(resident),flock,stamp)
  finish()
 }
 update.layer=activity.layer
 return update
}
