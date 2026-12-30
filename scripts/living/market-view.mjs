import {errands,hash,journey} from './errands.mjs'

// The sightlines are staging choices for this imagined meeting.
export const marketView={
  key:'daily-exchange',kind:'exchange',label:'An apple for the road',
  caption:'Inspect an apple',
  note:'A pilgrim lifts an apple from the basket, inspects it and puts it back. Follow the porter back to the stall. This scene is imagined.'
}

export const rootsView={
  key:'daily-exchange',kind:'exchange',label:'Enough for supper?',
  caption:'Compare the harvest',
  note:'The carter holds up three onions to compare with the roots in the basket. Follow the porter to the gardener by the stall. This scene is imagined.'
}

export const linenView={
  key:'daily-exchange',kind:'exchange',label:'Fruit for the hall',
  caption:'Lift the linen',
  note:'A server lifts the striped cloth to check the fruit. Follow the porter back to the merchant by the stall. This scene is imagined.'
}

export function linenCamera(height){
  const route=errands.chepstow[2],seed=hash('chepstow/route/2')
  const near=height(81.62,6.82)+1.54,far=height(86.97,10.02)+1.62
  function track(time){
    const {x,n}=journey(route,time,seed)
    const f=(x-route[3])/(route[1]-route[3])
    // Move parallel to the walk and widen across the stall. Aim between
    // the two speakers at each end without following the porter's step.
    const eye=[81.62+5.35*f,6.82+3.2*f,near+(far-near)*f]
    const pair=(1-f)**3,stall=f**3
    return {eye,look:[x-.45*pair+.98*stall,n-.13*pair+.19*stall,height(x,n)+1.21+.10*pair]}
  }
  return {...linenView,...track(0),track}
}

export function rootsCamera(height){
  const route=errands.coity[0],seed=hash('coity/route/0')
  const lower=height(-27.54,4.97)+1.48,upper=height(-18.65,6.3)+1.535
  function track(time){
    const {x,n}=journey(route,time,seed)
    // Let the porter set off first. Curve behind the basket, clear
    // of the cart and horse, so the two people appear side by side
    // at the far stall too. Interpolate the grade between the two ends
    // instead of transmitting small bumps in the yard to the lens.
    const f=(x-route[1])/(route[3]-route[1])
    const eye=[-27.54+8.89*f*f,4.97+1.33*f,lower+(upper-lower)*f]
    const weight=d=>{
      const f=Math.max(0,1-d/2.5)
      return f*f*(3-2*f)
    }
    // Hold the onion plait and basket together before panning across
    // the barn yard. Widen the focus to include the gardener's reply.
    const cart=weight(Math.hypot(x-route[1],n-route[2]))
    const stall=weight(Math.hypot(x-route[3],n-route[4]))
    return {eye,look:[x-.12*cart+.81*stall,n-.54*cart+.48*stall,height(x,n)+1.19+.105*cart]}
  }
  return {...rootsView,...track(0),track}
}

export function marketCamera(height){
  const route=errands.kenfig[1],seed=hash('kenfig/route/1')
  // Stand behind the awning, looking between its posts throughout the pan.
  const eye=[26.51,24.04,height(26.51,24.04)+1.62]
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
