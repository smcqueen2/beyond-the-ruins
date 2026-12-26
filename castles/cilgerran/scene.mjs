// Plan north points down and left on Cadw's sheet. Local metres, north up.
// Separate the cliff curtains from the heavier landward front.
const walls = [];
function curtain(points, height, width) {
  for (let i=1; i<points.length; i++)
    walls.push([...points[i-1], ...points[i], height, width]);
}
curtain([[-6.9,9.6],[1.3,-.8],[22.45,-.1],[33.4,15.2]],9.9,2.48);
curtain([[33.4,15.2],[28.5,24.3],[24.4,31.2],[12,39],[4.4,44.2]],6.35,1.55);
curtain([[4.4,44.2],[-15.65,18.3],[-10.86,14.65]],7.6,2.2);
// Green return behind the inner gate. An open pocket separates it from
// the west curtain. Stop at the jamb, clear of the road out of the arch.
curtain([[-10.96,23.64],[-5.15,18.48],[-8.03,16.11]],7.6,2.1);
// The sally port is on a spur projecting from the east drum.
curtain([[19,-4],[19,-9.1]],6.8,2.6);
curtain([[19.4,-12.6],[20.6,-20]],6.8,2.6);
// The outer enclosure is largely conjectural. Keep the parapet low.
curtain([[-8.9,-46.1],[-2.5,-49],[12,-42.8],[13.4,-41.8],[16.5,-37.5],
  [16,-25.2],[20.6,-20]],3.4,1.03);
curtain([[-50,-13],[-39,-6],[-24.7,5.5],[-13.1,16.34]],3.4,1.03);
curtain([[-50,-13],[-46,-18],[-35,-27.8],[-16.6,-42.6],[-15.5,-43]],3.4,1.03);

const solids = [];
// Cadw's blue Period 2 line on the counterscarp, simplified from the
// 30 m scale bar. Extend below the cut and turn back along its west end.
// The exposed height and stepped caps are conjectural.
function facing(points,width,top) {
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-y);
    const c=(u-x)/len,s=(v-y)/len;
    const p=(a,b)=>[x+c*a-s*b,y+s*a+c*b];
    const slab=(r,base,high,material)=>{
      const a=-.16,b=len+.16;
      solids.push([[p(a,-r),p(a,r),p(b,r),p(b,-r)],base,high,material]);
    };
    const h=top+.024*(i%3);
    slab(width/2,-6,h,'stone');
    slab(width/2+.06,h,h+.16,'rock');
  }
}
facing([[19.97,-18.97],[16.91,-19.53],[11.7,-21.89],[8.85,-22.96],
  [5.56,-23.31],[2.49,-22.91],[-2.63,-21.62],[-5.52,-20.06],
  [-7.84,-17.93],[-9.66,-12.63],[-13.04,-8.09]],1.02,.72);
// Red masonry interrupting the blue line opposite the west tower.
solids.push([[[-12.06,-6.94],[-14.47,-9.34],[-16.78,-7.03],[-14.38,-4.62]],-5,1.49]);
facing([[-14.94,-5.38],[-17.27,-2.26],[-18.74,-.44]],1.17,.72);
// The low crossing under the fixed span must clear its timber stringers.
facing([[-18.74,-.44],[-22.01,4.8]],1.2,-.66);
facing([[-22.01,4.8],[-23.23,5.18],[-16.78,10.6],[-13.76,12.91]],1.53,.94);

// Build in tangent and radial coordinates. Closed doors mark the access
// levels on the drums. Project past the stepped footing at ground level.
function entrance(x,y,r,degrees,raised) {
  const a=degrees*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const p=(u,v)=>[x+c*u-s*(r+v), y+s*u+c*(r+v)];
  function block(l,h,near,far,z,top,m='stone') {
    solids.push([[p(l,near),p(h,near),p(h,far),p(l,far)],z,top,m]);
  }
  const z=raised?3.8:0, edge=raised ? .08 : .39;
  for(let j=0;j<7;j++)
    block(-.63+j*.18,-.454+j*.18,-.14,edge,z,z+2.17,'wood');
  for(const k of [.37,1.72])block(-.63,.63,edge,edge+.067,z+k,z+k+.13,'wood');
  for(const dir of [-1,1]){
    for(let i=0;i<7;i++){
      const u=dir*.8;
      block(u-.175,u+.175,-.16,edge+.125+(i%2)*.034,z+i*.31,z+i*.31+.304);
    }
  }
  block(-1.03,1.03,-.22,edge+.2,z+2.17,z+2.48,'rock');
  if(!raised)return;
  block(-1,1,-.28,1.47,0,z);
  for(let i=0;i<20;i++){
    const v=1.47+i*.295;
    block(-.9,.9,v,v+.295,0,z-i*.19);
    for(const d of [-.98,.98])block(d-.13,d+.13,v,v+.295,0,z-i*.19+.39);
  }
}
entrance(1.33,-.84,6.76,0,true);
entrance(22.45,-.09,6.12,0,true);
entrance(22.45,-.09,6.12,27,false);

// Low stone cheeks to the rectangular drawbridge recess beyond the arch.
const gatePoint=(u,v)=>[-8.89+.61566*u-.78801*v,12.14-.78801*u-.61566*v];
for(const k of [-1,1]){
  const a=1.64*k,b=2.19*k;
  solids.push([[gatePoint(a,2.9),gatePoint(b,2.9),gatePoint(b,6.9),gatePoint(a,6.9)],-4,1.03]);
}
export default {
  period:'Late 13th century',
  stone:'#dadad7', terrain:'ridge', radius:[56,53],
  water:[38,42,146,-24,35],
  walls, solids, arrowTowers:true,
  towers:[
    ['round',1.33,-.84,13.52,13.52,16.75],
    ['round',22.45,-.09,12.24,12.24,16.2],
  ],
  gates:[
    [-8.89,12.14,6.55,6,9.9,-52,0,2.86],
    [-12.23,-44.55,7.55,4.95,6.15,-25,0,2.81],
    [19.2,-10.85,3.65,2.62,6.8,6,0,1.55],
  ],
  halls:[
    [-.55,31.4,11.3,5.15,4.7,52,0,'service'],
    [17.45,30.42,14.9,7.2,7.65,-32,0,'hall'],
    [26.47,19.05,9.6,5.9,6.8,-61,0,'house'],
    [-2,-35.5,14.6,5.38,3.28,-24,0,'timber'],
  ],
  ditches:[
    [-19,6.4,-9,-7.2,9.8,4.65],[-8.4,-8.5,-.7,-14.7,10.25,4.1],
    [2.3,-15.3,13.3,-14.6,13.4,4.1],
  ],
  paths:[
    [-2.1,17.45,12,17.45,3.08],
    [-2.1,17.45,...gatePoint(0,3),2.66],
    [...gatePoint(0,3),...gatePoint(0,17.65),3.09,0,0,'bridge',3.92],
    [...gatePoint(0,17.65),-27,-10,3.2],[-27,-10,-21,-24,3.3],
    [-21,-24,-9.69,-39.11,3.12],[-9.69,-39.11,-17.6,-56.07,2.67],
    [1.33,17.45,1.33,13.91,1.77],[12,17.45,18.45,12.1,2.12],
    [18.45,12.1,19.32,5.96,1.63],[18.45,12.1,22.45,13.48,1.7],
    [12,17.45,15.54,27.3,2.24],[1,17.45,1.52,29.8,2.1],
    [18.45,12.1,23.9,17.63,1.61],
  ],
  details:[
    ['barrels',5,31.9],['cart',8.4,23.4,-38],['barrels',22.3,22.1],
    ['cart',-6.6,-28.7,26],['flag',1.33,-.84,20,16.75],
  ],
  history:{
    teifi:'Two rivers meet below this spur. The smaller stream, the Plysgog, cuts into the western side, leaving a narrow strip of land for anyone approaching from the south. Even here, possession changed hands repeatedly. The Lord Rhys took Cilgerran in the eleven sixties. When the younger William Marshal recovered it in twelve twenty-three, he began the stone defences that still dominate the approach.',
    outer:'Look for the low line of masonry curving around the far side of the open ground. It follows the outer lip of a dry ditch. Behind it the ground drops away, then rises again at the feet of the towers. Even after passing through the first gate, a visitor still had to find a way across that gap. The bridge lies well off to one side.',
    bridge:'Imagine pausing where the timber deck meets stone. A guard could lower a grille across the passage, then secure a door by sliding a heavy bar into the wall. The sockets for that bar survive. High above, a passage gave access towards the towers. Someone moving between the defences could pass over your head without having to cross the busy entrance below.',
    drums:'These towers look like a matching pair from here. Their builders appear to have worked in stages. The east tower belongs to the first stone campaign, and the west tower came later in the thirteenth century. Look along the short stretch of wall between them. From a slit on the curve of either tower, an archer could watch the ground immediately below that wall.',
    east:'Picture two people arriving together, one carrying a heavy sack and the other heading up to the wall walk. They could part company here in the yard. The lower doorway saved a climb with a load, whatever the room was used for. Upstairs, the stair turned tightly around a central column. Hatches may have provided the last part of the climb through the four storeys.',
    west:'Imagine lowering a chest through a hole in the floor. A room with access like that would have been easy to secure, though its use as a treasury or a prison remains a guess. Later builders cut in a low entrance and added a winding stair. A dividing wall kept part of the room separate even after they had opened up the rest.',
    kitchen:'Imagine a dish leaving the kitchen against the western wall. Ahead lay the hall, with more private rooms tucked along the edge of the cliff. How often anyone made that journey is another question. By twelve seventy-five the castle had already been stripped of its furnishings. The household you see here imagines a busy interval in a place that could also stand remarkably empty.',
    river:'The wall on this side could follow the lip of the rock, with a steep descent doing much of the work of defence. Centuries later the river offered a quite different approach. From the eighteenth century, visitors could come upstream by boat from Cardigan to see the ruins. Their first glimpse of Cilgerran would have been from far below the level of the hall.',
    plan:'Trace the wall running out from the east tower towards the outer enclosure. A narrow opening breaks its line. This smaller gate offered another way through the defences while the main bridge was under guard. Now follow the long curve of the ditch back towards the bridge. Its stone edging and the projecting wall at the small gate belong to different stages of work.',
  },
  views:[
    ['teifi','Above the Teifi',[-87,-112,85],[-4,-1,2],
      'The Teifi runs below the far cliff. On the landward side a pair of round towers commands the ditch, with the entrance tucked away to their west.'],
    ['outer','Across the outer ward',[-19,-26,4.1],[2,0,6.7],
      'The inner towers rise above a much simpler enclosure. Quarrying brought down part of the outer wall, so its medieval height is uncertain.'],
    ['bridge','The drawbridge pit',[-24.27,.24,2.35],[-8.89,12.14,4.75],
      'Stone cheeks frame the last stretch of bridge. Grooves in the passage held a portcullis. The vaulted room above may have been a chapel.'],
    ['drums','Two projecting towers',[9,-19.5,4.5],[11.8,-1,7.1],
      'Both drums project well beyond the wall between them. The masons made the exposed sides thicker, leaving narrow openings for archers.'],
    ['east','Two ways into the east tower',[13.5,15.5,2.35],[21.65,5,3.05],
      'The door at yard level led straight into the lowest room. A second door opened higher up beside a spiral stair. The outside steps are one possible approach.'],
    ['west','The raised west door',[8.3,15.7,2.1],[1.33,5.7,3.8],
      'Here the lowest room was probably reached through a hatch from above. This view shows the tower before a door was cut through at ground level.'],
    ['kitchen','From kitchen to hall',[9.5,13,2],[9,32,4.4],
      'A cook might have crossed the court from the west kitchen to the cliff-side hall. The foundations leave the roof shapes and exact route uncertain.'],
    ['river','The cliff curtain',[77,81,36],[16,24,3],
      'The Teifi protected this side of Cilgerran. The northwest corner is shown without its later tower, probably built in the 1370s.'],
    ['plan','The angled approach',[-7,-2.65,137],[-7,-2.5,0],
      'North is up. Follow the turn through the outer ward to the bridge. The small passage beside the east tower is a sally port.'],
  ],
};
