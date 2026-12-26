// Present-day approaches in each scene’s local plan. The cut heights are
// interpretive silhouettes, not surveyed elevations. Last area wins.
// Sources below describe the site today. For the surviving fabric compare
// the Current state sections of https://medievalheritage.eu/en/main-page/heritage/wales/
// under each corresponding castle and the statutory records in castles/*/evidence.
export default {
  candleston: {
    eye:[5.6,-30,2.05], look:[10.85,-10.85,3.85], year:1510,
    text:'The square tower is the best-preserved part of this roofless manor house. A fireplace still marks the upper hall, and stretches of wall trace the curve of the courtyard. Beyond the trees lie the dunes of Merthyr Mawr Warren, whose shifting sands once buried farmland.',
    source:'https://medievalheritage.eu/en/main-page/heritage/wales/candleston-castle/',
    rim:1.75,
    areas:[
      [-20,8,5,8,0,2.6],[-12,-10,4,3,-20,.45],[2,-11,5.6,2.1,10,2.35],
      [9.1,-9.8,2.5,1.2,0,.65],[14.5,8.5,4.1,9.2,0,.6],[11.5,5,1,5,0,2.25],
      [14.5,-5.6,4,3.8,0,4.25],[15.8,-12.2,4.3,3.4,0,7.85],
      [13,-15,1.45,.95,0,7.2],[15.7,-9.4,3.8,1.2,0,8.45],[14.2,-8.5,1.1,.7,0,8.95]
    ]
  },
  'carreg-cennen': {
    eye:[50.2,10.4,2.15], look:[32,11,3.9], year:1320,
    text:'Low walls mark the outer gateway at Carreg Cennen. Behind them the inner castle rises on a limestone crag some 90 metres above the River Cennen. A vaulted passage along the cliff leads to a natural cave beneath the ruins.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-carreg-cennen',
    rim:1.1,
    areas:[
      [7,30,26,5,0,.45],[34,23,2,6,0,.55],[35,13.9,2.6,1.65,0,2.05],
      [35,8.1,2.6,1.65,0,1.6],[33,-6,2,9,-3,2.4],[31,-20,3.4,3.6,0,2.9],
      [1,10.7,15,2.5,0,5.65],[8.6,11,4.6,4.2,0,2.45],[-17.9,10,3.8,4.5,0,6.1],
      [-17.5,-12.3,18.9,16.9,0,9.35],[-27,-26.5,11,3.7,-6,12.1],
      [-35,0,4.1,4.1,0,14.4],[-17.8,1,7,4,0,8.6],[-21.6,1.1,3,3.8,0,10.2],
      [-8,-15.2,3.4,11.8,0,7.55],[-2,-15.2,2.7,13.7,0,12.9],
      [-.5,-14.6,2.8,2.65,0,15.15],[-.1,0,4.8,4.8,0,14.55],[3,0,2,2,0,13.2]
    ],
    bridge:[[6,11,1.04,1.5,11,1.04,1.45],[-10.2,11,4.04,-14.5,11,4.04,1.45],[-18,7.8,4.04,-18,3.8,4.04,1.45]]
  },
  'castell-y-bere': {
    eye:[-22.55,-28.2,.34], look:[-15.9,-14.9,1.48], year:1290,
    text:'Stone steps still climb between the remains of two gateways. Most walls stand only a few courses high, yet the curved ends of the towers are easy to pick out. The rocky ridge looks down the Dysynni Valley at the foot of Cadair Idris.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-y-bere',
    rim:1.15,
    areas:[
      [15.5,62,6.5,10.4,-4.6,1.95],[18,35,3,16,-5,.5],[-8,34,8,7,0,.6],
      [-19.4,1.7,1.25,11,-5,-.4],[-12.6,5.5,5.1,5,0,2.45],
      [-6,-1.9,3.8,2.4,-47,1.85],[-12.5,-11.4,4,4.1,-45,.25],
      [-8.4,-19.3,9,1.7,-26,-.65],[-16.1,-15.3,3.3,2.2,-26,-.18],
      [-18.2,-14.4,1.1,2.3,-26,.5],[6.1,-18.5,5.5,7.45,-12,2.6],
      [7,-35,9,10,0,.6],[5.5,-57.4,6.6,11.7,1.5,2.1],[3,-66,3.6,4,0,1.35]
    ],
    bridge:[[-19.72,-22.55,-1.95,-16.86,-16.92,-1.95,1.55],[-10.85,-6.46,.05,-7.1,-3,.05,1.55]]
  },
  chepstow: {
    eye:[136.5,16.7,2.15], look:[111,18.7,5.55], year:1300,
    text:'Chepstow’s gate towers still guard the lower end of a long limestone ridge above the River Wye. A series of open courtyards climbs towards the roofless Great Tower. The medieval wooden doors survive indoors, with replicas hanging in the gateway.',
    source:'https://cadw.gov.wales/more-about-chepstow-castle',
    rim:6.35,
    areas:[
      [117.9,19,3.55,5.25,0,.32],[109.1,18.75,6.45,10.5,0,10.35],
      [111,12.8,4.5,4.5,0,12.2],[111,25.3,4.5,4.5,0,11.4],[110,3.3,3.3,6.4,0,7.85],
      [106,-15.6,12,9,54,14.85],[100,-17,3.4,3.4,54,15.95],[90,23,15,7,11,8.35],
      [66,15.3,14,6.35,32,9.45],[52,.1,5.5,5.3,0,11.55],[51,-34,5.2,5.2,0,10.85],
      [19,-26,5.4,5.4,0,12.3],[1,-2,15,15,0,9.1],[-71,13,49,23,0,12.6],
      [-78,10.3,4.65,6.45,-5,16.25],[-106,5,5.2,5.1,0,14.7],
      [-21,2.2,18.3,7.35,-16,24.9],[-6,-2,3.3,7.3,-16,21.3],[-34.9,6,4.1,7.4,-16,25.9]
    ]
  },
  cilgerran: {
    // The scene dates the cliff buildings to the late 13th century only.
    eye:[-28.2,-5.5,2.25], look:[-7.5,11.9,5.3], year:1290, zoom:.72,
    text:'A bridge crosses the dry ditch to what survives of the gatehouse. The two round towers and the wall walk between them still stand high above the rest of the castle. Behind the ruins, the Plysog stream meets the River Teifi in a wooded gorge.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-cilgerran',
    rim:.52,
    areas:[
      [8,23,24,19,0,1.3],[21,33,10,4,-32,2.05],[-7,19,4.6,3.3,-45,3.75],
      [19.3,-12,1.7,7,-5,3.1],[-3,4.7,7.8,1.55,-52,8.4],[11.4,-.4,7,1.6,2,8.95],
      [28.4,8.4,9.6,1.5,54,6.85],[1.3,-.8,6.95,6.95,0,15.45],
      [-1,-5,3.6,2.65,0,14.55],[22.4,-.1,6.3,6.3,0,14.85],[25.1,3,3.5,3.15,0,13.55],
      [-8.9,12.1,3.7,3.35,-52,6.65],[-10.7,10.7,3.6,1.15,-52,1.35]
    ],
    bridge:[-22.98,1.18,.05,-11.2,10.35,.05,1.9]
  },
  criccieth: {
    eye:[12.7,29.25,2.35], look:[8.9,12.35,5.85], year:1275, zoom:.64,
    text:'The two D-shaped towers of the inner gatehouse still dominate Criccieth. Much of the outer castle survives only as foundations, and the old road to the sea gate has fallen away. The headland divides the town’s two beaches on Cardigan Bay.',
    source:'https://medievalheritage.eu/en/main-page/heritage/wales/criccieth-castle/',
    rim:.65,
    areas:[
      [-23,-25,9,12,0,1.4],[1.4,-43,3.4,2.9,24,1.35],[17.8,11.8,4.1,6.6,-24,1.8],
      [11.4,35,4.8,7.4,-55,1.05],[4.5,26.6,2.1,2.8,0,1.4],
      [-10,-7,1.65,7.35,17.5,4.25],[-2.25,-20.35,10.8,1.5,-48,5.3],
      [-5.6,4.35,8.5,1.55,45,5.6],[1.3,9.05,4.6,1.6,-22,6.1],
      [15.7,-17.4,4.1,6.2,-1,2.35],[16.9,-2.7,1.8,10,-6,5.85],
      [8.95,11.9,8.45,5.8,-13,9.75],[8.45,10.2,1.65,3.1,-13,6.35],
      [4.3,13.9,3.35,3.9,-13,10.85],[13.6,10.8,3.4,4.75,-13,10.25],
      [15.6,9.65,1.25,2.75,-13,8.55]
    ]
  },
  denbigh: {
    eye:[43.6,79.4,2.25], look:[26.1,49.8,8.55], year:1363, zoom:.78,
    text:'The tall arch of Denbigh’s gatehouse still faces the town. Two towers flank the entrance and the remains of a third stand directly behind them, forcing the passage to turn. The town walls run downhill from the castle above the Vale of Clwyd.',
    source:'https://cadw.gov.wales/visit/places-to-visit/denbigh-castle',
    rim:4.6,
    areas:[
      [-6,48,16,2.1,-3,8.5],[-13.4,52.5,8.5,8.5,2,6.45],[-40,5,12,1.75,63,2.35],
      [-12,-45,18,3,-3,6.7],[-12,-39,16,3.1,0,.5],[7,-59,29,11,0,1.5],
      [30,1,9.1,25,-9,1.25],[42,-18.8,7.6,7.5,9,11.7],[45,1,2.65,12,-8,9.35],
      [48.4,16,8.2,8.2,12,12.35],[41,20,3,4,12,8.7],
      [19.2,37.8,10.2,10.2,-30,7.2],[12.9,26.8,7.4,7.4,-30,9.75],
      [16.9,51,6.95,6.95,-30,11.15],[31.9,42.4,6.95,6.95,-30,12.6],
      [12,53.6,2.2,4,-30,7.55],[36.6,39.55,2.4,4.5,-30,8.45],
      [24.4,46.8,5.1,7.55,-30,13.1],[26.1,49.8,3.9,3.6,-30,15.85]
    ],
    bridge:[32.45,60.73,.05,27.65,52.45,.05,2.9]
  },
  dinefwr: {
    eye:[13.65,-15.45,2.14], look:[-7.4,-5.65,3.95], year:1300,
    text:'A great round keep rises above the wooded hill overlooking the Tywi Valley. Little masonry survives in the outer enclosure. The path below the keep still turns sharply towards the inner courtyard, where later owners opened up the walls with large windows.',
    source:'https://medievalheritage.eu/en/main-page/heritage/wales/dinefwr-castle/',
    rim:.13,
    areas:[
      [-28,15,25.5,26,0,6.4],[-25.5,-9.1,16,2.7,-6,2.6],
      [-6,-8.55,3.9,2.7,75,1.35],[-25.55,-1.23,3.85,3.05,-1.5,5.7],
      [-3.8,11,2.4,7,-22,1.05],[-38,36.8,3.9,3.9,0,8.25],[-36.6,-4.9,2.5,2.55,40,7.25],
      [-18.4,20.4,4.8,4.6,-32.7,7.95],[-13.65,24.15,2,2.45,-33,8.5],
      [-12,6.5,7.05,7.15,0,11.6],[-17,5,2.3,3,0,10.85]
    ]
  },
  dolforwyn: {
    eye:[-34.35,-35.6,2.35], look:[-21.15,-25.95,2.95], year:1276,
    text:'Excavations on this ridge above the Severn Valley uncovered a castle that had almost disappeared beneath the grass. Low walls now trace the entrance beside the rectangular keep. At the far end of the enclosure, the base of a round tower survives.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-dolforwyn',
    rim:.86,
    areas:[
      [-21.6,-26.3,2.7,1.65,-53.6,1.55],[-23.15,-24.3,1,1.45,-53.6,2.25],
      [-11.8,-15.5,6.35,9.7,45,2.15],[-15.4,-19.1,1.4,9.8,45,2.85],
      [-17,-10.25,6,2.3,45,1.15],[-7.4,12.5,4.25,4.25,45,1.75],
      [7.5,21,6.9,3.55,45,1.45],[15,-5.2,2.2,1.65,45,1.85],
      [21.7,18.5,5.7,5.7,45,2.35],[24.7,21.5,1.65,4.2,45,1.35]
    ]
  },
  dolwyddelan: {
    eye:[9.3,23.1,2.12], look:[.45,9.55,3.38], year:1290, zoom:.76,
    text:'Dolwyddelan’s rectangular keep stands against the mountains of Eryri. Its battlements belong to a nineteenth-century restoration, and the join with the medieval masonry is still visible. Across the little courtyard a single wall survives from the western tower.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-dolwyddelan',
    rim:.7,
    areas:[
      [-8.77,7.8,8.2,4.75,68.5,1],[-5.35,6.45,7.9,1.54,68.5,6.95],
      [-7.55,1.05,2.45,1.73,68.5,4.1],[-3.25,11.65,2.95,1.75,68.5,5.35],
      [.1,9.8,2.1,1.15,145.5,.38],
      [8.55,-4.13,4.8,1.85,38.5,4.7],[12.55,-3.85,1.7,2.25,38.5,4.8],
      [13,-9.7,7.4,5.03,38.5,9.1]
    ],
    bridge:[[12.89,-3.82,3.63,11.58,-2.2,3.63,1.35],[1.52,11.94,0,7.95,21.3,0,1.74]]
  },
  flint: {
    eye:[9.85,-53.25,2.25], look:[13.7,-26,3.55], year:1300,
    text:'The gatehouse at Flint is down to its lower walls, but the great round tower still stands apart from the castle in its own ditch. Beyond the broken curtain walls the land opens out into the salt marshes of the Dee estuary.',
    source:'https://cadw.gov.wales/visit/places-to-visit/flint-castle',
    rim:.08,
    areas:[
      [-70,-80,11,1.5,-29,.75],[-1,0,32,29,0,1.2],[-6,25,22,2.4,3,2.1],
      [-28,13,2.2,11,2.5,6.75],[-27,-7.5,1.95,9,2.5,2.75],
      [-30.7,24.5,6.55,6.55,0,10.25],[-34.7,24,2.8,5.95,0,7.6],
      [28.2,28.2,6.85,6.85,0,4.55],[-27.6,-29,6.3,6.3,0,7.95],
      [-8.9,-26.7,17.5,1.8,1,5.05],[-2.4,-26.7,4.6,1.9,1,3.5],
      [12,-23.4,3.85,4.7,0,1.9],[19,-22.1,5.35,1.75,44,4.45],
      [33,-36,11.4,11.4,0,7.15],[38.6,-39.45,4.5,5,18,6.35]
    ],
    bridge:[[12,-43.7,.06,12,-27.85,.06,2.3],[26,-19.2,.06,28.85,-25.85,.06,1.45]]
  },
  grosmont: {
    eye:[29.5,-34.65,2.05], look:[12.5,-11.7,3.85], year:1350,
    text:'A timber footbridge spans the deep ditch beside Grosmont village. The gatehouse has largely fallen, but the roofless hall and two western towers still enclose the courtyard. Look for the slender eight-sided chimney above the remains of the northern rooms.',
    source:'https://cadw.gov.wales/visit/places-to-visit/grosmont-castle',
    rim:5.6,
    areas:[
      [-16.6,-3.5,4.1,4.95,-78,10.15],[-3.9,-17.3,4.25,6,-34,11.45],
      [-6.5,-18.5,1.45,3.9,-34,8.9],[-17.3,9.1,3.2,3.55,66,2.3],
      [-6.8,15.9,6.4,4,31,1.05],[-5.05,13.05,4.75,.95,31,6.75],
      [-7.34,11.38,1.45,1.5,31,17.6],[3.7,-14.6,3.8,2.5,14,.7],
      [10.4,7.2,14.7,6.65,-54,8.35],[8.2,5.6,8.1,3.9,-54,1.1],
      [12.1,-11.2,4.1,7.1,36,1.55],[10.55,-8.95,4.1,2.25,36,2.5],
      [15.25,-15.4,4.1,1.8,36,1.05]
    ],
    bridge:[26.65,-31.2,.06,15.92,-16.48,.06,1.8]
  },
  harlech: {
    eye:[63.15,-.65,2.13], look:[24,0,7.95], year:1330,
    text:'Harlech’s twin gate towers still rise high above the outer wall. A modern footbridge crosses the rock-cut ditch from the town. On the far side of the castle, dunes now separate the cliff from the sea that once brought supplies to its foot.',
    source:'https://cadw.gov.wales/visit/places-to-visit/castell-harlech',
    rim:2.05,
    areas:[
      [-21,0,1.55,22.7,0,10.35],[-1,25.8,20.2,1.65,5,10.8],[.4,-27.55,19.6,1.65,-4,11.3],
      [21,0,1.95,25.25,0,11.5],[-22,-26.5,5.5,5.5,0,14.45],[-22,25.3,5.25,5.25,0,13.3],
      [22.3,-29.5,5.7,5.7,0,14.75],[22.3,29.6,5.7,5.7,0,15.4],
      [-14,0,5.35,18.5,0,.75],[0,21,10.5,3.3,0,1.1],[2.5,-23,11,2.7,0,.55],
      [21.1,0,9.6,11.8,0,17.8],[26,-7,4.8,4.6,0,16.75],[20,0,8.3,2.2,0,16.6],
      [11.7,10.85,3.4,3.45,0,21.9],[11.7,-10.85,3.4,3.45,0,20.25],
      [35,0,2.45,4.45,0,.85],[46.75,0,8.15,3.6,0,.05]
    ],
    bridge:[58.2,0,.13,34.15,0,.13,2.65]
  },
  kidwelly: {
    eye:[7.25,-76.2,2.2], look:[5.9,-47.2,7.2], year:1430, zoom:.8,
    text:'Kidwelly’s great southern gatehouse still stands almost to its full height. Beyond it a second ring of stone walls links four round towers. The chapel projects from the east side of the castle above the River Gwendraeth.',
    source:'https://cadw.gov.wales/visit/places-to-visit/kidwelly-castle',
    rim:6.05,
    areas:[
      [-22.5,-31.6,3.7,3.65,-48,8.5],[-37.6,-.9,3.7,4,-93,8.8],[-26.7,31.2,3.1,3.45,-149,7.85],
      [-2.6,46.4,6.15,3.9,0,7.35],[11,45.2,3,3.15,154,8.15],
      [0,1,16.6,16.75,0,9.6],[10.5,0,4.1,12.7,0,4.5],[20.3,-18.4,2.4,2.35,0,9.3],
      [-16.5,-15.2,5.4,5.4,0,14.65],[-16.1,18.6,5.35,5.35,0,13.45],
      [11.3,-17.9,4.95,4.95,0,15.3],[13.4,18.8,4.95,5.2,0,14.35],
      [5.9,-43.25,5,7.9,0,14.65],[-.4,-44,4.5,8.9,0,14.25],[12.2,-43.5,4.55,8.4,0,15],
      [-5.7,-42.5,1.8,6.5,0,13.3],[-5.5,-37.6,2.05,2.05,0,16.95],[15.5,-42.5,2.15,2.15,0,13.95]
    ],
    bridge:[5.9,-63.35,.07,5.9,-50.23,.07,2.5]
  },
  laugharne: {
    eye:[-44.5,17.25,2.2], look:[-21.85,7.55,6.55], year:1592,
    text:'Empty windows in the Tudor hall still frame views across the Taf estuary. Two medieval towers rise above the roofless mansion and its nineteenth-century gardens. Dylan Thomas wrote in the castle summerhouse overlooking the water.',
    source:'https://cadw.gov.wales/visit/places-to-visit/laugharne-castle',
    rim:2.15,
    areas:[
      [-14,57,7.25,3.9,173,4.5],[2.6,2.1,2,2,0,.02],[2,13,7.2,3.5,10,3.2],
      [13.4,12.1,4.95,4.95,0,12.8],[16.1,10,2.45,3.6,0,8.2],[-7.8,11.4,5.3,5.3,0,15.2],
      [-18.8,-14.3,3.1,3.1,0,12.2],[-12,-16.3,6.05,1.3,-16,7.65],
      [3,-17.7,12,1.4,3,8.9],[14.2,-12.85,1.35,5.25,5,7.2],
      [-17.4,-5.6,1.25,5.8,-9,6.75],[-17.9,5.8,4.4,5.05,-113,2.85],
      [-21.7,7.35,4.3,2,-113,8.35],[-22.8,7.85,2.2,1.35,-113,8.6],
      [-21.6,11.4,1.95,2.2,-113,9.45],[-24.5,4.5,1.8,2.15,-113,8.85]
    ],
    bridge:[-33.8,12.5,.06,-22.24,7.6,.06,2.25]
  }

}
