// Work with the hall running roughly across the sheet as on the Cadw plan.
// Rotate the complete assembly to put north up, including the visitor cameras.
const rad = Math.PI / 180, turn = -49;
const shift = ([x,y], a, u, v) => [x + u*Math.cos(a*rad) - v*Math.sin(a*rad),
                                   y + u*Math.sin(a*rad) + v*Math.cos(a*rad)];
const orient = ([x,y,...tail]) => [...shift([0,0],turn,x,y), ...tail];
const place = ([x,y,w,d,h,a=0,...tail]) => [...orient([x,y]),w,d,h,a+turn,...tail];
const line = ([x,y,u,v,...tail]) => [...orient([x,y]),...orient([u,v]),...tail];
const walls=[], solids=[], towers=[], ditches=[];
function chain(points,h,d){
  for(let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,d]);
}
const hex = (centre,r,angle) => Array.from({length:6},(_,i)=>shift(centre,angle+60*i,r,0));
function edge(p,q){
  const a=Math.atan2(q[1]-p[1],q[0]-p[0])/rad;
  const length=Math.hypot(q[0]-p[0],q[1]-p[1]);
  // Positive offsets project beyond the outward face.
  const box=(x,y,w,d,z,t,m='stone')=>solids.push([
    [[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,r])=>shift(p,a,x+s*w/2,-y+r*d/2)),z,t,m]);
  return {length,box};
}
// Build each storey around a void and cut the lights through both wall faces.
// The thickness, stepped window heads and corbel pitch are illustrative.
function faceted(poly,h,levels,overhang,kind){
  const centre=poly.reduce(([u,v],[x,y])=>[u+x/poly.length,v+y/poly.length],[0,0]);
  const mix=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];
  const inner=poly.map(p=>mix(p,centre,kind==='keep'?.31:.26));
  const gate=kind==='gate'||kind==='closet';
  solids.push([poly,-2.6,.28],[poly,h-.43,h]);
  for(const z of levels.slice(1))solids.push([inner,z-1.24,z-1.06,'wood']);
  for(let i=0;i<poly.length;i++){
    const j=(i+1)%poly.length;
    const {length:l,box}=edge(poly[i],poly[j]);
    function panel(a,b,z,t){
      if(b-a<.001||t-z<.001)return;
      const at=(points,x)=>mix(points[i],points[j],x/l);
      solids.push([[at(poly,a),at(poly,b),at(inner,b),at(inner,a)],z,t]);
    }
    box(l/2,0,l+.15,.42,-1,.34);
    box(l/2,0,l+.12,.29,.34,.46);
    const count=Math.max(2,Math.round(l/(gate?.89:1.65))),step=l/count;
    for(let k=0;k<count;k++){
      const x=step*(k+.5);
      const tiers=gate?6:3;
      for(let n=0;n<tiers;n++){
        const depth=overhang*(n+1)/tiers;
        const z=h-.43-(tiers-n)*.249;
        box(x,depth/2-.04,.245+.035*n,depth+.09,z,z+.255);
      }
    }
    const n=Math.max(2,Math.round(l/1.92));
    for(let k=0;k<n;k++){
      const x=l*(k+.5)/n;
      box(x,overhang-.28,.57*l/n,.58,h+.63,h+1.45);
      box(x,overhang-.28,.57*l/n+.085,.68,h+1.45,h+1.58,'rock');
    }
    box(l/2,overhang-.48,l+overhang*1.1,.96,h-.43,h);
    box(l/2,overhang-.28,l+overhang*1.1,.56,h,h+.64);
    box(l/2,overhang-.28,l+overhang*1.2,.68,h+.57,h+.69,'rock');
    // The long inner walls of the paired towers flank the passage.
    const blind=kind==='gate'&&i===(centre[1]<20?3:0);
    const bays=blind?[]:l>8?[.27,.73]:[.5];
    let base=.28;
    function row(z,t,w){
      panel(0,l,base,z);
      let start=0;
      for(const f of bays){
        panel(start,l*f-w/2,z,t);
        start=l*f+w/2;
      }
      panel(start,l,z,t);
      base=t;
    }
    if(gate&&!blind){
      row(.61,.66,.138);
      row(.66,.79,.232);
      row(.79,.84,.138);
    }
    for(const [floor,z] of levels.entries()){
      const cross=kind==='keep'&&floor===0;
      const twin=kind==='keep'&&(floor===2||floor===3&&i%2===0)||kind==='kitchen'&&floor===2;
      const w=cross?.145:twin?1.05:.42, t=z+(cross?1.09:1.47);
      if(cross){
        row(z,z+.61,w);
        row(z+.61,z+.744,.59);
        row(z+.744,t,w);
      }else{
        row(z,t-.24,w);
        row(t-.24,t-.12,w*.74);
        row(t-.12,t,w*.41);
      }
      for(const f of bays){
        const x=l*f;
        if(cross)continue;
        for(const side of [-1,1])box(x+side*(w+.115)/2,.027,.116,.16,z,t-.22);
        if(twin)box(x,-.075,.105,.33,z,t);
        box(x,.057,w+.38,.245,z-.113,z,'rock');
        box(x,.052,w+.32,.2,t,t+.114);
      }
    }
    panel(0,l,base,h-.43);
  }
}
const keep=[36.2,-12.35];
faceted(hex(keep,9.82,24),23.5,[1.6,5.75,10.55,15.18,19.58],.34,'keep');
// The crossing meets a gap in the apron. Keep the bridge fixed while the
// sequence of doorways and drawbridge sockets is unresolved.
const apron=hex(keep,14.55,24);
chain([[23.21,-12.62],...apron.slice(3),...apron.slice(0,3),[23.56,-8.93]],3.4,1.05);
for(const [x,y] of apron) towers.push(['round',x,y,3.6,3.6,4.4]);
const moat=hex(keep,19.5,24);
moat.forEach((p,i)=>ditches.push([...p,...moat[(i+1)%6],10.9,3.13]));
ditches.push([28,2,28,30,9,3.1]);
const door=edge([28.26,-6.58],[27.23,-16.34]);
door.box(3.8,.23,2.7,1.27,0,3.48);
door.box(3.8,.92,1.86,.16,0,2.95,'wood');
door.box(3.8,.57,3.05,1.17,3.48,3.76,'rock');

// Herbert's entrance, with two deeply projecting half-hexagonal fronts.
for(const y of [15.52,25.12]){
  faceted([[11.9,y-3.06],[23.1,y-3.06],[25.02,y],[23.1,y+3.06],[11.9,y+3.06]],
    15.8,[2.24,6.96,11.67],.91,'gate');
}
faceted(hex([16.4,35],5.95,20),15.32,[2.21,6.84,11.36],.89,'closet'); // Closet Tower
faceted(hex([-34,30.15],7.56,24),13.4,[2.65,6.8,10.4],.55,'kitchen'); // kitchen and wet larder
// Hearth positions read from the two F symbols on the ground plan.
for(const [x,y] of [[-36.3,27.2],[-31.3,34.1]]){
  const stack=edge([x-1,y],[x+1,y]);
  stack.box(1,0,1.92,1.25,13.35,15.8);
  stack.box(1,0,2.12,1.45,15.8,16.03,'rock');
}
chain([[-28,30],[15.5,32.2]],8.62,1.32);
chain([[-35.2,25],[-34,10.15],[-32.84,.4],[-28,-4.6],[-28.9,-19.5],[-26,-30.2],
       [-10,-35.5],[1.8,-36.2],[8.75,-33.34]],8.5,1.36);
chain([[14.65,-29.88],[16.95,-25],[14.5,-13.5],[15.28,1.3],[20.8,10.3],[20,14.5]],9.62,1.5);
towers.push(['polygon',-24.6,-28.15,10.45,10.4,12.41,12],
  ['polygon',-9.85,-37.1,3.9,4.9,10.3],['polygon',16.65,-25.8,5,5.4,11.7,17],
  ['polygon',3.36,-28.4,3.6,4.35,11.5,21],['polygon',19.8,11.1,4.6,4.6,13.38,11]);
const halls=[
  [-8.42,27.44,40.24,6.71,7.65,3,0,'service'],
  [-30.95,16.15,14.85,6.15,6.78,94,0,'service'],
  [-26.45,1.83,14.25,7.45,7.45,170,0,'service'],
  [-5.74,1.31,20.65,9.31,10.15,170,0,'hall'],
  [-6.72,-6.83,12.13,5.26,8.23,-10,0,'chapel'],
  [9.51,-4.6,9.69,14.5,9.4,172,0,'house'],
  [14.8,6.84,10,6.45,9.1,53,0,'house'],
  [-24.43,-15.86,19.94,7.39,8.8,87,0,'house'],
  [-15.21,-30.06,11.34,7.24,8.21,163,0,'house'],
  [-2.24,-31.94,15.5,7.72,8.8,178,0,'house'],
  [12.57,-20.22,14.14,6.54,8.65,-82,0,'house'],
];
const gates=[[16.74,20.32,4.46,9.6,10.16,90,0,3.35],
  [11.42,-30.63,7.54,8.12,10.24,27,0,3.18],
  [-15.85,-5.82,4.31,6.56,8.32,-10,0,2.32]];
const paths=[
  [-15,16,6,19.2,3.2],[6,19.2,12,20.32,3.1],[12,20.32,23,20.32,3.04],
  [23,20.32,33.25,20.32,3.31,0,0,'bridge'],[33.25,20.32,67,20.32,4.2],
  [-15,16,-27.8,16,2.12],[-15,16,-18,6.4,2.51],[-18,6.4,-16.35,-3,2.2],
  [-16.35,-3,-15.27,-9.1,2.2],[-15.27,-9.1,-8,-17.5,2.35],
  [-8,-17.5,5,-18,2.6],[5,-18,18.3,-44.1,2.78],[-8,-17.5,-20.5,-15.85,1.96],
  [-8,-17.5,-7.1,-9.2,1.81],[-7.7,17,-5.07,5.75,2.45],
  [14,-9.26,27,-10.5,3.07,0,0,'bridge']
];
const views=[
  ['palace','The two entrances',[108,-104,89],[1,1,5],
    'The Yellow Tower of Gwent rises from its own island. Look either side of it for the old South Gate and the taller towers of the new entrance.'],
  ['approach','The Great Gate',[54.8,16.05,2.1],[20.7,20.35,7.96],
    'William Herbert brought guests between two half-hexagonal towers. The projecting stone parapets are carried on rows of corbels.'],
  ['kitchen','Pitched Stone Court',[7.9,11.5,2.14],[-27,24.5,6.68],
    'Beyond the well stands the six-sided Kitchen Tower. Below its two great hearths was a vaulted larder. The low office range is an estimate of the earlier wing.'],
  ['hall','The hall range',[-4.4,22.2,2.3],[-7,2,6.8],
    'The hall divides the courts. Much of its familiar façade belongs to a later rebuilding, so the windows facing us are conjectural.'],
  ['chapel','Fountain Court',[-5,-26,2.1],[-8,-6,5.8],
    'The chapel backs onto the hall. The apartments enclose a court that would acquire its White Horse fountain only in the following century.'],
  ['south','The older approach',[24,-54.5,3.5],[11,-30,5.7],
    'The three-storey South Gate was the original way into the castle. From here guests reached the family apartments before seeing the new service court.'],
  ['island','Six faces above water',[69,-37,17],[36,-12,10.3],
    'Only four faces of the Great Tower survive substantially. Here the missing sides and fifth storey rise above the lower apron that Herbert added.'],
  ['crossing','A private crossing',[12,-19,30],[22,-10.5,1],
    'A short bridge linked the state rooms to the island. Later changes obscured the workings of the drawbridge, so this study shows a fixed span.'],
];
export default {
  period:'Around 1469', stone:'#f6e8c9', terrain:'hill',radius:[76,78],
  history:{
    palace:'Imagine approaching Raglan twice, a generation apart. On your first visit, Sir William ap Thomas has bought the manor and is replacing the old house. His enormous stone tower would be the landmark to aim for. Come back in the time of his son, William Herbert, and a whole new group of towers competes for your attention. Herbert became Earl of Pembroke in 1468. Within a year he was dead, executed after the Yorkist defeat at Edgecote.',
    approach:'Start at the foot of the towers. Look for the little round openings close to the ground. A gun could fire from the basement here. Now follow the three rows of narrow windows up to the stone brackets under the battlements. The builders used fine pale sandstone from Redbrook in the Wye Valley. Imagine the work of cutting each block to turn those sharp corners and keeping the lines level all the way round.',
    kitchen:'Picture the journey of a dish from the kitchen to the hall. Someone has to go down stone steps for supplies, then carry them up again to the heat of the fires. The plan even marks two ovens in the thickness of the kitchen walls. Find the well out in the court. With water to fetch and meals to carry, a great deal of household traffic must have crossed the path of arriving guests.',
    hall:'A visitor today can pick out an elegant projecting window and a porch on this side of the hall. Both belong to work carried out long after Herbert died. For a clue to the earlier room, look towards the far wall. Some of the stone brackets that supported a roof still survive there. They help us place the hall, even though we have to imagine how light reached the tables in Herbert’s day.',
    chapel:'If you could step inside the chapel and look up, you might find a face looking back. The masons carved human heads into the stone brackets that carried the vault. Pieces of the vault still cling to them. That is a rare glimpse of the decoration in this part of Raglan. Across the court, some of the rooms where the family lived have all but vanished above their foundations.',
    south:'Look through the arch and picture a guest pausing in the passage. Fragments of delicate stone ribs spread out like a fan from the carved supports inside. Even the first few steps into Sir William’s home offered a glimpse of expensive craftsmanship. Above the passage was a pair of narrow windows. One was eventually blocked up, a small reminder that people kept adapting this entrance as life in the castle changed.',
    island:'Read the floors from the bottom up. Behind the lowest slits was a kitchen with a large fireplace of its own. Higher up, a window could be deep enough to sit in. A winding stair climbed the west side of the tower, while each floor had a privy on the east. Imagine how much of the day a household could spend here without ever having to cross the water.',
    crossing:'A fireplace in the tower tells a curious story. Where a fire once burned, there had been a doorway. The builders even made use of a socket for a drawbridge, turning it into a flue for smoke. Those clues tell us that the way into the tower changed. They leave a harder question for anyone rebuilding Raglan. Which parts of that earlier approach could a guest still have used in 1469?',
    plan:'Follow the long wing between the Kitchen Tower and the Closet Tower. On the ground plan, the buried walls of an earlier building run alongside the walls of its successor. Here we follow those buried lines. Now look across to the other court. The open ground in its centre gives you a sense of the space that a later generation would choose for a fountain crowned by a white horse.',
  },
  walls:walls.map(line), towers:towers.map(([kind,...row])=>[kind,...place(row)]),
  watch:place(gates[1]), gates:gates.map(place), halls:halls.map(place), paths:paths.map(line),
  ditches:ditches.map(line), pool:[[[10,-44],[65,-44],[65,37],[18,37],[9,3]].map(orient),-.68],
  solids:solids.map(([poly,...tail])=>[poly.map(orient),...tail]),
  details:[['well',-18.7,14.23],['cart',-22.4,20,75],['barrels',-25.8,21.6],
    ['barrels',8.35,22.76],['flag',36.2,-12.35,72,23.5]]
    .map(([kind,x,y,a=0,z=0])=>[kind,...orient([x,y]),a+turn,z]),
  views:[...views.map(([key,title,eye,look,note])=>[key,title,orient(eye),orient(look),note]),
    ['plan','The two courts',[0,-.1,142],[0,0,0],
      'North is up. Trace the line from the new gate into Pitched Stone Court, then turn past the hall and chapel to reach Fountain Court.']],
};
