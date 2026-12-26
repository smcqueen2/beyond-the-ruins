// Ground plan frame after the 1954 guide, roughly 6.7 preview pixels per metre.
// Use a second frame normal to the town entrance for the central octagon.
const gate = (x,y) => [19.2+x*Math.sqrt(.75)+y/2,37.8-x/2+y*Math.sqrt(.75)];
const angle = Math.PI/4;
const outside = n => gate(0,n);
const inside = n => gate(-n*Math.SQRT1_2,-n*Math.SQRT1_2);
const walls = [], solids = [];
function line(h,t,...points) {
  for(let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,t]);
}
// Inner curtain, split at the three routes. The town walls end at the scene edge.
line(11.8,3.05,[16.7,46.8],[-13,48.6],[-17.2,44.5],[-29.8,20.8]);
line(10.1,2.15,[-29.8,20.8],[-32.05,16.5]);
line(10.1,2.15,[-34.1,12.5],[-46.2,-11.3],[-51,-14],[-32,-44],[4.25,-46.7]);
line(10.1,2.15,[8.55,-47],[17.5,-45.5],[34,-25],[41,-19]);
line(12.3,3.1,[41,-19],[45,8.8],[42,20.8],[30,37.5]);
line(6.4,2.1,[-10,56],[-.8,75]);
line(6.4,2.1,[17,-46],[39,-44.5]);
// Outer screens. A stagger in the west face conceals the descending wicket.
line(4.65,1.32,[-19.4,51.8],[-39.2,30.5],[-40.3,26.8],[-37.9,22.7],[-35,21]);
line(4.65,1.32,[-35,20],[-39.4,15.9]);
line(4.65,1.32,[-41.1,12.4],[-53.7,-13.5]);
line(4.65,1.32,[-46,10.2],[-43.2,16.7],[-40,19.8],[-37.8,22.7]);
line(4.85,1.38,[-30,-48],[-38.4,-54],[-31,-58],[-17,-61],[-13,-61],
  [8.5,-63.1],[13.7,-65.4],[14.9,-69.8]);
line(4.85,1.38,[15,-72.4],[24,-72.4],[17,-47.3]);
line(5.4,1.5,[3.7,-47],[3.1,-58],[5.8,-60.8],[14,-58.5],[17,-66.2]);
const towers = [
  ['polygon',...gate(-8.65,10.35),13.6,13.6,19.9,-30],
  ['polygon',...gate(8.65,10.35),13.6,13.6,19.5,-30],
  ['polygon',...gate(0,-12.65),14.5,14.5,19.3,-30],
  ['polygon',-13.4,52.5,16.7,16.7,16.9,2], // Red Tower
  ['D',-33.2,21,8.5,10.5,13.2,-117],
  ['D',-51.3,-14,9.6,10.1,13.5,-70],
  ['D',-30,-46.4,9.6,10.1,14.2,-3],
  ['D',13.2,-48,8.4,9,13.6,13],
  ['D',-13.1,-60.6,5.2,5.9,6.2,-5],
  ['polygon',48.4,16,15.8,15.8,16.4,12],
  ['polygon',42,-18.8,14.8,14.8,16.7,9],
  ['polygon',34.4,-20.6,5.3,5.3,14.2,9],
];
// Hollow octagonal vestibule. Leave two open facets, one facing the bridge
// and one facing south-west in the entrance frame. Suggest the lost springing
// with corbelled courses beneath the deck. No conjectural full rib pattern.
const corner = (i,r) => gate(r*Math.cos((i-.5)*angle),r*Math.sin((i-.5)*angle));
const octagon = r => Array.from({length:8},(_,i)=>corner(i,r));
for (let i=0;i<8;i++) {
  if(i!==2 && i!==5) solids.push([[corner(i,4.55),corner(i+1,4.55),
    corner(i+1,10.1),corner(i,10.1)],-.6,15.2]);
}
solids.push([octagon(9.6),6.45,15.22]);
for (let i=0;i<6;i++) solids.push([octagon(4.71-i*.43),4.95+i*.25,5.21+i*.25]);
solids.push([[gate(6.5,5),gate(13,6),gate(6,-12),gate(3,-6)],-.4,15.25]);
function panel(x,y,w,d,z,h,m='stone') {
  solids.push([[gate(x-w/2,y-d/2),gate(x+w/2,y-d/2),
    gate(x+w/2,y+d/2),gate(x-w/2,y+d/2)],z,z+h,m]);
}
// The entrance projects from the flanking faces. Pale inset blocks pick
// out the chequerwork around the empty niche, without guessing a portrait.
panel(0,17,7.35,.76,5.2,.38);
panel(0,17.18,7.6,.83,5.58,.32);
panel(0,17.22,7.45,.79,5.9,6.72);
for(let i=-6;i<=6;i++) for(let j=0;j<12;j++) {
  if(!((i+j)%2) && (Math.abs(i)>1 || j<2 || j>9))
    panel(i*.55,17.617,.53,.06,5.93+j*.55,.53,'lime');
}
panel(0,17.66,1.77,.36,6.67,.32);
for(const s of [-1,1]) {
  panel(.82*s,17.69,.23,.27,6.99,3.48);
  for(let k=0;k<5;k++) panel(s*(.82-.16*k),17.69,.29,.27,10.47+k*.17,.2);
}
panel(0,17.38,7.7,.94,12.62,.28);
// Three decorated panels under the upper chequerwork (Hemp, pp. 91–92).
for (const x of [-3.52,-1.16,1.16,3.52]) {
  panel(x,17.68,.19,.29,5.91,6.69);
  for (const z of [6.02,12.1]) panel(x,17.72,.32,.37,z,.36,'lime');
}
for (let i=-6;i<=6;i++) for (let j=0;j<7;j++) {
  if (!((i+j)%2) && (Math.abs(i)!==4 || j<3))
    panel(i*.55,17.005,.538,.065,12.91+j*.55,.534,'lime');
}
// Timber interpretation of the raised link from the south porch of the
// hall to the projecting buttress at the north corner of the Green Chambers.
const roofs=[];
function range(x,y,bearing) {
  const a=bearing*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const point=(u,v)=>[x+c*u-s*v,y+s*u+c*v];
  return (u,v,length,depth,z,top,mat='stone')=>{
    const l=length/2,r=depth/2;
    solids.push([[point(u-l,v-r),point(u+l,v-r),point(u+l,v+r),point(u-l,v+r)],z,top,mat]);
  };
}
for (const [x,y,top] of [[32.1,8.55,3.55],[29.2,-8.2,6.87]]) {
  const bay=range(x,y,-9);
  for (const sign of [-1,1]) {
    bay(0,sign*1.39,3.6,.62,-.15,top);
    bay(-1.5,sign*1.39,.82,.82,-.15,.83);
    bay(-1.5,sign*1.39,.75,.76,2.39,2.65,'lime');
  }
  bay(0,0,3.6,3.4,2.7,top);
  roofs.push([x,y,3.7,3.65,top,1.63,-9]);
}
const bearing=Math.atan2(12.8,3.95)*180/Math.PI;
const gallery=range(27.225,-14.6,bearing);
gallery(0,0,13.4,2.15,4.07,4.37,'wood');
for (const side of [-1,1]) {
  gallery(0,side*.94,13.4,.22,3.81,4.08,'wood');
  gallery(0,side*.94,13.4,.18,5.29,5.44,'wood');
  gallery(0,side*.94,13.4,.21,6.72,6.93,'wood');
  for(let i=-3;i<=3;i++){
    gallery(1.72*i,side*.94,.19,.2,4.37,6.73,'wood');
    if(i<3) for(let j=1;j<=4;j++)
      gallery(1.72*i+j*.344,side*.94,.08,.08,4.37,5.29,'wood');
  }
  for (const u of [-5.16,-1.72,1.72,5.16]) {
    gallery(u,side*.94,.54,.56,-.2,.56);
    gallery(u,side*.94,.29,.29,.56,3.81,'wood');
  }
}
gallery(-5.91,0,1.3,2.45,3.35,4.09);
for(const side of [-1,1])gallery(-5.91,side*.93,1.3,.59,-.2,3.36);
roofs.push([27.225,-14.6,13.4,2.33,6.93,1.07,bearing]);
const gates = [
  [...outside(13.85),7.35,6.3,17.65,150,0,3.35],
  [...outside(7.45),7.35,6.5,16.8,150,0,3.35],
  [...inside(8.1),6.95,7.8,14.8,-75,0,2.88],
  [-33.05,14.5,4.85,2.4,10.1,-117,0,1.75],
  [-40.25,14.15,4.3,1.98,6.7,-117,-1.35,1.66],
  [6.4,-46.85,4.8,3.65,10.35,-4,0,2.57],
  [16.6,-69.8,5.35,4.6,8.6,-90,-3.45,2.65],
];
// Paired chimney stacks mark the two hearths inside the Great Kitchen.
for (const [x,y] of [[47.7,20.7],[49.1,11.3]]) {
  for(const [r,z,h] of [[1.12,16.35,18.1],[1.25,18.1,18.35],[1,18.35,18.7]]) {
    solids.push([[[x-r,y-.65],[x+r,y-.65],[x+r,y+.65],[x-r,y+.65]],z,h]);
  }
}
export default {
  period:'Around 1363',terrain:'hill',stone:'#e9dfd3',radius:[68,83],
  walls,towers,gates,solids,roofs,
  halls:[
    [36.7,-.7,21.7,9,8.6,-99,0,'hall'], // West-facing hall against the east curtain
    [22.2,-31.1,19.4,8.1,9.6,-128,0,'house'],
    [-37.2,-31.2,11.6,4.7,4.45,124,0,'timber'],
    [-12.6,-40.7,18.7,5.55,4.7,176,0,'service'],
    [1,-41.7,5.85,5.4,5.45,176,0,'service'],
    [.2,42.9,12.45,6.4,7.1,-3,0,'house'],
    [9.2,-16,6.4,6.3,4.5,-4,0,'service'],
  ],
  paths:[
    [-15,3,7,3,3.5],[7,3,3,17,3],[3,17,2,33.2,3.1],[2,33.2,...inside(11),2.75],
    [...inside(11),...outside(0),2.74],[...outside(0),...outside(17),3.2],
    [...outside(17),...outside(26.2),3.74,0,0,'bridge',4.72],[...outside(26.2),...outside(46),3.3],
    [-15,3,-33.05,14.5,1.65],[-33.05,14.5,-34.9,15.44,1.61],[-34.9,15.44,-38.6,13.3,1.61,0,-1.35,'steps'],
    [-38.6,13.3,-42.6,15.34,1.58,-1.35,-1.35],[-42.6,15.34,-44.2,9.1,1.53,-1.35,-1.75,'steps'],[-44.2,9.1,-47.8,5.2,1.53,-1.75,-2,'steps'],
    [7,3,32.2,0,2.3],[7,3,17,-21,2.27],[17,-21,19,-28.6,2.2],
    [0,3,1,-24,2.8],[1,-24,6.4,-46.85,2.55],
    [6.4,-46.85,6.4,-49,2.4],[6.4,-49,6.4,-54.5,2.75,0,0,'bridge',3.75],
    [6.4,-54.5,7,-57,2.4],[7,-57,16,-54.5,2.38,0,-1.15,'steps'],
    [16,-54.5,19.75,-65.4,2.45,-1.15,-3.45,'steps'],
    [19.75,-65.4,20,-69.8,2.38,-3.45,-3.45],
    [20,-69.8,12,-69.8,2.42,-3.45,-3.45],
    [12,-69.8,6.5,-73,2.38,-3.45,-6.6], [6.5,-73,-16,-70,2.38,-6.6,-6.6],
    [-16,-70,-35,-64,2.38,-6.6,-6.6],
    [1,-24,-12,-37.3,1.92],[-15,3,-32.6,-28.6,1.94],
  ],
  ditches:[
    [...gate(-8,21.9),...gate(9,21.9),9.1,4.9],
    [-35,-64,-16,-70,11,6.85],[-16,-70,7,-73,11,6.85],
    [5,-52,8,-52,4.5,3.6],
  ],
  details:[
    ['well',35,20],['flag',...gate(-8.65,10.35),-30,19.9],
    ['cart',24,7.7,10],['barrels',29,8],['barrels',-22,-34],['cart',-26,-25,-43],
  ],
  history:{
    hill:'Look beyond the gatehouse to the hill above the Vale of Clwyd. Long before these towers rose, the Welsh prince Dafydd ap Gruffudd had his court here. A later record recalls local people maintaining a hall, a chapel and even a bakehouse for their prince. Henry de Lacy began his castle in 1282 after the English conquest. We are looking at the hill some eighty years later. The streets of the adjoining borough lie beyond this reconstruction.',
    bridge:'Imagine the light catching the pale stone squares above the entrance. The builders set limestone against sandstone to make that pattern. Below it, three panels framed a seated figure in the centre. Some have seen a king there, others Henry de Lacy himself. We have left the niche empty. The two pits in front of the arch give firmer evidence for a drawbridge, though the length of its moving deck here is an estimate.',
    turn:'Stand where the entrance widens and follow the daylight. You have already passed two places where a heavy grille could drop behind you. The grooves for a third survive on the way out to the courtyard. Nearby, a socket shows where a timber bar secured a door. Above you a stone vault once spanned the octagon. Excavators found no sign of a central pillar, so the floor stays clear as you make the turn.',
    ward:'Look back at the tower that hid the courtyard from you. Behind those thick walls the occupants of Badness Tower had a fireplace and windows overlooking the ward. A stair gave access to passages linking the towers with the chambers that housed the portcullises. Just how high did the gatehouse rise? Early pictures show a broad, relatively low building. The builders may never have finished all the rooms planned above the entrance.',
    hall:'Imagine carrying a dish from the tower on your left. Two fireplaces, each nearly five metres across, heated the Great Kitchen. A doorway led straight into a passage across the end of the hall. From there you could look along the tables towards the raised platform at the far end. The porches changed shape as the household adapted the building. Their foundations give us a much better guide to their position than to their roofs.',
    green:'Follow the gallery from the hall to the corner of the Green Chambers. A substantial stone support survives at this end, pierced so that people could pass beneath. The timberwork above is our suggestion. We can put a date to a much smaller detail. In the accounts for 1362 to 1363, someone recorded the purchase of a lock for the Green Chamber door. That single entry helps us place these rooms in the castle you see today.',
    wicket:'Try to spot an open doorway from outside the wall. A sharp bend hid the door at the foot of a narrow stair beside the Bishop’s Tower. From overhead, defenders could attack anyone working their way along either stretch of the passage. This small exit gave the garrison a way out in an emergency. The upper masonry has gone, so we can only suggest how the guards reached the mechanism that lifted the grille.',
    postern:'Trace the path down from the bridge beside the round tower. A rider and a pedestrian could once take different parts of this descent. Steps occupied one side and a slope for horses ran alongside. The paving had gone by the time archaeologists cleared the passage. Here we show the descent as a single stair. At the lower gate the way turns west, leaving anyone in the dry ditch exposed to the wall above.',
    plan:'Start at the rounded tower by the southern gate and count the curved fronts as you follow the wall west and north. There are four. These belong to the earlier defences. In 1294, during the rising led by Madog ap Llywelyn, Welsh forces took the unfinished castle. The builders then raised the walls and gave the town side its great angular towers. That change of shape helps us read the sequence even where the dates remain uncertain.',
  },
  views:[
    ['hill','Above Castle Hill',[102,151,105],[0,0,5],
      'Three towers mark the way in from the town. The castle spreads across the hill behind them, with a second entrance hidden at the far end.'],
    ['bridge','The town approach',[...outside(48),4.55],[...outside(15),7.4],
      'Two portcullises guarded the passage. Look for the niche above the arch. The seated figure there today is too weathered for certain identification.'],
    ['turn','The turn to the right',[...outside(1.8),1.66],[...inside(8),2.2],
      'Badness Tower blocks the way ahead. Turn right in this eight-sided hall and you can see daylight between it and the Prison Tower. The ceiling suggests the lost vault.'],
    ['ward','Behind the front towers',[-8,12,2.4],[18,37.8,8.5],
      'From the ward the third tower dominates the entrance. Only the Prison Tower still has its upper stage, so the other two heights are estimates.'],
    ['hall','The high table',[-2,5,2.1],[38,-3,5.4],
      'Food came from the Great Kitchen on the left. At the other end of the hall a raised dais stood close to the private rooms in the White Chamber Tower.'],
    ['green','Green Chambers',[1,-4,4.6],[25,-22.3,5.9],
      'A raised gallery joined the hall to the chambers above two vaulted rooms. The little building in the yard may have been a pigeon house.'],
    ['wicket','The western sally port',[-68,7,25],[-36,16,3],
      'A lower wall screens a narrow exit beside the Bishop’s Tower. The stairs and staggered gateways suggest how defenders could slip out under cover.'],
    ['postern','Two gates to the south',[42,-97,40],[8,-55,1],
      'From the upper gate a crossing leads to a descending route around the Postern Tower. The turns are based on the plan. The fall of the ramp is an estimate.'],
    ['plan','Round and polygonal',[0,-2.2,194],[0,-2,0],
      'North is up. Follow the earlier curved towers along the west and south, then compare them with the many-sided towers on the town and hall sides.'],
  ],
};
