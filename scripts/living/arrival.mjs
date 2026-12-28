import {benchFor,benchHeight,frameTilt} from './wagon-seat.mjs'

// One visitor on each of the five covered wagons. The actor keeps the
// seed of the second member of that household, independent of the view.
export const arrival={
  chepstow:{
    light:1,eye:[-.22,.657,1.74],
    title:'A letter above the Wye',coat:0x863647,
    note:'A visitor shows the folded letter she has brought across the Wye. Look for the seal in red wax.'
  },
  denbigh:{
    light:-1,eye:[.322,.749,1.77],
    title:'Accounts from the borough',coat:0x295651,
    note:'A clerk waits below the chambers, turning a roll of accounts in his hands. The cords have held for the whole journey.'
  },
  kidwelly:{
    light:1,eye:[-.224,.679,1.76],
    title:'A familiar face below the hall',coat:0x354b79,
    note:'A noblewoman recognises someone by the hall and raises a hand in greeting from the carriage.'
  },
  laugharne:{
    light:-1,eye:[.275,.721,1.757],
    title:'An apple for the gardener',coat:0x8a4b2e,
    note:'The steward has brought fruit to show the gardener. He turns one apple to examine the skin.'
  },
  raglan:{
    light:-1,eye:[-.128,.666,1.749],
    title:'Dressed for Pitched Stone Court',coat:0x47365f,
    note:'A guest in embroidered wool waits for the lady of the household. A jewelled clasp catches the light beneath the canopy.'
  }
}

// Coordinates in the seated figure's frame, facing +Z. Use the same
// terrain samples as the axles so looking across the bed stays level
// with the visitor on both the compact and detailed terrain.
export function acrossBench(plan,{x,z,yaw}){
  const {id,ground,at}=plan
  const {pitch,roll}=frameTilt(ground,x,z,yaw)
  const {dir,z:seat}=benchFor(id)
  const {title,note,eye}=arrival[id]
  function point(u,h,v){
    const a=dir*u,b=h+benchHeight,d=seat+dir*v
    const side=a*Math.cos(roll)-b*Math.sin(roll)
    const up=a*Math.sin(roll)+b*Math.cos(roll)
    const forward=d*Math.cos(pitch)+up*Math.sin(pitch)
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return at(x+c*side+s*forward,z+c*forward-s*side,
      ground(x,z)+up*Math.cos(pitch)-d*Math.sin(pitch))
  }
  return {key:'daily-passenger',label:title,note:note+' This visit is imagined.',
    eye:point(...eye),look:point(0,.444,.103)}
}
