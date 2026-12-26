// Local metres parallel to the Cadw sheet, north 20° left of the vertical.
// Use the plan bar (30 m) and its wall lines rather than round listing figures.
const deg = Math.PI/180;
const polar = (r,a) => [33+r*Math.cos(a*deg), -36+r*Math.sin(a*deg)];
const solids = [];
// Short annular segments keep the central void open, even at the springing.
function ring(inner,outer,z,top,a=0,b=360,material='stone') {
  const sections = Math.ceil((b-a)/90);
  for (let i=0; i<sections; i++) {
    const span=(b-a)/sections, count=Math.ceil(span/6);
    const curve=r=>Array.from({length:count+1},(_,j)=>polar(r,a+span*(i+j/count)));
    solids.push([[...curve(outer), ...curve(inner).reverse()],z,top,material]);
  }
}
function strip(r,s,angle,width,z,top,material='stone'){
  const p=(radius,d)=>{
    const [x,y]=polar(radius,angle);
    return [x-d*Math.sin(angle*deg),y+d*Math.cos(angle*deg)];
  };
  solids.push([[p(r,-width/2),p(s,-width/2),p(s,width/2),p(r,width/2)],z,top,material]);
}
// Lower the central chamber within the ring. Three transverse passages
// face the loops on the plan. The fourth descends from the entrance.
const spokes=[45,112.5,180,290];
const circle=(x,y,r,n=36)=>Array.from({length:n},(_,i)=>
  [x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]);
solids.push([circle(33,-36,3.73),-3,-.56,'gravel']);
ring(3.7,11.45,-3,-.56);
ring(5.57,11.45,-.56,.04);
for(const a of spokes) {
  for(let i=0;i<3;i++)ring(3.7+i*.48,4.18+i*.48,-.56,-.41+i*.15,a-10,a+10);
  ring(5.14,5.57,-.56,.04,a-10,a+10);
}
// The donjon is a section, with its lost upper storeys deliberately omitted.
// Each loophole narrows from a deep embrasure to a slim external slit.
ring(7.92,11.22,.04,.78,119,466);
ring(7.92,11.22,2.22,2.62,119,466);
for(const [a,b] of [[119,173],[187,283],[297,398],[412,466]])ring(7.92,11.22,.78,2.22,a,b);
for(const a of [180,290,405]){
  for(const s of [-1,1])solids.push([[
    polar(7.92,a+s*7),polar(11.22,a+s*7),polar(11.22,a+s*.48),
    polar(10,a+s*1.06),polar(9.66,a+s*5.65)
  ],.78,2.22]);
}
ring(7.92,11.22,2.62,4.3);
for (const [a,b] of [[55,102.5],[122.5,170],[190,280],[300,395]]) {
  ring(3.7,5.57,-.56,2.5,a,b);
}
ring(3.7,5.57,2.5,4.3);
// Cadw marks the well beside the southern passage, against the inner drum.
// An open curb with staggered joints leaves a dark recess down to the floor.
solids.push([circle(33,-42,.51),.04,.06,'rock']);
for(let course=0;course<3;course++)for(let i=0;i<10;i++){
  const a=(i+course*.5)*36*deg;
  const p=(r,t)=>[33+r*Math.cos(a+t),-42+r*Math.sin(a+t)];
  const r=course===2?.79:.72,z=.04+course*.235;
  solids.push([ [p(.48,0),p(r,0),p(r,.619),p(.48,.619)],z,z+.233 ]);
}
// Stepped soffit of the barrel vault over the circular gallery.
for(let i=0;i<6;i++) {
  const rise=2.53+1.18*Math.sin((i+.5)*Math.PI/12);
  const run=1.175*(1-Math.cos((i+1)*Math.PI/12));
  const start=0, end=360;
  ring(5.57,5.57+run,rise,4.0,start,end);
  ring(7.92-run,7.92,rise,4.0,start,end);
}
ring(5.57,7.92,4,4.3);
ring(9.19,11.22,4.3,5.48);
ring(9.19,11.22,7.4,8.45);
// Slots, communicating doors and a smaller eastward chapel.
const limits=[3,37,119,199,281,363];
for(let i=0;i<5;i++) {
  const a=limits[i], b=limits[i+1], mid=(a+b)/2;
  ring(9.19,11.22,5.48,7.4,a,mid-1.9);
  ring(9.19,11.22,5.48,7.4,mid+1.9,b);
  ring(3.7,4.43,4.3,6.5,a,mid-9);
  ring(3.7,4.43,4.3,6.5,mid+9,b);
  strip(4,6.15,a,.62,4.3,6.5);
  strip(7.42,9.23,a,.62,4.3,6.5);
  strip(4,9.23,a,.62,6.5,8.28);
}
ring(3.7,4.43,6.5,8.28);
strip(7.65,8.48,20,2,4.3,5.25,'lime');
strip(7.86,8.27,20,.16,5.25,6.43,'wood');
strip(7.86,8.27,20,.78,6,6.16,'wood');

const walls = [
  [-30.6,24,-16,24.6,9,3],
  [-12.5,24.8,28.2,26.7,9,3],[26.4,28,31.6,-15.7,9,3],
  [-28.4,24,-26.2,-29,9,3],[-28,-27,8.4,-26.4,9,3.1],
  [15.4,-26.4,18.6,-22.5,9,3],[18.6,-22.5,22.95,-18.45,9,3],
  [27.04,-16.75,31.8,-15.6,9,3],
  [-93,-67.5,-63,-84,4.3,2.35],[-63,-84,-30.7,-102.35,4.3,2.35],
  [-23.3,-105.65,37,-132.7,4.3,2.35],[37,-132.7,52,-106.8,4.3,2.35],
  [52,-106.8,60,-85,2.25,.85],[60,-85,48,-66,2.25,.85],
  [48,-66,33,-57,2.25,.85],
];
const towers = [
  ['round',-30.7,24.5,12.7,12.7,15.3],['round',28.2,28.2,13.4,13.4,16.3],
  ['round',-27.6,-29,12.1,12.1,15.7],
];
const outer=d=>[-27+d*Math.sin(24*deg),-104+d*Math.cos(24*deg)];
const corner=(l,w)=>[outer(l)[0]+w*Math.cos(24*deg),outer(l)[1]-w*Math.sin(24*deg)];
// Projecting piers either side of the outer bridge, clear of the moving span.
for(const s of [-1,1]){
  for(const [front,side,z,top] of [[-6.72,4,-5.9,1.25],[-6.47,3.83,1.25,4.77],[-6.25,3.93,4.77,5.02],[-6.04,3.83,5.02,6.12]]){
    solids.push([[corner(front,s*2.78),corner(front,s*side),corner(-4.85,s*side),corner(-4.85,s*2.78)],z,top]);
  }
}
const paths = [
  [-10,1,10,1,3.6],[10,1,12,-6,3],[12,-6,12,-28,2.8],
  [12,-28,12,-43.5,3.22,0,0,'bridge'],[12,-43.5,12,-57,4],
  [12,-57,...outer(7),4],[...outer(7),...outer(-5),2.52],
  [...outer(-5),...outer(-32),3.2,0,0,'bridge',4.36],[...outer(-32),...outer(-43),4],
  [12,-6,...polar(22,112.5),2],[...polar(22,112.5),...polar(18.2,112.5),1.9],
  [...polar(18.2,112.5),...polar(11.1,112.5),1.86,0,.04,'bridge',-4.02],
  [-10,1,-19.7,3,2],[-10,1,-13.532,11,2],[-13.532,11,-14.423,28,1.82],
  [10,1,10,4.9,1.6],[-3,1,-3,17.4,2]
];
// Supports to the town bridge and abutment for the inner gate crossing.
for(const d of [-10,-17,-24]) {
  solids.push([[corner(d-.68,-1.85),corner(d-.68,1.85),corner(d+.68,1.85),corner(d+.68,-1.85)],-6,-.08]);
}
solids.push([[[10.3,-43.6],[13.7,-43.6],[13.7,-32.6],[10.3,-32.6]],-6,-.1]);
export default {
  period:'Around 1300',stone:'#ffe2bd',terrain:'coast',radius:[158,174],
  water:[0,43,185,-3.3],walls,towers,solids,paths,
  gates:[
    [12,-23.45,7.45,9,11.4,0,0,2.94],[-14.25,24.7,3.8,3,9,183,0,1.97],
    [...polar(20,112.5),4.7,3.15,9,22.5,0,2.12],
    [...outer(-.65),7.65,8.7,8.4,-24,0,2.75],
  ],
  halls:[
    [-23.1,3,21,6.38,5.6,87,0,'timber'],[-22.63,-14.85,11.9,6,3.8,87,0,'service'],
    [-3,20.3,15,6,5.75,3,0,'timber'],[13,21,13.5,5.9,4.3,3,0,'timber'],
  ],
  ditches:[
    [33,-36.1,33,-35.9,13,1.95], // clearance under the sunken chamber
    [-45,31,-41,-33,10,5.5],[-38,-40,14,-36.1,10,5.5],
    [14,-36.1,21,-26,6,5.5],[21,-26,28,-21,5.4,5.5],[28,-21,39,-20,6,5.5],
    [19,-41,27,-51,7,5.5],[27,-51,47,-51,7,5.5],[47,-51,50,-26,7,5.5],
    [-101,-82,-34,-120,26,5.6],[-34,-120,45,-155,26,5.6],
  ],
  // One possible partial flooding of the rock cuts at the Dee water datum.
  pool:[[[-119,-67],[-56,-67],[-55,-6],[56,-6],[57,-62],[1,-67],[66,-142],[64,-174],[27,-174],[-118,-97]],-3.3],
  details:[
    ['well',10.5,6.3],['barrels',-18,-10,30],['cart',4,13,-17],
    ['flag',28.2,28.2,14,16.3],['barrels',-18,-83],['cart',19,-64,-30],
    ['tent',23,-77,10],['tent',14,-81,-7],['boat',-18,51,6,-3.3],
  ],
  history:{
    dee:'Look across the water towards the Wirral. Some of the stone in these walls came across the estuary from there. Other blocks came from the site itself. Edward the First began work here in twelve seventy-seven, during his conquest of north Wales. From this low shore his garrison could watch two routes at once, the river and the strip of land along the coast.',
    town:'Imagine crossing from the market town with a loaded cart. The wheels would rattle over several lengths of timber before they reached the moving section beside the gate. Stone supports carried the bridge across the ditch. The last few yards mattered most to the guards. By breaking the road just below their windows they could leave a visitor stranded in full view.',
    inner:'A traveller who made it under the first arch still had to pass a second gatehouse. Here the builders tucked the passage inside the line of the wall, so that almost its entire length lay within the court. A portcullis could drop across the passage. Beyond it another set of doors barred the way. Imagine the sound of those doors closing behind a cart.',
    water:'Try tracing a route from the well to each of the buildings around the court. Every bucket had to travel some distance, and a full one was heavy. The well gives us a fixed point in a much less certain picture. Building foundations survive in the yard, but dating them matters. We have imagined timber buildings against the walls at this stage in the castle’s life.',
    crossing:'Stand here and look back in your mind towards the town. You have already crossed two ditches to reach the court. Now a third gap opens at your feet, inside what looked like a single fortress. The people in the tower could cut themselves off even from the rest of the garrison. We can only guess who held the authority to raise this bridge.',
    gallery:'Watch the outer wall as you follow the curve. A recess opens wide enough for a defender to approach the stonework, then narrows to a slit facing out across the ditch. Turn your back on that opening and there is a way down into the centre. Three such alignments would let a little daylight reach a room buried deep inside the tower.',
    'tower-well':'Look down beside the steps. Here, on the south side of the gallery, someone could draw water without once stepping into the yard. Think of the difference that would make with the bridge raised, even for a single night. We know where the well was. How much water it could give, and how many people depended on it, are harder questions.',
    chapel:'Of all the rooms around this circle, the smallest tells us most about its use. A stone basin once held holy water. Higher up, a surviving piece of curved masonry shows where the roof of the room began to arch overhead. Imagine coming here to pray from the chamber next door, with only the thickness of the outside wall between you and the estuary.',
    rooms:'Trace a path sideways through the dividing walls. It would have been possible to move between neighbouring rooms without going back to the centre each time. This floor is only part of the puzzle. There are signs that the tower rose higher still. The open circle you see from above is a cut through the building, so the daylight here is deceptive.',
    court:'The three smaller towers may look much alike from here. Look towards the far western corner and imagine a fire burning upstairs. A large fireplace still survives in the north west tower, above a basement equipped for archers. Guarding the approaches and keeping a household warm could both occupy the same stretch of wall, just one floor apart.',
    plan:'Follow the road off the bottom of the plan. That was the way into a new fortified market town, founded alongside the castle. In twelve eighty-two Welsh forces laid siege to the unfinished stronghold and the town burned. The short distance between gate and street helps explain how closely their fortunes were linked, and how different the protection offered by each enclosure could be.'
  },
  views:[
    ['dee','Above the Dee',[147,-189,152],[-9,-46,2],
      'The road from the town bends across the open outer ward. Beyond it, the Great Tower stands apart from the three smaller corner towers.'],
    ['town','The turning bridge',[...outer(-28),3.4],[...outer(-1),3.8],
      'Excavation revealed bridge supports and a pivoting span at this gate. Use Settings to raise the deck. Its mechanism is conjectural.'],
    ['inner','The inner gate',[3,-54,4],[17,-25,5.3],
      'The gatehouse sits behind the south curtain. Look to the right for the separate tower commanding the crossing.'],
    ['water','The courtyard well',[3.2,-2,1.72],[11.6,8,3.1],
      'The well served this court. A second supply inside the Great Tower may have allowed a household to hold out there.'],
    ['crossing','A separate drawbridge',[...polar(18.05,112.5),1.72],[...polar(10,112.5),1.68],
      'A short bridge leads into the Great Tower. The sea may have reached this ditch at high tide.'],
    ['gallery','Inside the gallery',[...polar(6.72,159),1.68],[...polar(7.23,188),1.88],
      'The vaulted gallery curves around a central chamber. Its vault is represented here by stepped rings.'],
    ['tower-well','Water below the rooms',[...polar(6.73,249),1.62],[33,-42,.74],
      'The tower well sits beside a passage down to the central chamber. The low stone surround is a reconstruction.'],
    ['chapel','The eastern chapel',[...polar(4.76,20),5.93],[...polar(8.7,20),5.78],
      'A holy water basin and the springing of a vault help identify this chapel. Its altar and cross are conjectural.'],
    ['rooms','Five rooms',[33,-36.1,39],[33,-36,3],
      'The upper storeys are cut away. Doors connect five rooms around the central space. The smaller room on the right faces east.'],
    ['court','The inner ward',[67,-88,67],[2,-4,2],
      'Three corner towers join the curtains. At the fourth corner the wall turns inward to leave room for a ditch.'],
    ['plan','Two wards',[-13,-56.15,244],[-13,-56,0],
      'North lies a little left of the top. Follow the long road from the town gate to the inner bridge and compare the short span to the Great Tower.'],
  ]
};
