// A pause in the market at Kenfig. Neither performer's pose depends on
// the other being in view or on a portrait having finished loading.
import {errands,hash,journey,marketPeriod} from './errands.mjs'
import {porterLoad} from './people.js'

const {sin,cos,PI}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const gate=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const wrap=(t,p)=>t-p*Math.floor(t/p)
const bearing=(a,b)=>Math.max(-.81,Math.min(.81,wrap(Math.atan2(b.x-a.x,a.n-b.n)-a.yaw+PI,2*PI)-PI))
const visitorSeed=hash('kenfig/route/0'),porterSeed=hash('kenfig/route/1')
const stall={x:26,n:29.53}
let load

export function marketGlance(time){
  const half=marketPeriod*.5
  return gate(wrap(time+half,marketPeriod)-half,-2.31,-1.21,1.04,1.45)
}

export function marketVisit(time,height){
  const half=marketPeriod*.5
  const t=wrap(time+half,marketPeriod)-half,away=wrap(time,marketPeriod)-half
  const p=journey(errands.kenfig[1],time,porterSeed)
  const q=journey(errands.kenfig[0],time,visitorSeed)
  const glance=marketGlance(time)
  const inspect=gate(t,-1.24,-.56,.63,1.11)
  const far=gate(away,-1.78,-.78,.68,1.32)
  const reach=gate(t,-1.24,-.79,.82,1.24)
  const apple=gate(t,-.73,-.23,.24,.75)
  const basket=.58*gate(t,-1.28,-.82,.86,1.28)+.38*far
  const shift=[.048*basket,.09*basket,.038*basket]
  const aim=[0,0,0],delta=[0,0,0]
  if(reach){
    // The two pairs of feet are planted throughout contact. Use the
    // exact socket in the level basket, including the porter's scale,
    // breathing and the ground height difference between the two actors.
    load??=porterLoad(porterSeed)
    const {size}=load
    const x=shift[0]*size,z=(.332+.005+shift[2])*size
    const east=p.x-q.x+x*cos(p.yaw)+z*sin(p.yaw)
    const north=p.n-q.n+x*sin(p.yaw)-z*cos(p.yaw)
    const u=east*cos(q.yaw)+north*sin(q.yaw)
    const v=(load.y(time)+.112+shift[1])*size+height(p.x,p.n)-height(q.x,q.n)
    const w=east*sin(q.yaw)-north*cos(q.yaw)
    // Raise the fruit towards the pilgrim's eyes, let the hand settle,
    // then return it to the moving socket before loosening the grip.
    const dx=(.355-u)*apple,dy=(1.354-v)*apple+.18*apple*(1-apple),dz=(.39-w)*apple
    aim[0]=u+dx
    aim[1]=v+dy
    aim[2]=w+dz
    const turn=q.yaw-p.yaw
    delta[0]=(dx*cos(turn)+dz*sin(turn))/size
    delta[1]=dy/size
    delta[2]=(dz*cos(turn)-dx*sin(turn))/size
  }
  return {site:'kenfig',porter:p,partner:q,glance,inspect,far,reach,apple,basket,shift,aim,delta,
    porterYaw:glance*bearing(p,q)+far*bearing(p,stall),partnerYaw:glance*bearing(q,p)}
}
