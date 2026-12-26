// East and north in metres. The two passages lie on slightly different axes.
const walls = [], solids = [], ditches = [];
const towers = [
  ['round',0,31.5,11,11,16.4], ['round',2.7,-34,11,11,16.4],
  ['square',-56,-68,7.5,7.5,15.6,6,-5.6],
  ['square',-63.6,7,5.5,5.5,10.5,6,-5.6],
];
for (const [x,y] of [[-28,1.7],[28,-.6]]) {
  for (const s of [-1,1]) towers.push(['round',x,y+6.95*s,10.8,10.8,16.4]);
}

function run(points,h,t,z=0) {
  for (let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,t,z]);
}
// A strip between two points, displaced to the outside of a CCW circuit.
function strip(a,b,u,v,inner,outer,base,top,mat='stone') {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  const pt=(t,d)=>[a[0]+dx*t+dy*d/len,a[1]+dy*t-dx*d/len];
  solids.push([[pt(u,inner),pt(u,outer),pt(v,outer),pt(v,inner)],base,top,mat]);
}
for (const [a,b,south] of [
  [[0,31.5],[-28,8.65]], [[-28,-5.25],[2.7,-34],true],
  [[2.7,-34],[28,-7.55],true], [[28,6.35],[0,31.5]],
]) {
  const pt=t=>a.map((q,i)=>q+(b[i]-q)*t);
  run([a,pt(.24)],10.7,3.3);
  run([pt(.24),pt(.76)],10.7,2.7);
  run([pt(.76),b],10.7,3.3);
  strip(a,b,.08,.92,1.3,1.9,-.6,.58);
  strip(a,b,.08,.92,1.3,1.72,.58,1.12);
  // Projecting boxes on the two southern faces, carried by stepped corbels.
  if (south) {
    for (const t of [.464,.488,.512,.536]) {
      for(let i=0;i<4;i++) strip(a,b,t-.005,t+.005,1.32,1.65+i*.32,9.13+i*.33,9.47+i*.33);
    }
    strip(a,b,.454,.546,1.32,2.83,10.44,10.78);
    strip(a,b,.454,.546,2.41,2.83,10.78,11.61);
    for (const t of [.454,.53]) strip(a,b,t,t+.016,1.31,2.83,10.78,12.28);
  }
}

// Outer court. The town and south-east roads break the landward circuit.
run([[-7,-58],[0,-62],[11.3,-51.2]],4.6,1.38);
run([[14.6,-47.8],[48,-13],[47.4,6.4],[10,46.7],[-8.5,48],[-44.9,23.1]],4.6,1.38);
run([[-50.8,19.2],[-54,16]],4.6,1.38);
for (const [x,y,a] of [[-9,48,145],[10,46.7,162],[26,29.5,223],[47,6.5,246],
  [48,-13,290],[32,-29,316],[0,-62,345],[-26,-62,12]]) {
  towers.push(['D',x,y,4,4.6,5.1,a, x===-26?-2:0]);
}
// The river wall descends in short sections to the two waterside entrances.
function descent(a,b,n) {
  const p=t=>a.map((v,i)=>v+(b[i]-v)*t/n);
  for(let j=0;j<n;j++) run([p(j),p(j+1)],4.6,1.45,-5.6*j/(n-1));
}
descent([-7,-58],[-45.9,-66],7);
descent([-54,16],[-63.6,7],5);
run([[-51,-67.1],[-56,-68]],6.8,1.65,-5.6);
// Cadw identifies a row of arrowloops in the river wall. Build the reveals
// from the two faces separately so there is a clear sightline to the water.
function riverWall(a,b,count) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const band=(u,v,...args)=>strip(a,b,u/length,v/length,...args);
  const point=(s,d)=>[a[0]+((b[0]-a[0])*s+(b[1]-a[1])*d)/length,
    a[1]+((b[1]-a[1])*s-(b[0]-a[0])*d)/length];
  band(0,length,-.825,.825,-12,-3.95);
  band(0,length,-.825,.825,-2.63,1.2);
  band(0,length,-.84,1,-5.65,-4.95,'rock');
  band(0,length,-.85,.96,.87,1.05,'rock');
  const pitch=length/count;
  for(let i=0;i<count;i++) {
    const mid=(i+.5)*pitch;
    for(const side of [-1,1]) {
      const p=(x,d)=>point(mid+x*side,d);
      solids.push([[p(.1,.825),p(.1,.58),p(.74,-.825),
        p(pitch/2,-.825),p(pitch/2,.825)],-3.95,-2.63]);
      band(mid+side*.1,mid+side*.29,.82,.902,-3.95,-2.63,'rock');
    }
    for(const z of [-4.11,-2.63]) band(mid-.39,mid+.39,.82,.96,z,z+.16,'rock');
  }
  band(0,length,.27,.825,1.2,1.86);
  const step=length/Math.round(length/2);
  for(let i=step/2;i<length;i+=step){
    band(i-.53,i+.53,.27,.825,1.86,2.74);
    band(i-.59,i+.59,.22,.88,2.74,2.89,'rock');
  }
}
riverWall([-61.4,-14.4],[-56.36,-64.5],11);
riverWall([-63.33,4.4],[-62,-9.5],3);

// Revetment along the outer lip. The last, deeper cut admits the Clwyd.
const lip=[[-64,15],[-56.6,30],[-15.6,61],[20,58],[59.4,15.6],[63,-15],
  [21.6,-59.5],[1.4,-76.4],[-14,-72],[-54,-84]];
for(let i=1;i<lip.length;i++){
  const a=lip[i-1],b=lip[i];
  strip(a,b,0,1,-1.2,0,-7.7,.16);
  strip(a,b,0,1,-1.32,.09,.16,.36,'rock');
}
ditches.push([-58,15,-53,25,13,5],[-53,25,-12,54,14,5],[-12,54,15,52,13,5],
  [15,52,53.5,11,15,5],[53.5,11,55.5,-14,15,5],[55.5,-14,16,-54,15,5],
  [16,-54,1,-69,14,5],[1,-69,-13,-65,14,5],[-13,-65,-34,-70,14,5],
  [-34,-70,-67,-78,15.8,8.7],[-64,7,-57,-66,30,5.65],
  [-19,-60,-44,-65.5,14,2.2]);
const gates=[
  [-28,1.7,5.1,9.1,13.7,-90,0,2.7],[28,-.6,5.1,9.1,13.7,90,0,2.7],
  [-48,21,7.6,5.8,7.1,-135,0,3.4],[13,-49.5,5.5,4.8,6,45,0,2.8],
  [-61.7,-12,5.2,3.5,6.8,-84,-5.6,2.35],[-48.5,-66.55,5.4,3.2,6.6,12,-5.6,2.2],
];
// Timber landing and battered end of the south-eastern causeway.
strip([-60.1,-68.4],[-51.9,-67.6],0,1,-4.15,4.15,-14,-5.69);
strip([-56,-68],[-61.4,-14.4],0,1,-.86,.86,-12,-5.7);
strip([-51,-67.1],[-56,-68],0,1,-.86,.86,-12,-5.7);
strip([-51,-69.2],[-45.6,-68.1],0,1,-1.2,2,-5.91,-5.58,'wood');
for (const x of [-50.6,-48.3,-46.1]) {
  const y=-71+(x+51)*.2;
  strip([x,y],[x,y+.32],0,1,-.16,.16,-10,-5.35,'wood');
}
strip([17,-53.5],[23,-59.5],0,1,-2.45,2.45,-8,-.04);
// Illustrative winding drum, crank and stave bucket at the court well.
const theta=42*Math.PI/180;
const well=(x,y)=>[1.6+x*Math.cos(theta)-y*Math.sin(theta),
  -6.9+x*Math.sin(theta)+y*Math.cos(theta)];
const timber=(u,v,d,z,top)=>strip(well(u,0),well(v,0),0,1,-d,d,z,top,'wood');
timber(-.46,.46,.144,1.825,2.095);
for(const s of [-1,1]) timber(.41*s,.46*s,.182,1.78,2.14);
timber(-1.3,-1.2,.054,1.56,2.01);
timber(-1.59,-1.23,.055,1.51,1.61);
for(let i=0;i<14;i++){
  const pt=k=>well(.206*Math.cos(k*Math.PI/7),.206*Math.sin(k*Math.PI/7));
  strip(pt(i),pt(i+1),0,.98,-.021,.02,.88,1.28,'wood');
  for(const z of [.95,1.19]) strip(pt(i),pt(i+1),0,1,-.015,.038,z,z+.042,'rock');
}
timber(-.21,.21,.023,1.27,1.31);
export default {
  period:'Around 1290', stone:'#e4dbd2', terrain:'valley', radius:[81,93],
  water:[-69,0,-84,-6.35,39],
  pool:[[[-62,-83],[-32,-76],[-30,-68],[-64,-73]],-6.35],
  walls,towers,solids,ditches,gates,
  halls:[
    [-10.6,15.3,18.4,7.2,6.7,39,0,'timber'],
    [11.7,13.9,16.4,7.5,6.1,-42,0,'timber'],
    [-12.5,-12.1,12.2,6.7,4.7,-223,0,'timber'],
    [11.6,-16.9,13,5.8,5.4,-134,0,'timber'],
    [-16.3,35,14,4.7,3.6,34,0,'timber'],
    [31,15,13.7,5.1,4.3,-133,0,'timber'],
    [-24,-35,18,6.8,4,-43,0,'timber'],
    [-36,-23,10.5,5,3.45,-43,0,'timber'],
  ],
  paths:[
    [-13,1.7,13,-.6,3.1],[-33,1.7,-13,1.7,2.48],[13,-.6,36,-.6,2.48],
    [-33,1.7,-48,21,3],[-48,21,-50.1,23.1,3.1],[-50.1,23.1,-59,32,3.9,0,0,'bridge'],
    [-59,32,-67,40,3.6],[36,-.6,39,-12,2.9],[39,-12,8,-44.5,3],
    [8,-44.5,14.8,-51.3,2.7],[14.8,-51.3,17,-53.5,3.1,0,0,'bridge'],
    [17,-53.5,27,-63.5,3.2],[-5,1,-8.4,12.6,2],[5,0,9.2,11,2],
    [-3,0,-10,-9.6,1.8],[5,0,9.5,-14.7,1.85],
    [-33,1.7,-43,-9,2.5],[-43,-9,-57,-12,2.6,0,-5.6,'steps'],
    [-57,-12,-66,-12.45,2.2,-5.6,-5.6],[-66,-12.45,-73,-13.2,2.3,-5.6,-5.6,'bridge'],
    [-43,-9,-43,-39,2.1],[-43,-39,-49.8,-59,2.2,0,-5.6,'steps'],
    [-49.8,-59,-48.1,-68.8,2,-5.6,-5.6],
  ],
  details:[
    ['well',1.6,-6.9,42],['cart',-9,6,57],['barrels',13,7],['barrels',-5,-10],
    ['barrels',-51,-62,6,-5.6],['boat',-49,-73.6,12,-6.35],
    ['boat',-74,-9,96,-6.35],['flag',-28,8.65,20,16.4],
  ],
  history:{
    clwyd:'Imagine arriving here from the Irish Sea with a heavy cargo. Several miles inland, the boat can draw right alongside the defences. That journey took an extraordinary amount of work to make possible. Edward conscripted hundreds of labourers to deepen and divert the winding river during his campaigns against the Welsh. The straight reach below us suggests what they achieved. The exact line of the medieval bank is harder to recover.',
    town:'Look through the first arch. Even with the way open, you can see very little of the court beyond. The castle and the new borough grew together from 1277, and this was the way in from the streets of the town. Much of the stone facing that held the sides of the ditch in place survives. We have had to imagine how carpenters built the bridge above it.',
    west:'Stand close to the arch and notice how far the curved walls reach out on either side. Anyone approaching the doors would pass close under the windows and arrow slits of both towers. Above this narrow way there was room for a considerable household. Each tower had four principal rooms. One gatehouse probably housed the castle constable, though we cannot point to his window with any certainty.',
    east:'The bright opening at the far end frames a second arch across the courtyard. Here in the shadows, the masonry still tells us how guards could close the passage. There are channels for a sliding grille and places where doors fitted. The guardroom on the south side changed later. Early in the fourteenth century, builders broke into its original arrangement of arrow slits to fit a fireplace. Our visit falls before that alteration.',
    well:'Picture winding up a full bucket from a depth greater than the height of the wall walk. Now think how often someone would have to make that effort just to keep the kitchens supplied. The well lies a little to one side of the route between the gates. Its position and depth are recorded. The handle, drum and bucket show one way the household might have raised water.',
    ranges:'Look between the two long roofs. The round tower beyond them still stands, while the timber buildings that filled this court have disappeared. We know that the royal household needed separate rooms for the king and queen, as well as kitchens and a chapel. Try imagining the journey from a hot kitchen to a crowded hall. Several arrangements would fit this space, and the doors you see are our suggestion.',
    crossing:'Follow the causeway across the ditch to the small entrance. A traveller arriving here still had to turn along the outer ward to reach the eastern pair of towers. This route helps date the scene. Anyone visiting just a generation later would have found the gate converted into a turret. The line of the crossing is clearer than the form of the arch or the length of the wooden span.',
    dock:'Notice how the wall steps down towards the boat. The little gate beside the tower gives an idea of the climb facing anyone unloading supplies. The tower itself had four storeys, and its original doorway was up on the third. Two windows there still preserve unusually fine dressed stone. The name may remember Gillot de Chalons, a mason who worked here. The shape of the landing remains uncertain.',
    river:'At boat level, look for the narrow cuts in the long wall facing you. From this side each opening offers a very small target. Inside, we have widened each one to give an archer space to aim along the river. The row of arrowloops is recorded, though their spacing here is approximate. Beyond them, the landing by the river gate suggests another way for people to reach the castle from a boat.',
    plan:'Pick out the four corners of the inner enclosure. Single towers mark north and south. The pairs mark the entrances. Now trace the lower wall around them and see how much space opens up beside the river. Accounts of life in the outer ward include stables, a granary, a forge and even a workshop for the queen’s goldsmith. Their buildings have left so little behind that we cannot confidently assign each trade a particular roof.',
  },
  views:[
    ['clwyd','Above the Clwyd',[-169,-116,113],[-4,-9,1],
      'Edward I had the Clwyd channelled so that supplies could reach Rhuddlan by boat. Follow the river wall to the square tower at the mouth of the dock.'],
    ['town','From the town',[-62,35,5.4],[-43,16,4.3],
      'The town road crosses a dry ditch lined with stone. Behind this first gate the road bends towards the paired towers of the west gatehouse.'],
    ['west','West gatehouse',[-42,3.6,1.83],[-28,1.7,4.44],
      'The two great round towers leave only a narrow passage between them. Its approach lies at an angle to the bridge from the town.'],
    ['east','Through the east gate',[34.6,-.6,1.7],[17,-.6,2],
      'Grooves in the surviving east gate mark the path of a portcullis. Look along the passage towards its partner across the ward.'],
    ['well','Water for the household',[-4,-3,1.72],[1.6,-6.9,1.7],
      'The well near the centre of the court is about fifteen metres deep. Its wooden shelter and winding gear are conjectural.'],
    ['ranges','The lost halls',[4,-9,3.7],[-3,15,4.2],
      'The king and queen each had a hall and chamber here. Little survives to show how the carpenters fitted their timber buildings against the walls.'],
    ['crossing','The second crossing',[39,-72,24],[11,-48,1],
      'A second crossing still leads into the outer ward here. Around 1300 the south-eastern entrance became a turret.'],
    ['dock','Gillot’s Tower',[-65,-97,11],[-49,-66,-1.2],
      'Only the short southern end of the moat served as a dock. The square tower guarded the landing. The water level and timber platform are estimates.'],
    ['river','Below the river wall',[-79,-27,-3.6],[-61,-19,-1.9],
      'The river wall has its own line of arrowloops. A second waterside entrance gives access to the slope above the Clwyd.'],
    ['plan','The two circuits',[0,-10.1,190],[0,-10,0],
      'North is up. Compare the narrow strips around the landward walls with the much wider slope between the inner castle and the Clwyd.'],
  ],
};
