import assert from 'node:assert/strict'
import west from './entrances-west.mjs'

const listing=id=>'https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id='+id+'&lang=en'
const schedule=id=>'https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id='+id+'&lang=en'

// Heights refer to the study's ground datum. These are silhouette estimates
// from the records and site photographs, not surveyed wall heights.
// Rectangles run [east,north,half-width,half-depth,bearing,crest]. Later
// rectangles refine earlier ones, e.g. a breach within a standing curtain.
const entrances={
  ...west,
  kenfig:{
    eye:[1,59,2.25],look:[10,79.2,2.65],year:1290,source:schedule(2235),
    text:'The dunes at Kenfig have swallowed almost an entire medieval town. Look beyond the line of the lost gateway for the broken walls of the keep. Its north wall still stands higher than the side facing you.',
    rim:-.65,areas:[[21,105,7.5,8,0,3],[21,98,8,2,0,1.55],[21,111.5,7.5,1.4,0,3.65],
      [16,93.2,4.2,3.9,0,.51],[26,102,3.4,1.7,0,2.35]]
  },
  llanblethian:{
    eye:[64.5,-1.3,2.1],look:[40.5,0,5.7],year:1314,source:listing(13146),zoom:.78,
    text:'Above the River Thaw near Cowbridge, two great towers still guard the entrance to St Quintin’s Castle. A tall stretch of wall runs north from the gatehouse. Inside, a grassy mound carries the remains of what may be an earlier keep.',
    rim:.87,areas:[[33.6,14,1.7,7,0,8.25],[33.3,-12,1.6,4,0,2.1],[37,0,5.9,8.5,0,8.36],
      [41.3,-5.4,2.35,3.45,0,6.33],[39,5.1,4.7,3.25,0,9.19],[36,1,2.6,3,0,6.69],[13,-1,10,12,0,1.84]],
    bridge:[42.6,0,0,53.35,0,0,2.15]
  },
  montgomery:{
    eye:[3.55,-54,2.33],look:[3.55,-30.2,3.1],year:1290,
    source:'https://cadw.gov.wales/visit/places-to-visit/montgomery-castle',
    text:'The rock drops away on either side of this ridge above Montgomery. After the Civil War the castle was pulled down, leaving low walls and broken towers. The deep cuts across the ridge still mark where visitors had to cross two drawbridges.',
    rim:.78,areas:[[-2,-31,4.1,4.5,0,1.67],[8.8,-31,3.7,4.5,0,2.18],[7,-33.5,1.8,1.4,0,1.2],
      [-5,52,15,29,0,2.7],[0,27.7,10.3,6,0,4.15],[-5.4,28.1,3.8,4.2,0,6.6],[5.4,28,4.5,3.6,0,5.3],[-15,46,5,6,0,6.91]],
    bridge:[[3.55,-49.5,0,3.55,-33.65,0,1.85],[0,9,0,0,23.25,0,1.85]]
  },
  pennard:{
    eye:[34.6,-1.2,1.9],look:[17.6,0,4.15],year:1320,source:listing(11539),
    text:'Above Three Cliffs Bay, windblown sand has changed the landscape around Pennard Castle. The arch still spans the entrance, though one tower has lost much of its stonework. Nearby, the outline of the old village church lies in the grass.',
    rim:.4,areas:[[1,11,13,2.2,5,5.53],[-8,10,1.5,2,0,1.25],[-12,9,2.4,2.3,0,4.44],
      [14,8.5,2,5,24,6.8],[16.4,0,2.43,2.25,0,7.45],[17.4,3.7,3.6,2.85,0,8.21],
      [17,-3.75,3.48,2.2,0,5.32],[16.2,-4.8,2,1.13,0,1.79],[19.2,-3.75,1.1,1.25,0,6.44],[14.9,5.1,1.8,1.33,0,6.13]]
  },
  raglan:{
    eye:[48.1,-27.5,2.08],look:[28.9,-2.27,7.4],year:1469,
    source:'https://cadw.gov.wales/visit/places-to-visit/raglan-castle',
    text:'The gatehouse still makes a grand entrance to Raglan. Look up at the stonework jutting out above its many-sided towers. Beyond the roofless rooms and courtyards, a moat separates the broken Great Tower from the rest of the castle.',
    rim:6.77,areas:[[14.4,-35.4,9.8,10.6,0,18.62],[8.4,-33.2,4.4,5,0,4.32],
      [26.3,.7,9.13,8.94,41,15.92],[26,.8,2.15,6.33,41,9.62],[37,10.6,6.2,6.2,0,13.94],
      [21,-7.6,2.44,2.5,0,10.74],[-15.4,-28.7,4,4.45,-22,7.8],[-2.8,5.2,10.33,5,121,9.76]],
    bridge:[30.42,-4.03,0,37.15,-11.76,0,3.05]
  },
  rhuddlan:{
    eye:[-55.7,5.25,2.18],look:[-28,1.7,7.65],year:1290,source:listing(14977),zoom:.72,
    text:'Rhuddlan’s west gate towers still rise almost to their full height above the River Clwyd. The outer walls survive only in fragments. Below them, the river follows a channel dug to bring ships and supplies to this inland castle.',
    rim:1.13,areas:[[0,0,24.5,25.3,45,10.36],[0,31,6.1,6.5,0,11.73],[2.7,-34,6,6,0,15.24],
      [28,-1,6,13.45,0,9.8],[-28,1.6,6,12.96,0,11.5],[-28,8.65,5.6,5.55,0,15.51],
      [-28,-5.25,5.55,5.55,0,14.88],[-30,-7.2,3.8,2,18,12.14],[-56,-68,4.4,4.4,6,8.3]],
    bridge:[-50.1,23.1,0,-59,32,0,2.25]
  },
  skenfrith:{
    eye:[-34.72,36.95,2.05],look:[-17.82,22.86,3.45],year:1250,source:listing(2083),
    text:'A wide gap in the wall now leads into Skenfrith Castle. Through it you can see the round keep on its grassy mound. The River Monnow runs beside the village and once fed a moat around the other three sides.',
    rim:4.56,areas:[[-17.8,22.9,4.8,2.6,50,-.47],[-22,18,1.7,2,50,2.63],[-38,-1.4,5,6,0,1.23],
      [1,45,4.2,4.2,0,5.82],[42,-18.5,4,4,0,5.63],[9,-37,4,4,0,6.1],[6.62,-10.6,6.1,6.1,0,11.93],
      [8.5,-6,2.82,1.6,0,10.51],[-6,1,15.4,19,32,.48]]
  },
  swansea:{
    eye:[-39,6.1,2.1],look:[-17.45,2.1,4.52],year:1350,source:schedule(3759),
    text:'Swansea Castle stands in the heart of the city, beside Castle Square. The west gate has vanished. Beyond its old position, two roofless blocks and a short stretch of wall survive. A row of stone arches crowns the south block.',
    rim:-.58,areas:[[4.7,-13.16,20.6,6.8,0,12.22],[-14,-16.6,3.65,3.2,0,14.03],
      [15.2,-17.5,1.56,1.64,0,12.62],[21.12,14.8,6.81,6.52,-9,9.05],
      [24,1.1,2.42,8.92,0,3.26],[14.4,-4.6,2.55,2.62,0,5.12]]
  },
  tenby:{
    eye:[-75.5,-22,1.18],look:[-61.72,-23.95,3.12],year:1300,source:schedule(2037),
    text:'The path up from Tenby harbour still bends through the old castle gateway. Only parts of the defences survive on Castle Hill, the headland between the town’s beaches. A round watchtower with a square stair turret stands on the summit.',
    rim:.35,areas:[[-58.3,-24.9,4.26,6.23,0,4.45],[-58,-18.8,3.4,2.86,0,5.74],
      [-63,-8.6,1.53,11.35,10,4.53],[-65,9,1.28,11,0,2.85],[-59,-30.2,2.7,1.2,0,3.84],
      [10,4.7,5.3,4.1,0,9.66],[-43,-31,12,2.5,0,2.64]]
  },
  'white-castle':{
    eye:[1.2,32,2.21],look:[0,4,6.2],year:1290,source:listing(2079),
    text:'From the grassy outer court at White Castle, a footbridge crosses the water to the twin towers of the main gate. The moat still wraps around the inner walls. Inside, little remains of the buildings where the household ate and slept.',
    rim:2.73,areas:[[-1,-21.4,22.7,26.45,0,8.89],[-2,-20,15.5,18,0,.56],
      [0,3.5,10,4.65,0,7.8],[-5.85,3.5,4.23,4.23,0,12.57],[5.85,4.1,4.25,4.36,0,11.75],
      [-8.15,5.8,2,1.15,0,9.94],[-20,-19,4.5,4.5,0,10.97],[18.45,-20.85,4.45,4.42,0,10.81],
      [37.35,22,5.65,6.2,40,4.43],[-13.35,69,4.5,4.5,36,5.2]],
    bridge:[0,25.98,0,0,7.12,0,1.94]
  }
}

export function entranceFor(id){
  const e=entrances[id]
  assert.ok(e,id+' needs a present-day entrance')
  const row=(values,n)=>Array.isArray(values)&&values.length===n&&values.every(Number.isFinite)
  assert.ok(row(e.eye,3)&&row(e.look,3)&&Number.isFinite(e.rim),id+' entrance frame')
  if(e.zoom!=null)assert.ok(e.zoom>=.5&&e.zoom<=1,id+' entrance lens')
  assert.ok(e.areas.length&&e.areas.every(a=>row(a,6)&&a[2]>0&&a[3]>0),id+' skyline')
  assert.ok(e.text.length>90&&e.text.length<400&&new URL(e.source).protocol==='https:',id+' introduction')
  assert.ok(Number.isInteger(e.year)&&e.year>=1000&&e.year<1700,id+' restoration year')
  const bridges=e.bridge?(Array.isArray(e.bridge[0])?e.bridge:[e.bridge]):[]
  assert.ok(bridges.every(a=>row(a,7)&&a[6]>0),id+' footbridge')
  return {...e,bridge:bridges}
}
