// The origin is at the court end of the inner gate. The bridge points up the
// local plan. Heights, section profiles and timberwork are interpretations.
const walls = [], ditches = [], solids = [];
function runs(out, points, ...profile) {
  for (let i=1; i<points.length; i++) out.push([...points[i-1], ...points[i], ...profile]);
}
function strip([x,y],[u,v],width,base,top,material='stone') {
  const k=width/(2*Math.hypot(u-x,v-y)), a=(y-v)*k, b=(u-x)*k;
  solids.push([[[x-a,y-b],[u-a,v-b],[u+a,v+b],[x+a,y+b]],base,top,material]);
}
function drum(x,y,r,base,top) {
  solids.push([Array.from({length:24},(_,i)=>[x+r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12)]),base,top]);
}

// Straight runs of the early curtain retained between the thirteenth-century towers.
runs(walls,[[-5.6,2],[-9,-1],[-14,-10],[-17.3,-18],[-19.3,-25],
  [-19.3,-31],[-17.9,-36],[-12,-42.8],[-11.15,-43]],9.35,1.88);
runs(walls,[[-8.15,-43],[5.7,-43],[11,-40.7],[14.7,-35.2],[15.6,-30],
  [15.6,-20],[13.7,-11],[10.3,-.6],[6.2,3]],9.35,1.88);
// Open along the brink of the inner moat.
runs(walls,[[30.2,14.8],[35.2,20.2]],5.55,1.54);
runs(walls,[[39.5,23.8],[56.7,44.4],[47,52.2],[25.5,68.3],
  [5.5,76.4],[-6.2,72.3],[-13.3,68.6],[-20,63.2],[-30.1,52.6],
  [-35.2,40],[-35.5,32],[-33.8,22.3]],5.55,1.54);

const towers = [
  ['round',-5.85,3.5,8.23,8.23,13.8],['round',5.85,4.1,8.23,8.23,13.8],
  ['round',-20.3,-18.9,8.15,8.15,12.35],['round',18.45,-20.85,8.2,8.2,12.6],
  ['round',-17.7,-40.5,9.1,9.1,12.65],['round',10.65,-42.5,9.25,9.25,12.65],
  ['round',58,44.7,6.15,6.15,7.55],['D',25,69.2,6.3,6.6,7.55,151],
  ['square',-13.35,69.15,8.1,7.7,8.25,36,0,'cap'],['D',-34.5,45,7.3,6.7,7.55,245],
];
const angle=40*Math.PI/180;
const approach=(front,side=0)=>[37.35+front*Math.sin(angle)+side*Math.cos(angle),
  22-front*Math.cos(angle)+side*Math.sin(angle)];
for (const s of [-1,1]) {
  towers.push(['D',...approach(1.2,s*3.6),3.8,8.6,8.1,40]);
  // Projecting timber supports under the long inner bridge.
  for (const y of [11.5,16.1,20.7]) strip([s*1.43-.14,y],[s*1.43+.14,y],.28,-13,-.21,'wood');
}
for (const y of [11.5,16.1,20.7]) strip([-1.97,y],[1.97,y],.36,-.67,-.38,'wood');

// Cut the dry approach independently. The flooded loop has two cross dams.
runs(ditches,[[41,1],approach(10.4),[71,42],[60,56],[31,75],[5,85],[-16,80],
  [-36,64],[-45,46],[-44,21]],10.4,3.4);
runs(ditches,[[-24,7],[-13,15],[0,17.6],[13,16.3],[24,10],[30,-1],[32,-24],
  [29,-41],[23,-51],[11,-57],[-6,-58],[-22,-55],[-29,-48],[-34,-31],
  [-33,-12],[-24,7]],17.3,6.2);
strip([-29,10.5],[-18.2,3.3],1.37,-13,.34);
strip([6.9,-50],[2.8,-65.6],1.35,-13,.28);
// Revet the outer bank at the bridge.
for (const s of [-1,1]) strip([0,22.6],[s*10,21.6],.95,-12,.14);
// The hornwork survives as a crescent of earth beyond the old approach.
runs(ditches,[[-42,-34],[-45,-49],[-44,-67],[-39,-80],[-29,-87],
  [-16,-89],[-4,-85],[7,-77],[12,-67]],10,3.6);

// Low courses only for the earlier keep, with a gap on the courtyard side.
strip([-5.6,-36.8],[3.9,-35.4],2.05,-.3,.44);
strip([-5.5,-36.8],[-5.2,-41.7],1.88,-.3,.33);
strip([3.65,-35.5],[4.3,-41.8],1.9,-.3,.29);
// Stepped masonry over a circular oven, beside the west kitchen.
for (let i=0; i<7; i++) drum(-15.7,-23.9,1.54-.032*i*i,i===0?-.2:1.03+.16*(i-1),1.03+.16*i);
// A limited lime finish trial on the outer face of the straight east curtain.
strip([16.49,-29.6],[16.49,-25.8],.19,1,4.8,'lime');
// Hooded chimney for the rectangular lodging in the outer ward.
strip([-16.45,69.8],[-15.4,70.57],1.2,6.6,12.18);
strip([-16.55,69.73],[-15.3,70.64],1.43,12.16,12.44);

export default {
  period:'Late 13th century', terrain:'hill', stone:'#f0cabb', radius:[94,102],
  walls, towers, ditches, solids,
  pool:[[[-39,21],[-14,27],[7,28],[26,22],[41,-5],[41,-46],[24,-64],
    [-20,-66],[-39,-55],[-41,-28]],-3.7],
  gates:[[0,3.4,5.1,7.7,11.4,180,0,2.9],[37.35,22,4.9,10.6,7.5,40,0,2.95],
    [-9.65,-43,3.5,2.25,9.35,0,0,1.74]],
  halls:[
    [9.85,-8.1,10.25,4.85,5.7,-73,0,'timber'],
    [11.95,-15,3.55,4.72,3.5,-73,0,'timber'],
    [11.35,-27.7,6.4,6.4,5.3,-90,0,'timber'],
    [7.15,-36.65,7.65,3.95,5.15,125,0,'chapel'],
    [-11.88,-11.5,11.97,4.5,4.25,64,0,'timber'],
    [-14.43,-18.9,3.9,3.43,3.45,73,0,'service'],
    [-16.1,-29.35,7.12,4,3.9,90,0,'timber'],
    [-16,52.6,24,10.8,4.4,37,0,'timber'],
    [-28.6,34.45,12.8,5.25,3.35,85,0,'timber'],
    [17.3,61,14.8,6.8,3.65,-23,0,'timber'],
  ],
  paths:[
    [2,32,22,32,3.7],[22,32,...approach(-6),3.45],[...approach(-6),...approach(5.3),2.86],
    [...approach(5.3),...approach(16.4),3.08,0,0,'bridge'],[...approach(16.4),...approach(36),3.35],
    [2,32,0,28.5,3.6],[0,28.5,0,25.85,3.4],[0,25.85,0,7.3,3.36,0,0,'bridge'],
    [0,7.3,0,-18,2.82],[0,-18,-9.65,-33.7,2.14],[-9.65,-33.7,-9.65,-44.3,1.7],
    [-9.65,-44.3,-9.65,-67,2.02,0,0,'bridge'],[-9.65,-67,-17,-74,1.85],
    [0,-9,7.5,-8.8,1.84],[0,-9,-9.85,-12.48,1.84],[0,-18,7.2,-21.2,1.68],
    [2,32,-12,45.8,2.36],[-7,40.9,-26,34.45,2.25],[13,32,15.97,57.84,2.1],
  ],
  details:[['well',10.45,-20.94],['barrels',-11.65,-25.6],['barrels',6.35,-14.6],
    ['cart',-18,39.6,25],['barrels',-22,42],['tent',31,44,18],['tent',38,42,15],
    ['flag',-5.85,3.5,26,13.8]],
  views:[
    ['hill','Two wards on the hill',[155,114,133],[3,0,1],
      'The broad outer ward takes up much of this hilltop. A second crossing leads to a compact castle with six round towers.'],
    ['ditch','Across the dry ditch',[55.6,3.4,5.35],[37.35,22,3.25],
      'The outer gate faces away from the inner entrance. Once through the portcullis, turn left across the open ward.'],
    ['lodging','The square tower',[5,43,6.2],[-13,68,5.7],
      'A fireplace survives in the rectangular tower. Someone lived above the defences here, perhaps the officer in charge of the garrison. The timber buildings are conjectural.'],
    ['moat','The water crossing',[-7.3,30,7.2],[0,6,4.25],
      'The rock drops away beneath the bridge. The moat survives, but the bridge at the site today dates from the twentieth century. This timber span is a proposal.'],
    ['gate','Under the portcullis',[.24,10,1.73],[0,0,2.47],
      'Look up into the entrance. Grooves in the stone guided a heavy grille, and sockets held a bar across the doors.'],
    ['hall','The eastern range',[-6,-17,2.15],[10,-9,3.2],
      'The hall, buttery and pantry shared the east side. Imagine the meals carried across this court from the kitchen opposite.'],
    ['oven','The kitchen oven',[-7.3,-21.3,2.8],[-15.7,-23.9,1.3],
      'A circular oven served the west range. Its stepped dome here suggests one way to close the space over the hearth.'],
    ['chapel','The lost keep',[-9,-25.4,6.8],[3,-37,2.8],
      'The low stone outline marks the site of a small keep. Beyond it, the chapel nave meets a round tower that contained the chancel.'],
    ['hornwork','The old approach',[-29,-82,33],[-7,-45,1.5],
      'The crescent bank once guarded the main approach. After the entrance moved, a small postern remained here. The survival of this second bridge is uncertain.'],
    ['plan','The gate changes ends',[1,-4.1,222],[1,-4,0],
      'Start at the crescent below the inner ward. Trace the old approach towards the keep foundations, then compare the route through the two later gates.'],
  ],
};
