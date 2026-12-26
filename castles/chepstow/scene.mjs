// Plan north is approximately riverward. Local metres, lower court at zero.
// The ridge kinks twice, with most of the climb west of the middle gate.
const walls = [], solids = [], towers = [], roofs = [];
function curtain(line,h,w,z=0) {
  for (let i=1;i<line.length;i++) walls.push([...line[i-1],...line[i],h,w,z]);
}
function rectangle(x,y,w,d,z,top,material='stone',a=0) {
  const c=Math.cos(a*Math.PI/180), s=Math.sin(a*Math.PI/180);
  solids.push([[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>
    [x+(u*c-v*s)/2,y+(u*s+v*c)/2]),z,top,material]);
}

// Marshal's gate. Two barriers in the deepened passage, unequal drums,
// and two short arms for the little forecourt.
const gates = [
  [110,19,5.4,5,11,90,0,3.15],[105.6,19,5.4,3.8,10.8,90,0,3.15],
  [49.5,6.6,5.2,2.8,7.9,90,1.6,3.05],
  [-81.5,20.6,5,2.7,7.1,-90,8,2.8],
  [-114.5,27.7,8,6.4,11.6,-90,8,3.05],
];
towers.push(['round',111,12.95,8.55,8.55,12.2],['round',110.5,24.8,7.95,7.95,11.8],
  ['square',105.8,13.3,5.1,7.4,10.7],['square',105.2,24.5,5.3,7,10.2]);
curtain([[113,14.8],[120.7,14.8],[120.7,16.9]],4.15,1.27);
curtain([[120.7,21.1],[120.7,23.2],[113,23.2]],4.15,1.27);
curtain([[111,-10],[109.4,5],[110,12]],8.5,2.5);
curtain([[51,-33.6],[70,-32.1],[87,-27.8],[99,-23.7],[108,-18]],7.4,2.25);

// Marten's Tower and the chapel projecting over the east curtain.
towers.push(['D',109,-17,13.5,16.4,15.6,54],
  ['square',98.65,-17.1,4.15,4.2,16.7,54],['square',106.05,-6.9,4,4.2,17.2,54]);
rectangle(110.2,-7.8,4.7,4,0,9.5);
rectangle(102.36,-12.19,1.75,.3,0,2.45,'wood',54);
for (const h of [.45,1.9]) rectangle(102.25,-12.1,1.78,.19,h,h+.1,'rock',54);

// Bigod's riverside ranges meet at the cross passage. The west end of
// the hall and its turret stand on a ledge above the kitchen court.
towers.push(['square',55,13.5,5.5,5.8,9.1,39,2.5],['square',68.5,8.3,5,5,10,39,2.5]);
const halls = [
  [63.1,11.35,17,8.7,7.9,39,2.5,'hall'],
  [75,19.45,10.6,8.2,10.2,-50,0,'house'],
  [90,23.4,11,9.4,8.5,11,0,'service'],
  [98.8,25,6.8,9.55,9.65,11,0,'house'],
  [110.2,-7.8,4.7,4,4.5,0,9.5,'chapel'],
];
curtain([[49.5,9],[49.5,15.2],[55,14]],6.4,1.55,1.6);
curtain([[56,12],[70.7,23.9],[79,27.1],[93,29.1],[105,30.4],[109.7,26]],5.6,1.42);
rectangle(81.8,21.1,3.9,10.6,4,7.45,'stone',38);
roofs.push([81.8,21.1,10.6,3.9,7.45,2.1,-52]);
// Bearing piers leave the central opening free.
for (const side of [-1,1]) rectangle(81.8+side*1.3,21.1+side,0.64,10.6,0,4,'stone',38);

// Three projecting towers defend the open middle ward.
towers.push(['D',52,.15,9.4,9.9,12,90,1.6],['round',51.4,-34.2,10.1,10.1,11.7,0,1.6],
  ['D',19.3,-26.6,9.1,8.2,10.6,-19,3.5]);
curtain([[49.5,2],[49.5,-11],[50.2,-33.3]],6.15,1.94,1.6);
curtain([[19,-25.1],[50.6,-34.1]],7.15,2.15,1.6);
curtain([[-6,-9.5],[9,-18.9],[19,-25.1]],7.4,2.24,3.5);
curtain([[14,8.8],[34,11.9],[43,15.2],[49.5,15.2]],5.7,1.5,1.6);
curtain([[-1,8.6],[7,7.1],[14,8.8]],5.7,1.5,5.5);

// Local frame of the hall keep. Its long southern face is divided into
// five blind bays. The north passage has an uninterrupted walk above.
const tilt=-16, c=Math.cos(tilt*Math.PI/180), s=Math.sin(tilt*Math.PI/180);
const at=(u,v)=>[-21+c*u-s*v,2.2+s*u+c*v];
const keep=(u,v,w,d,z,h,m)=>rectangle(...at(u,v),w,d,z,h,m,tilt);
towers.push(['square',-21,2.2,36,14,21.4,tilt,5.5]);
roofs.push([-21,2.2,33.6,11.5,26.9,4.6,tilt]);
keep(0,-7.09,35.9,.23,0,26.49);
for (let b=0;b<=5;b++) {
  const u=-17.42+6.968*b;
  keep(u,-7.36,1.08,.64,0,26.7);
  keep(u,-7.45,1.42,.92,0,7.6);
  keep(u,-7.4,1.23,.8,7.6,8.1);
}
for (const u of [-17.1,17.1]) for (const v of [-6.13,6.13])
  towers.push(['square',...at(u,v),2.23,2.23,3.05,tilt,26.45]);
// Square lintel, tympanum and two receding round orders (listing 2475).
// Horizontal courses approximate curved profiles in the prism renderer.
const chord=(r,h)=>Math.sqrt(Math.max(0,r*r-h*h));
keep(18.06,0,.18,2.02,8.4,10.8,'wood');
for (const side of [-1,1]) {
  for (const h of [8.82,10.37]) keep(18.165,side*.62,.055,.81,h,h+.083,'rock');
  for (const [v,depth] of [[1.13,.42],[1.39,.69]]) {
    keep(18+depth/2,side*v,depth,.26,8.4,10.8);
    keep(18+depth/2,side*v,depth+.11,.32,8.4,8.61);
    keep(18+depth/2,side*v,depth+.09,.33,10.68,10.87);
  }
}
keep(18.18,0,.4,2.05,10.8,11.04);
for (let i=0;i<26;i++) {
  const z=10.8+.06*i, h=.06*(i+.5);
  if (h<1) keep(18.1,0,.28,2*chord(1,h),z,z+.06,'lime');
  for (const [inner,outer,depth] of [[1,1.26,.42],[1.26,1.56,.69]]) {
    const a=chord(inner,h), b=chord(outer,h);
    if (b>0) for (const side of [-1,1]) keep(18+depth/2,side*(a+b)/2,depth,b-a,z,z+.06);
  }
}
keep(19.1,.3,2.2,3.65,5.5,8.4);
for (let i=0;i<16;i++) keep(20.36+i*.32,.3,.32,3.2,5.35,8.22-.18*i);
curtain([at(18,11.25),at(-18,11.25)],5.6,1.35,8);
keep(0,8.92,36,4.1,13,13.57);
// Recesses in the river wall, with a timber soffit below the walk.
// The bay count, spans and carpentry are illustrative.
keep(0,8.85,36,3.76,12.89,13,'wood');
for (let i=0;i<=12;i++) {
  const u=-17.72+i*35.44/12;
  keep(u,8.85,.25,3.76,12.62,12.89,'wood');
  keep(u,10.35,.55,.73,8,12.63);
  keep(u,10.31,.72,.83,10.78,10.97);
  if (i===12) continue;
  const mid=u+35.44/24;
  keep(mid,10.36,2.43,.65,12.1,12.9);
  for (let j=0;j<10;j++) {
    const r=chord(1.2,(j+.5)*.12);
    for (const side of [-1,1]) keep(mid+side*(r+1.21)/2,10.36,1.21-r,.65,10.9+.12*j,11.02+.12*j);
  }
}

// Upper court, Marshal's lodging, the defended crossing and farm gate.
curtain([[-77,6.7],[-56,4.1],at(-18,-7)],7.3,2.23,8);
curtain([at(-18,11.25),[-48,19.3],[-58,23],[-69,21.4],[-71,25.5],[-78,27.8],[-81.5,23]],5.25,1.4,8);
curtain([[-81.5,18.2],[-81.5,11.8]],7.1,1.95,8);
towers.push(['square',-78,10.3,8.6,12.3,10.3,-5,8],['D',-106,5.1,9.3,9.6,10.35,-30,8]);
// Courtyard face of the south-west tower, reconstructed as a timber screen.
rectangle(-103.54,9.36,9.22,.23,8,18.32,'wood',-30);
for (const h of [8.3,11.6,15,18]) rectangle(-103.47,9.48,9.31,.24,h,h+.21,'wood',-30);
curtain([[-106,5.7],[-80.6,6.6]],6.5,2.45,8);
curtain([[-113,24],[-113.3,16.6],[-112.5,12],[-110.4,8.7],[-106,5.7]],6.5,2.45,8);
curtain([[-104,31.4],[-106,33.5],[-112.8,33.1],[-113,31.3]],6.5,2.05,8);
rectangle(-89.8,20.6,2.8,4.2,-7,7.84);
rectangle(-93.1,6.18,22,2.33,-7,1,'rock',2);
rectangle(-124,27.7,2,3.6,-5,7.84);

const courts = [
  [[[53,10],[59,4],[62,4],[67,4.5],[71,7],[73,12],[69,20],[54,16]],2.5],
  [[[50.1,-33.1],[50.1,14.8],[34,11.9],[14,8.8],[14,-22]],1.6],
  [[[14,-22],[14,8.8],[7,7.1],[-1,8.6],[-6,-9.5]],5.5],
  [[at(18,7),at(18,11.3),at(-18,11.3),at(-18,7)],8],
  [[at(-18,-7),at(-18,11.25),[-48,19.3],[-58,23],[-69,21.4],[-71,25.5],[-78,27.8],[-82,23],[-82,6.9]],8],
  [[[-113,33],[-104,31.4],[-96,26],[-96,6],[-106,5.6],[-112,10],[-113,16]],8],
];
export default {
  period:'Around 1300', terrain:'ridge', stone:'#e5dfd2', radius:[151,56],
  water:[0,43,180,-17,93],walls,solids,towers,roofs,gates,halls,courts,
  ditches:[[-89.6,1,-89.6,34,12,6.9],[-124,11,-124,41,10.2,5.5]],
  paths:[
    [68,-6,89,1.8,3.8],[89,1.8,100,19,3.3],[100,19,131,19,3.08],
    [89,1.8,102.2,-12.1,2.2],[84,0,85.2,16.8,2.35],
    [68,-6,57,-1,3.2],[57,-1,52.7,6.6,3,0,1.6,'steps'],[52.7,6.6,46,6.6,2.95,1.6,1.6],
    [62,-3.27,65.8,5.1,2.2,0,2.5,'steps'],
    [46,6.6,35,-3,3,1.6,1.6],[35,-3,24,-6,3,1.6,1.6],
    [24,-6,14,-5,3,1.6,5.5,'steps'],[14,-5,4,-4.6,2.9,5.5,5.5],
    [12,-4.8,...at(18,8.9),2.5,5.5,8,'steps'],
    [...at(18,8.9),...at(-18,8.9),2.5,8,8],
    [...at(-18,8.9),-66,16.5,2.7,8,8],[-66,16.5,-77,20.6,2.7,8,8],
    [-77,20.6,-83,20.6,2.7,8,8],[-83,20.6,-96,20.6,3.2,8,8,'bridge'],
    [-96,20.6,-109,27.7,3,8,8],[-109,27.7,-117.7,27.7,3,8,8],
    [-117.7,27.7,-118.2,27.7,3.05,8,8,'wallwalk'],
    [-118.2,27.7,-131,27.7,3,8,8,'bridge',4.8],[-131,27.7,-138,27.7,3,8,7.5],
  ],
  details:[['well',99,-13.7,54],['barrels',89,15],['barrels',93,14],['cart',76,-15,21],
    ['flag',109,-17,42,15.6],['flag',-78,10.3,0,18.3]],
  history:{
    ridge:'Imagine approaching by boat. High on the limestone above you, one stretch of wall after another would come into view. From that ridge the lord of Chepstow could watch traffic on the water and travellers crossing the bridge into south Wales. The bridge and the town below lie outside our reconstruction. The stronghold began in 1067, just a year after the Norman Conquest of England.',
    east:'Stand facing the entrance and picture a guard in the tower on your right. The tower on your left served as a prison. Between them hung doors with two very different faces. An attacker met sheets of iron, while anyone inside saw a lattice of carefully jointed timber. Visitors today walk between copies. The medieval doors are kept under cover inside the castle.',
    'new-tower':'The flat wall towards us hides the shape of this tower. Follow it round either corner and the stone curves out towards the town. Three floors rise above the yard, with another room tucked into the roof and a dark basement below. High over the adjoining wall, Roger Bigod even had space for a private chapel. Imagine climbing from the well to that quiet room.',
    household:'Follow a dish on its way to dinner. From the kitchen it might cross the passage, then climb towards the serving end of the hall. Three doorways opened there. A timber screen probably sheltered the diners from the bustle. At the far end, on a raised platform, the guests at the high table could look back down the whole length of the room.',
    approach:'Notice how the ground rises partway across the yard. That change of slope may mark an old line of defence. Further on, each step brings the doorway of the Great Tower a little higher into view. Keeping this space open would have made quite an impression on a visitor. Whether anyone planned that effect is harder to tell. Centuries later, timber lodgings crowded the walls.',
    portal:'Look at the straight line over the door and the two curves above it. On the surviving doorway the stone between them carries a pattern cut into its face. We have left that detail plain. Domesday Book tells us that William fitz Osbern built a castle here. This particular building might belong to a later chapter, after the Crown took possession in 1075.',
    gallery:'Walk towards the patch of daylight ahead. The wall on your left belongs to the Great Tower. On your right, the river lies beyond a series of recesses. The roof lets you pass from one yard to the next without going through the great rooms beside you. Imagine the sound of another pair of feet keeping pace with yours, overhead on the wall walk.',
    marshal:'Behind these walls a visitor would have found a surprisingly bright room. Five windows lit the upper chamber, with deep openings cut into the thickness of the stone. Traces of painted plaster survive. One suggestion is that Isabel de Clare, William Marshal’s wife, lodged here. Chepstow had belonged to her family for generations. We can say more about the decoration than about who slept here.',
    barbican:'Find the bridge nearest Marshal’s Tower. For a long time the castle ended at this ditch. In the decades after Marshal died, builders took the defences across it and wrapped a new wall around the end of the ridge. Look for the wooden back of the corner tower. Further out, the last gate had another ditch to cross. Exactly how its bridge worked is uncertain.',
    river:'Think of the household arriving at one of the earl’s many homes. Fine cloth, painted furniture and silver might all travel with the family. High in this riverside range was a chamber with a name of its own, the gloriette. Above the rooms where servants worked, the earl could receive a visitor, sit in private or retire for the night.',
    plan:'Start in the middle this time. The Great Tower measures about thirty six metres by fourteen. Its long sides fit the narrow ridge, leaving just enough space for the gallery beside it. Look towards the town and you can pick out two very different courtyards. William Marshal strengthened this end of the castle. About a century later, Roger Bigod filled much of the lower yard with rooms for his household.',
  },
  views:[
    ['ridge','Above the Wye',[166,-208,143],[7,2,5],
      'The gates nearest the town stand at the low end of the ridge. Follow the walls uphill past the long roof of the Great Tower to the far western barbican.'],
    ['east','Marshal’s gate',[138,16,5],[110,19,5.5],
      'The two drums differ slightly in size. Tree rings date the wood of the surviving gate doors to the 1190s at the latest.'],
    ['new-tower','Marten’s Tower',[81,2,2],[108,-16,8],
      'Look for the well beside the entrance. Roger Bigod’s accounts call this the New Tower. By 1293 its rooms were in use.'],
    ['household','Bigod’s household',[83,-9,6],[78,18,5],
      'The hall stands uphill to the left. Servants could use a passage between the ranges to reach the kitchen and stores on the lower ground.'],
    ['approach','The open middle bailey',[39,-7,3.4],[-2,-2,14],
      'The gap between the walls frames the Great Tower. Little evidence survives for medieval buildings in this courtyard.'],
    ['portal','The east stair',[10,-7,7.24],[-4,-2.5,10.3],
      'Steps lead up to the early doorway. Its surround and stair are simplified here. The exact date of the first stone tower is still debated.'],
    ['gallery','Along the gallery',[...at(15,8.38),9.7],[...at(4,9.42),10.92],
      'This covered way beside the Great Tower linked two courtyards. Its river wall also carried a walk for defenders.'],
    ['marshal','Marshal’s lodging',[-49,12,9.7],[-78,13,13],
      'A fine chamber occupied the upper floor of the rectangular tower. The adjacent gateway led out across a ditch cut through the rock.'],
    ['barbican','The western crossing',[-112,55,37],[-104,17,9],
      'A timber bridge crossed the earlier defensive line. Beyond it, the upper barbican protected the route to the castle gardens and farm. We show a lifting span at the outer gate.'],
    ['river','From the river',[64,82,11],[71,18,4],
      'Bigod set his new apartments high over the Wye. The river was a route for people and supplies. Its course and level here are approximate.'],
    ['plan','Three baileys',[-2,-.1,240],[-2,0,0],
      'The river side is at the top. Trace the route from the twin towers on the right through three baileys to the angled walls of the upper barbican.'],
  ],
};
