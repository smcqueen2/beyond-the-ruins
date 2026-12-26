// Pennard, in metres east and north of a point on the gate axis.
// See the README for the source sheets and the limits of this phase.
const walls=[], solids=[];
function block(x1,y1,x2,y2,z,h,mat='stone'){
  solids.push([[[x1,y1],[x2,y1],[x2,y2],[x1,y2]],z,h,mat]);
}
// Order the runs counterclockwise to place the parapets outside.
const line=[[16.6,5.15],[12.85,12.4],[-7.7,10.4],[-11.8,9.2],
  [-13.6,8],[-16.45,-.5],[-16.15,-9.55],[-12.55,-14],[-8.4,-16.5],
  [-5.35,-17.1],[-1,-16.9],[5.1,-15.5],[9.6,-13.9],[13.7,-11.55],[18.85,-4.6]];
const heights=[7.9,6.5,6.5,6.5,5.1,5.1,5.1,5.1,5.6,5.6,5.6,6.2,6.8,7.9];
for(let i=0;i<heights.length;i++)walls.push([...line[i],...line[i+1],heights[i],1.1]);

// The garderobe projects just beyond the north face. A timber gallery
// behind the wall tests one way to gain a useful width at the drains.
block(-9.25,9.37,-7.2,11.27,-.25,6.55);
block(-8.49,11.26,-7.97,11.29,.06,1.13,'tile');
const northY=x=>10.4+(x+7.7)*2/20.55;
for(let i=0;i<72;i++){
  const x=-7.75+i*.277,u=x+.272;
  solids.push([[[x,northY(x)-.45],[x,northY(x)-1.49],
    [u,northY(u)-1.49],[u,northY(u)-.45]],6.38,6.5,'wood']);
  if(i%6===0){
    block(x,northY(x)-1.53,x+.155,northY(x)-.35,6.14,6.38,'wood');
    block(x,northY(x)-1.45,x+.12,northY(x)-1.33,6.35,7.42,'wood');
  }
}
solids.push([[[-7.77,8.94],[12.16,10.88],[12.16,11],[-7.77,9.06]],7.34,7.46,'wood']);

// The first hall survives here as a plan. Mortared exterior walls taper
// northwards. Leave breaks where the excavation drawing is incomplete.
block(-11.8,5.05,-4.9,5.75,-.18,.56);
block(-11.35,-12.85,-8.55,-12.15,-.18,.48);
block(-5,-12.48,-3.75,-11.78,-.18,.48);
function hallEdge(t,u,east){
  const edge=y=>(east?-4.95:-11.8)-(y-5.75)*(east?.066:.026);
  solids.push([[[edge(t),t],[edge(t)+.7,t],[edge(u)+.7,u],[edge(u),u]],-.15,.53]);
}
for(const [t,u] of [[-12.8,-9.35],[-8,-.5],[.9,5.75]])hallEdge(t,u,false);
for(const [t,u] of [[-12.4,-10.55],[-6.2,-1.2],[.65,5.75]])hallEdge(t,u,true);
block(-11.55,1.4,-9.35,1.95,-.1,.42);
block(-7.71,1.4,-4.5,1.95,-.1,.42);
block(-11.3,-7.26,-7.33,-6.88,-.1,.35);
block(-6,-7.26,-4,-6.88,-.1,.35);
block(-10.97,-6.6,-10.42,1.35,0,.34);
block(-5.37,-5.8,-4.67,-1.58,0,.34);

// North guardroom, with a wider rectangular rear, open door, beam ledge
// and a splayed loop in the curved face. The first floor is conjectural.
const centre=18.05,axis=3.64;
const at=(a,r)=>[centre+Math.cos(a)*r,axis+Math.sin(a)*r];
const sector=(a,b,r,R,z,h,mat='stone')=>solids.push([[at(a,r),at(a,R),at(b,R),at(b,r)],z,h,mat]);
const slice=Math.PI/16;
for(let i=-8;i<8;i++){
  const a=i*slice,b=a+slice;
  for(let j=0;j<6;j++)sector(a,b,1.24,2.25+(6-j)*.074,j===0?-.3:j*.19,(j+1)*.19);
  // The lower room also looks across the entrance. Only the inward
  // opening is repeated upstairs. Each splay passes through the shell.
  const inward=i===-6||i===-5;
  if(i===1||i===2||inward){
    const mid=inward?-5:2, left=i<mid;
    const outer=(left?-.034:.034)+mid*slice, side=left?a:b;
    let base=1.14;
    for(const sill of inward?[1.43,5.72]:[1.43]){
      sector(a,b,1.24,2.25,base,sill);
      solids.push([[at(side,1.24),at(side,2.25),at(outer,2.25),
        at(left?a+.006:b-.006,1.24)],sill,sill+1.19]);
      base=sill+1.19;
    }
    sector(a,b,1.24,2.25,base,9.3);
  }else sector(a,b,1.24,2.25,1.14,9.3);
  sector(a,b,1.75,2.25,9.3,9.92);
  if((i+8)%4<2)sector(a,b,1.75,2.25,9.92,10.88);
  sector(a,b,1.65,2.32,9.05,9.22,'rock');
}
block(13.3,1.39,18.07,2.4,-.22,9.3);
block(13.3,5.62,16.42,6.68,-.22,9.3);
solids.push([[[16.38,5.62],[17.03,4.88],[18.07,4.88],[18.07,5.89],
  [17.47,5.89],[16.42,6.68],[16.38,6.68]],-.22,9.3]);
block(13.3,2.4,14.28,2.89,-.22,9.3);
block(13.3,4.16,14.28,5.62,-.22,1.11);
block(13.3,4.16,14.28,5.62,1.32,9.3);
block(13.3,4.16,13.56,5.62,1.11,1.32);
block(13.75,4.16,14.28,5.62,1.11,1.32);
block(13.56,5.32,13.75,5.62,1.11,1.32);
block(13.3,2.89,14.28,4.16,2.19,4.42);
block(13.3,2.89,14.28,4.16,6.59,9.3);
block(13.18,2.67,14.35,4.39,2.13,2.34,'rock');
block(13.18,2.67,14.35,4.39,6.59,6.84,'rock');
// One possible route for the external stair. Keep a clear approach
// beneath the landing to the documented lower door and its bar chase.
for(let i=0;i<22;i++){
  const x=6.04+i*.27,z=4.48*(i+1)/23;
  block(x,4.55,x+.267,5.8,z-.095,z,'wood');
  for(const y of [4.62,5.57]){
    block(x-.012,y,x+.28,y+.155,z-.39,z-.085,'wood');
    if(i%5===0)block(x+.02,y,x+.175,y+.155,-.12,z+.02,'wood');
  }
}
for(let i=0;i<12;i++)block(11.98,2.8+i*.25,13.36,3.045+i*.25,4.35,4.48,'wood');
for(const y of [2.83,4.6,5.59])block(11.96,y,13.5,y+.18,4.13,4.35,'wood');
for(const y of [2.83,4.33,5.59])block(11.99,y,12.17,y+.18,-.16,5.36,'wood');
for(const y of [2.83,5.59])block(12,y,13.39,y+.14,5.31,5.45,'wood');
block(12,2.83,12.14,4.51,5.31,5.45,'wood');
block(14.18,2.34,17.64,2.51,3.93,4.12,'rock');
block(14.18,5.48,16.53,5.64,3.93,4.12,'rock');
for(let i=0;i<6;i++){
  const x=14.4+i*.64;
  block(x,2.31,x+.18,i<4?5.69:4.98,4.12,4.34,'wood');
}
const deck=[[13.48,1.64],[18.05,1.64],...Array.from({length:15},(_,i)=>at((i-7)*slice,2)),
  [18.05,5.64],[17.12,5.64],[16.28,6.47],[13.48,6.47]];
solids.push([deck,4.34,4.48,'wood'],[deck,9.11,9.31,'wood']);
for(const [y,end] of [[1.39,18.05],[6.18,16.42]]){

  block(13.3,y,end,y+.5,9.3,9.92);
  for(let x=13.3;x<end-.5;x+=1.77)block(x,y,Math.min(end,x+.93),y+.5,9.92,10.88);
}
block(13.3,1.57,13.8,6.45,9.3,9.92);
for(const y of [1.64,3.57,5.46])block(13.3,y,13.8,y+.96,9.92,10.88);
solids.push([[[16,6.18],[17.2,5.39],[18.05,5.39],[18.05,5.89],[17.47,5.89],[16.4,6.68]],9.3,9.93]);
block(17.25,5.39,18.05,5.89,9.93,10.88);

// The segmental window is suggested by a shallow reveal and closed
// shutters on the shared gate core. The individual boards are conjectural.
for(let i=0;i<12;i++){
  const y=(i-6)*.146;
  const head=5.54+.56*Math.sqrt(1-((y+.073)/.876)**2);
  block(18.395,y,18.45,y+.143,4.87,head,'wood');
  block(18.385,y,18.61,y+.143,head,head+.22,'rock');
}
for(const s of [-1,1]){
  const y=s===1?.876:-1.096;
  for(let i=0;i<4;i++)block(18.39,y,18.61,y+.22,4.87+i*.28,5.146+i*.28,'rock');
  for(const z of [5,5.52])block(18.45,s*.45-.398,18.507,s*.45+.398,z,z+.084,'wood');
}
block(18.37,-1.16,18.67,1.16,4.71,4.88,'rock');

export default {
  period:'Early 14th century',stone:'#e7dfce',terrain:'dunes',radius:[33,24],
  water:[-38,0,-107,-11,17],
  walls,solids,halls:[],
  towers:[['D',17.04,-3.64,4.5,6.4,9.3,90],['D',-12.06,9.18,4.58,4.26,6.51,211]],
  gates:[[16.35,0,3.94,4.1,9.27,90,0,2.4]],
  ditches:[[21,13,25.2,2,7.4,2.2],[25.2,2,24.5,-8.2,7.3,2.4],[24.5,-8.2,15,-18,7,2.2],
    [15,-18,2,-22,6.4,1.9],[2,-22,-10,-22.3,6.3,1.7],[-10,-22.3,-18,-17,6,1.5]],
  paths:[[-1,0,9,0,2.6],[9,0,20.7,0,2.24],[20.7,0,29.3,0,2.33,0,0,'bridge',3.9],
    [29.3,0,36,-1.4,2.54],[36,-1.4,42,-4.5,2.5,0,-.7],[-1,0,-4.3,-.4,1.37],[9,0,13.4,3.54,1.22]],
  details:[['barrels',10.9,7.25],['cart',6.15,-6.8,54],['fire',-7.86,-5.12],['flag',-12.07,9.14,15,6.51]],
  history:{
    burrows:'Imagine arriving here to attend a court of the lords of Gower. On occasion in the fourteenth century, people had to come to Pennard for business usually heard at Swansea. Beyond the ditch lay a small community with its own church. Windblown sand would eventually drive both inland. The neighbouring buildings lie outside this reconstruction, but they help explain all the coming and going at a manor like this.',
    crossing:'Watch where the moving end of the bridge meets the rest of the crossing. One reading of two angled openings in the gate suggests timbers for raising a span. Its reach here is an estimate. Even with the bridge down, a visitor would still have to pass between the curved towers and under a grille. Traces of the grooves for that grille suggest a surprisingly light barrier.',
    rear:'Think of the two journeys a guard might make from here. At ground level he could walk straight in from the yard and slide a bar across the door behind him. A long socket beside the northern doorway could take the bar when the door stood open. For the room overhead we have tried an outside timber stair. The route up and the shape of the landing are much less certain.',
    beams:'Imagine standing close enough to put your shoulder against one of the sloping sides of that opening. A small step sideways would change how much of the approach you could see. A second slit turns towards the entrance itself. The two lines of sight explain why the masons cut openings at such different angles through the thick wall at the end of this little room.',
    hall:'Picture a row of people sitting with their backs to the wall, facing the fire. The benches help us imagine how the middle room worked. At either end, a partition screened off a smaller space. One might have been a private chamber and the other a place to prepare or store supplies. Even if the lord held court here at Pennard, we cannot place a particular hearing in this room.',
    gallery:'Look across the yard at the height of the walls. On the approach side, the masons built considerably higher than they did above the steep western slope. At the north wall, small holes in the stonework tell two stories. Lower sockets once took the ends of scaffold timbers. Higher up, a separate row let rainwater escape, a useful clue when trying to put the missing floor back in place.',
    turret:'Follow the face of the curtain to the small projection beside the curve of the turret. A shaft here could carry waste clear of the occupied space. In the turret itself, a surviving opening looks west, out over the steep ground. Later builders chose this side of the castle for a much larger room with windows looking in two directions. Its foundations lie beyond the wall shown here.',
    plan:'Begin with the oval yard and imagine taking away the stonework. A bank enclosing this space was the heart of the first castle in the twelfth century. The hall came later, while the old earthwork still defined the enclosure. By the time the twin towers rose at the entrance, the builders had inherited the outline you see here. Only a short piece of the southern curve survives to guide us.'
  },
  views:[
    ['burrows','Above Pennard Burrows',[53,-42,37],[1,-2,2.6],
      'The gate faces the landward approach. On the far side the ground drops towards Pennard Pill, the stream that winds out into Three Cliffs Bay.'],
    ['crossing','Across the ditch',[34,-1.6,2.1],[17.6,0,5.05],
      'Look for the window above the gate. The timber crossing spans the ditch of an earlier earthwork. Its length and supports are conjectural.'],
    ['rear','Behind the gate',[-2.3,-3.15,1.79],[15,1.43,4.53],
      'From the court the imbalance becomes clear. The north tower on the left spreads out into a broad square chamber behind its narrow curved front.'],
    ['beams','Under the beams',[14.53,3.17,1.74],[18.39,4.15,2.81],
      'A ledge inside the north tower helps locate the lost first floor. Look beneath the reconstructed joists towards the arrow slit, which widens towards the room.'],
    ['hall','The earlier hall',[-3.65,-16.85,17.45],[-8.31,-3.43,.26],
      'Low walls trace three rooms. The largest had a hearth and stone benches. Excavation found the hall here, but whether its roof still stood when the gate was built is uncertain.'],
    ['gallery','Above the court',[10.65,11.24,8.09],[-9.6,9.17,6.91],
      'The north wall is barely a metre thick. Timber boards could have widened the walk behind the battlements. Drain holes suggest its level.'],
    ['turret','The cliff turret',[-24,28,10.3],[-9.4,9.61,3.85],
      'A small half-round turret overlooks the drop. The shallower projection beside it housed a latrine. The larger west tower belongs to a later phase.'],
    ['plan','Inside the ringwork',[1,-3.15,72],[1,-3,0],
      'North is up. Trace the ditch around the east and south sides. The curved curtain follows the older enclosure, with considerable uncertainty along the southern arc.']
  ]
};
