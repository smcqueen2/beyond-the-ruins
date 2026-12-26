// Local metres, east/north, zero at the court. See README for the plan frame.
const walls = [];
function curtain(points, height, thickness) {
  for (let i = 1; i < points.length; i++) {
    walls.push([...points[i-1], ...points[i], height, thickness]);
  }
}
// The western towers are closer together than the towers facing the town.
curtain([[-21,-22],[-21,22]], 12.4, 2.5);
curtain([[-17.5,24.3],[-2.1,25.6]], 12.4, 2.45);
curtain([[2.1,26],[19,27.5]], 12.4, 2.45);
curtain([[-18,-26.2],[-14.4,-26.5]], 12.4, 2.6);
curtain([[-10.2,-26.8],[19,-28.8]], 12.4, 2.6);
for (const sign of [-1,1]) curtain([[21,11.45*sign],[21,25*sign]], 12.4, 3.15);

// The outer circuit turns in towards the bridge at its eastern end.
curtain([[34.6,3.8],[34.6,6.7],[28.1,23],[30.2,26],[31.1,30],
  [30.1,34],[27.2,37.1],[22.6,38.5],[18,37.9],[2.4,35.2]], 4.8, 1.22);
curtain([[-2.4,34.9],[-17,32.9],[-21,33.3],[-25.7,32.3],[-28.8,29.7],
  [-30,25.3],[-29.4,21.5],[-31.1,9],[-31,-19],[-30.5,-27],
  [-29,-31],[-26,-33.7],[-22,-35],[-14.6,-35.3]], 4.8, 1.12);
curtain([[-10,-35.5],[20.6,-37.6],[24.2,-37.2],[27.5,-35.4],[29.5,-32.6],
  [30.5,-29.5],[29.9,-26.5],[28,-23.5],[33.7,-8.2],[34.6,-3.8]], 4.8, 1.08);

const towers = [
  ['round',-22,-26.5,10.6,10.6,15.8], ['round',-22,25.3,10.1,10.1,15.1],
  ['round',22.3,-29.5,11,11,16.1], ['round',22.3,29.6,11,11,16.1],
  ['D',0,-36.1,5.3,4.7,5.6],
];
const solids = [];
function block(x,y,w,d,base,top,material='stone') {
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],base,top,material]);
}
for (const s of [-1,1]) {
  towers.push(['D',21.05,s*6.93,9.25,18.7,19.6,90], ['round',11.7,s*10.85,6.5,6.5,23.5],
    ['D',35,s*2.83,2.7,3.5,7.5,90], ['D',s*3.5,36.1,4.3,4.8,6.2,180]);
  // Twin chimney plinths. Short polygonal flues approximate the ashlar shafts.
  block(17.4,s*7.6,2.45,2.45,19.4,20.7);
  for (const a of [-.5,.5]) for (const b of [-.5,.5]) {
    const ring = Array.from({length:8}, (_,i) => [17.4+a+.39*Math.cos(i*Math.PI/4),
      s*7.6+b+.39*Math.sin(i*Math.PI/4)]);
    solids.push([ring,20.7,22.25]);
  }
}

// The final flight is carried above the passage. Keep the central lane clear.
for (let i=0; i<20; i++) {
  const z=(i+1)*.19;
  block(1.2+.31*i+(i>=10?1:0),-3.1,.31,1.95,0,z);
}
block(4.645,-3.1,1,1.95,0,1.9);
block(9.2,-3.1,1.91,1.95,0,3.8);
for (let i=0; i<11; i++) block(9.2,-1.943+i*.363,1.91,.363,3.34,3.99+.19*i);
block(9.98,2.92,3.45,2.12,0,5.89);
block(11.63,2.92,.15,1.33,5.89,8.31,'wood');

// Approximate the winding defended ascent in short level and rising sections.
const ascent = [
  [-49,72,-22],[-49,63,-22],[-50.5,44,-18.5],[-51.2,34,-18.5],
  [-52.7,15,-15],[-53.5,4,-15],[-49,-7,-11.5],[-43,-13,-8],
  [-42,-22,-8],[-41,-30,-6],[-37,-38,-4],[-32,-41,-2],[-26,-39,0],[-21,-39,0],[-12.3,-39,0]
];
const seaPaths = [];
for (let i=1; i<ascent.length; i++) {
  const [x,y,z]=ascent[i-1], [u,v,w]=ascent[i];
  seaPaths.push([x,y,u,v,2.65,z,w,z===w?'road':'steps']);
  // Face the exposed side of the way with a stepped retaining wall.
  const length=Math.hypot(u-x,v-y), dx=(v-y)/length, dy=(x-u)/length;
  const pt=(f,d)=>[x+(u-x)*f+dx*d,y+(v-y)*f+dy*d];
  const count=Math.max(1,Math.round((w-z)/.45));
  for (let j=0; j<count; j++) {
    const a=j/count, b=(j+1)/count;
    solids.push([[pt(a,1.43),pt(a,2.2),pt(b,2.2),pt(b,1.43)],-26,z+(w-z)*b+1.9]);
  }
}
// Two cut platforms above the Way. The engine types are unknown.
block(-47.75,18.7,3.8,4,-26,-1.25,'rock');
block(-49.45,4.6,3.8,4.4,-26,-.55,'rock');

export default {
  period: 'Around 1330',
  stone: '#dbded5',
  terrain: 'coast',
  radius: [47,54],
  water: [-68,0,-100,-24],
  walls, towers, solids,
  gates: [
    [19.7,0,4.65,16,19.55,90,0,3], [34.55,0,4.15,2.45,6.55,90,0,2.9],
    [42.2,0,5,5.6,7.8,90,0,3], [51.1,0,6.4,5.2,8.7,90,0,3],
    [0,25.8,4.5,2.45,12.4,185,0,2], [0,35,4.85,1.65,5.2,180,0,2],
    [-12.3,-26.65,4.5,2.6,12.4,-4,0,1.9], [-12.3,-35.4,4.8,1.8,5.2,-3,0,2],
    [-49,69,5.4,4.3,6.7,180,-22,2.4], [-42,-21.5,4.8,3.8,5.4,180,-8,2.25],
  ],
  halls: [
    [-15.15,7.6,21.6,8.6,7.1,90,0,'hall'],
    [-15.15,-7.25,6.6,8.6,4.35,90,0,'service'],
    [-15.15,-15.7,9.55,8.6,5.3,90,0,'service'],
    [-5.45,20.4,9.45,5.7,6.4,0,0,'chapel'],
    [5.9,21.4,8.5,5.3,4.4,0,0,'service'],
    [-3.5,-23.1,12.2,4.55,5.2,180,0,'hall'],
    [8.25,-23.9,10,4.9,4.4,180,0,'service'],
  ],
  ditches: [[45,-35,45,38,15,8],[42,-44,-6,-44,10,6]],
  paths: [
    [-7,0,8,0,3.5],[8,0,35.8,0,2.72],[35.8,0,39.4,0,3.25,0,0,'bridge'],
    [39.4,0,45,0,2.9],[45,0,48.5,0,3.3,0,0,'bridge'],[48.5,0,53.7,0,2.9],
    [53.7,0,58,0,3.3,0,0,'bridge'],[58,0,64,0,3.6],
    [0,0,0,40,1.81],[-7,0,-8,7.6,2],[-8,7.6,-10.8,7.6,2],
    [-7,0,-7,-20.8,1.95],[-7,-19,-12.3,-23,1.8],[-12.3,-23,-12.3,-39,1.78],
    ...seaPaths,
  ],
  details: [
    ['well',12,22.4],['cart',4.3,10,26],['barrels',7,17],['barrels',-9,-14],
    ['flag',11.7,10.85,30,23.5],
  ],
  views: [
    ['crag','Above the crag',[111,-102,81],[-4,3,5],
      'The gatehouse faces the town. Beyond the high inner walls, a much lower circuit follows the edge of the rock.'],
    ['way','Way from the Sea',[-100,75,35],[-36,18,-4],
      'Ships once brought supplies to the foot of the rock. Follow the protected climb from the water gate towards the south wall. The waterline is conjectural.'],
    ['bridge','The ditch crossing',[65,-10,10],[30,0,6],
      'Two rectangular towers strengthened this crossing in 1323–24. The short timber spans between them are one possible arrangement.'],
    ['tunnel','Between the drums',[32.2,.4,1.7],[13,0,2.2],
      'The passage runs for sixteen metres. Slots in its vault record the successive barriers attackers would have faced.'],
    ['ward','Gatehouse stairs',[-9,1,4.7],[11.7,0,9],
      'The courtyard stair took visitors above the gate passage. The narrow towers behind the great drums carried spiral stairs higher still.'],
    ['hall','Hall and kitchen',[6,-8,1.7],[-15,2,4],
      'The kitchen and stores stood along the same wall as the great hall. Their foundations tell us more about the rooms than their lost roofs.'],
    ['north','The north postern',[1.8,8,1.72],[0,27,3.2],
      'The narrow way out passes between the chapel and bakehouse, then through a second gate to Castle Rock.'],
    ['plan','Two circuits',[0,-.1,143],[0,0,0],
      'North is up. Compare the close spacing of the walls on the west with the long succession of gates on the east.'],
  ],
};
