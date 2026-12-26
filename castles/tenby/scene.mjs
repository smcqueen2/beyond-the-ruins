// East, north and height in metres. The lower ward sets the datum.
// Salter’s entrance detail turned to put the inner passage uphill to the north.
const walls = [], solids = [];
function run(points, height, depth) {
  for (let i=1; i<points.length; i++) walls.push([...points[i-1],...points[i],height,depth]);
}
function box(x,y,w,d,lo,hi,mat='stone') {
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],lo,hi,mat]);
}

// The barbican is an open yard. Keep the western entry and northern exit clear.
run([[-61.4,-19],[-61.4,-21.95]],5.3,.84);
run([[-62,-25.95],[-62.2,-29.4],[-60.5,-30.1],[-59,-30.5],
  [-57.7,-30.6],[-56.6,-30.3],[-55.7,-29.5],[-55,-28.2],
  [-54.7,-26.2],[-54.7,-23.6],[-54.9,-21.6],[-54.9,-19]],5.3,.8);
// Curtain across the neck. The northern walk has a set of narrow firing slits.
run([[-55,-19],[-51,-25],[-44,-31.5],[-27,-33],[-16,-32],
  [-10,-29],[-4,-25]],4.7,1.48);
run([[-65,3],[-63,-9],[-61.25,-19]],6.35,2.08);
run([[-65,25],[-65,3]],6.35,2.08);
run([[-38,39],[-54,34],[-65,25]],4.9,1.52);
for (let i=0;i<6;i++) {
  const y=4.9+3.62*i;
  box(-66.06,y,.075,.155,3.15,4.32,'wood');
  for(const s of [-1,1]){
    box(-66.095,y+s*.164,.16,.16,3.11,4.38);
    box(-66.1,y,.2,.57,3.74+s*.661,3.86+s*.661);
  }
}
// A flight of stone steps against the sheltered face carries the wall walk down to the yard.
for(let i=0; i<35; i++) box(-62.98,6+i*.338,1.88,.34,-.25,6.35*(i+1)/35);
box(-62.98,18.65,1.88,1.98,-.25,6.35);

// An outcrop beneath the lookout, in three uneven ledges.
const summit=[[1,1],[5,-3],[13,-4.5],[21,-2],[24,2],[22,9],[16,13],
  [10,14],[4,12],[.3,8]];
for (const [scale,low,high] of [[1.32,-.36,1.36],[1.16,1.33,2.74],[1,2.7,3.85]]) {
  solids.push([summit.map(([x,y])=>[12+(x-12)*scale,5+(y-5)*scale]),low,high,'rock']);
}
// Continuous stair with a landing at the western turret.
for(let i=0;i<22;i++) box(-9.2+i*.42,4.7, .423,1.86,-.35,(i+1)*.175);
box(3.25,4.7,6.9,1.86,-.35,3.86);
// A shadowed timber door with a lintel, set against the stair tower.
box(6.4,4.7,.11,1.12,3.85,5.98,'wood');
for(const s of [-1,1]) box(6.36,4.7+s*.675,.26,.226,3.85,5.98);
box(6.33,4.7,.35,1.76,5.98,6.24);

// A narrow rock stack and smaller ledges recall the Castle Beach side of the hill.
for(const [x,y,r,h] of [[22,-70,4.6,-6.3],[28,-73,2.9,-10.8],[31,-69,2,-11.5],
  [84,52,5,-9.6],[89,48,3.3,-12.8],[91,54,2,-11.4]]) {
  for(const [k,z] of [[1.3,h-2.2],[1,h]]) solids.push([
    [[-1,0],[-.7,-.68],[.07,-.92],[.86,-.51],[1,.18],[.32,.85],[-.76,.63]]
      .map(([u,v])=>[x+r*k*u,y+r*k*v]),-23,z,'rock']);
}

export default {
  period:'Around 1300',
  stone:'#dededa', terrain:'coast', radius:[84,49],
  // A continuous sea surface follows the irregular three-sided drop of the land.
  pool:[[[-600,-650],[700,-650],[700,650],[-600,650]],-15],
  walls, solids,
  gates:[[-58,-19,6.55,5.08,7.25,0,0,2.12],[-61.72,-23.95,4.1,1.29,5.3,-81,0,2.18]],
  towers:[
    ['round',12,4.7,5.8,5.8,10.25,0,3.85],
    ['square',7.96,4.7,3,3,9.7,0,3.85],
  ],
  halls:[
    [-34,-24.8,22,8.3,6.85,180,0,'hall'],
    [-18.4,-19.2,17.4,6.8,4.85,-90,0,'service'],
    [-42.3,-13,8.5,4.8,3.1,180,0,'timber'],
    [-29.2,11.4,15.1,6.4,4.38,0,0,'house'],
    [-44.8,10,11.7,5.4,3.3,0,0,'timber'],
  ],
  paths:[
    [-47,-2,-26,-2,3.8],[-26,-2,-15,4.7,2.6],[-15,4.7,-9.4,4.7,2],
    [-132,-7,-108,-13,6.2,-9,-6.2],[-108,-13,-85,-20,4.7,-6.2,-2.9],
    [-85,-20,-68,-23,3.6,-2.9,-.5],[-68,-23,-62,-23.9,2.2,-.5,0],
    [-62,-23.9,-58,-24.5,1.98],[-58,-24.5,-58,-13,1.99],
    [-58,-13,-52,-5,3.1],[-52,-5,-47,-2,3.2],
    [-35,-2,-34,-17,2.4],[-34,-17,-34,-20.65,1.9],
    [-34,-17,-21.8,-19.2,1.89],[-41,-2,-42.3,-10.6,1.74],
    [-29,-2,-29.2,8.2,2.1],[-45,-2,-44.8,7.3,1.95],
    [-52,-5,-62.98,5.8,1.76],
  ],
  details:[
    ['well',-36,4.4,14],['barrels',-25,-15.6,10],['cart',-49.2,-10,-34],
    ['barrels',-40,5.4,-25],['flag',12,4.7,18,14.1],
    ['boat',49,-87,-17,-15],['boat',97,65,28,-15],
  ],
  views:[
    ['headland','Castle Hill',[-106,-138,100],[-11,0,0],
      'A narrow neck joined the castle to Tenby. Most of the buildings cluster towards the town, leaving the small watchtower to mark the summit.'],
    ['harbour','Up from the harbour',[-67.35,-21.87,1.36],[-61.7,-24,2.23],
      'The climb from the harbour ends at a small arch in the side of the barbican. The castle gate is still out of sight.'],
    ['barbican','A turn under guard',[-66,-35,15],[-58.45,-23.2,2.6],
      'Trace the bend between the two arches. The curved wall encloses a little open yard where arrivals had to turn towards the square gate.'],
    ['passage','The inner arch',[-58,-27.1,1.68],[-58,-18,2.75],
      'Look up the passage from inside the barbican. The plan gives a good idea of its width. The overhead defences are a reconstruction.'],
    ['museum','Where the museum stands',[-27,-8,1.68],[-34,-24,4.5],
      'The school that became Tenby Museum incorporated a medieval building. Its surviving walls and the gables in early views suggest a possible hall.'],
    ['neck','The northern wall',[-82,25,6.1],[-65,14,4.1],
      'A stretch of wall on the north still has arrow slits and a walk behind its parapet. The line running south to the entrance is less certain.'],
    ['lookout','A landmark at sea',[33,4.7,6.1],[12,4.7,9.8],
      'From the east the round lookout hides its later stair tower. Cadw gives its diameter as about 5.8 metres. Imagine picking it out from a passing boat.'],
    ['stair','The western stair',[-10,13,3.8],[9.4,4.7,8.2],
      'The square addition houses a spiral stair to the roof. Both parts are medieval, though we cannot be sure the stair was here by 1300.'],
    ['plan','Across the neck',[-7,-.1,160],[-7,0,0],
      'North is up. Follow the landward curtain between the surviving fragments. The model leaves open the question of how far walls continued along the cliffs.'],
  ],
};
