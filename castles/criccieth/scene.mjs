// Local east and north in metres. The Cadw plan has north towards the top right.
// Approximate 20 m scale and rotated centre lines, simplified at junctions.
const walls = [];
function curtain(points,h=5.2,d=1.48) {
  for (let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,d]);
}
// The two outer courts narrow to a roofed walk along the western slope.
curtain([[-30.25,-33.17],[-.4,-45],[.1,-44.8]],5.2,1.18);
curtain([[3.4,-42.9],[9.7,-37.5],[11.2,-33.9],[13.8,-22.5]]);
curtain([[17.7,5.8],[23.1,18.2],[18,35]],5.6,1.86);
curtain([[7.3,29.4],[6.35,28.15]],5.6,1.86);
curtain([[4.3,24.85],[-.15,17.7],[-3.55,14.6],[-17.2,-.44],[-22.6,-2.85],[-32.6,-12.8]]);
curtain([[-12.35,-1.64],[-8.7,-13.25],[4.2,-27.55],[5,-28.1],[6.77,-25.35]],7.55,2.15);
curtain([[8.59,-22.45],[10.6,-19]],7.55,2.15);
curtain([[16,-11.5],[16.6,-8.4],[17.8,5.87],[13.1,6.45]],7.55,2.15);
curtain([[2.55,8.25],[-2.58,10.85],[-11.7,.08],[-12.35,-1.64]],7.55,2.15);

// Use a second frame along the oblique axis of the inner passage.
const rad=13*Math.PI/180, c=Math.cos(rad), s=Math.sin(rad);
const gate=(x,y)=>[7.77+c*x+s*y,7.39-s*x+c*y];
const solids=[];
function bay(x,y,w,d,base,top,mat='stone') {
  solids.push([[gate(x-w/2,y-d/2),gate(x+w/2,y-d/2),gate(x+w/2,y+d/2),gate(x-w/2,y+d/2)],base,top,mat]);
}
// Shorten the west drum at the rear to leave a real recess under a chamber.
// The spring head, coping and treads can also be inspected in section.
bay(-4.84,.95,6.58,2,3.22,11.2);
bay(-7.95,.94,.45,2.05,11.2,12);
bay(-4.84,.14,6.58,.42,11.2,11.92);
bay(-5.98,.95,4.2,2,-.5,3.23);
bay(-1.83,.95,.57,2,-.5,3.23);
bay(-3,.97,1.73,1.56,-.12,.27,'rock');
for (const x of [-3.78,-2.22]) bay(x,.97,.21,1.61,.26,.83);
for (const y of [.27,1.67]) bay(-3,y,1.36,.2,.26,.83);
bay(-3,.97,1.38,1.2,.27,.43,'tile');
const spring=[gate(-3.7,.31),gate(-2.3,.31),gate(-2.3,1.63),gate(-3.7,1.63)];
for (const x of [-3.78,-2.22]) bay(x,.97,.25,1.69,.83,.92,'rock');
for (const y of [.27,1.67]) bay(-3,y,1.31,.24,.83,.92,'rock');
for (let i=0;i<15;i++) bay(-7.74+i*.257,-.8,.258,1.48,-.2,(i+1)*.19);
// A supported landing spans the recess. Leave its walking level accessible below.
bay(-3.14,-.8,1.55,1.48,2.62,2.85);
bay(-2.447,-.84,.159,1.51,-.2,2.62,'wood');
bay(-3.14,-.01,1.25,.12,2.85,4.91,'wood');
bay(-3.14,-.1,1.47,.24,4.91,5.1);
for (let i=0;i<8;i++) bay(-7.74+i*.514,-1.48,.12,.12,.22+i*.38,1.26+i*.38,'wood');
for (let i=0;i<15;i++) bay(-7.74+i*.257,-1.48,.27,.17,1.12+i*.19,1.33+i*.19,'wood');

// A raised threshold and narrow landing at the inner ward's south-east tower.
const landing=[[10.15,-18.65],[11.95,-18.65],[12.25,-15.5],[10.15,-15.5]];
solids.push([landing,-.2,1.05],[[[11.64,-17.8],[11.83,-17.8],[11.83,-16.26],[11.64,-16.26]],1.05,3.27,'wood']);
// The Great Tower. Cadw's 20 m bar spans about 413 pixels. Model the
// paired splays either side of the later doorway on its court face.
const ca=Math.cos(Math.PI/10),sa=Math.sin(Math.PI/10);
const great=(x,y)=>[-31.88+ca*x+sa*y,-22.52-sa*x+ca*y];
function slab(x0,x1,y0,y1,z,h,mat='stone') {
  solids.push([[great(x0,y0),great(x1,y0),great(x1,y1),great(x0,y1)],z,h,mat]);
}
slab(-5.56,5.56,-9.9,9.9,-2,.14);
slab(-5.56,-3.54,-9.9,9.9,.14,8.56);
for(const y of [-9.9,7.9]) slab(-3.54,3.54,y,y+2,.14,8.56);
slab(-3.54,3.54,-7.9,7.9,4,4.22,'wood');
// Keep the splays open right through the two-metre wall.
function lights(a,b,centres,low,high,r) {
  let outer=a,inner=a;
  for(const y of [...centres,b]){
    const w=y===b?0:r,k=y===b?0:r+.62;
    solids.push([[great(3.54,inner),great(5.56,outer),great(5.56,y-w),great(3.54,y-k)],low,high]);
    if(y===b)break;
    outer=y+r; inner=y+k;
    for(const h of [low-.17,high])slab(5.48,5.71,y-r-.38,y+r+.38,h,h+.17,'rock');
    for(const j of [y-r-.18,y+r])slab(5.5,5.64,j,j+.18,low,high);
  }
}
for (const [a,b,y] of [[-9.9,-.76,-3.05],[.76,9.9,4]]) {
  slab(3.54,5.56,a,b,.14,1.28);
  lights(a,b,[y],1.28,2.43,.105);
  slab(3.54,5.56,a,b,2.43,2.56);
}
slab(3.54,5.56,-9.9,9.9,2.56,5.36);
lights(-9.9,9.9,[-5.8,0,5.8],5.36,6.77,.26);
slab(3.54,5.56,-9.9,9.9,6.77,8.56);
slab(4.8,4.98,-.77,.77,.14,2.56,'wood');
for(const z of [.55,1.96])slab(4.98,5.06,-.76,.76,z,z+.14,'wood');
for(const y of [-1.1,.76])for(let i=0;i<7;i++)slab(5.49,5.7,y,y+.34,.14+i*.345,.48+i*.345,'rock');
slab(5.46,5.75,-1.18,1.18,2.56,2.9,'rock');
slab(5.56,6.11,-1.05,1.05,-.12,.14,'rock');
slab(-5.68,5.68,-10.02,10.02,8.56,8.78,'rock');
for(const side of [-1,1]){
  const x=5.26*side,y=9.6*side;
  slab(x-.3,x+.3,-9.9,9.9,8.78,9.46);
  slab(-4.96,4.96,y-.3,y+.3,8.78,9.46);
  for(let i=-4;i<=4;i++)slab(x-.3,x+.3,2.25*i-.59,2.25*i+.59,9.46,10.32);
  for(let i=-2;i<=2;i++)slab(2*i-.55,2*i+.55,y-.3,y+.3,9.46,10.32);
}
// Cross-beams under the western roof.
for (let i=0;i<9;i++) {
  const x=-14.43+i*1.43,y=-.55+i*1.54;
  solids.push([[[x-1.48,y+1.15],[x+1.32,y-1.35],[x+1.47,y-1.18],[x-1.33,y+1.32]],3.69,3.94,'wood']);
}

export default {
  period:'Around 1275',stone:'#d8d9d6',terrain:'coast',radius:[48,57],water:[0,-77,13,-23],
  walls,solids,pool:[spring,.73],
  towers:[
    ['D',...gate(-4.84,5.59),6.55,7.48,11.2,167],
    ['D',...gate(4.84,4.65),6.55,9.4,11.2,167],
    ['square',...gate(-8.45,2.35),2.4,3.6,9.15,-13],
    ['square',15.67,-17.41,7.8,11.9,9.6,-1,1.05],
    ['square',11.38,35.05,9.25,14.4,8.9,-55],
  ],
  gates:[
    [...gate(0,2.73),4.1,5.46,10.64,167,0,2.43],
    [1.4,-42.97,5.35,4.32,6.95,24,0,2.53],
    [7.68,-23.9,3.54,2.18,7.55,58,0,1.52],
    [5.31,26.5,3.94,1.86,5.6,238,0,1.58],
  ],
  roofs:[[-8.75,5.59,18.45,3.58,3.94,1.05,47.1]],
  halls:[
    [-6.35,-6.77,11.1,5.6,5.68,107.5,0,'hall'],
    [.92,-17.67,8.2,4.95,3.83,132,0,'service'],
    [-19.6,-5.96,8.67,3.55,3.34,46,0,'timber'],
  ],
  ditches:[[-48,-6,-24,22,7.8,3.1],[-24,22,2,48,7.8,3.1],[2,48,25,56,7.8,3.1]],
  paths:[
    [3.1,-10.2,6.1,1.1,3.12],[6.1,1.1,...gate(0,0),2.41],
    [...gate(0,0),...gate(0,16),2.29],[...gate(0,16),11.5,28,2.25],
    [11.5,28,7.7,25.04,1.41],[7.7,25.04,5.31,26.5,1.42],
    [7.7,25.04,2.16,19.48,1.58],[2.16,19.48,-.78,15.45,1.35],[-.78,15.45,-2.65,12.13,1.35],
    [-2.65,12.13,-14.86,-.98,1.31],[-14.86,-.98,-14.26,-12,1.78],
    [-14.26,-12,-12.12,-23,2.01],[-12.12,-23,...great(6.06,0),1.95],
    [-12.12,-23,-3.34,-32.32,2.31],[-3.34,-32.32,1.4,-42.97,2.27],
    [1.4,-42.97,5.59,-52.4,2.33],[5.59,-52.4,15,-55.31,2.28,0,-1.2],
    [15,-55.31,27,-49.12,2.19,-1.2,-3.4],[27,-49.12,34,-38.24,2.25,-3.4,-6],
    [-3.34,-32.32,7.62,-30.02,1.43],[7.62,-30.02,10.28,-25.52,1.39],
    [10.28,-25.52,7.68,-23.9,1.39],
    [7.68,-23.9,5.52,-22.54,1.37],[5.52,-22.54,6.35,-17,1.55],
    [6.35,-17,3.1,-10.2,1.76],[6.35,-17,8.3,-17,1.48],
    [8.3,-17,10.17,-17,1.46,0,1.05,'steps'],[3.1,-10.2,-3.65,-6,1.74],
  ],
  details:[
    ['flag',...gate(4.54,4.65),-13,11.2],['barrels',9.2,-13],['barrels',-17.8,-10.8],
    ['cart',-11,-31,18],['fire',-19,-18],['boat',-6,-83,34,-23],
  ],
  history:{
    headland:'Imagine arriving by boat. Between two beaches you would see a rock crowned with stone, but the most imposing entrance would be out of sight on the far side. Two generations of one family shaped that skyline. Llywelyn the Great probably built the inner stronghold around twelve thirty. His grandson, Llywelyn ap Gruffudd, made the castle stretch almost from end to end of the crag.',
    seagate:'Picture a sack of grain coming ashore. A ship could bring supplies close to the castle, but someone still had to carry that weight uphill. We can only guess at the path from the beach. Here at the top, the surviving walls give us a firmer clue. They outline a square tower with a passage through it. A later extension would have made the entrance longer and harder to force.',
    great:'Look at the narrow slits on either side of the door. Inside, each opening widens enough to give someone a choice of where to aim across the yard. The doorway itself is a puzzle. Later builders worked on its edges, so the entrance may have looked quite different in the princes’ time. Beyond the far wall there was precious little room to spare. Two sides of this tower seem to have fallen over the cliff.',
    covered:'Imagine two people meeting here, each carrying a bundle of firewood. One might have to back out. The space narrows because the builders of the outer defences had to squeeze a wall between the older castle and the edge of the hill. They roofed the gap. Someone walking the length of it could pass from one courtyard to the other without ever entering the prince’s private enclosure.',
    drums:'Stand between the rounded fronts and look up. A heavy grille could slide down across the passage while archers watched the approach through slits low in the towers. You might expect the arch at the ruins to tell us exactly how the gateway looked. In fact, masons rebuilt it in modern times. Even the tops of the towers changed twice as English kings raised the gateway in stages.',
    spring:'Think how often a household needed fresh water, from the first cooking pot of the day to the last bucket for the horses. Here, high above the salt water of the bay, a natural spring fed a tank inside the defences. Water was close at hand even with the gate shut. The stairs behind it led upstairs, so people fetching water and people going up to the chambers might have passed within arm’s reach.',
    postern:'Take the short way through this doorway and you come close to the foundations of a building against the southern wall. Some traces here have been read as the remains of a kitchen. Imagine bringing in fish from the shore and being able to turn straight towards the cooks. That tempting connection depends on what the building was for. Its foundations alone cannot settle the question.',
    north:'There is a clue to the tower’s later life in the way two walls meet at the ruins. A straight seam shows where builders set a stepped ramp against the older stonework. By then the English held Criccieth. A machine for hurling stones stood on the tower, but quite how its heavy parts reached the top remains a puzzle. Here you see the tower before those builders arrived.',
    plan:'Start with the smaller enclosure at the centre and find the twin towers. Now trace the later wall around it. The two generations of builders left a choice of routes from the sea gate to the heart of the castle. Try following both with a finger. One takes you almost the whole length of the rock before you turn back to enter the inner court. The other slips through a single small doorway.',
  },
  views:[
    ['headland','The princes’ stronghold',[83,75,71],[-7,-2,3],
      'The paired gate towers look inland. Follow the lower wall round the rock to the long south-west tower overlooking Cardigan Bay.'],
    ['seagate','Seaward entrance',[8,-56,4],[.8,-42,3.35],
      'The outer gate lies on the sea side. The short passage suggests a possible entrance before Edward the First added a barbican.'],
    ['great','South-west tower',[-8,-24.6,2.3],[-27,-24,4.44],
      'The Great Tower stood at the cliff edge. Its north wall and part of its east wall survive. The two narrow openings here face the courtyard.'],
    ['covered','Between the walls',[-15.7,-1.98,1.62],[-5.65,8.98,2],
      'The two outer courts meet in this narrow corridor. A roof once sheltered the way. Its timber supports and pitch are conjectural.'],
    ['drums','Facing the twin towers',[12.6,26.55,2.12],[8.83,11.65,5.62],
      'Llywelyn ab Iorwerth’s builders flanked the passage with two D-shaped towers. Both were raised after the English conquest.'],
    ['spring','The spring head',[...gate(-3.18,-1.87),1.86],[...gate(-3,.77),.8],
      'A spring supplied the cistern in the west tower. The recess and stair suggest how people could collect water and reach the upper rooms.'],
    ['postern','A second way in',[10.31,-32.87,2.6],[9.55,-21.32,3.54],
      'A small gate south of the projecting tower led directly to the inner court. Remains just inside may belong to a kitchen.'],
    ['north','Before the siege engine',[17.3,16.7,2.12],[11.38,35.05,4.23],
      'Edward the First later adapted the north tower for a siege engine. The shallow steps still visible at the ruins belong to that later phase.'],
    ['plan','The two outer courts',[-7,-3.1,131],[-7,-3,0],
      'North is up. Trace the western passage linking the two ends of the outer ward, then compare the direct route through the little south gate.'],
  ],
};
