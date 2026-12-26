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
// Distinct hand-built hexagons and half-hexagons. Each face carries its own
// string courses, slit or paired lights, corbel steps and projecting parapet.
function faceted(poly,h,levels,overhang=.55){
  solids.push([poly,-2.6,h]);
  for(let i=0;i<poly.length;i++){
    const {length:l,box}=edge(poly[i],poly[(i+1)%poly.length]);
    box(l/2,0,l+.15,.42,-1,.73);
    box(l/2,0,l+.12,.29,.73,.96);
    box(l/2,0,l+.12,.25,h*.47,h*.47+.16,'rock');
    const count=Math.max(2,Math.round(l/1.75)),step=l/count;
    for(let j=0;j<count;j++){
      const x=step*(j+.5);
      for(let k=0;k<3;k++) box(x,overhang*(.15+.14*k),.32+k*.085,
          overhang*(.48+.33*k),h-1.26+k*.28,h-.97+k*.28);
      box(x,overhang-.28,.57*step,.58,h+.63,h+1.45);
      box(x,overhang-.28,.57*step+.085,.68,h+1.45,h+1.58,'rock');
    }
    box(l/2,overhang-.48,l+overhang*1.1,.96,h-.43,h);
    box(l/2,overhang-.28,l+overhang*1.1,.56,h,h+.64);
    box(l/2,overhang-.28,l+overhang*1.2,.68,h+.57,h+.69,'rock');
    const bays=l>8?[.27,.73]:[.5];
    for(const f of bays)for(const z of levels){
      const x=l*f, twin=z>6, w=twin?.92:.195, t=z+(twin?1.61:1.02);
      box(x,.026,w,.095,z,t,'tile');
      for(const s of [-1,1]) box(x+s*(w+.13)/2,.052,.136,.21,z,t);
      if(twin) box(x,.08,.108,.18,z,t);
      box(x,.07,w+.49,.31,z-.14,z,'rock');
      box(x,.068,w+.44,.26,t,t+.166);
    }
  }
}
const keep=[36.2,-12.35];
faceted(hex(keep,9.82,24),23.5,[1.6,5.75,10.55,15.18,19.58],.34);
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
    14.45,[2.18,6.74,10.84],.71);
}
faceted(hex([16.4,35],5.95,20),14.12,[2,6.62,10.72],.68); // Closet Tower
faceted(hex([-34,30.15],7.56,24),13.4,[2.65,6.8,10.4]); // kitchen and wet larder
for(const x of [-37,-31]){
  const stack=edge([x-1,30],[x+1,30]);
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
const gates=[[17.51,20.32,4.46,11.14,13.91,90,0,3.35],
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
  ['approach','The Great Gate',[48.7,18.05,2.1],[20.7,20.35,7.32],
    'William Herbert brought guests between two half-hexagonal towers. The projecting stone parapets are carried on rows of corbels.'],
  ['kitchen','Pitched Stone Court',[7.9,13.2,1.74],[-24,24,5.32],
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
