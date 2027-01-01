// Bounds of the feature the visitor is asked to find, in the plane of the
// authored camera. Each unit spans the full height of a centred 48° view.
// Left, top, right, bottom from the optical axis, with positive y down.
// These are composition guides drawn on the two renders, not measurements
// of the building. The same frame applies on either side of the era switch.
// Restrict corrections to the layouts that need them.
export const subjects = {
  abergavenny: {
    spur: {box:[-.35,-.24,.42,.23]} // both western towers and the mound
  },
  aberystwyth: {
    entrance: {box:[-.38,-.42,.46,.36]}, // fallen piece and standing edge
    point: {box:[-.26,-.22,.26,.34]} // outer walls to the end towers
  },
  caerphilly: {
    entrance: {box:[-.42,-.23,.41,.49], phone:true} // leaning tower down to water
  },
  carew: {
    millpond: {box:[-.47,-.2,.43,.32]} // both bays, tower and reflection
  },
  conwy: {
    entrance: {box:[-.37,-.33,.31,.43], phone:true}, // tower crown to bend
    rock: {box:[-.37,-.22,.49,.26]} // all eight towers
  },
  'dinas-bran': {
    entrance: {box:[-.47,-.24,.37,.2], side:true} // left sill and right arch
  },
  dryslwyn: {
    tywi: {box:[-.62,-.24,.55,.44]} // river bend below the ridge
  },
  ewloe: {
    hollow: {box:[-.53,-.14,.49,.23], tall:true} // round and D-shaped plans
  },
  holt: {
    dee: {box:[-.43,-.24,.31,.42]} // tower feet and river
  },
  llandovery: {
    valley: {box:[-.2,-.21,.57,.32], phone:true} // summit and bend to the right
  },
  llansteffan: {
    entrance: {box:[-.31,-.3,.49,.24], side:true} // small gate and blocked arch
  },
  llawhaden: {
    entrance: {box:[-.38,-.38,.33,.32], phone:true} // both striped towers
  },
  loughor: {
    entrance: {box:[-.42,-.38,.38,.35]}, // detached corner and tower crown
    tide: {box:[-.34,-.41,.36,.34], phone:true} // water beyond the tower
  },
  newport: {
    // The portrait approach is already set back from the city.
    entrance: {box:[-.29,-.19,.43,.19], phone:true}
  },
  oystermouth: {
    entrance: {box:[-.49,-.28,.35,.26], side:true} // returns either side of the hollows
  },
  pembroke: {
    'tidal-spur': {box:[-.38,-.24,.42,.45], tall:true} // tip of the rock
  },
  tretower: {
    entrance: {box:[-.25,-.35,.48,.4], phone:true}, // headroom above the keep
    green: {box:[-.33,-.25,.52,.3]} // all three points of the triangle
  },
  weobley: {
    marsh: {box:[-.33,-.31,.41,.42]} // estuary and both ends of the house
  }
}
