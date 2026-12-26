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
  ['D',.6,-36.1,5.3,4.7,5.6],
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
// Courtyard elevation, Ashbee pp. 198–99. Closed shutters are applied
// to the shell. Shallow segmental heads contrast with the round door.
for (const floor of [5.89,12.28]) {
  block(11.55,0,.46,15.75,floor-.2,floor);
  for (const y of [-5.5,0,5.5]) {
    const sill=floor+1.14, head=sill+(floor>10?3:2.46);
    block(11.44,y,.71,2.52,sill-.17,sill);
    for (const s of [-1,1]) block(11.5,y+s*1.06,.53,.23,sill,head);
    for (let i=-6;i<=6;i++) {
      const h=head+.34*(1-(i/6)**2);
      block(11.58,y+i*.15,.32,.147,sill,h,'wood');
      block(11.49,y+i*.168,.58,.171,h,h+.24);
    }
    block(11.41,y,.29,.14,sill,head+.36);
    for (const z of [sill+.41,head-.39]) block(11.38,y,.13,1.88,z,z+.12,'wood');
  }
}
for (let i=-7;i<=7;i++) {
  const crown=7.69+Math.sqrt(.75**2-(i*.1)**2);
  block(11.58,2.92+i*.1,.31,.099,5.89,crown,'wood');
  block(11.47,2.92+i*.113,.55,.114,crown,crown+.24);
}
for (const s of [-1,1]) block(11.47,2.92+s*.85,.55,.22,5.89,7.96);

// The two rectangles on Cadw's plan are tower-like bridge piers.
// Keep roads and gate pads off the cut so daylight passes below the arch.
for (const [x,w,d] of [[42.2,5.6,5],[51.1,5.2,6.4]]) {
  block(x,0,w,d,-12,-.25);
  block(x,0,w+.18,d+.18,-.46,-.25);
  block(x,0,w,d,-.25,0);
  for (const s of [-1,1]) {
    block(x,s*(d/2-.32),w,.64,0,.79);
    for (const k of [-1,0,1]) {
      block(x+k*(w/2-.54),s*(d/2-.32),1.08,.64,.79,1.62);
      block(x+k*(w/2-.54),s*(d/2-.32),1.14,.71,1.62,1.74);
    }
  }
}
for (let i=0;i<35;i++) {
  const dx=(i-17)*.1;
  block(46.75+dx,0,.1,4.5,-2.27+Math.sqrt(1.75**2-dx**2),-.21);
}
block(46.75,0,3.5,4.55,-.21,0);
for (const s of [-1,1]) {
  block(46.75,s*2,3.5,.49,0,.89);
  block(46.75,s*2,3.5,.56,.89,1);
}

// The plan marks a pentise along the hall. Its framing and pitch are inferred.
for (let i=0;i<=7;i++) {
  const y=-2.48+i*2.86;
  block(-8.33,y,.36,.36,-.1,.28);
  block(-8.33,y,.19,.19,.28,2.71,'wood');
}
block(-8.33,7.53,.24,20.4,2.58,2.79,'wood');
for (let i=0;i<20;i++) block(-8.08-i*.147,7.53,.17,20.62,2.79+i*.043,2.9+i*.043,'tile');

// Approximate the winding defended ascent in short level and rising sections.
const ascent = [
  [-49,71.2,-22],[-49,63,-22],[-50.5,44,-18.5],[-51.2,34,-18.5],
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
// Carry the cut platforms back into the scarp with broken rock skirts.
for (const [x,y,z] of [[-49.65,18.7,-1.25],[-51.35,4.6,-.55]]) {
  const shelf=[ [x,y-1.56],[x+.55,y-2.08],[x+3.94,y-2.08],
    [-41,y-3.12],[-40,y+3.56],[x+3.6,y+2.05],[x+.29,y+2.05],[x,y+1.47] ];
  for (let i=0;i<6;i++) {
    const bottom=z-2.5*(i+1);
    solids.push([shelf.map(([u,v])=>[u-i*.11,y+(v-y)*(1+i*.32)]),bottom,bottom+2.5,'rock']);
  }
}

export default {
  period: 'Around 1330',
  stone: '#dbded5',
  terrain: 'coast',
  radius: [47,54],
  water: [-68,0,-100,-24],
  walls, towers, solids,
  gates: [
    [19.7,0,4.65,16,19.55,90,0,3], [34.55,0,4.15,2.45,6.55,90,0,2.9],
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
  ditches: [[46,-35,46,38,20,8],[42,-44,-6,-44,10,6]],
  paths: [
    [-7,0,8,0,3.5],[8,0,35.8,0,2.72],[35.8,0,39.4,0,2.86,0,0,'bridge',3.6],
    [53.7,0,58,0,3.3,0,0,'bridge',4.3],[58,0,64,0,3.6],
    [-49,71.2,-49,74.8,2.35,-22,-22,'bridge',3.6],[-49,74.8,-49,77,2.4,-22,-22],
    [0,0,0,40,1.81],[-7,0,-8,7.6,2],[-8,7.6,-10.8,7.6,2],
    [-7,0,-7,-20.8,1.95],[-7,-19,-12.3,-23,1.8],[-12.3,-23,-12.3,-39,1.78],
    ...seaPaths,
  ],
  details: [
    ['well',12,22.4],['cart',4.3,10,26],['barrels',7,17],['barrels',-9,-14],
    ['flag',11.7,10.85,30,23.5],
  ],
  history: {
    crag: 'In the spring of 1283, officers of Edward the First began work here as the English king conquered Gwynedd. Imagine the sound two summers later. Hundreds of labourers were paid to dig into solid rock on the two sides where an army could most easily approach. Follow that pale cut round the corner. By the time the men began digging, the builders had already settled the outline of the castle.',
    way: 'Imagine carrying a sack from the landing, with the cliff at one shoulder and a wall between you and the drop. In 1294, during the rising led by Madog ap Llywelyn, English garrisons on this coast needed supplies by sea. Some of the ships came from Ireland. Afterwards the Crown strengthened Harlech’s water gate. The two shelves cut into the rock above the climb could have carried engines to defend it.',
    bridge: 'The crossing you see here was still quite new in 1330. For decades a wooden bridge had served the castle. In the early thirteen twenties the builders went down into the ditch to put up two great stone supports. Picture yourself halfway across, standing on the arch between them. If the guards raised both wooden decks now, you could reach neither the gate ahead nor the town behind.',
    tunnel: 'Look up between the arches. Three separate portcullises could drop across this passage. Here just one moves. Two of the grilles would have risen through the floor of a chapel above your head. Imagine trying to find room for the ropes beside the altar. Fixings survive in the chapel vault, but exactly how the guards lifted those heavy frames is still a puzzle.',
    ward: 'Find the doorway just to the left of centre. That slight break in the pattern of windows marks the way into a suite of heated rooms. There was another suite above, with its own chapel and doors opening onto the wall walks. The constable may have lived on the lower floor. It is much harder to put a name to the people who slept upstairs.',
    hall: 'Trace the line of roofs towards the kitchen at the south end. A buttery and pantry occupied the space between the kitchen and the hall. Now look for the narrow strip of shelter on posts. A covered passage called a pentise ran along this side of the courtyard. Imagine carrying dishes here in a winter downpour. We can trace the shelter on a plan, though its timberwork has gone.',
    north: 'With the chapel on your left, look across the path to the bakehouse. The castle well lay a little further to the right, close against the north wall. Straight ahead, beyond the little gate and its pair of towers, lies a much larger stretch of bare rock. Around 1295 the builders carried a low wall around that ground too. It extended beyond the defences shown here.',
    plan: 'Find the four corner towers and follow the wall between them. The pair on the right stand further apart, leaving room for the great gatehouse. Now imagine that courtyard in different hands. In 1404, some seventy years after the scene we have explored, Owain Glyndŵr took Harlech. For the next five years a castle built to secure an English conquest served as a centre of Welsh government.',
  },
  views: [
    ['crag','Above the crag',[111,-102,81],[-4,3,5],
      'The gatehouse faces the town. Beyond the high inner walls, a much lower circuit follows the edge of the rock.'],
    ['way','Way from the Sea',[-100,75,35],[-36,18,-4],
      'Ships once brought supplies to the foot of the rock. Follow the protected climb from the water gate towards the south wall. The waterline is conjectural.'],
    ['bridge','The ditch crossing',[59,-25,8],[43,0,3.4],
      'Two rectangular piers carry a stone arch across the ditch. The timber drawbridges at either end could break the road from town.'],
    ['tunnel','Between the drums',[32.2,.4,1.7],[13,0,2.2],
      'The passage runs for sixteen metres. Slots in its vault record the successive barriers attackers would have faced.'],
    ['ward','Gatehouse stairs',[-10,1,5.8],[11.7,0,8.4],
      'The courtyard stair took visitors above the gate passage. The narrow towers behind the great drums carried spiral stairs higher still.'],
    ['hall','Hall and kitchen',[6,-8,1.7],[-15,2,4],
      'The kitchen and stores stood along the same wall as the great hall. Their foundations tell us more about the rooms than their lost roofs.'],
    ['north','The north postern',[1.8,8,1.72],[0,27,3.2],
      'The narrow way out passes between the chapel and bakehouse, then through a second gate to Castle Rock.'],
    ['plan','Two circuits',[0,-.1,143],[0,0,0],
      'North is up. Compare the close spacing of the walls on the west with the long succession of gates on the east.'],
  ],
};
