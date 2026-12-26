// Court datum 0. Local north is along the sheet towards the smaller gate.
// Plan scale 23.6 px/m, origin (2050,1660). See README for orientation.
const walls = [], solids = [], ditches = [];
function run(points,h,d) {
  for(let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,d]);
}
// Run counterclockwise so the parapets protect the outside of each walk.
run([[-14.4,18],[-14.4,-14],[-5.1,-14]],10.6,2.05);
run([[1.9,-14.1],[11.5,-14.4],[15.1,-13.5],[15.3,18],[-.4,16.2]],10.6,2.05);
run([[-5.4,16.2],[-14.4,16.6]],10.6,2.05);
run([[-6.5,44],[-12,41.6],[-18,38.5],[-23,34.9],[-26.5,31.4],
  [-29.5,26.3],[-32,21],[-34,15],[-35.2,9],[-35.8,0],[-35.3,-6],
  [-34,-11],[-32,-15],[-28,-21],[-22.6,-30.8],[-18.3,-34.2],
  [-13.3,-37.2],[-9,-38.6],[-5,-39.4]],6.9,1.86);
run([[14.1,-37],[15,-31],[14.1,-18.1]],7.6,2.36);
run([[14.8,19],[13.6,28],[12.3,35],[10.3,44.5],[-.4,44.7]],6.9,1.85);
// A low secondary line below the east wing. Its course is partly lost.
run([[19.8,-8.8],[20,11.7],[15.5,17]],4.55,1.08);
const ditch = [[19,54],[-8,55],[-24,47],[-36,36],[-43,20],[-47,3],
  [-46,-12],[-39,-26],[-30,-39],[-19,-46],[-7,-50],[5.9,-58],[20,-59]];
for(let i=1;i<ditch.length;i++) ditches.push([...ditch[i-1],...ditch[i],10.6,3.4]);

const towers = [
  ['round',-16.5,-15.2,10.4,10.4,16.6], ['round',-16.1,18.6,10.2,10.2,16],
  ['round',11.3,-17.9,9.3,9.4,16.8], ['round',13.4,18.8,9.4,9.9,16.6],
  ['D',-22.5,-31.55,6.8,6.9,9.6,-48], ['D',-37.6,-.9,7,7.6,10,-93],
  ['D',-26.7,31.2,5.8,6.6,9.2,-149], ['D',11,45.2,5.5,5.9,9.4,154],
  ['D',-6.15,46.4,4.56,6.25,9.2,180], ['D',.95,46.85,4.56,5.9,9.2,180],
  // The two projecting drums have substantial rectangular backs.
  ['D',-.36,-44.04,8.68,17.32,15.2], ['D',12.16,-43.54,8.68,16.32,15.2],
  ['square',-5.7,-42.5,3.25,12.55,14.3], ['square',-5.45,-37.6,3.7,3.7,18.35],
  ['round',15.46,-42.5,4.1,4.1,15.3],
];
// Spiral stair heads and the paired projections of the north-west tower.
for(const [x,y,z] of [[-13.6,-12.7,16.6],[-12.65,16.9,16],[9,-15,16.8],[10.4,16.8,16.6]]) {
  towers.push(['polygon',x,y,2.85,2.85,2.12,0,z]);
}
towers.push(['round',-15.6,14.6,2.88,2.88,14.3]);

function block(x,y,w,d,z,h,m='stone',a=0) {
  const c=Math.cos(a),s=Math.sin(a);
  solids.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>
    [x+(u*w*c-v*d*s)/2,y+(u*w*s+v*d*c)/2]),z,h,m]);
}
// The chapel projects over the scarp. Faceted east end with stepped spurs
// and two levels of pale window surrounds on the three exposed faces.
const chapel=[[15.5,-16.8],[22,-16.8],[25.45,-14.25],[25.45,-9.94],[22,-8.1],[15.5,-8.1]];
solids.push([chapel,-4,12.2]);
for(let i=0;i<5;i++){
  const [x,y]=chapel[i], [u,v]=chapel[i+1], a=Math.atan2(v-y,u-x), l=Math.hypot(u-x,v-y);
  const band=(dx,dy,w,d,z,h,m)=>block((x+u)/2+dx*Math.cos(a)+dy*Math.sin(a),
    (y+v)/2+dx*Math.sin(a)-dy*Math.cos(a),w,d,z,h,m,a);
  band(0,0,l+.18,.65,12.18,12.99);
  band(0,0,l+.26,.78,12.99,13.13,'rock');
  band(0,0,l+.12,.27,6.46,6.64);
  if(i===0||i===4)continue;
  for(const [z,h,w] of [[3.4,1.24,.41],[7.41,2.62,.84]]) {
    band(0,.04,w+.35,.15,z-.15,z+h+.12,'lime');
    band(0,.12,w,.09,z,z+h,'tile');
    band(0,.1,w+.58,.31,z-.19,z,'lime');
    for(let t=0;t<5;t++){
      const b=w*Math.sqrt(1-t/5);
      band(0,.04,b+.35,.15,z+h+t*.11,z+h+t*.11+.13,'lime');
      band(0,.12,b,.09,z+h+t*.11,z+h+t*.11+.116,'tile');
    }
    if(h>2)band(0,.18,.077,.1,z,z+h+.13,'lime');
  }
}
for(const y of [-14.2,-10])for(let i=0;i<4;i++)
  block(25.36,y,3.5-i*.83,1.02-i*.1,-4,1.74+1.6*i);
block(20.3,-18.4,4.05,3.9,-2,9.3);
// Court stair and landing to the elevated great hall entrance.
for(let n=0;n<20;n++)block(4.55,-6.15+n*.29,1.75,.29,-.3,.18*(n+1));
block(5.55,.53,3.75,1.78,-.3,3.6);
// A flight beside the passage rises into the south curtain.
for(let i=0;i<21;i++)block(-5.85,-5.86-i*.31,1.48,.31,-.2,.18*(i+1));
block(-5.85,-12.7,1.49,1.08,-.2,3.78);
// The raised leaf fits between projecting cheeks. Keep the opening clear
// to 5.45 m, including the underside of the leaf as it turns.
for(const s of [-1,1])
  block(5.9+s*2.36,-50.64,1.08,.82,-2,5.45);
block(5.9,-50.64,5.8,.82,5.45,11.78);
block(5.9,-50.71,5.85,.93,5.45,5.74,'rock');
// Model the two central lights in relief. The three machicolations above
// have open throats between the outer arch band and the gatehouse face.
for(const z of [6.45,10.05]){
  block(5.9,-51.09,1.12,.25,z-.15,z,'rock');
  for(const s of [-1,1])block(5.9+s*.41,-51.075,.18,.21,z,z+1.4);
  block(5.9,-51.064,.64,.045,z,z+1.4,'tile');
  for(let i=0;i<6;i++){
    const w=.64*Math.sqrt(1-(i/6)**2);
    block(5.9,-51.064,w,.045,z+1.4+i*.067,z+1.47+i*.067,'tile');
  }
}
for(let i=0;i<=3;i++)for(let j=0;j<4;j++){
  const depth=1.24+.39*j;
  block(3.2+i*1.8,-50.29-depth/2,.36+j*.054,depth,11.78+j*.39,j===3?15.14:12.17+j*.39);
}
for(const x of [4.1,5.9,7.7]){
  for(let j=-7;j<=7;j++){
    const rise=.36*Math.sqrt(1-(j/7.5)**2);
    block(x+j*.12,-52.38,.12,.66,13.22+rise,13.7);
  }
  block(x,-52.38,.9,.66,15.8,16.79);
  block(x,-52.38,1,.76,16.79,16.93,'rock');
}
block(5.9,-52.38,5.94,.66,13.7,15.8);
block(5.9,-52.38,6.03,.78,15.69,15.81,'rock');
// External stair and landing against the east link wall, after the
// courtyard photograph. Neither the riser count nor its date is secure.
for(let i=0;i<29;i++)block(12.74,-25.83-i*.29,1.57,.29,-.2,.18*(i+1));
block(12.74,-34.95,1.57,1.72,-.2,5.22);
for(const s of [-1,1])block(12.74+s*.66,-35.36,.23,.32,5.22,7.31);
block(12.74,-35.36,1.62,.35,7.31,7.6,'rock');
block(12.74,-35.36,1.1,.13,5.22,7.31,'wood');
for(const z of [5.6,6.91])block(12.74,-35.28,1.04,.052,z,z+.087,'rock');
for(const x of [-.8,12.8]){
  block(x,-40,1.5,1.4,15,17.44);
  block(x,-40,1.72,1.6,17.44,17.7);
}
// Parallel parapets of the narrow stone approach to the north gate.
for(const x of [-4.4,-.8])block(x,51.1,.76,4.88,-4,1.27);
block(-2.6,51.1,3.12,4.88,-4,.08);

export default {
  period:'Around 1430',stone:'#ddd9ce',terrain:'hill',radius:[45,62],water:[35,0,90,-9,22],
  walls,towers,solids,ditches,
  roofs:[[20.3,-18.4,4.05,3.9,9.3,2.35],[20.3,-18.4,3.9,4.05,9.3,2.32,90]],
  halls:[[11.3,.53,25.75,8.3,7.14,-90,3.6,'hall']],
  gates:[
    [5.9,-43.05,5.72,14.7,15.14,0,0,2.88],
    [-1.6,-12.2,7,5.5,10.6,0,0,2.7],[-2.9,16.2,5.05,2.14,10.6,180,0,2.45],
    [-2.6,46.15,4.6,5.22,8.42,180,0,2.65],
  ],
  paths:[
    [-2.3,-6,-2.3,10,2.6],[-2.3,-6,-1.6,-9.5,2.36],[-1.6,-9.5,-1.6,-19,2.4],
    [-1.6,-19,5.9,-32,2.96],[5.9,-32,5.9,-50.4,2.78],
    [5.9,-50.4,5.9,-63,3.05,0,0,'bridge',4.42],[5.9,-63,5.9,-73,3.2],
    [-2.3,10,-2.9,14,2.24],[-2.9,14,-2.6,48.8,2.24],
    [-2.6,53.5,-2.6,59,2.96,0,0,'bridge'],[-2.6,59,-2.6,69,2.72],
    [-2.3,-6,4.55,-6.4,1.72],[-1.6,-19,-11,-25,2.18],[-11,-25,-24,-18,2.14],
    [-24,-18,-26,11,2.18],[-26,11,-19,26,2.13],[-19,26,-2.7,30,2.1],
  ],
  details:[['barrels',5.5,5.2],['cart',-9,6.3,24],['barrels',-11,9.7],['cart',-21,-12,70],
    ['tent',-29,-5,58],['barrels',-30,1],['flag',12.5,-45,30,15.2]],
  history:{
    crescent:'Imagine the view three centuries earlier. A timber fence crowns a bank of earth and the ground falls sharply away towards the Gwendraeth Fach. Near the limit of the tide, that drop gave the first builders a ready defence. The Welsh prince Rhys ap Gruffydd, known as the Lord Rhys, held Kidwelly for a time. The castle he knew would have looked very different from this one.',
    south:'Look up between the two drums. The three little arches carry stonework out beyond the face of the gate, leaving gaps underfoot. A defender standing there could drop a stone almost straight down onto the bridge. Lower down, a room behind the wall housed the outer portcullis gear. It probably held the winding mechanism that lifted the end of the bridge into the recess above the doorway.',
    turn:'Imagine the rattle of wheels as a cart comes out of the long gate passage. For a moment the driver has to steer across the open ground beneath the inner wall. The round towers ahead belong to a much earlier campaign. Pain de Chaworth began building this stone enclosure in the twelve seventies. For a time, its towers may have looked out over a timber fence.',
    hall:'Picture a guest climbing out of the bustle of the yard for a meal upstairs. The long roof covers more than one room. At the northern end, a private chamber called the solar offered somewhere to withdraw from the company in the hall. Beneath their feet were rooms where the household could keep supplies close at hand. Much of this range has vanished, leaving the layout easier to recover than the view.',
    chapel:'From the hall the household could reach a chapel high above the slope. Notice how the walls turn in short faces at the eastern end. Daylight could reach the altar from several directions, catching the pale window edges. Inside, a pair of stone basins let the priest wash at the altar. Outside, the broad feet of the buttresses give a clue to the difficulty of building so close to the drop.',
    west:'Imagine standing on one of the inner towers while the masons worked below. Every course they laid on the outer wall hid a little more of the ground beyond it. The builders eventually carried the corner towers higher. Down at the ditch, the smaller towers bulge out past the curve of the wall. A guard there could look back along the foot of the neighbouring stretch of stonework.',
    north:'Stand at the end of the bridge and follow the two stone sides of the causeway with your eye. They funnel everyone towards the narrow space between the towers. Beyond lies a second crossing of sorts, across the open ward to another guarded arch. In later years a bakehouse stood close to this route. We have left it out of the scene because it probably belongs to a younger castle.',
    lodgings:'Imagine hearing the gate move beneath the floor during supper. The crew working the inner portcullis could do so from the hall itself. Higher up, private rooms gave the constable or lord space to withdraw. Deep below, a chamber shaped like a beehive in the eastern tower has been identified as a dungeon. A single building could house people in authority and the people they held captive.',
    plan:'Trace the four corners of the inner ward, then follow the outside wall round to the river. The two outlines tell different parts of the story. The curve preserves the line of the earliest bank. The square records a decision to build afresh inside it. Later builders found room for a great gabled range in the strip to the west, still open here in the early fifteenth century.',
  },
  views:[
    ['crescent','Above the Gwendraeth',[-86,-124,93],[-7,-4,3],
      'The outer wall bends around the footprint of an early earth bank. On the far side the river bluff guarded the castle.'],
    ['south','The Great Gatehouse',[10,-76,4.3],[5.9,-49,7.7],
      'Builders finished this entrance in 1422 after the siege of 1403 interrupted work. Look for the projecting stonework above the bridge.'],
    ['turn','A turn in the road',[5.7,-33.9,1.73],[-1.6,-14,5.2],
      'The route turns to the left beyond the gatehouse. Another portcullis guarded the opening between the two tall corner towers.'],
    ['hall','The first-floor hall',[-11.3,-5.5,1.68],[9,.2,5.8],
      'Steps led up from the yard to the hall. Its foundations survive, but the height of the roof and the arrangement of the stairs are uncertain.'],
    ['chapel','Chapel above the river',[44,-24,10],[20.7,-12.6,7.2],
      'Pale Sutton stone framed the chapel windows. The little building with crossing roof ridges held the sacristy above the priest’s room.'],
    ['west','Over the outer wall',[-65,-8,12],[-23,1,9],
      'The builders raised the inner towers so defenders could see over the outer curtain. Their exact fighting heights remain uncertain.'],
    ['north','The north crossing',[-14,73,11],[-2.6,46,4.8],
      'A narrow stone approach extends beyond the smaller pair of gate towers. The length of the timber span is an estimate.'],
    ['lodgings','A second hall',[.5,-17.9,2],[5.8,-36,7.2],
      'The gatehouse contained another hall above its passage. A kitchen occupied the east tower and a chamber lay to the west.'],
    ['plan','Square within a crescent',[-7,-3.1,161],[-7,-3,0],
      'The smaller gate is at the top. Compare the offset entrances at the bottom with the nearly straight approach from the north.'],
  ],
};
