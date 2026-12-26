// Local metre grid aligned with the Cadw sheet. The north arrow points
// about 32 degrees left of the long axis. See README for scale and phases.
const walls = [], solids = [];
function run(points,h,d,z=0) {
  for (let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,d,z]);
}
function block(x,y,w,d,a,z,top,material='stone') {
  const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [x+i*w*c/2-j*d*s/2,y+i*w*s/2+j*d*c/2]);
  solids.push([corners,z,top,material]);
}

// The outer face of each curtain is to the right in the direction of travel.
run([[12.7,-14],[14.5,-.3],[16,9],[19.7,45.5],[20.1,56.7]],6.3,1.48);
run([[7.6,56.8],[2.3,57],[.9,56.4],[-4.1,44.4],[-3.1,44],[-4,41.6],
  [-5.2,42],[-8.2,34.4],[-17.4,25],[-20.3,14.1],[-14.8,8.7]],6.3,1.78);
run([[-10.3,3.2],[-7.55,-.06]],6.3,1.95);
run([[-4.25,-3.65],[.55,-8.9],[3.85,-12.4]],6.3,1.95);
// The narrow outer court runs below the round tower and turns uphill.
run([[-20.65,14.3],[-20.2,8.8],[-18.6,-7.1],[-18.4,-12.7]],4.65,1.04,-1.65);
run([[-13.35,-16.66],[-6.5,-20.4],[-1.5,-22.9],[1.3,-23.8]],4.85,1.42,-1.65);
run([[-17.9,-12.35],[-12.2,-6.75]],2.95,.75,-1.65);
run([[-9.3,-9.7],[-14,-15.4]],2.95,.8,-1.65);

// Cadw colours these three sides as work from 1283 onwards.
// The rock cut survives on either flank of the filled centre.
run([[-1.5,-22.9],[.65,-45.6],[13.2,-45.25],[14.7,-27.2],[9.65,-26.6]],5.95,2.18);
run([[9.65,-26.6],[9.15,-24.2]],5.95,1.9);

// A low stone lip around an irregular open water feature. Preserve its
// angular footprint without specifying a shaft or inventing well gear.
const rim=[[-5.1,9.1],[-4,13.65],[-3.3,14.4],[-1.5,14.2],[1.55,12.5],
  [.25,7.8],[-3.6,8.05],[-4.8,8.45]];
const scaleRim=k=>rim.map(([x,y])=>[-1.8+(x+1.8)*k,11+(y-11)*k]);
const inside=scaleRim(.76);
for(let j=0;j<rim.length;j++){
  const k=(j+1)%rim.length;
  solids.push([[rim[j],rim[k],inside[k],inside[j]],-.55,.75]);
  solids.push([[scaleRim(1.04)[j],scaleRim(1.04)[k],scaleRim(.735)[k],scaleRim(.735)[j]],.75,.89,'rock']);
}

// Three projecting buttresses on the exposed side of the north tower.
// Two storeys of stepped masonry, a court stair and timber threshold.
for (const x of [7.7,13.45,21.3]) {
  const y=66.9-.081*(x-7.7);
  block(x,y,1.64,2.9,-4.6,-2,4.2);
  block(x,y-.26,1.35,2.95,-4.6,4.2,9.95);
  block(x,y-.26,1.56,3.1,-4.6,9.95,10.19,'rock');
}
block(9.56,55.83,2.75,2.2,-4.6,-1,3.8);
block(9.61,56.62,1.54,.42,-4.6,3.8,6.2,'wood');
block(9.61,56.59,2.04,.52,-4.6,6.2,6.52);
block(4.16,-10.74,1.86,.67,-12,-.1,2.54,'wood');
block(4.16,-10.74,2.23,.73,-12,2.54,2.83);
block(5.48,-44.4,1.49,.67,1.5,-.1,2.38,'wood');
block(5.48,-44.4,1.97,.74,1.5,2.38,2.7);
block(11.74,-61.2,1.53,3.7,1.5,-1.2,8.05);
block(11.74,-61.2,1.74,3.91,1.5,8.05,8.29,'rock');

// Slabs of exposed rock break through the turf at the flanks and tips.
for (const [x,y,w,d,a,h] of [[-22,18,3.9,14,-16,1.15],[-13.8,32.4,3.4,9,-45,1.03],
  [-4.8,53,3.8,13,-22,1.45],[21.8,37,3.1,23,-6,1.27],[17.7,-4,3.2,12,-11,.92],
  [17.7,-36,3.5,16,-5,.69],[14.3,-56,3.8,13,2,1.51],[-3,-55,3.5,16,5,1.26],
  [4,-70.5,9,3.1,6,.77],[19,69.8,12,3.2,-3,.98],[-8,17,4.5,2.9,32,.56]]){
  for(let j=0;j<3;j++)block(x+j*.19,y-j*.23,w*(1-.24*j),d*(1-.15*j),a+3*j,-6,h*(j+1)/3,'rock');
}

export default {
  period:'Around 1290', stone:'#cfd3ce', terrain:'ridge', radius:[33,80],
  walls,solids,pool:[scaleRim(.79),.32],
  towers:[
    ['D',16.38,61.75,11.1,20.6,12.35,85.4],
    ['round',-12.63,5.45,9.76,9.76,10.4],
    ['square',6.06,-18.52,10.64,14.48,14.35,-12],
    ['D',5.47,-57.38,12.64,22.45,11.8,1.5],
  ],
  gates:[[-16.1,-15.3,5.9,3.84,6.65,-26,-2,2.38],[-5.9,-1.85,5.15,3.6,7.2,-47,0,2.55]],
  halls:[
    [-11.36,26.84,10.65,6.14,4.6,45,0,'service'],
    [-1.27,37.35,10.45,5.82,6.8,66,0,'hall'],
    [14.56,34.18,8.1,4.84,4.28,-95,0,'timber'],
    [-9.95,-11.77,4.55,4.42,3.37,143, -1.63,'service'],
  ],
  ditches:[
    [13.1,77.5,30.4,72.7,5.95,4.2],[.2,-78.2,19,-80.1,7.8,5.5],
    [-28,-38,-16.3,-39.1,9.5,5.7],[-25.4,-16.7,-12.6,-23.2,5.73,4.5],
    [-15,-1.98,-7.3,-8.76,4.5,3.45],
    [-15.5,-33.1,-2.3,-34.8,5.7,5.2],[16.7,-36,28.8,-37.9,5.7,5.2],
  ],
  paths:[
    [5.4,7.8,6.4,32.8,2.65],
    [-32,-46,-27,-34,3.2,-8.1,-5.2],[-27,-34,-21.26,-25.9,2.8,-5.2,-2,'steps'],
    [-21.26,-25.9,-19.57,-22.42,2.6,-2,-2],
    [-19.57,-22.42,-16.94,-17.03,2.53,-2,-2,'bridge',-4.22],
    [-16.94,-17.03,-15.26,-13.58,2.15,-2,-2],
    [-15.26,-13.58,-10.81,-6.43,2.52,-2,0,'steps'],
    [-10.81,-6.43,-7.22,-3.08,2.52,0,0,'bridge',-4.28],
    [-7.22,-3.08,-1.3,2.43,2.28],[-1.3,2.43,5.4,7.8,2.4],
    [5.4,7.8,4.17,-11.4,1.8],[5.86,19.35,-4.6,20.1,1.65],[-4.6,20.1,-9.2,24.67,1.65],
    [6.4,32.8,1.39,36.16,1.73],[6.4,32.8,12.15,34.39,1.58],
    [6.4,32.8,8.86,45.95,2.14],[8.86,45.95,9.58,54.81,2.38,0,3.8,'steps'],
    [5.56,-44.39,7.5,-33.2,1.55],[7.5,-33.2,6.7,-25.74,1.55],
  ],
  details:[
    ['barrels',-5.2,24.8,12],['cart',10.04,22.7,-18],['barrels',11.87,40,15],
    ['fire',-9.37,13.34],['barrels',10.68,-41.35],['flag',5.3,-19.2,20,14.35],
  ],
  views:[
    ['ridge','The Dysynni ridge',[-120,-81,92],[2,1,3],
      'Llywelyn ap Iorwerth began building here in 1221. Look for the two rounded ends of the castle. Each tower fits its own spur of rock.'],
    ['approach','The first drawbridge',[-24.7,-30.3,2.15],[-15.35,-13.3,1.3],
      'The climb breaks at a cut in the rock. Beyond the first bridge the way turns under the round tower. Use Settings to raise the two timber decks. Their exact construction is uncertain.'],
    ['barbican','Under the round tower',[-13.56,-10.67,.83],[-6,-1.02,3.27],
      'From this tiny outer court a second bridge leads to the inner gate. The gates may have had portcullises. Their lifting arrangements are conjectural.'],
    ['water','Well or cistern?',[4.45,6.92,2.87],[-1.87,11,1.08],
      'The basin lies just inside the entrance. Its outline follows the stonework on the plan. Did it collect rainwater or reach a spring?'],
    ['court','The north stair',[5.89,26.9,1.72],[10.9,54.9,5.6],
      'A stair projects from the north tower into the courtyard. The low walls along the sides of the ward give clues to the buildings shown here. Their uses are uncertain.'],
    ['middle','Where did the ward end?',[13.2,57.8,16.4],[4,-15,6.8],
      'The rectangular tower closes the view down the courtyard. An older ditch crosses the ridge behind it. The castle may once have ended here.'],
    ['yard','Across the older ditch',[40,-39,27],[5,-36,4.3],
      'Cadw’s plan dates the linking walls to the years after the English capture in 1283. The date of the southern tower itself remains open.'],
    ['spur','The southern spur',[21,-92,11],[5,-58,5.15],
      'A second ditch cuts the far end of the ridge. The broad curve of this tower faces along the rock, while its northern counterpart turns across it.'],
    ['plan','Four towers on the rock',[3,-.1,227],[3,0,0],
      'The ridge runs up the screen. North lies about 32° to the left of the top. Find the round tower beside the entrance, then follow the narrowing walls to the ditch yard.'],
  ],
};
