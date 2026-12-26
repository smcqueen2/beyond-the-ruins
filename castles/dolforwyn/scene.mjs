// Draft along the ridge, then turn the entire plan 45 degrees into east/north.
// The origin is approximately pixel (870,750) of the English Cadw sheet.
const xy = (x,y) => [(x-y)*Math.SQRT1_2,(x+y)*Math.SQRT1_2];
const line = ([x,y,u,v,...more]) => [...xy(x,y),...xy(u,v),...more];
const building = ([x,y,w,d,h,a=0,...more]) => [...xy(x,y),w,d,h,a+45,...more];
const eye = ([x,y,z]) => [...xy(x,y),z];
const solids = [];
function block(x,y,w,d,z,top,mat='stone') {
  solids.push([[xy(x-w/2,y-d/2),xy(x+w/2,y-d/2),xy(x+w/2,y+d/2),xy(x-w/2,y+d/2)],z,top,mat]);
}
// Timber stair on the gate side of the keep. The first-floor door, landing
// and rake are reconstructed. Keep the passage round its north end open.
for(let i=0;i<19;i++) {
  const y=-4.4+i*.31, z=.22*(i+1);
  block(-26.64,y,1.52,.325,z-.145,z,'wood');
  for(const x of [-27.26,-26.02]){
    block(x,y,.17,.32,Math.max(-.09,z-.44),z-.1,'wood');
    if(i%3===0)block(x,y,.14,.14,-.14,z+.76,'wood');
  }
}
block(-26.36,2.05,2,1.48,3.98,4.18,'wood');
for(const y of [1.45,2.64])block(-27.18,y,.19,.19,-.14,4.17,'wood');
block(-25.49,2.05,.12,1.26,4.18,6.31,'wood');
block(-25.58,2.05,.29,1.75,6.31,6.53);
for(const y of [1.32,2.78])block(-25.58,y,.29,.2,4.18,6.31);

// The drum stair follows the north flank and turns towards its upper door.
for(let i=0;i<20;i++){
  const x=19.95+i*.294, z=.195*(i+1);
  block(x,3.68,.295,1.49,-.09,z);
  block(x,4.35,.295,.19,z,z+.49);
}
block(26.48,3.53,1.65,1.81,-.09,3.9);
block(26.48,4.35,1.65,.19,3.9,4.39);
block(26.48,2.73,1.27,.44,3.9,5.92,'wood');
block(26.48,2.77,1.6,.54,5.92,6.15);
block(22.93,-2.3,.26,1.29,0,2.08,'wood');
block(22.82,-2.3,.37,1.64,2.08,2.29);

// Sockets for the short timber crossing. The larger later masonry bridge
// and the well beside the horseshoe tower belong to a different reading.
for(const x of [3.37,10.06])block(x,-4.28,.72,3.39,-3.8,.015);
block(3.62,9.96,1.43,.19,.02,2.16,'wood');
block(3.62,9.89,1.81,.33,2.16,2.36);
const gates=[[-33.9,-3.3,4.9,2.28,6.2,-98.6,0,2.65],[6.95,-14.26,3.65,1.84,5.65,0,0,1.8]].map(building);
export default {
  period:'Around 1276', stone:'#d8d6cb', terrain:'ridge', radius:[39,38],
  gates, watch:gates[0], solids,
  towers:[
    ['square',...building([-19.3,-2.65,12.3,19,10.15])],
    ['round',...building([28.4,-2.3,11,11,12.65])],
    ['D',...building([3.6,14.05,7.9,8.1,9.1,180])],
  ],
  roofs:[[-19.3,-2.65,15.45,8.65,10.15,3.5,90]].map(([x,y,w,d,z,h,a])=>[...xy(x,y),w,d,z,h,a+45]),
  // Clockwise-looking parapets face out. The keep itself closes part of
  // the south side. The eastern curtain meets the drum in two places.
  walls:[
    [-35.1,-11.1,-25.1,-11.99,5.85,1.65],[-13.68,-11.65,-12.6,-14.1,5.85,1.6],
    [-12.62,-14.1,5.2,-14.24,5.8,1.6],[8.7,-14.27,28.55,-14.6,5.8,1.6],
    [28.48,-14.61,28.45,-7.3,5.8,1.63],[28.8,2.78,32.75,14.02,5.8,1.63],
    [32.85,14.02,7.42,14.02,5.8,1.6],[0,14,-31.48,13.36,5.8,1.6],
    [-31.4,13.42,-33.55,-.94,5.9,1.68],[-34.25,-5.67,-35.12,-11.15,5.9,1.68],
  ].map(line),
  halls:[[18.55,9.56,15.9,6.92,6.85,0,0,'hall']].map(building),
  ditches:[
    [-44.8,-16,-40,17,10.9,4.95],[6.7,-7.35,6.7,5.7,6.8,3.65],
    [37.6,-16,41.6,16,8.5,3.95],
  ].map(line),
  paths:[
    [-10.36,1.5,1.1,1.5,3.16],
    [-55,-.1,-48.42,-1.1,2.65],[-48.42,-1.1,-36.98,-2.83,3.08,0,0,'bridge'],
    [-36.98,-2.83,-30.7,-3.79,2.47],[-30.7,-3.79,-29,8.9,2.31],
    [-29,8.9,-12.1,9.4,2.6],[-12.1,9.4,-10.36,1.5,2.52],
    [1.1,1.5,2.52,-4.28,2.04],[2.52,-4.28,3.42,-4.28,2],
    [3.42,-4.28,10.06,-4.28,2.66,0,0,'bridge'],[10.06,-4.28,16,-2.3,2.39],
    [16,-2.3,22.9,-2.3,2.02],[16,-2.3,18.55,6.08,1.87],
    [6.95,-21,6.95,-11,1.53],[6.95,-11,10.97,-8.98,1.6],[10.97,-8.98,10.81,-4.28,1.6],
    [1.1,1.5,3.62,9.96,1.65],
  ].map(line),
  details:[
    ['flag',...xy(28.4,-2.3),34,12.65],['cart',...xy(-6.6,-6.2),18],
    ['barrels',...xy(12,4.54),32],['barrels',...xy(-11,-8.9),0],
    ['fire',...xy(-5.5,7.74)],
  ],
  views:[
    ['ridge','Above Abermule',[-54,-76,62],[-3,0,4],
      'Llywelyn ap Gruffudd built here in the 1270s, high above the Severn valley. The rectangular keep and the round tower mark the two ends of the ridge.'],
    ['west','The way in',[-49,-.88,2.24],[-32,-3.4,3.1],
      'A bridge brought visitors to a narrow entrance beside the keep. The gate fittings and timber deck are conjectural.'],
    ['keep','Up to the chamber',[-31.4,-5.3,1.76],[-25.6,1.72,4.56],
      'The keep stood on its own before the curtain enclosed the hilltop. Wooden steps suggest how the household might have reached the upper room.'],
    ['cut','A ditch inside the walls',[.28,5.8,7.88],[6.7,-3.87,-.85],
      'A second rock cutting separates the two courtyards. The surviving masonry crossing includes later work. A shorter wooden bridge is shown for 1276.'],
    ['south','The smaller gate',[6.95,-20.6,1.64],[6.95,-14.3,2.41],
      'Beside the inner ditch a second doorway opened through the south wall. It was blocked early in the castle’s history. Here it still serves the eastern court.'],
    ['drum','Two ways into the drum',[11.4,-6.6,2.4],[26.2,.8,4.3],
      'Look for the steps round the north side of the circular tower. They gave access to an upper door, independent of the entrance below.'],
    ['range','The north range',[16.3,-7.5,1.72],[18.53,7.57,4.08],
      'The two-storey building against the northern wall may have held an upper hall. Its roof and windows are suggestions.'],
    ['water','Before the well',[-7.1,3.28,3.9],[3.65,12.83,3.87],
      'The rounded north tower overlooks the head of the ditch. The well beside it belongs to the rebuilding after Roger Mortimer took Dolforwyn in 1277.'],
    ['plan','From keep to tower',[0,-.1,98],[0,0,0],
      'North is up. Follow the turn around the keep and the diagonal crossing of the yard. The later bakehouse and storeroom would fill much of the open ground.'],
  ].map(([id,title,from,to,caption])=>[id,title,eye(from),eye(to),caption]),
};
