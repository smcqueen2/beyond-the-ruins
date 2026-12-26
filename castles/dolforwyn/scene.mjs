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

// Cadw's grey arc wraps tightly round the drum. Use radial treads and a
// separate outer cheek. The drawing constrains the sweep, not the rise.
const arcPoint=(a,r)=>xy(28.4+r*Math.cos(a),-2.3+r*Math.sin(a));
for(let i=0;i<20;i++){
  const a=(148-i*2.6)*Math.PI/180,b=a-2.6*Math.PI/180,z=.195*(i+1);
  const wedge=(r,s,lo,hi,mat)=>solids.push([
    [arcPoint(a,r),arcPoint(b,r),arcPoint(b,s),arcPoint(a,s)],lo,hi,mat
  ]);
  wedge(5.38,7.55,-.11,z,'stone');
  wedge(7.15,7.55,z,z+.61,'stone');
  wedge(7.10,7.59,z+.61,z+.71,'rock');
}
block(28.86,4.12,2.5,2.18,-.09,3.9);
block(28.86,5.01,2.5,.4,3.9,4.51);
block(28.86,5.01,2.5,.48,4.51,4.61,'rock');
block(28.53,3.17,1.16,.35,3.9,5.92,'wood');
block(28.53,3.24,1.62,.41,5.92,6.15);
for(const x of [27.86,29.2])block(x,3.19,.2,.44,3.9,5.92);
// Ground door and the two short lengths of wall west of the drum.
block(22.94,-3.32,.82,1.29,-.08,2.08,'wood');
block(22.93,-3.32,1.09,1.8,2.08,2.29);
for(const y of [-4.07,-2.57])block(22.96,y,1.02,.24,-.11,2.08);
block(21.49,1.15,.65,6.04,-.2,1.16);
block(21.84,-5.45,.65,4.25,-.2,1.16);

// The western stair to the horseshoe tower lies beneath the later hall.
for(let i=0;i<7;i++)block(-2.94+i*.33,11.92,.33,2.06,-.1,.19*(i+1));
block(-.43,11.92,.75,2.06,-.1,1.33);
block(-.38,11.92,.38,1.28,1.33,3.41,'wood');
block(-.43,11.92,.5,1.84,3.41,3.63);
for(const y of [11.17,12.67])block(-.43,y,.46,.24,1.33,3.41);
solids.push([[xy(-3.85,9.91),xy(-3.57,9.31),xy(.12,10.57),xy(-.19,11.14)],-.18,1.45,'stone']);

// Sockets for the short timber crossing. The larger later masonry bridge
// and the well beside the horseshoe tower belong to a different reading.
for(const x of [3.37,10.06])block(x,-4.28,.72,3.39,-3.8,.015);
// The range has two court portals. The second is shown with its door shut.
block(16.65,6.07,1.17,.26,-.07,2.08,'wood');
for(const x of [15.96,17.34])block(x,6.02,.22,.32,-.09,2.08);
block(16.65,6.01,1.69,.36,2.08,2.29);
// Circular pier shown in brown in the range. The hearth is interpretive.
const pier=radius=>Array.from({length:20},(_,i)=>{
  const a=i*Math.PI/10;
  return xy(21.83+radius*Math.cos(a),8.78+radius*Math.sin(a));
});
solids.push([pier(1.12),0,3.12,'stone'],[pier(1.19),3.12,3.25,'rock']);
block(20.1,9.56,12.54,6.07,3.25,3.42,'wood');
block(21.83,8.78,1.75,1.65,3.42,3.55,'rock');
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
    [28.48,-14.61,28.45,-7.3,5.8,1.63],[30.84,2.32,30.83,5.66,5.8,1.63],
    [30.83,5.66,32.75,14.02,5.8,1.63],
    [32.85,14.02,7.42,14.02,5.8,1.6],[0,14,-31.48,13.36,5.8,1.6],
    [-31.4,13.42,-33.55,-.94,5.9,1.68],[-34.25,-5.67,-35.12,-11.15,5.9,1.68],
  ].map(line),
  halls:[[20.1,9.56,13.4,6.92,6.85,0,0,'hall']].map(building),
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
    [3.42,-4.28,10.06,-4.28,2.66,0,0,'bridge'],[10.06,-4.28,16,-2.6,2.39],
    [16,-2.6,21.62,-2.6,1.34],[21.62,-2.6,22.55,-3.32,1.24],[16,-2.6,20.1,6.08,1.87],
    [6.95,-21,6.95,-11,1.53],[6.95,-11,10.97,-8.98,1.6],[10.97,-8.98,10.81,-4.28,1.6],
    [1.1,1.5,-4.94,9.08,1.65],[-4.94,9.08,-4.93,11.92,1.65],[-4.93,11.92,-3.1,11.92,1.65],
  ].map(line),
  details:[
    ['flag',...xy(28.4,-2.3),34,12.65],['cart',...xy(-6.6,-6.2),18],
    ['barrels',...xy(12,4.54),32],['barrels',...xy(-11,-8.9),0],
    ['fire',...xy(-8.3,5.81)],
  ],
  history:{
    ridge:'In 1273, word of the building work reached Edward the First. The king sent orders to stop. Llywelyn replied that he could build on his own land without asking permission. Look down the length of that hilltop and you can see what was at stake. Whoever held this narrow strip of high ground could watch movement through the upper Severn valley.',
    west:'Imagine bringing a laden horse across those boards. Even with the gate open you can see very little of the castle beyond. The broad face of the keep stands straight in your way. You have to turn left and work your way along its side before the courtyard opens out. Later builders squeezed a guardroom into the space beside this entrance.',
    keep:'The masons had a ready supply of building stone under their feet. Excavators found quarry pits here on the hilltop. The builders laid up two faces of local siltstone with a core between them. At the foot of the keep the walls spread wider still. Follow that broad base round to the stair and imagine carrying supper up to the prince’s chamber.',
    cut:'Stand halfway across and look down. A party that had forced its way past the keep would still have to cross this gap, in full view of the defenders at the far end. The rock cutting is real. Working out what first spanned it is harder, because the builders who came here after the siege left their own bridge masonry in the way.',
    south:'Come through this opening and the short crossing lies close at hand. It would have been a useful way to bring supplies up to the round tower without taking them all the way round the keep. Someone eventually sealed the entrance with masonry. We can place the doorway with more confidence than we can say whether a porter still stood here in 1276.',
    drum:'Watch how the stair hugs the curve of the wall. Someone climbing it could reach the upper chamber while the lower door stayed barred. On the other side of the little gap in front of you are two short stretches of masonry. They might once have supported a covered passage. We have left the timberwork off so you can trace the route for yourself.',
    range:'Count the doorways along the foot of the building. Two entrances suggest that separate rooms may have shared the ground floor. Upstairs, picture people gathering round a fire. A great stone pier below could have taken the weight of a hearth. The hall marked farther west on plans of the excavated castle belongs to another chapter, after the siege.',
    water:'Look to the steps at the left of the tower. Later builders put a hall across that approach and made a new way in. They also dug down into the rock near the head of the ditch for water. Imagine having to carry a bucket all the way uphill, then picture what happened when a besieging army closed the paths below.',
    plan:'Start by taking away everything between the two great towers in your mind. The builders made those first, then joined them together with stone walls. Roger Mortimer took the castle in 1277 after a siege lasting about a fortnight. His household and its successors changed the spaces between the towers again. Look along the lower edge of the yard and imagine the heat of the ovens that would stand there.',
  },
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
    ['drum','Two ways into the drum',[14.4,-.34,6.76],[25.51,.33,3.52],
      'Look for the steps round the north side of the circular tower. They gave access to an upper door, independent of the entrance below.'],
    ['range','The north range',[16.3,-7.5,1.72],[19.8,7.57,4.08],
      'The two-storey building against the northern wall may have held an upper hall. Its roof and windows are suggestions.'],
    ['water','Before the well',[-9.8,2.28,5.9],[2.65,11.83,3.47],
      'The rounded north tower overlooks the head of the ditch. The well beside it belongs to the rebuilding after Roger Mortimer took Dolforwyn in 1277.'],
    ['plan','From keep to tower',[0,-.1,98],[0,0,0],
      'The ridge runs from the keep at the south-west to the round tower at the north-east. Follow the turn around the keep and the diagonal crossing of the yard.'],
  ].map(([id,title,from,to,caption])=>[id,title,eye(from),eye(to),caption]),
};
