import {errands,hash,journey} from './errands.mjs'

// The sightlines are staging choices for this imagined meeting.
export const marketView={
  key:'daily-exchange',kind:'exchange',label:'An apple for the road',
  note:'A pilgrim lifts an apple from the basket, inspects it and puts it back. Follow the porter back to the stall. This scene is imagined.'
}

export function marketCamera(height){
  const route=errands.kenfig[1],seed=hash('kenfig/route/1')
  const eye=[27.56,24.7,height(27.56,24.7)+1.52]
  function follow(time){
    const {x,n}=journey(route,time,seed)
    // Hold both faces in frame through the exchange. Turn towards the
    // stall as the porter walks away without following the swing of a step.
    const distance=Math.hypot(x-route[3],n-route[4])
    const f=Math.max(0,1-distance/2)
    const pair=f*f*(3-2*f)
    return [x+.34*pair,n-.43*pair,height(x,n)+1.24+.08*pair]
  }
  return {...marketView,eye,look:follow(0),follow}
}
