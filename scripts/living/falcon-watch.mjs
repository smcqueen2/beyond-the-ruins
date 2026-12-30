import {errands,hash,journey} from './errands.mjs'

// One existing passer within sight of the glove. The last three fields
// set the resting bearing, time between checks of the leathers and the
// opening beat. Laugharne's traffic is beyond the court.
export const watches={
  chepstow:    ['pilgrim',  7, .88,15.4, 6.8],
  denbigh:     ['rider',   18, .21,17.6,11.2],
  dinefwr:     ['archer', 5.2,-.23,14.7, 1.3],
  harlech:     ['porter', 9.4, .43,18.1, 4.5],
  laugharne:   [null,       0, .12,12.8, 2.1],
  llanblethian:['archer', 9.5, .58,15.6, 7.1],
  ogmore:      ['groom',  4.8,1.07,13.1, 8.9],
  raglan:      ['porter', 9.4, .47,16.8,12.9],
  'white-castle':['groom',8.4, .13,17.2, 2.9]
}
const {sin,cos,atan2,hypot,min,max}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const beat=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Read the same route and absolute time as the walker. Its mesh can be
// behind the camera or culled. Never depend on the order of updates.
export function watchFrom({id,angle,origin,height}){
  const [role,far,rest,period,start]=watches[id]
  const index=errands[id].findIndex(([name])=>name===role)
  const path=errands[id][index],seed=hash(id+'/route/'+index)
  const [east,north,floor]=origin,c=cos(angle),s=sin(angle)
  function notice(time){
    const {x,n,speed}=journey(path,time,seed)
    const u=c*(x-east)+s*(n-north),v=s*(x-east)-c*(n-north)
    // Measure from above the raised left fist, rather than the keeper's
    // feet. Ease out before the bird has to look over its own shoulder.
    const dx=u+.28,dz=v-.36,range=hypot(dx,dz)
    const bearing=atan2(dx,dz)
    const weight=ease((far-range)/min(far*.2,2.7))*ease((speed-.02)/.77)*
      ease((bearing+1.28)/.42)*ease((2.26-bearing)/.38)
    const high=height(x,n)-floor+(role==='rider'?2.1:1.47)
    return {weight,bearing,pitch:atan2(1.6-high,range),
      turn:max(-1.08,min(1.13,atan2(u,v))),dip:atan2(1.64-high,hypot(u,v))}
  }
  return time=>{
    const p=(time+start)%period
    const lift=beat(p,.34,1.36,3.14,4.58)
    const inspect=beat(p,.06,.69,2.49,3.44)
    const glance=beat(p,.88,1.18,1.96,2.27)
    const bird=path&&notice(time)
    const keeper=path&&notice(max(0,time-.34))
    const track=bird?bird.weight:0
    const hand=inspect*(1-track)
    const follow=keeper?keeper.weight*(1-hand):0
    return {rest,lift,glance:glance*(1-track),track,follow,
      bearing:bird?.bearing??rest,pitch:bird?.pitch??0,
      turn:(-.58+.42*hand)*(1-follow)+(keeper?.turn??0)*.82*follow,
      dip:(.105+.43*hand-.067*lift)*(1-follow)+(keeper?.dip??0)*follow,
      focus:hand,blink:beat(p,2.51,2.57,2.61,2.72)+beat(p,9.17,9.24,9.27,9.39)}
  }
}
