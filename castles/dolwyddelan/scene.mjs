// Metres east and north from the yard. The towers have different bearings.
const solids = [], roofs = [], walls = [];
function local(x,y,angle) {
  const a = angle*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
  const pt = (u,v) => [x+c*u-s*v,y+s*u+c*v];
  const box = (l,r,b,t,z,h,material='stone') =>
    solids.push([[pt(l,b),pt(r,b),pt(r,t),pt(l,t)],z,h,material]);
  return {pt,box};
}

// Build hollow chambers. Leave openings through the full wall thickness
// so that window seats, beam ends and hearths show in a horizontal section.
function chamber(x,y,angle,w,d,thick,floor,eaves,rise,openings,southLoop=false) {
  const f = local(x,y,angle), {box} = f, l=w/2, b=d/2;
  // Set the roof slightly inside the gable ends. Courses rise between
  // the two slopes, masking the shared roof's timber end framing.
  roofs.push([x,y,w-.94,d,eaves,rise,angle]);
  for (const sign of [-1,1]) {
    const courses=Math.ceil(rise/.125);
    for(let j=0;j<courses;j++) {
      const width=Math.min(b,(b+.32)*(1-(j+.47)/courses));
      box(sign*(l-.65),sign*l,-width,width,eaves+j*rise/courses,eaves+(j+1)*rise/courses);
    }
    const edge = sign*b, inner = edge-sign*thick;
    const panel = (u,v,z,h) => box(u,v,inner,edge,z,h);
    let left = -l;
    for (const [side,u,r,sill,high] of openings) {
      if (side!==sign) continue;
      panel(left,u-r,-.3,eaves);
      if(sill>0)panel(u-r,u+r,-.3,sill);
      panel(u-r,u+r,high,eaves);
      box(u-r-.21,u+r+.21,edge+sign*.13,edge-sign*.3,high,high+.18,'rock');
      if (sill>0 && sill!==floor) {
        box(u-r-.15,u+r+.15,edge+sign*.13,inner,sill-.14,sill,'rock');
        if(r>.32) {
          box(u-.037,u+.037,edge,edge-sign*.12,sill,high,'wood');
          box(u-r,u+r,edge,edge-sign*.12,high-.46,high-.39,'wood');
          for (const k of [-1,1]) {
            const j=u+k*r;
            box(j,j-k*.3,inner,inner+sign*(thick-.36),floor,floor+.46);
          }
        }
      } else {
        // Set the oak boarding back into the arched reveal.
        for(let j=0;j<9;j++)box(u-r+j*2*r/9,u-r+(j+1)*2*r/9-.009,
          edge-sign*.47,edge-sign*.58,sill,high,'wood');
        for(const z of [sill+.35,high-.48])
          box(u-r,u+r,edge-sign*.4,edge-sign*.48,z,z+.1,'rock');
        for(let j=0;j<8;j++) {
          const a=(j+.5)*Math.PI/16;
          for(const k of [-1,1])box(u+k*r*Math.sin(a),u+k*r,edge,edge-sign*.47,
            high-.38+.38*Math.cos((j+1)*Math.PI/16),high-.38+.38*Math.cos(j*Math.PI/16));
        }
      }
      left=u+r;
    }
    panel(left,l,-.3,eaves);
    if(southLoop && sign<0){
      box(-l,-l+thick,-b+thick,b-thick,-.3,1.03);
      for(const k of [-1,1])solids.push([[
        f.pt(-l,k*.16),f.pt(-l,k*(b-thick)),
        f.pt(-l+thick,k*(b-thick)),f.pt(-l+thick,k*.75)
      ],1.03,2.3]);
      box(-l,-l+thick,-b+thick,b-thick,2.3,eaves);
    } else box(sign*l,sign*(l-thick),-b+thick,b-thick,-.3,eaves);
    box(-l-.035,l+.035,edge+sign*.08,inner,eaves-.24,eaves-.09,'rock');
  }
  box(-l+.1,l-.1,-b+.1,b-.1,floor-.17,floor,'wood');
  for(let u=-l+thick;u<l-thick;u+=.82)box(u,u+.19,-b+.3,b-.3,floor-.41,floor-.17,'wood');
  box(-1.02,1.02,-b+thick,-b+thick+.57,floor,floor+.13,'rock');
  for(const k of [-1,1])box(k*.85,k*1.11,-b+thick,-b+thick+.51,floor,floor+1.57);
  box(-1.19,1.19,-b+thick,-b+thick+.62,floor+1.57,floor+1.86,'rock');
  for(let i=0;i<8;i++){
    const r=1.12-i*.069;
    box(-r,r,-b+thick,-b+thick+.57-i*.065,floor+1.86+i*.14,floor+2+i*.14);
  }
  box(-.76,.76,-b+.13,-b+1.21,eaves-.15,eaves+2.22);
  box(-.87,.87,-b+.02,-b+1.32,eaves+2.22,eaves+2.39,'rock');
  return f;
}

const keep = chamber(13,-9.7,38.5,14,9.4,1.95,3.6,9.05,4.8,[
  [-1,-3.25,.48,4.53,6.17],[-1,3.25,.48,4.53,6.17],
  [1,-2.51,.51,4.53,6.17],[1,3.6,.76,3.6,5.96],
]);
const west = chamber(-8.77,7.8,68.5,16,9,1.61,3.84,8.23,3.54,[
  [-1,-3.54,.76,0,2.46],[-1,3.62,.14,1.04,2.24],
],true);
// Contrast dressed sandstone with local rubble. The light surface is
// a colour proxy. Short returns carry each course into the door reveal.
for(const side of [-1,1]){
  const edge=-3.54+side*.76;
  for(let j=0;j<7;j++){
    const w=(j%2?.32:.43);
    const z=j*.297;
    solids.push([[
      west.pt(edge+side*w,-4.59),west.pt(edge+side*.086,-4.59),
      west.pt(edge-side*.027,-4.47),west.pt(edge-side*.027,-4.12),
      west.pt(edge+side*w,-4.12)
    ],z,z+.286,'lime']);
  }
}
// Cut the south gable loop into the face and give it a sill and lintel.
west.box(-8.11,-7.96,-.46,.46,.89,1.03,'rock');
west.box(-8.11,-7.96,-.46,.46,2.3,2.45,'rock');
for(const k of [-1,1])west.box(-8.085,-7.96,.16*k,.36*k,1.03,2.3,'rock');
// Two outlets below the projecting west garderobe.
west.box(2.75,6.26,4.48,6.02,1.15,7.28);
for(const u of [2.75,4.28,5.79])west.box(u,u+.47,4.47,6.02,-.18,1.15);
west.box(2.67,6.34,4.42,6.1,7.28,7.48,'rock');
west.box(7.82,9.21,-2.65,-.58,-.2,5.12);

// Stair parallel to the keep. The visitor turns right at the landing.
const {box,pt} = keep;
for (let i=0;i<20;i++)box(-3.4+i*.3,-3.1+i*.3,6.71,8.39,-.12,(i+1)*.18);
box(2.6,4.62,6.71,8.39,-.13,3.6);
box(2.18,5.02,8.39,8.79,-.12,4.54);
for(const u of [2.18,4.62])box(u,u+.4,4.7,6.71,-.12,4.51);
box(4.62,5.02,6.71,8.39,-.12,4.51);

// The curtains stop against the two separate tower footprints.
function curtain(points,h=5.05,d=1.56) {
  for(let i=1;i<points.length;i++)walls.push([...points[i-1],...points[i],h,d]);
}
curtain([[-15.17,2.03],[-12.89,-11.7],[-5.48,-15.84],[.1,-15.84],[9.87,-15.56]]);
curtain([[15.8,-2.11],[10.96,1.54],[5.61,5.92],[1.72,8.65]]);
curtain([[-1.62,10.95],[-3.03,11.94]]);
curtain([[23.95,-4.41],[23.68,-3.6],[15.8,-1.51]],3.24,.89);
curtain([[25.67,-8.91],[24.83,-6.83]],3.24,.89);
// The postern follows the thin return wall. Splay its two reveals
// towards the pocket of ground behind the keep.
const wicket = local(24.39,-5.62,-70);
for(const k of [-1,1])solids.push([[
  wicket.pt(k*1.31,-.44),wicket.pt(k*.87,-.44),
  wicket.pt(k*.44,.44),wicket.pt(k*1.31,.44)
],-.2,2.17]);
wicket.box(-1.31,1.31,-.44,.44,2.17,3.24);
wicket.box(-.55,.55,.27,.38,0,2.17,'wood');

// A low baking chamber tucked into the south angle, facing the yard.
const oven=local(4.54,-13.58,18);
oven.box(-1.25,1.25,-1.13,1.02,-.1,.66);
oven.box(-1.32,1.32,-1.2,1.34,.66,.81,'rock');
for(const s of [-1,1]){
  oven.box(s*.53,s*1.25,-1.13,1.02,.81,1.47);
  oven.box(s*.53,s*.84,.99,1.16,.81,1.47,'rock');
}
oven.box(-.53,.53,-1.13,-.8,.81,1.47);
oven.box(-1.27,1.27,-1.14,1.03,1.47,1.65);
oven.box(-.95,.95,.92,1.24,1.47,1.68,'rock');
for(let j=0;j<5;j++){
  const r=1.22-j*.16;
  solids.push([Array.from({length:12},(_,i)=>oven.pt(r*Math.cos(i*Math.PI/6),r*.87*Math.sin(i*Math.PI/6))),1.65+j*.16,1.81+j*.16]);
}

export default {
  period:'Around 1290', stone:'#d2d7de', terrain:'ridge', radius:[30,27],
  solids,roofs,walls,towers:[],halls:[],
  gates:[[.05,9.8,4.12,1.56,5.05,145.5,0,2.46]],
  watch:[4.94,6.13,5.1,1.56,5.05,145.5],
  ditches:[[-3,20,25,.7,7.8,4.1],[-26,6,-18,-20,7.4,4.3]],
  paths:[
    [-6,-5,3,-2,2.27],[3,-2,-1.48,7.58,2.16],[-1.48,7.58,1.52,11.94,2.21],
    [1.52,11.94,7.95,21.3,2.91,0,0,'bridge'],[7.95,21.3,13,28,2.48,0,-.85],
    [13,28,26,38,2.45,-.85,-7.5],[3,-2,...pt(-3.4,7.55),1.54],
    [-6,-5,-4.38,2.26,1.64],[-4.38,2.26,...west.pt(-3.54,-4.5),1.52],
    [-6,-5,2.95,-10.73,1.37],
    [...pt(3.6,4.7),...pt(3.6,6.71),1.55,3.6,3.6,'bridge',2.01],
  ],
  details:[['barrels',-9.8,-9,24],['barrels',-2.31,4.5,-14]],
  history:{
    ridge: 'Look down between the two roofs. There is barely room for the courtyard on this shoulder of rock. From here a watchman could follow the road as it climbed out of the Lledr valley. Llywelyn ap Gruffudd used Dolwyddelan as a royal residence. In January 1283 it fell to the forces of Edward the First. The two roofs bring those stories together. The smaller footprint belongs to the older tower, the keep.',
    crossing: 'Follow the planks towards the dark opening in the wall. The ground falls away beneath your feet where builders cut through the rock across the approach. Beyond the bridge, the west tower stands close enough to overlook anyone waiting at the gate. The line of that crossing makes sense on the ground today. Much less survives to tell us what a visitor would have seen overhead on passing through the arch.',
    west: 'Look for the pale blocks on either side of the door. Most of the builders’ stone came from local grit and slate. The sandstone here seems to have travelled farther. Above the doorway, holes in the surviving wall once held the ends of beams. They give us the level of an upper chamber with a large fireplace. A payment for repairs to chambers survives from 1284, though it leaves us guessing which rooms needed work.',
    stair: 'Find the window beside the raised door. Imagine sitting in the thickness of that wall. The opening widens inside to make room for seats, a good place to catch the daylight. Two more windows looked out across the opposite slope. Between them stood the fireplace. Much of the fireplace visitors see today has been rebuilt, but its old back gives us a valuable clue to the arrangement of this single large room.',
    pit: 'Look down at the gap between the stone steps and the threshold. Even a visitor who had passed the outer gate could be stopped here. Watch the short deck swing up and the pit opens beneath it. The masonry around the gap once formed part of a little building sheltering the entrance. Only the lower part survives. We can see where the bridge had to fit, although the details of its hinges and lifting gear are lost.',
    oven: 'Imagine bringing a load of brushwood across the yard. The oven sits against the southern wall, well away from the gate. A baker could rake out the embers through the opening and slide bread onto the heated floor. That is one way to picture this corner in use. The plan gives us a position for an oven, but its covering has gone and we cannot be sure anyone baked here in 1290.',
    gable: 'Trace the triangle of stone beneath the slates. Inside this end of the keep, the mark of a steep roof survives. A window cut across that line when the building changed. The walls may already have risen by the end of the thirteenth century. Whether another floor followed straight away is a separate question. One account puts that change two centuries later, after Maredudd ab Ieuan took the lease in 1488.',
    plan: 'Start at the bridge and follow the wall towards the keep. See how a thinner length of masonry runs past the tower and turns towards the slope. It encloses a tiny patch of ground cut off from the main yard. A narrow doorway, called a postern, opened out of that enclosure. The way in from above may have needed a ladder. No surviving ladder tells us quite how someone made the descent.',
  },
  views:[
    ['ridge','Above the Lledr',[35,46,37],[1,0,3.1],
      'On the slopes of Moel Siabod, two towers overlook the old road from Nant Conwy to Meirionydd. The Welsh princes built the keep before the curtain enclosed the yard.'],
    ['crossing','The rock-cut ditch',[10,23.5,3.4],[.05,9.8,2.6],
      'A bridge led straight to a simple opening beside the west tower. Its timber rails and the sliding grille are conjectural.'],
    ['west','A door at ground level',[.43,-1.42,1.66],[-6.1,2.81,1.98],
      'The west tower fits inside an older corner of the curtain. Its wide doorway had sandstone jambs, a rare use of imported stone here.'],
    ['stair','Climb to the keep',[-3.6,1.9,1.68],[10,-4.3,4.56],
      'The stone stair brings you to the upper room. Anyone fetching stores from the basement would have climbed down through a hatch inside.'],
    ['pit','A second bridge',[...pt(-.19,7.63),6.6],[...pt(3.6,5.82),3.78],
      'Turn at the stair head. A short timber deck covers the pit between the landing and the doorway. It could lift against the entrance.'],
    ['oven','Bread in the yard',[1.92,-8.55,1.58],[4.54,-13.58,1.28],
      'The plan marks an oven in this sheltered corner. Its date is uncertain. The stepped stone cover suggests one way to keep the baking chamber hot.'],
    ['gable','The lost roof',[2,-36,13.6],[13,-9.7,6.74],
      'A steep gable left its outline inside the keep. This version retains one main room above a basement. The familiar battlements came with Victorian restoration.'],
    ['plan','The bends in the wall',[2,-.1,69],[2,0,0],
      'North is up. Find the narrow enclosure beyond the keep and its little postern. Ditches cut the ridge on two sides. The steep southern slope needed no trench.'],
  ],
};
