// An imagined inspection at Chepstow. A separate server stands on the
// delivery line, leaving the knight and scribe in their conversation.
import {errands,hash,journey,linenPeriod} from './errands.mjs'
import {cast} from './cast.mjs'

const route=errands.chepstow[2],seed=hash('chepstow/route/2')
const [,x,n,u,v]=route
const length=Math.hypot(u-x,v-n)
export const station={
  x:u+.96*(u-x)/length,
  n:v+.96*(v-n)/length,
  yaw:Math.atan2(x-u,v-n)
}
// At the other end the seller stands 47 cm behind the stall origin.
// Use the angle of the actual produce counter, independent of the buyer.
const [,east,north,degrees]=cast.chepstow.slice(4).find(([line])=>line.startsWith('produce:'))
const yaw=degrees*Math.PI/180
const merchant={x:east-.47*Math.sin(yaw),n:north+.47*Math.cos(yaw),yaw}
function bearing(from,to){
  const d=Math.atan2(to.x-from.x,from.n-to.n)-from.yaw
  return Math.atan2(Math.sin(d),Math.cos(d))
}
const half=linenPeriod/2
const wrap=t=>t-linenPeriod*Math.floor(t/linenPeriod)
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const gate=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))

export function linenVisit(time){
  const t=wrap(time+half)-half
  const porter=journey(route,time,seed)
  const glance=gate(t,-2.55,-1.65,1.65,2.34)
  // Keep the load level throughout the reach. The server takes hold
  // before lifting the cloth and releases it only once it has settled.
  const offer=gate(t,-1.64,-1.18,1.18,1.64)
  const reach=gate(t,-1.12,-.68,.68,1.12)
  const lift=gate(t,-.62,-.22,.22,.62)
  // The server clock wraps while the porter is at the stall. Keep a
  // separate continuous time about this stop for the gesture and reply.
  const stallTime=wrap(time)-half
  const far=gate(stallTime,-1.78,-.78,.68,1.32)
  return {site:'chepstow',t,porter,partner:station,glance,offer,reach,lift,far,
    stallTime,merchantYaw:far?bearing(merchant,porter):0,porterYaw:far?bearing(porter,merchant):0,
    shift:[0,.055*offer,.023*offer]}
}
