// All ten figures are invented. An opening or a tool can suggest a
// task, but it cannot identify the person who did it or the work site.
export const guilds={
  dolforwyn:{
    eye:[0.55,2.88,1.53],near:[0.92,0.975,1.874],
    role:'mason',coat:0x8b5034,chip:0x918686,start:1.422,rate:.94,
    title:'Stone from the hill',note:'Beside the cart a mason trims a thin slab of siltstone. A neat face will hide the rougher stones behind it.',
    detail:'An edge on the siltstone',task:'Watch the chisel find the edge before the mallet descends.'
  },
  llanblethian:{
    eye:[0.48,2.98,1.664],near:[-0.783,0.979,1.707],
    role:'mason',coat:0x405854,chip:0xdec58d,start:1.39,rate:.87,
    title:'A pale stone for the opening',note:'A mason dresses a buff block of Sutton stone. Compare its colour with the grey rubble around the gateway.',
    detail:'Dressing the corner',task:'The blows break small flakes away from the pale stone.'
  },
  grosmont:{
    eye:[0.55,2.88,1.71],near:[-0.75,0.903,2.04],
    role:'mason',coat:0x806047,chip:0xb1846b,start:4.24,rate:1.06,
    title:'A trial for the carver',note:'A stone carver practises a trefoil on a spare block. The design recalls the carved chimney here.',
    detail:'Three leaves in stone',task:'Find the three lobes of the trefoil beside the cutting edge.'
  },
  dolwyddelan:{
    eye:[0.55,2.88,1.55],near:[0.68,1.04,1.751],
    role:'mason',coat:0x5c556d,chip:0xd7c2a1,start:1.81,rate:.91,
    title:'A sandstone jamb',note:'A mason works a pale block for the side of a doorway. The dressing stones stand out against the dark wall.',
    detail:'A straight edge for the door',task:'Watch the chisel strike a flake of sandstone from the face of the block.'
  },
  pennard:{
    eye:[-0.66,2.91,1.568],near:[0.824,0.935,1.956],
    role:'carpenter',coat:0x84463c,chip:0xdaa86c,start:.91,rate:1.03,
    title:'Timber for the scaffold',note:'A carpenter cuts a notch in a length of timber. Holes in the masonry give a clue to the scaffolding once used here.',
    detail:'Cutting across the grain',task:'Look for the fresh wood inside the notch as the mallet rises.'
  },
  skenfrith:{
    eye:[0.63,2.94,1.62],near:[-0.821,0.907,1.834],
    role:'carpenter',coat:0x3f6172,chip:0xdaa86c,start:2.11,rate:.92,
    title:'A joint for the western range',note:'A carpenter taps a peg into a timber joint. Spare pegs lie at one end of the bench.',
    detail:'A peg in the joint',task:'Look down the striking tool to the peg that holds the two timbers together.'
  },
  criccieth:{
    eye:[0.66,3.43,1.655],near:[-0.805,0.913,1.853],
    role:'carpenter',coat:0x4c6544,chip:0xdaa86c,start:4.57,rate:1.1,
    title:'A yoke for carrying water',note:'A carpenter fits a peg to a carrying yoke. A balanced pair of buckets would ease the climb from the spring.',
    detail:'Shaping the yoke',task:'Follow the curve of the wood to where a bucket will hang.'
  },
  'castell-y-bere':{
    eye:[0.56,2.92,1.66],near:[-0.761,0.97,1.792],
    role:'cooper',coat:0x535f77,chip:0xc59a66,start:1.46,rate:.97,
    title:'A pail for the ridge',note:'A cooper drives a hoop over the staves of a wooden pail. Two taller staves carry the handle.',
    detail:'Drawing the staves together',task:'Look at the ends of the staves. Pressure from the hoop closes the gaps between them.'
  },
  montgomery:{
    eye:[0.72,2.99,1.72],near:[-0.824,0.927,1.971],
    role:'cooper',coat:0x90602c,chip:0xc6955a,start:3.99,rate:.9,
    title:'A cask for the brewhouse',note:'A cooper fits the end of a little cask by the cart. It still has to travel up to the inner ward.',
    detail:'Fitting the cask head',task:'Watch where the cooper places the drift to spread the force of each blow.'
  },
  cilgerran:{
    eye:[0.43,3.05,1.671],near:[-0.824,0.972,1.818],
    role:'cooper',coat:0x6c4030,chip:0xd2aa74,start:1.99,rate:1.02,
    title:'A carrier for the catch',note:'A cooper repairs a lidded wooden vessel. The porter needs a sound container for the fish from the Teifi.',
    detail:'A tight fit for the lid',task:'The cooper steadies the striking tool just above the rim of the vessel.'
  }
}

export const blows=[1.36,2.07,4.54]
export const cuttingEdge=[-.067,.925,-.073]
export function workshopTime(site,seconds){
  const {start,rate}=guilds[site]
  return (seconds*rate+start)%8
}
