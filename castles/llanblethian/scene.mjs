import {history} from '../../scripts/wards/history.mjs'
// Cadw leaflet p.2. On a 1500 px high rendering, the 20 m bar spans
// about 119 px. Origin near (574,471), due west of the entrance.
const solids=[], roofs=[], lights=[];
function box(x,y,w,d,z,h,mat='stone'){
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,h,mat]);
}
// Extrude a wall along the centre line of the courses.
function course(points,width,top,z=-1.6){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1], [u,v]=points[i], l=Math.hypot(u-x,v-y);
    const a=(v-y)*width/(2*l), b=(x-u)*width/(2*l);
    solids.push([[[x+a,y+b],[u+a,v+b],[u-a,v-b],[x-a,y-b]],z,top]);
    // Fill the outside wedge at a bend without widening the inner face.
    if(i>1){
      const [p,q]=points[i-2],scale=width/(2*Math.hypot(x-p,y-q));
      const side=Math.sign((x-p)*(v-y)-(y-q)*(u-x));
      if(side)solids.push([[[x,y],[x+side*(y-q)*scale,y+side*(p-x)*scale],
        [x+side*a,y+side*b]],z,top]);
    }
  }
}
// Change lifts as the work advances along the wall. The corners and
// bends still follow the plan. The heights and breaks are illustrative.
function lifts(a,b,width,stages){
  const point=t=>a.map((u,i)=>u+(b[i]-u)*t);
  let start=a;
  for(const [end,h] of stages){
    const p=point(end);
    course([start,p],width,h);
    start=p;
  }
}
lifts([-36.6,23.6],[-28.1,-10],1.38,[[.32,3.42],[.58,2.86],[.79,2.12],[1,1.76]]);
lifts([-28.1,-10],[-19.3,-43.6],1.38,[[.48,1.76],[.81,1.36],[1,1.08]]);
lifts([-19.3,-43.6],[24.5,-22.2],1.38,[
  [.29,1.08],[.58,1.48],[.69,1.88],[.74,2.39],[.81,2.84],[.9,3.38],[1,3.87]
]);
course([[-36.6,23.6],[-8.3,24]],2.02,5.9);
course([[-8.3,24],[-.6,24.1]],2,3.3);
course([[-.6,24.1],[30.3,24.35]],2.04,5.28);
// Solid north-west turret, square north-east footing and hooked south-east return.
solids.push([Array.from({length:28},(_,i)=>[-36.6+1.94*Math.cos(i*Math.PI/14),23.6+1.94*Math.sin(i*Math.PI/14)]),-2,6.3]);
course([[30.35,23.6],[30.35,29.4],[42,29.4],[42,20.8],[33.7,20.8]],1.85,2.08);
// Short return of the western jamb where the tower meets the north curtain.
course([[30.35,24.1],[32.1,24.1]],1.85,2.08);
course([[33.3,-16.3],[33.45,-18.5],[35.2,-20],[35.5,-21.9],[34.65,-23.7],
  [32.7,-25.25],[31.1,-25.6],[28.7,-24.7],[24.5,-22.2]],1.36,1.02);

// Cadw leaflet pp. 2–4. Follow the stepped footprint below the high walk.
// The gallery, openings, flue and gable are one possible lodging arrangement.
{
  // Local u runs along each face, v measures depth into the wall.
  function face(x,y,dx,dy,length,lo,hi,bays){
    const depth=lo===9?1.5:1.85;
    const piece=(u,v,w,d,z,top,mat)=>box(x+dx*u-dy*v,y+dy*u+dx*v,
      dx?w:d,dx?d:w,z,top,mat);
    const wall=(a,b,z,top)=>piece((a+b)/2,depth/2,b-a,depth,z,top);
    let start=0;
    for(const [u,sill,kind] of bays){
      const door=kind==='door',light=kind==='window';
      const r=door?.56:light?.58:.085,head=sill+(door?2.15:light?1.58:1.25);
      wall(start,u-r,lo,hi);
      if(sill>lo)wall(u-r,u+r,lo,sill);
      wall(u-r,u+r,head,hi);
      start=u+r;
      for(const s of [-1,1])piece(u+s*(r+.075),.06,.15,.23,sill,head,'lime');
      piece(u,.045,2*r+.43,.28,head,head+.18,'lime');
      if(!door)piece(u,.02,2*r+.41,.34,sill-.14,sill,'lime');
      if(door||light){
        piece(u,.39,2*r,.11,sill,head,'wood');
        if(light)piece(u,.14,.115,.39,sill,head,'lime');
        else for(const z of [9.41,10.69])piece(u,.323,.95,.04,z,z+.075,'strap');
      }
    }
    wall(start,length,lo,hi);
  }
  // Close the square corners between the ends of the foundation runs.
  for(const [x,y] of [[29.8875,29.8625],[42.4625,29.8625],[42.4625,20.3375]])
    box(x,y,.925,.925,-1.6,2.08);
  box(29.8875,23.3875,.925,.425,-1.6,2.08);
  face(42.925,30.325,-1,0,13.5,2.08,8.75,[[3.25,5.7],[6.75,2.36],[10.25,5.7]]);
  face(42.925,19.875,0,1,8.6,2.08,8.75,[[2.6,5.7],[4.55,2.36],[6.45,5.7]]);
  face(34.63,19.875,1,0,6.445,2.08,8.75,[[3.8,5.7]]);
  box(30.35,25.825,1.85,5.3,2.08,8.75);
  box(32.9525,24.1,3.355,1.85,2.08,8.75);
  box(33.365,24.1,2.53,1.85,-1.6,2.08);
  box(33.55,22.0875,2.16,2.175,-1.6,8.75);
  box(33.55,21.6675,2.16,1.335,8.75,9);
  box(36.175,26.75,9.8,3.45,4.12,4.36,'wood');
  box(37.8525,23.375,6.445,3.3,4.12,4.36,'wood');

  // Project the chamber over the short western return on stone brackets.
  for(let i=0;i<3;i++){
    for(const x of [29.8,30.9,32.05])box(x,23.175-.14*(i+1),.39,.28*(i+1),7.85+i*.3,8.15+i*.3);
    box(32.47-.135*(i+1),21.45,.27*(i+1),.4,7.85+i*.3,8.15+i*.3);
  }
  box(36.175,26.33,13.5,7.99,8.75,9);
  box(38.7775,21.105,8.295,2.46,8.75,9);
  box(32.065,21.4675,.81,1.735,8.75,9.23);
  box(31.86,21.4675,.48,1.735,9.23,9.96);
  box(38.7775,20.135,8.295,.52,9,9.62);
  box(42.665,21.365,.52,1.94,9,9.62);
  for(let i=0;i<5;i++){
    const x=35.17+i*1.8;
    box(x,20.135,1.11,.52,9.62,10.4);
    box(x,20.135,1.19,.62,10.4,10.53,'rock');
  }
  box(42.665,21.99,.52,.69,9.62,10.4);
  box(42.665,21.99,.62,.69,10.4,10.53,'rock');

  face(29.425,22.335,1,0,13.5,9,12.8,[[3.875,9,'door'],[7.4,10,'window'],[11.2,10,'window']]);
  face(42.925,30.325,-1,0,13.5,9,12.8,[[4.2,10.25,'window'],[9.3,10.25,'window']]);
  face(29.425,28.825,0,-1,4.99,9,12.8,[[2.495,9.95,'window']]);
  box(42.175,26.33,1.5,4.99,9,12.8);
  box(36.175,26.33,13.72,8.21,12.57,12.77,'rock');
  roofs.push([36.175,26.33,13.5,7.99,12.8,3.65]);
  box(41.6,26.33,1.1,.96,9,17.58);
  for(const z of [17.08,17.54])box(41.6,26.33,1.28,1.14,z,z+.14,'lime');
  box(41.6,26.33,.78,.64,17.68,17.71,'tile');
}

// Corbelled west edge of the northern wall walk, also crenellated on the court side.
for(let i=0;i<7;i++){
  const y=9.35+i*1.72;
  box(32.34,y,.53,.41,8.33,9);
  box(31.99,y,.62,.51,8.66,9.06);
  box(31.86,y,.48,.93,9.56,10.52);
}
box(32.1,14.55,1.06,12.1,9,9.23);
box(31.86,14.55,.48,12.1,9.23,9.56);

// Align each side of a chamber with one facet of the outer shell. Leave
// narrow throats in the stone and fan them out towards the guardroom.
function facet(a,b,c,d,base,top,light){
  const length=([x,y],[u,v])=>Math.hypot(x-u,y-v);
  function along(p,q,t){return p.map((x,i)=>x+t*(q[i]-x))}
  function slab(p,q,r,s,z,h,m='stone'){solids.push([[p,q,r,s],z,h,m])}
  if(!light){slab(a,b,d,c,base,top);return}
  const [t,z,kind]=light;
  const outer=u=>along(a,b,t+u/length(a,b));
  const inner=u=>along(c,d,t+u/length(c,d));
  const window=kind==='window',door=kind==='door';
  const jamb=door ? .49 : window ? .44 : .06, spread=door ? .54 : window ? .63 : .49;
  const h=door ? 1.02 : window ? .81 : .72;
  const span=door ? .7 : window ? .62 : .53;
  const mouth=u=>along(outer(u),inner(0),.105);
  const trim=u=>along(outer(u),inner(0),-.035);
  slab(a,b,d,c,base,z-h);
  slab(a,b,d,c,z+h,top);
  for(const sign of [-1,1]){
    const end=sign<0?a:b,back=sign<0?c:d;
    const cheek=(lo,hi,w)=>{
      slab(end,outer(sign*w),mouth(sign*w),back,lo,hi);
      solids.push([[back,mouth(sign*w),inner(sign*spread)],lo,hi,'stone']);
      slab(trim(sign*span),trim(sign*w),mouth(sign*w),mouth(sign*span),lo,hi,'lime');
    };
    if(kind==='cross'){
      cheek(z-h,z-.07,jamb);
      cheek(z-.07,z+.07,.38);
      cheek(z+.07,z+h,jamb);
    }else cheek(z-h,z+h,jamb);
  }
  for(const edge of door?[1]:[-1,1]){
    const sill=z+edge*h,lip=sill+edge*.14;
    slab(trim(-span-.07),trim(span+.07),mouth(span+.07),mouth(-span-.07),
      Math.min(sill,lip),Math.max(sill,lip),'lime');
  }
  if(window||door){
    const recess=u=>along(outer(u),inner(u),.32);
    slab(recess(-span),recess(span),inner(span),inner(-span),z-h,z+h,'wood');
    if(window)slab(trim(-.055),trim(.055),mouth(.055),mouth(-.055),z-h,z+h,'lime');
  }
}
for(const s of [-1,1]){
  const side=points=>points.map(([x,y])=>[x,y*s]);
  const face=side([[32.5,1.62],[40.65,1.62],[43,3.88],[43,6.55],[40.7,8.55],[32.5,8.55]]);
  const room=side([[34.2,3.34],[39.95,3.34],[41.25,4.57],[41.25,5.87],[39.95,6.94],[34.2,6.94]]);
  // The passage liner behind the fourth loop limits the depth of its recess.
  const ground=[.78,.5,0,.5,.32,0];
  const first=[0,0,0,.5,.32,0];
  // The high and low walks meet different floors. Upper court windows
  // illustrate one possible domestic arrangement, with shutters closed.
  for(let i=0;i<6;i++){
    const j=(i+1)%6, wall=[face[i],face[j],room[i],room[j]];
    facet(...wall,-3.9,4.15,ground[i]&&[ground[i],2.02,'cross']);
    if(i===4&&s<0){
      const mid=([x,y],[u,v])=>[(x+u)/2,(y+v)/2];
      const p=mid(face[i],face[j]),q=mid(room[i],room[j]);
      facet(face[i],p,room[i],q,4.55,8.78,[.64,6.79,'cross']);
      facet(p,face[j],q,room[j],4.55,8.78,[.74,6.12,'door']);
    }else facet(...wall,4.55,8.78,first[i]&&[first[i],6.79,'cross']);
    facet(...wall,9,13.09,i===4&&s>0?[.87,10.04,'door']:i===5?[.51,10.97,'window']:null);
    if(i!==0)course([face[i],face[j]],.48,14.22,13.42);
    if(i>=1&&i<=3){
      course([face[i],face[j]],.76,.35,-3.9);
      course([face[i],face[j]],.46,.65,.35);
    }
  }
  for(const [z,h] of [[4.15,4.55],[8.78,9],[13.09,13.42]])solids.push([face,z,h]);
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

// Give each chamber its own ridge behind the parapet. The roof of
// the passage is still an open walk for the guard between the two.
for(const s of [-1,1]){
  roofs.push([37.1,5.12*s,6.75,4.76,13.56,2.36]);
  box(35.25,s*6.37,.82,.78,13.28,15.96);
  box(35.25,s*6.37,.98,.93,15.9,16.1,'lime');
  box(35.25,s*6.37,.64,.58,16.1,16.14,'tile');
  // An interpreted upper light in the end of the lodging, towards the road.
  lights.push([[43,5.19*s-.59],[43,5.19*s+.59],10.12,11.27,12.03,false,0,0]);
  for(const [z,h] of [[4.12,4.28],[8.8,8.97],[13.12,13.34]]){
    course([[40.64,1.61*s],[43.02,3.87*s],[43.02,6.56*s],[40.71,8.56*s]],.21,h,z);
  }
  // Dressed returns frame the narrow east face without filling the loops.
  for(let i=0;i<23;i++){
    const z=.67+i*.54;
    for(const y of [3.88,6.55]){
      const sign=y<5?1:-1, length=i%2?.24:.38;
      box(43,s*(y+sign*length/2),.126,length,z,z+.532,'lime');
    }
  }
  for(const x of [33.18,35.05,36.92,38.79,40.5]){
    box(x,s*8.55,.96,.51,14.21,14.97);
    box(x,s*8.55,1.035,.613,14.97,15.1,'lime');
  }
  for(const [x,y,a] of [[41.82,2.76,43.7],[43,5.22,90],[41.85,7.55,139]]){
    const r=a*Math.PI/180;
    const run=w=>[-1,1].map(k=>[x+k*w*Math.cos(r),s*(y+k*w*Math.sin(r))]);
    course(run(.57),.5,14.97,14.18);
    course(run(.63),.63,15.1,14.97);
  }
  for(const y of [2.06,4.2,6.36,8.18]){
    box(32.5,s*y,.51,1.04,14.21,14.97);
    box(32.5,s*y,.62,1.12,14.97,15.1,'lime');
  }
}
for(const x of [32.72,41.08]){
  for(const y of [-1.51,0,1.51]){
    box(x,y,.48,.8,14.21,14.95);
    box(x,y,.56,.89,14.95,15.08,'lime');
  }
}
lights.push([[41.29,-.54],[41.29,.54],10.72,11.7,12.43,false,0,0]);

// The pier visible in the 1905 photograph makes a taller surviving
// fragment plausible. Keep the outline of the mound and the low east
// return visible through the gate. Only the north end is being repaired.
course([[9.9,5.65],[15.7,7.46],[19.2,7.46],[19.9,5.4]],2.15,4.39,.78);
course([[11.2,6.06],[15.7,7.46],[19.2,7.46],[19.9,5.4]],2.1,6.14,4.39);
course([[13.5,6.78],[15.7,7.46],[19.2,7.46]],2.08,6.68,6.14);
course([[19.9,5.4],[20.6,-2.8]],1.13,1.78,.78);
course([[19.9,5.4],[20.14,2.57]],1.13,3.62,1.78);
course([[14.8,1.75],[14.86,.52],[16,-.38]],1.94,2.67,.78);
course([[5.3,4.7],[5.7,6.4]],1.23,2.13,.78);
for(let j=0;j<4;j++)box(16.19+j*.78,7.44,.764,1.95,6.68,6.92);

export default {
  period:'Around 1314',stone:'#e1e1dc',terrain:'ridge',radius:[57,61],
  water:[-61,0,-90,-12,8],
  walls:[[33.55,8.51,33.55,20.94,9,2.16],[33.3,-16.58,33.3,-8.51,5.1,2.02]],
  towers:[],solids,roofs,lights,
  // Temporary domestic and service ranges to either side of the busy yard.
  halls:[[10.8,17.8,15.6,6.6,4.26,0,0,'timber'],[-4.7,-24.3,12.4,5.7,3.17,188,0,'timber']],
  watch:[36.9,0,4.44,8.8,13.42,90,0],
  gates:[[38.85,0,4.44,3.99,10.36,90,0,3.38],[34.67,0,4.44,4.38,10.36,-90,0,2.81]],
  courts:[[[[3,6.4],[9.5,9.1],[20.8,9.6],[22.3,5.4],[22.1,-3.6],[15,-8.6],[7.5,-12.7],
    [3.5,-12],[2,-6],[6.6,.7]],.86]],
  ditches:[[46.9,-20,46.9,32,10.9,3.9],[-30,29.8,-10,30,4.4,1.38]],
  paths:[[-19,-4,-3,-4,3],[-3,-4,1,-15,2.65],[1,-15,13,-16,2.65],[13,-16,25,-9,2.65],
    [25,-9,28,0,2.65],[28,0,43,0,2.7],[43,0,53,0,3.15,0,0,'bridge'],[53,0,66,0,3.5],
    [28,0,26,18,2.2],[-3,-4,-6,12,2.35],[-19,-4,-14,-20,2.23],
    [-6,12,10.8,12,2.36],[10.8,12,10.8,14.6,1.86],[10.8,12,26,15,2.1],
    [1,-15,-5.1,-21.6,2.12],[13,-16,16,-18.75,2.4],[26,18,28,22,1.63]],
  details:[['cart',23,10,32],['barrels',28,13],['tent',-13,14,-11],['tent',-21,12,16],
    ['barrels',-18,8],['cart',-9,-11,22],['barrels',29,-13],
    ['flag',32.53,7.28,23,13.41],['flag',42.63,20.66,-22,9],
    ['market',5.64,10.32,4],['barrels',16.46,13.27],['barrels',-9.3,-20.8],
    ['tent',-12.4,-27.4,15],['cart',6.1,-20.65,23]],
  history: history(import.meta.url),
  views:[
    ['thaw','The spur above the Thaw',[78,-89,73],[2,-5,2],
      'The ridge falls away on three sides. The strongest defences face the level approach on the east.'],
    ['east','Across the rock-cut ditch',[68,-4,4.3],[41,0,7.6],
      'The angled towers extend down into a ditch cut through rock. The timber crossing here is a suggestion.'],
    ['splay','Covering the approach',[48,-7,2.1],[41.9,-3.6,2.54],
      'Look for the crosses on the angled faces. Each guardroom had four loops covering the road, passage and flanks.'],
    ['passage','Between two grilles',[37.74,0,1.63],[31.7,0,1.92],
      'Two portcullises guarded this passage. Beyond the narrower inner opening the earlier building stood directly ahead.'],
    ['court','Two levels of defence',[21.5,-1.8,5.5],[33.1,2.2,7.45],
      'The left walk met the second floor. The right met the first. Stone brackets carried extra battlements along the court side of the higher walk.'],
    ['keep','An earlier tower?',[6,-10,4.6],[14.9,4.8,3.46],
      'Thick walls survive on the mound. We show only the shell because the tower’s height during the new works is uncertain.'],
    ['turret','The north-west turn',[-24,12,2],[-35.3,23.3,3.55],
      'A small solid turret projects from the angle. The long west wall turns sharply south here.'],
    ['footings','Two different corners',[65,-39,51],[32,2,1],
      'Compare the rectangular north-east tower with the curved foundations to the south. The latter may never have reached full height.'],
    ['plan','An irregular ward',[6,-6.1,111],[6,-6,0],
      'North is at the top. The south curtain runs diagonally back from the ditch, making the western end much wider.'],
  ]
};
