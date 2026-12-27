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
// Revet the outer bank. Step the coping down under the fixed bridge
// to bear on the 173 mm planks. The movable leaf is at the other end.
const seat=[],half=.475*Math.hypot(1,.1);
for (const s of [-1,1]) {
  strip([s*1.72,22.428],[s*10,21.6],.95,-12,.14);
  // Mitre the two halves across the bridge centreline. Standalone
  // square-ended strips would leave a V-shaped notch under the deck.
  const [end]=solids.at(-1);
  seat.push(end[0],end[3],[0,22.6+s*half]);
}
solids.push([seat,-12,-.171,'stone']);
// The hornwork survives as a crescent of earth beyond the old approach.
runs(ditches,[[-42,-34],[-45,-49],[-44,-67],[-39,-80],[-29,-87],
  [-16,-89],[-4,-85],[7,-77],[12,-67]],10,3.6);

// Low courses only for the earlier keep, with a gap on the courtyard side.
strip([-5.6,-36.8],[3.9,-35.4],2.05,-.3,.44);
strip([-5.5,-36.8],[-5.2,-41.7],1.88,-.3,.33);
strip([3.65,-35.5],[4.3,-41.8],1.9,-.3,.29);
// The circular oven is recorded. Leave an open throat to a recessed
// chamber in the proposed superstructure, facing into the yard.
drum(-15.7,-23.9,1.54,-.2,.63);
const ovenArc=(r,cut)=>Array.from({length:23},(_,i)=>{
  const a=cut+i*(2*Math.PI-2*cut)/22;
  return [-15.7+r*Math.cos(a),-23.9+r*Math.sin(a)];
});
solids.push([[...ovenArc(1.54,Math.PI/12),...ovenArc(.98,.418).reverse()],.63,1.22]);
for (let i=0; i<7; i++) drum(-15.7,-23.9,1.54-.032*i*i,1.22+.139*i,1.22+.139*(i+1));
for(const s of [-1,1])strip([-14.44,-23.9+s*.51],[-13.94,-23.9+s*.51],.23,.64,1.24,'rock');
strip([-14.16,-24.66],[-14.16,-23.14],.59,1.22,1.4,'rock');
strip([-14.08,-24.62],[-14.08,-23.18],.84,.48,.659,'rock');
// A limited lime finish trial on the outer face of the straight east curtain.
strip([16.49,-29.6],[16.49,-25.8],.19,1,4.8,'lime');
// Test the timber upper walls suggested by the listing. Frame the
// arrow loops on each side and keep the lower stage blind.
for(let face=0;face<4;face++){
  const a=36*Math.PI/180+face*Math.PI/2, c=Math.cos(a), s=Math.sin(a);
  const half=face%2?3.85:4.05, depth=face%2?4.05:3.85;
  const point=(u,n)=>[-13.35+c*u+s*(depth+n),69.15+s*u-c*(depth+n)];
  const band=(u,v,z,h,mat='wood',n=.13,w=.16)=>strip(point(u,n),point(v,n),w,z,h,mat);
  band(-half-.1,half+.1,1.27,4.38,'stone',.045,.18);
  for(const z of [4.38,5.48,6.87,7.93])band(-half-.18,half+.18,z,z+.17);
  for(const x of [-half,0,half])band(x-.105,x+.105,4.55,7.93);
  for(const x of [-half/2,half/2]){
    for(const sign of [-1,1]){
      const u=x+sign*.25;
      band(u-.075,u+.075,4.55,7.93);
      band(u,x+sign*half/2,4.55,7.93,'lime',.06,.112);
    }
    band(x-.2,x+.2,4.55,5.68,'lime',.06,.112);
    band(x-.2,x+.2,6.82,7.93,'lime',.06,.112);
  }
}
// Hooded chimney for the rectangular lodging in the outer ward.
strip([-16.45,69.8],[-15.4,70.57],1.2,6.6,12.18);
strip([-16.55,69.73],[-15.3,70.64],1.43,12.16,12.44);

export default {
  period:'Late 13th century', terrain:'hill', stone:'#f0cabb', radius:[94,102],
  walls, towers, ditches, solids, arrowTowers:true,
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
    [-18,51.1,19,10.8,4.4,37,0,'timber'],
    [-28.6,34.45,12.8,5.25,3.35,85,0,'timber'],
    [17.3,61,14.8,6.8,3.65,-23,0,'timber'],
  ],
  paths:[
    [2,32,22,32,3.7],[22,32,...approach(-6),3.45],[...approach(-6),...approach(5.3),2.86],
    [...approach(5.3),...approach(16.4),3.08,0,0,'bridge'],[...approach(16.4),...approach(36),3.35],
    [2,32,0,28.5,3.6],[0,28.5,0,25.85,3.4],[0,25.85,0,7.56,3.12,0,0,'bridge',-3.78],
    [0,7.56,0,-18,2.82],[0,-18,-9.65,-33.7,2.14],[-9.65,-33.7,-9.65,-44.3,1.7],
    [-9.65,-44.3,-9.65,-67,2.02,0,0,'bridge'],[-9.65,-67,-17,-74,1.85],
    [0,-9,7.5,-8.8,1.84],[0,-9,-9.85,-12.48,1.84],[0,-18,7.2,-21.2,1.68],
    [2,32,-12,45.8,2.36],[-7,40.9,-26,34.45,2.25],[13,32,15.97,57.84,2.1],
  ],
  details:[['well',10.45,-20.94],['barrels',-11.65,-25.6],['barrels',6.35,-14.6],
    ['cart',-18,39.6,25],['barrels',-22,42],['tent',31,44,18],['tent',38,42,15],
    ['flag',-5.85,3.5,26,13.8]],
  history:{
    hill:'On a clear day a watchman here could look down towards Llanvetherine. White Castle belonged to a group of three strongholds with Grosmont and Skenfrith, built to hold land taken by the Normans in Gwent. All three changed hands together. In twelve fifty four the king gave them to his eldest son, Edward. Whether Edward or his younger brother Edmund paid for the great round towers is still in question.',
    ditch:'Imagine arriving with a cart. Even after you had crossed the dry moat, the men at this gate could hold you well away from the inner castle. Look at how far the outer wall sweeps round the hillside. The stone circuit came late in the building works. Behind it there may once have been a much simpler enclosure defended with timber.',
    lodging:'Look for the break in the line of round towers. The upper room in this one had a fire of its own. Part of the hood that collected smoke still clings to the masonry. That small survival tells us more about comfort than all the tents in this view. The walls also carry clues that timber framing once rose above the stone. The pattern of posts here is one possible reading.',
    moat:'Watch where the rails end. If the whole bridge were lifted, the guards would have to move a great weight of oak. Here a fixed trestle carries most of the road and a short hinged deck closes the gap. We know there was a drawbridge. How far its timber reached across the water, and how the men above hauled it up, are much harder questions.',
    gate:'Imagine standing here while the men on either side climbed to their posts. Each of the great gate towers had a stair of its own. Inside the better preserved tower the narrow slits widen into deep recesses, giving an archer room to move. Above them comes a puzzle, a whole storey without a window. It may have been a place for stores.',
    hall:'In twelve forty four a royal officer called Waleran the German built a new hall here. The record names the pantry and buttery too. Bread would come from one, drink from the other. Stand in the middle of the yard and picture the traffic through those doors at mealtimes. This household was already at work before the great round towers went up.',
    oven:'Imagine the baker reaching in with a long wooden peel. In a bread oven like this a fire would heat the masonry first. Once the embers were raked out, the stone would give back its heat to the loaves. The circle beside the kitchen gives us a starting point. The height of the baking floor and the direction of the opening are choices made for this view.',
    chapel:'Compare the thickness of those foundations with the small patch of ground inside them. The keep was probably the first stone building here, standing within timber defences. Its neighbour in this view served a different purpose. The congregation could gather in the projecting nave, with the altar end of the chapel inside the tower. Accounts disagree about which floor it occupied, so the view stops outside.',
    hornwork:'Try following the curve of the earth beyond the water. This outlying defence is called a hornwork. It may go back to the earliest castle on the hill, when an approach from this side brought a visitor close under the keep. Once the main gate moved away, a crossing here would have offered a useful back route. We cannot be sure how long one remained in use.',
    plan:'Pick out the straight stretches between the round towers. In the eleven eighties masons joined lengths of wall at angles around the court. For a time those corners stood clear, with no projecting towers at all. The builders who later turned the entrance round could still use that older circuit. Follow it with your eye and you can recover the shape of a castle hidden inside its successor.',
  },
  views:[
    ['hill','Two wards on the hill',[155,114,133],[3,0,1],
      'The broad outer ward takes up much of this hilltop. A second crossing leads to a compact castle with six round towers.'],
    ['ditch','Across the dry ditch',[55.6,3.4,5.35],[37.35,22,3.25],
      'The outer gate faces away from the inner entrance. Once through the portcullis, turn left across the open ward.'],
    ['lodging','The square tower',[1.5,57.5,6.55],[-13.35,69.15,5.55],
      'A fireplace survives in the rectangular tower. Someone lived above the defences here, perhaps the officer in charge of the garrison. The timber buildings are conjectural.'],
    ['moat','The water crossing',[-9.3,33.5,8.4],[0,8,5.9],
      'The moat survives, but the bridge at the site today dates from the twentieth century. Here the last few yards of timber deck can lift at the gate.'],
    ['gate','Under the portcullis',[.16,6.96,1.73],[0,0,2.7],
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
