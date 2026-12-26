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
// Short return of the western jamb where the tower meets the north curtain.
course([[30.35,24.1],[32.1,24.1]],1.85,2.08);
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
  ditches:[[46.9,-20,46.9,32,10.9,3.9],[-30,29.8,-10,30,4.4,1.38]],
  paths:[[-19,-4,-3,-4,3],[-3,-4,1,-15,2.65],[1,-15,13,-16,2.65],[13,-16,25,-9,2.65],
    [25,-9,28,0,2.65],[28,0,43,0,2.7],[43,0,53,0,3.15,0,0,'bridge'],[53,0,66,0,3.5],
    [28,0,26,18,2.2],[-3,-4,-6,12,2.35],[-19,-4,-14,-20,2.23]],
  details:[['cart',23,10,32],['barrels',28,13],['tent',-13,14,-11],['tent',-21,12,16],
    ['barrels',-18,8],['cart',-9,-11,22],['barrels',29,-13]],
  history:{
    thaw:'Picture the country around the castle in the middle of the thirteenth century. The borough of Cowbridge was founded in 1254, a few years after Richard de Clare took possession of Llanblethian. By the time his family began the great gatehouse, there was a town close by. Anyone coming along the ridge would have seen the most imposing face of the castle first. The river bends around the spur below, though we show only one short reach.',
    east:'Look at the stone edging the entrance. Masons had a supply of grey limestone close at hand for the walls. For the finer work they brought in a warmer, buff stone from near Southerndown. Imagine the light catching that pale arch above the dark passage. Much of the carefully cut stone around the windows has gone, so the entrance gives us our best clue to the contrast in colour.',
    splay:'Imagine standing inside one of these towers. Behind the narrow slit the opening widens, giving you room to turn and follow someone coming up to the gate. The angle of the wall does some of the work for you. Centuries later the southern guardroom became a prison. Three of its loops were altered and a hatch was made in the passage wall so that food could be passed through.',
    passage:'Pause between the towers and look up. Eight carved ribs of Sutton stone once crossed the vaulted ceiling. There was a slot overhead, and heavy doors barred the way as well as the two grilles. Three doorways opened off the passage. Two served the guardrooms. The third led to stairs, so a guard could leave the entrance and climb to the rooms above without stepping out into the court.',
    court:'Follow the lower walk back towards the gate. A small fireplace, a single narrow window and four arrow loops tell us something about the room on that floor. Even at midday it must have been dim. A guard might have spent a long shift there. The higher walk could have connected much more comfortable rooms with a second lodging in the tower at the far end.',
    keep:'As late as 1905 a photographer caught a tall pier of masonry still standing here. It has since fallen. A block on the mound holds a clue to the building’s history. Its mortar differs from the mortar elsewhere in the ruins of the tower. Someone may have patched up the old building while work went ahead on the new gatehouse. We cannot yet put a date to that repair.',
    turret:'There is no little room inside this round projection. The builders packed the corner solid where the two walls meet. Look along the northern stretch and imagine the work of dressing enough stone to cover both faces. Much of that outer skin has disappeared, though some remains at the foot of the wall. Beyond it there are traces of a ditch that seems to stop part way along.',
    footings:'A later route into the grounds ran straight through the remains of the rectangular tower. Imagine the change in scale if you could put back an upper room level with the high walk. At the other end of the front, the wall sweeps around a much smaller space. Here so little masonry survives that even the question of whether there was an upper room remains open.',
    plan:'Trace the long diagonal wall back to the eastern front. How much of this circuit had the builders finished when Gilbert de Clare died at Bannockburn in 1314? The inquiry after his death credits him with starting a castle here. The ditch and low walls suggest work remained to be done. Seven years later, during the revolt against Hugh Despenser, the castle was taken and set on fire.',
  },
  views:[
    ['thaw','The spur above the Thaw',[89,-103,86],[2,-5,1],
      'The ridge falls away on three sides. The strongest defences face the level approach on the east.'],
    ['east','Across the rock-cut ditch',[62,-3,3.8],[41,0,6.1],
      'The angled towers extend down into a ditch cut through rock. The timber crossing here is a suggestion.'],
    ['splay','Covering the approach',[48,-7,2.1],[41.9,-3.6,2.54],
      'Look for the crosses on the angled faces. Each guardroom had four loops covering the road, passage and flanks.'],
    ['passage','Between two grilles',[37.74,0,1.63],[31.7,0,1.92],
      'Two portcullises guarded this passage. Beyond the narrower inner opening the earlier building stood directly ahead.'],
    ['court','Two levels of defence',[21.5,-1.8,5.5],[33.1,2.2,7.45],
      'The left walk met the second floor. The right met the first. Stone brackets carried extra battlements along the court side of the higher walk.'],
    ['keep','An earlier tower?',[6,-10,3.7],[14.9,4.8,1.65],
      'Thick walls survive on the mound. We show only the shell because the tower’s height during the new works is uncertain.'],
    ['turret','The north-west turn',[-24,12,2],[-35.3,23.3,3.55],
      'A small solid turret projects from the angle. The long west wall turns sharply south here.'],
    ['footings','Two different corners',[65,-39,51],[32,2,1],
      'Compare the rectangular north-east tower with the curved foundations to the south. The latter may never have reached full height.'],
    ['plan','An irregular ward',[6,-6.1,111],[6,-6,0],
      'North is at the top. The south curtain runs diagonally back from the ditch, making the western end much wider.'],
  ]
};
