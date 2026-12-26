// Cadw leaflet p.2. On a 1500 px high rendering, the 20 m bar spans
// about 119 px. Origin near (574,471), due west of the entrance.
const solids=[];
function box(x,y,w,d,z,h,mat='stone'){
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,h,mat]);
}
// Plain lengths of unfinished curtain, with no speculative battlements.
function course(points,width,top,z=-1.6){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1], [u,v]=points[i], l=Math.hypot(u-x,v-y);
    const a=(v-y)*width/(2*l), b=(x-u)*width/(2*l);
    solids.push([[[x+a,y+b],[u+a,v+b],[u-a,v-b],[x-a,y-b]],z,top]);
  }
}
course([[-36.6,23.6],[-28.1,-10],[-19.3,-43.6],[24.5,-22.2]],1.38,1.56);
course([[-36.6,23.6],[-8.3,24]],2.02,5.9);
course([[-8.3,24],[-.6,24.1]],2,3.3);
course([[-.6,24.1],[30.3,24.35]],2.04,5.28);
// Solid north-west turret, square north-east footing and hooked south-east return.
solids.push([Array.from({length:28},(_,i)=>[-36.6+1.94*Math.cos(i*Math.PI/14),23.6+1.94*Math.sin(i*Math.PI/14)]),-2,6.3]);
course([[30.35,23.6],[30.35,29.4],[42,29.4],[42,20.8],[33.7,20.8]],1.85,2.08);
course([[33.3,-16.3],[33.45,-18.5],[35.2,-20],[35.5,-21.9],[34.65,-23.7],
  [32.7,-25.25],[31.1,-25.6],[28.7,-24.7],[24.5,-22.2]],1.36,1.02);
// Corbelled west edge of the northern wall walk, also crenellated on the court side.
for(let i=0;i<7;i++){
  const y=9.35+i*1.72;
  box(32.34,y,.53,.41,8.33,9);
  box(31.99,y,.62,.51,8.66,9.06);
  box(31.86,y,.48,.93,9.56,10.52);
}
box(32.1,14.55,1.06,12.1,9,9.23);
box(31.86,14.55,.48,12.1,9.23,9.56);

// Gate towers have square backs and two cut corners each. Small crosses
// use recessed-looking dark oak on contrasting pale surrounds.
function loop(x,y,a,z){
  const t=a*Math.PI/180;
  function panel(w,d,start,end,material){
    const p=(u,v)=>[x+u*Math.cos(t)-v*Math.sin(t),y+u*Math.sin(t)+v*Math.cos(t)];
    solids.push([[p(-w/2,-d),p(w/2,-d),p(w/2,d),p(-w/2,d)],start,end,material]);
  }
  panel(.45,.05,z-.79,z+.79,'lime');
  panel(.93,.056,z-.17,z+.17,'lime');
  panel(.105,.081,z-.7,z+.7,'wood');
  panel(.75,.077,z-.059,z+.059,'wood');
}
for(const s of [-1,1]){
  const face=[[32.5,1.69],[40.65,1.69],[43,3.88],[43,6.55],[40.7,8.55],[32.5,8.55]]
    .map(([x,y])=>[x,y*s]);
  solids.push([face,-2.5,13.42]);
  for(const [a,b] of [[1,2],[2,3],[3,4],[4,5],[5,0]]){
    course([face[a],face[b]],.48,14.22,13.42);
  }
  loop(38,s*8.55,0,2.02);
  loop(41.85,s*7.55,-41*s,2.02);
  loop(41.825,s*2.785,43*s,2.02);
  loop(38.9,s*1.69,0,2.02);
  loop(41.85,s*7.55,-41*s,6.79);
  loop(38,s*8.55,0,6.79);
  // Two short dressed jambs and a stepped pointed reveal at the east face.
  box(41.24,s*1.868,.38,.35,0,2.14,'lime');
  for(let i=0;i<32;i++){
    const f=j=>Math.sqrt(3.38**2-(2.927*j/32)**2)-1.69;
    const r=f(i), z=2.14+i*2.4/32;
    box(41.22,s*(r+.19),.42,.38,z,z+.075,'lime');
    box(41.04,s*(r+2.24)/2,.48,2.24-r,z,z+.075);
  }
}
box(41.04,0,.48,4.48,4.54,13.42);
box(41.28,0,.14,.68,6.19,8.15,'lime');
box(41.36,0,.09,.34,6.36,8,'wood');
box(36.9,0,8.8,3.38,10.36,13.42);
box(41.08,0,.45,4.65,13.42,14.22);
box(32.72,0,.45,3.5,13.42,14.22);

// A low, broken shell over buried masonry. No assumed upper storey.
course([[9.9,5.65],[15.7,7.46],[19.2,7.46],[19.9,5.4]],2.15,3.66,.78);
course([[19.9,5.4],[20.6,-2.8]],1.13,1.78,.78);
course([[14.8,1.75],[14.86,.52],[16,-.38]],1.94,2.67,.78);
course([[5.3,4.7],[5.7,6.4]],1.23,2.13,.78);
export default {
  period:'Around 1314',stone:'#e1e1dc',terrain:'ridge',radius:[57,61],
  water:[-61,0,-90,-12,8],
  walls:[[33.55,8.51,33.55,20.94,9,2.16],[33.3,-16.58,33.3,-8.51,5.1,2.02]],
  towers:[],halls:[],solids,
  watch:[36.9,0,4.44,8.8,13.42,90,0],
  gates:[[38.85,0,4.44,3.99,10.36,90,0,3.38],[34.67,0,4.44,4.38,10.36,-90,0,2.81]],
  courts:[[[[3,6.4],[9.5,9.1],[20.8,9.6],[22.3,5.4],[22.1,-3.6],[15,-8.6],[7.5,-12.7],
    [3.5,-12],[2,-6],[6.6,.7]],.86]],
  ditches:[[48,-20,48,32,8.2,3.9],[-30,29.8,-10,30,4.4,1.38]],
  paths:[[-19,-4,-3,-4,3],[-3,-4,1,-15,2.65],[1,-15,13,-16,2.65],[13,-16,25,-9,2.65],
    [25,-9,28,0,2.65],[28,0,43,0,2.7],[43,0,53,0,3.15,0,0,'bridge'],[53,0,66,0,3.5],
    [28,0,26,18,2.2],[-3,-4,-6,12,2.35],[-19,-4,-14,-20,2.23]],
  details:[['cart',23,10,32],['barrels',28,13],['tent',-13,14,-11],['tent',-21,12,16],
    ['barrels',-18,8],['cart',-9,-11,22],['barrels',29,-13]],
  views:[
    ['thaw','The spur above the Thaw',[89,-103,86],[2,-5,1],
      'The ridge falls away on three sides. The strongest defences face the level approach on the east.'],
    ['east','Across the rock-cut ditch',[62,-3,3.8],[41,0,6.1],
      'The gate towers project into the ditch. The timber crossing here is a suggestion.'],
    ['splay','Covering the approach',[48,-7,2.1],[41.9,-3.6,2.54],
      'Look for the crosses on the angled faces. Each guardroom had four loops covering the road, passage and flanks.'],
    ['passage','Between two grilles',[37.74,0,1.63],[31.7,0,1.92],
      'Two portcullises guarded this passage. Beyond the narrower inner opening the earlier building stood directly ahead.'],
    ['court','Two levels of defence',[23,1.5,2.15],[33.1,1.6,6.7],
      'The left walk met the second floor. The right met the first. Stone brackets carried extra battlements along the court side of the higher walk.'],
    ['keep','The earlier tower',[6,-10,3.7],[14.9,4.8,1.65],
      'Thick walls survive on the mound. We show only the shell because the tower’s height during the new works is uncertain.'],
    ['turret','The north-west turn',[-24,12,2],[-35.3,23.3,3.55],
      'A small solid turret projects from the angle. The long west wall turns sharply south here.'],
    ['footings','Two different corners',[65,-39,51],[32,2,1],
      'Compare the rectangular north-east tower with the curved foundations to the south. The latter may never have reached full height.'],
    ['plan','An irregular ward',[6,-6.1,111],[6,-6,0],
      'North is at the top. The south curtain runs diagonally back from the ditch, making the western end much wider.'],
  ]
};
