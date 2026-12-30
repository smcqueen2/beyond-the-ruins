// The delivery at Coity is imagined. Both ends use the porter's route
// clock so the basket and the carter can be posed independently on seek.
import {cast} from './cast.mjs'
import {errands,hash,journey,rootPeriod} from './errands.mjs'
import {draughtOrigin,roadPosition} from './road.mjs'

const {sin,cos,PI,floor,max,min,atan2}=Math
export const rootTurn=.68
const seed=hash('coity/route/0')
const wrap=t=>t-rootPeriod*floor(t/rootPeriod)
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const gate=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))

// As in company.js, +Z is local forward and the site map uses north.
function stand(kind,[u,v,yaw]){
  const [,x,n,degrees]=cast.coity.slice(4).find(([line])=>line.startsWith(kind+':'))
  const a=degrees*PI/180,c=cos(a),s=sin(a)
  return {x:x+u*c+v*s,n:n+u*s-v*c,yaw:a+yaw}
}
const carter=stand('cart',roadPosition('coity',draughtOrigin()))
const gardener=stand('produce',[.86,1.31,-2.23])
function bearing(from,to,turn=0,limit=.81){
  const a=atan2(to.x-from.x,from.n-to.n)-from.yaw-turn
  return max(-limit,min(limit,atan2(sin(a),cos(a))))
}

export function rootVisit(time){
  const half=rootPeriod/2,t=wrap(time+half)-half,away=wrap(time)-half
  const porter=journey(errands.coity[0],time,seed)
  const turn=rootTurn*gate(t,-2.92,-1.4,1.19,2.93)
  const glance=gate(t,-2.31,-1.21,1.04,1.45)
  const inspect=gate(t,-1.24,-.56,.63,1.11)
  const far=gate(away,-1.78,-.78,.68,1.32)
  const farNod=gate(away,-.48,-.20,-.10,.28)
  const basket=gate(t,-1.28,-.82,.86,1.28)+.38*far
  return {site:'coity',t,porter,partner:{role:'carter',...carter},turn,glance,inspect,far,farNod,basket,
    shift:[.048*basket,.09*basket,.038*basket],
    porterYaw:bearing(porter,carter)*glance+bearing(porter,gardener)*far,
    partnerYaw:bearing(carter,porter,turn)*glance,
    gardenerYaw:bearing(gardener,porter,0,1.22)}
}
