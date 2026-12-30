// For the clearance tests on the shared sites and Coity. Sample the
// standing actor, wheel load or visitor, and the space between them in
// court coordinates. The wagon skin and actual hands are checked apart.
import {draughtOrigin,roadPosition} from './road.mjs'
import {benchFor} from './wagon-seat.mjs'

export function roadTargets({id,at,kind,ground}){
  const horse=draughtOrigin()
  const [u,v]=roadPosition(id,horse)
  const {x,z,yaw}=horse,c=Math.cos(yaw),s=Math.sin(yaw)
  const point=(a,b,h)=>at(x+c*a+s*b,z+c*b-s*a,ground(x,z)+h)
  const marks=[at(u,v,ground(u,v)+1.56)]
  if(kind==='carriage'){
    const {z:bench,dir}=benchFor(id)
    marks.push(point(0,bench+dir*.067,2),point(.63,(u-x)*s+(v-z)*c,1.414))
  }else{
    marks.push(point(.87,-.28,1.14),point(.41,-1.79,1.13))
    if(['coity','kenfig','rhuddlan','tenby'].includes(id))marks.push(point(.05,1.28,1.62))
  }
  return marks.flatMap(([e,n,h])=>[-.14,0,.16].map(dy=>[e,n,h+dy]))
}
