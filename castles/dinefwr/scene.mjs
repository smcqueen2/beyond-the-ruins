// Local metres, north up. The origin is in the cut between the two wards.
const walls = [];
function run(points,h=7.6,d=1.8,z=0) {
  points.slice(1).forEach((p,i)=>walls.push([...points[i],...p,h,d,z]));
}
// The old gate was close to the keep. The replacement turns into the court farther west.
run([[-38.2,37],[-52,23.5],[-36,-3.6],[-29.1,-3.9]]);
run([[-22,-4.1],[-6.6,-4.5],[-2.45,2],[-2.7,9.5],[-6,14.6],[-13,21]]);
run([[-13,21],[-38.2,37]],6.6);
run([[-36,-3.6],[-37,-6.5],[-29,-10.25],[-18,-11],[-6,-12.4],[-5,-11.3]],5.7,1.4);
run([[-6.6,-4.5],[-6.4,-5.85]],6.1,1.4);

// Suggested service enclosure. The north terrace has its own retaining face.
run([[49,-22],[49,-46],[32,-43],[10,-23],[1,-19],[-1,-14],[-4.72,-11.66]],3.2,1.12);
run([[49,-15],[49,-8],[51,1],[45,13],[18,18],[13,5],[12,-10],[-1,-5],[-6.35,-5.44]],3.2,1.12);
const solids=[];
function box(x,y,w,d,z,h,m='stone'){
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,h,m]);
}
// Thin diminishing courses model the batter. Nest a rounded roll above the splay.
function drum(r,z,h) {
  const outline=Array.from({length:48},(_,i)=>[-12+r*Math.cos(i*Math.PI/24),6.5+r*Math.sin(i*Math.PI/24)]);
  solids.push([outline,z,h]);
}
// Enclose the default tower footing entirely, leaving one continuous splay.
for(let i=0;i<19;i++)drum(7.72-i*.045,i*.185,(i+1)*.185);
[6.96,7.08,7.15,7.17,7.15,7.08,6.96].forEach((r,i)=>drum(r,3.515+.07*i,3.585+.07*i));

// A timber flight and a planked door distinguish the upper entry from the blind base.
for(let i=0;i<22;i++){
  const x=-26.4+.285*i,top=(i+1)*.19;
  box(x,6.5,.284,1.54,top-.14,top,'wood');
  for(const s of [-1,1]) {
    box(x,6.5+s*.59,.3,.15,Math.max(0,top-.48),top-.14,'wood');
    if(i%5===1)box(x,6.5+s*.68,.16,.16,0,i===21?top+.89:top-.14,'wood');
  }
  if(i%5===1)box(x,6.5,.18,1.63,top-.33,top-.14,'wood');
}
box(-19.3,6.5,1.53,1.68,3.99,4.18,'wood');
for(const s of [-1,1]) {
  box(-19.46,6.5+s*.68,.2,.2,0,4.98,'wood');
  box(-19.58,6.5+s*.68,1.7,.13,4.95,5.08,'wood');
  for(let i=0;i<6;i++){
    box(-18.77,6.5+s*.79,.45,.32+(i%2)*.07,4.18+.34*i,4.515+.34*i);
  }
}
for(let i=0;i<8;i++)box(-18.78,5.94+i*.16,.15,.154,4.18,6.22,'wood');
box(-18.76,6.5,.56,2.07,6.22,6.52);
box(-18.76,6.5,.64,2.21,6.52,6.64);
for(const z of [4.62,5.82])box(-18.88,6.5,.095,1.25,z,z+.115,'wood');

// The northern chambers have an independent upper entrance. The roofed
// landing and the direction of ascent are a reading of the external stair.
const angle=-32.7,theta=angle*Math.PI/180;
const chamber=(x,y)=>[-18.45+x*Math.cos(theta)-y*Math.sin(theta),20.4+x*Math.sin(theta)+y*Math.cos(theta)];
function beam(x,y,w,d,z,top,m='wood'){
  solids.push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>chamber(x+u*w/2,y+v*d/2)),z,top,m]);
}
const landing=4.225;
for(let i=0;i<22;i++){
  const x=-6.84+.27*i,top=landing*(i+1)/22;
  beam(x,-5.54,.268,1.56,top-.115,top);
  for(const s of [-1,1]){
    beam(x,-5.54+s*.6,.277,.16,Math.max(0,top-.49),top-.115);
    if(i%5===1)beam(x,-5.54+s*.6,.17,.17,0,top-.16);
  }
}
for(const s of [-1,1]){
  for(const y of [-4.6,-6.38]){
    beam(s*.96,y,.39,.39,0,.36,'stone');
    beam(s*.96,y,.201,.201,.36,6.92);
  }
  beam(s*.96,-5.49,.24,2.24,3.84,4.09);
  beam(s*.74,-4.48,.195,.25,landing,6.27,'stone');
  beam(0,-5.49+s*.89,2.29,.2,6.74,6.92);
}
beam(0,-5.49,2.12,2.16,4.09,landing);
for(let i=0;i<8;i++)beam(-.56+.16*i,-4.46,.155,.11,landing,6.25);
beam(0,-4.5,1.83,.31,6.25,6.53,'stone');
for(const z of [4.55,5.06]){
  beam(0,-6.38,2.12,.12,z,z+.13);
  beam(.96,-5.49,.12,1.85,z,z+.13);
}

// Corbelled projection at the south-west curtain, built up in oversailing courses.
for(let i=0;i<5;i++)box(-46.5-.11*i,13.25-.065*i,2.75+.22*i,2.6+.13*i,2.5+.25*i,2.75+.25*i);
box(-46.95,13,3.6,3.1,3.75,6.62);
for(let i=0;i<5;i++)box(-46.95,13,3.87-.51*i,3.25,6.62+.23*i,6.85+.23*i);

export default {
  period:'Around 1300',
  stone:'#dedcd2',
  terrain:'ridge',
  radius:[76,62],
  water:[0,-110,3,-25,54],
  walls,solids,
  courts:[[[[12,-10],[13,5],[18,18],[45,13],[51,1],[49,-13],[33,-13],[23,-14]],1.85]],
  ditches:[
    [6,.5,6,15,11,5.2],[6,15,-33,47,12,5.9],
    [-37,47,-61,24,11,5.3],[-61,24,-46,1,10,4.4],
    [59,-49,58,-9,13,5.4],[58,-9,51,19,11,4.8],[51,19,22,26,10,4.1],
  ],
  towers:[
    ['round',-12,6.5,13.5,13.5,11.45,0,1.63],
    ['round',-38,36.8,7.25,7.25,10.1],
    ['square',-36.6,-4.9,4.6,4.65,9.1,40],
    ['square',-13.65,24.15,3.75,4.6,9.3,-33,0,'cap'],
  ],
  gates:[
    [-25.55,-1.23,7.3,5.7,8.1,-1.5,0,3.15],
    [-5.55,-8.57,6.5,3.65,6.15,75,0,2.85],
    [49,-18.5,7.1,4.15,5.9,90,0,3.08],
  ],
  roofs:[[...chamber(0,-5.49),2.4,2.17,6.92,1.03,angle+90]],
  halls:[
    [-27.8,26.7,12.75,6.45,4.64,-32.7,0,'timber'],
    [-18.45,20.4,9.1,8.85,8.45,-32.7,0,'house'],
    [-42.4,26.55,10.1,4.8,3.66,44,0,'timber'],
    [29.3,9.9,16.2,5.7,3.85,-10,1.85,'timber'],
    [44.5,.5,10.2,5.65,3.38,-90,1.85,'timber'],
    [20.7,-3.8,7.5,4.75,3.2,0,1.85,'service'],
    [43.95,-34.5,13.1,5.55,3.63,-90,0,'timber'],
    [31.95,-35.55,8.2,4.9,3.8,-42,0,'service'],
  ],
  paths:[
    [-25.5,11.5,-37,11.5,3.1],
    [73,-18.5,65,-18.5,3.7],[65,-18.5,51.3,-18.5,3.75,0,0,'bridge'],
    [51.3,-18.5,33,-18.5,3],[33,-18.5,15,-16,3],[15,-16,-1.9,-9.55,3.1],
    [-1.9,-9.55,-9,-7.7,2.73],[-9,-7.7,-25.6,-7.15,2.8],[-25.6,-7.15,-25.5,1.7,2.86],
    [-25.5,1.7,-29,6.5,2.46],[-29,6.5,-29,11.5,2.46],[-29,6.5,-26.5,6.5,1.5],
    [-32,11.5,-29.6,24,2.12],[-25.5,11.5,-20.85,16.66,1.93],
    [-37,11.5,-40.7,24.8,2],
    [36,-18.65,36,-13,2.7,0,1.85,'steps'],[36,-13,32,1,2.4,1.85,1.85],
    [32,1,29,7.1,2.3,1.85,1.85],[36,-18.65,38,-30,2.73],
  ],
  details:[
    ['barrels',-36,20.4],['barrels',-32,4.5],['cart',30,-25,28],
    ['barrels',38.5,-37],['cart',25,-5.9,-21,1.85],['barrels',39,3,0,1.85],
    ['flag',-12,6.5,-32,13.08],
  ],
  history:{
    ridge:'Try to pick out the line of the hill beneath the walls. The two enclosures probably occupied this ridge while the Lord Rhys ruled Deheubarth in the twelfth century. His death in 1197 set members of his family against one another. Most of the stonework we can still see belongs to the generations that followed him. His son Rhys Gryg may have built much of the early stone castle.',
    ditch:'Imagine the labour of cutting through the ridge here. On the river side, a steep slope already made a difficult climb for anyone approaching the walls. On the easier ground the builders dug into the rock, wrapping a ditch around three sides of the stronghold. A visitor coming from the east had to cross that gap. We can follow the cut more confidently than we can reconstruct the bridge.',
    terraces:'Count the roofs on either side of the change in level. The two long buildings and three smaller ones follow a description of work carried out in 1282. Which of those roofs might have sheltered horses? A stable near the gate would save leading them through the narrow passage ahead. A bakehouse or a forge could also have found space here. We have no secure way to match an individual building to a trade.',
    middle:'Imagine bringing a load of firewood through this opening. The outer yard gives you room to swing a cart round. A few steps farther on, the wall on the left cuts off the view down the hillside. On the right, the higher wall of the inner court follows you all the way along. The two walls tell us a great deal about the approach even though little of this gate remains.',
    turn:'Look at the stonework around the arch. At the ruin today, the joints between the stones still give away the outline of a large entrance through several changes to the wall. The room above you here is a guess based on what survives at ground level. The little turret nearby had a surprising second life. In the eighteenth century someone made it into a summerhouse.',
    door:'Imagine climbing these steps with a sack on your shoulder. To get that load down into the basement you might have had to lower it through the floor. The doorway into the foot of the tower that visitors find today was cut through the masonry later. A stone bridge then covered the old upper entrance, making it quite hard to see where people once went in.',
    north:'Two people approaching the stone building could go their separate ways here. One could walk beneath the landing while the other climbed to the private rooms above. The outside stair is a possibility, and the little roof over it is our suggestion. Towards the smaller round tower, the date of the stone hall matters. If it belongs to the next generation, we have to imagine what occupied its place.',
    plan:'Follow the edge of the inner court with your eye. The walls change direction as they follow the rock, leaving a tight corner around the great tower. Part of the wall on that side has fallen away. Now look beyond the ditch to the north. The Welsh town of Dinefwr may once have stood on that flatter ground. The blank space marks a question about its location.',
  },
  views:[
    ['ridge','The Tywi ridge',[97,-76,74],[0,0,2],
      'The princes of Deheubarth held this stronghold above the Tywi. By 1300 the English Crown controlled the gates. The large round keep still dominates the older court.'],
    ['ditch','Across the rock cut',[71,-22,5],[46,-18.5,2.6],
      'The lower terrace lies just beyond the outer gate. A deep ditch guarded this end of the ridge. The timber crossing is a suggestion.'],
    ['terraces','Two working terraces',[58,-56,34],[29,-12,1],
      'A bank divides the outer ward. One account describes five buildings here in 1282. The workshops and stores show a possible arrangement.'],
    ['middle','The middle gate',[11,-14,3],[-6,-8.6,3.3],
      'Beyond the arch the road squeezes between two walls. From here the final turn into the inner ward is hidden.'],
    ['turn','The turn beneath the wall',[-19,-8.65,2.05],[-26,-4,2.8],
      'The gatehouse stood inside the curtain. Only its foundations survive. Look for the small turret covering the far end of the approach.'],
    ['door','A door above the ground',[-36,10.1,2.1],[-14,6.5,6.2],
      'Follow the stone band around the flared foot of the keep. The original door was upstairs. The timber stair is conjectural. A trapdoor probably led down into the dark basement.'],
    ['north','Rooms along the north wall',[-35.5,6.3,2.1],[-26,25,4.2],
      'The covered landing leads to the upper chamber. The timber building towards the round tower imagines what might have stood here before the stone hall.'],
    ['plan','Two enclosures',[0,-.1,158],[0,0,0],
      'North is up. Trace the path from the eastern ditch across the lower terrace to the narrow passage below the keep. Its sharp turn leads into the five-sided court.'],
  ],
};
