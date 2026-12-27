// Layout in a river-aligned frame, then turn the ensemble to approximate north.
// The long curtain runs from the north-east tower towards the south-east tower.
const rad = Math.PI/180;
function turn(x,y,a=32) {
  const c=Math.cos(a*rad), s=Math.sin(a*rad);
  return [x*c-y*s,x*s+y*c];
}
function shape(x,y,w,d,a=0) {
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
    const [u,v]=turn(i*w/2,j*d/2,a);
    return [x+u,y+v];
  });
}
const ring=(x,y,r)=>Array.from({length:32},(_,i)=>{
  const [u,v]=turn(r,0,i*360/32);
  return [x+u,y+v];
});
const solids=[];
function box(x,y,w,d,b,t,material='stone',angle=0) {
  solids.push([shape(x,y,w,d,angle),b,t,material]);
}
function facing(x,y,u,v,b,t,w) {
  box((x+u)/2,(y+v)/2,Math.hypot(u-x,v-y),w,b,t,'stone',Math.atan2(v-y,u-x)/rad);
}

// An inner stone lip between the river-fed ditch and the dry berm.
facing(-40,22.3,32,45.9,-3.5,-.23,.52);
facing(-40,22.3,-15.7,-41.3,-3.5,.06,.52);
facing(-15.7,-41.3,32,-43.8,-3.5,.06,.52);
// Wharf in the northern enclosure, upstream of the little gate.
box(32.1,67,4.4,15,-4,.13);
box(33.88,67,.95,15.3,.13,.28);
for(const y of [60.4,64.8,69.2,73.6]) box(34.4,y,.32,.32,-3.8,.92,'wood');
for(let i=0;i<7;i++) box(34.6+i*.33,62.5,.33,2,-3.8,.08-.19*i);
// Depressed passage and cheek walls at the courtyard stair.
for(const y of [2.36,4.64]) box(21.15,y,6.55,.4,-2,.52);
box(31.8,3.5,2.6,2.6,-3,-1.08);

// Cadw records a depressed arch at the water gate. Keep the river passage
// open, with a low segmental head instead of the land gate's lifting grille.
function postern(out,along,d,w,b,t,material='stone') {
  const [x,y]=turn(out,along,.75);
  box(25.46+x,3.5+y,d,w,b,t,material,.75);
}
postern(0,0,2.65,1.64,-2,-1.07,'rock');
for(const s of [-1,1]){
  postern(0,s*1.2,2.52,.84,-3,1.14);
  for(let i=0;i<6;i++) postern(0,s*.914,2.72,.29,-1.09+i*.30,-.80+i*.30,'rock');
}
for(let i=-9;i<=9;i++){
  const y=i*1.56/19, soffit=.70+Math.sqrt(.96**2-y*y)-.56;
  postern(0,y,2.52,1.56/19,soffit,1.15);
  postern(0,y,2.76,1.56/19,soffit-.018,soffit+.24,'rock');
}
postern(0,0,2.52,3.22,1.14,6.2);
postern(0,0,2.78,3.22,5.94,6.11,'rock');
postern(.99,0,.56,3.19,6.2,6.83);
for(const s of [-1,1]){
  postern(.99,s*.785,.56,.88,6.82,7.72);
  postern(.99,s*.785,.67,.94,7.72,7.87,'rock');
}

// Stepped profiles suggest the underlying batter and earth banked against it.
const courts=[];
for(let i=0;i<8;i++) courts.push([ring(0,-12.5,8.95-i*.39),.12+i*.12]);
for(let i=0;i<9;i++) solids.push([ring(0,-12.5,6.11-i*.074),.82+i*.18,1+i*.18]);
solids.push([ring(0,-12.5,5.7),2.43,2.62,'rock']);

// The door faces roughly north. Its entire stair can be removed independently.
function oak(x,y,w,d,b,t,material='wood') {
  const [u,v]=turn(x,y,-32);
  box(u,v-12.5,w,d,b,t,material,-32);
}
oak(0,6.05,2,1.62,4.02,4.32);
const stair={run:.3,rise:.196,count:22,start:7.01,top:4.32};
for(let i=0;i<stair.count;i++){
  const h=stair.top-i*stair.rise, y=stair.start+i*stair.run;
  oak(0,y,1.86,.298,h-.14,h);
  if(i%4===0||i===stair.count-1)for(const s of [-1,1])oak(s*.83,y,.14,.14,-.04,h+.88);
}
for(const side of [-1,1]){
  oak(side*.83,5.76,.15,.15,.7,5.27);
  oak(side*.83,6.22,.145,1.5,5.15,5.29);
  oak(side*.76,5.46,.21,.34,4.32,6.11,'rock');
}
oak(0,5.46,1.32,.2,4.32,6.11);
for(let i=0;i<9;i++) {
  const w=2*Math.sqrt(.665**2-(i*.075)**2);
  oak(0,5.46,w+.36,.25,6.11+i*.075,6.19+i*.075,'rock');
  oak(0,5.57,w,.11,6.11+i*.075,6.19+i*.075);
}
// Align the bay with the centre of an actual upper opening at z=11.4.
for(const y of [-13.31,-11.69]) for(let i=0;i<4;i++) box(5.42+.15*i,y,.63+.3*i,.37,9.1+.21*i,9.32+.21*i);
box(5.99,-12.5,1.75,2.32,9.93,10.23,'rock');
box(5.9,-12.5,1.63,2.11,10.23,10.55);
box(5.92,-12.5,1.76,2.25,10.55,10.69,'rock');
for(const y of [-13.4,-12.5,-11.6]) box(6.51,y,.31,.23,10.69,12.16);
for(const y of [-13.42,-11.58]) box(5.93,y,1.5,.24,10.69,12.16);
box(5.97,-12.5,1.8,2.32,12.16,12.36,'tile');

// Suggested timber ranges. Avoid the later western half-tower and stone cellar.
const towers = [
  ['round',-33,19,7.6,7.6,9.1], ['round',25,38,7.6,7.6,9.1],
  ['round',26,-38,7.6,7.6,9.1], ['round',-12,-36,7.6,7.6,9.1],
  ['round',0,-12.5,10.9,10.9,13.4,5.625], ['round',-4.97,-14.15,3.26,3.26,13.65,0,0,'cap'],
];
// Flared tower feet below the first floor, approximated by receding courses.
for(const [,x,y] of towers.slice(0,4)){
  for(let i=0;i<8;i++) solids.push([ring(x,y,4.68-i*.11),i===0?-3:.28*i,.28*(i+1)]);
}
const walls=[
  [-12,-36,26,-38,6.2,2.33], [26,-38,25.49,1.94,6.2,2.52],
  [25.43,5.06,25,38,6.2,2.52], [25,38,-.68,29.59,6.2,2.44],
  [-5.32,28.07,-33,19,6.2,2.44], [-33,19,-12,-36,6.2,2.34],
];
const gates=[[-3,28.83,5,2.65,6.2,198.14,0,3.02]];
const halls=[
  [-22.6,8,17,7.6,6.35,110.9,0,'timber'],[-16.9,-6.9,13.9,7.5,4,110.9,0,'timber'],
  [-13.2,21.2,10.8,4.1,4.5,18.14,0,'timber'],
  [20.9,-7.9,14,5.8,3.85,-89.25,0,'timber'],
];
const paths=[
  [-11,8,7,8,3.2],[-11,8,-18.6,8,2],[-11,8,-13,-5.5,1.86],
  [2,8,-2.4,27.1,3.12],[-2.4,27.1,-3.55,30.5,3.05],
  [-3.55,30.5,-9.48,48.6,3.62,0,0,'bridge'],[-9.48,48.6,-14.3,63.3,3.56],
  [-10.6,52,6,60,2.7],[6,60,30.4,65,2.7],
  [7,8,12,3.5,2.18],[12,3.5,18,3.5,1.87],[18,3.5,24.1,3.5,1.82,0,-1.1,'steps'],
  [24.1,3.5,30.6,3.5,1.6,-1.1,-1.1],[12,3.5,7,-1.3,1.8],
  [7,-1.3,2,8,1.8],[12,3.5,18,-7.9,1.8],[7,8,14,23,1.67],
];
const ditches=[[-47,25.75,32,51.64,19.5,3.5],[-47,25.75,-19.7,-46.75,19.5,3.5],
  [-19.7,-46.75,32,-49.47,19.5,3.5]];
const details=[
  ['boat',36.44,68,90,-1.8],['boat',35.25,3.2,85,-1.8],
  ['barrels',31.4,70,60,.13],['barrels',29.4,62],['well',16.6,24],
  ['cart',-8.2,13.1,107],['barrels',15.85,-4.7],['barrels',-12.4,-9.4],
  ['flag',0,-12.5,0,13.4],
];
const views=[
  ['monnow','The Monnow valley',[105,124,100],[0,6,3],
    'The Monnow flows past the longest wall. It fed the moat on the other three sides and offered a way to bring supplies into the castle.'],
  ['wharf','Above the wharf',[54,85,12],[29,61,1],
    'Excavators found a masonry wharf in the outer enclosure. Its length, the landing steps and the level of the river here are estimates.'],
  ['bridge','The landward gate',[-11,53,2.3],[-3,28.83,3.6],
    'An early engraving helps place a simple arch in this curtain. A timber bridge is one way to cross the moat at the height of the entrance.'],
  ['postern','The water gate',[38,6,.15],[25.46,3.5,.76],
    'The small gate opened directly onto the bank. A boat might have stopped here, though we do not know how goods moved between this gate and the wharf.'],
  ['river-steps','From the river',[23.4,3.5,.65],[5,2.2,3.4],
    'Climb from the low threshold into the yard. The steps survive, but their drop to the medieval river level remains uncertain.'],
  ['keep','The high door',[12,5,1.7],[0,-12.5,6.5],
    'The round keep had its entrance one storey up. Imagine carrying supplies up these removable wooden stairs. Their exact form is lost.'],
  ['window','Looking out to the river',[16,-16,10.3],[4.4,-12.5,11],
    'A window projected from the upper chamber towards the Monnow. The supports below it are reconstructed. Holes higher up may once have carried a timber gallery.'],
  ['range','The western range',[3,15,2.1],[-20,5,3.6],
    'Timber buildings backed against the curtain. The excavated stone basement belongs to a later rebuilding, so the size and divisions of these rooms are uncertain.'],
  ['plan','Four unequal sides',[0,7.9,177],[0,8,0],
    'North is up. Compare the short southern wall with the long river frontage. The wharf lies upstream, beyond the moat and the four round corner towers.'],
];
const pair=([x,y,...rest])=>[...turn(x,y),...rest];
const segment=([x,y,u,v,...rest])=>[...turn(x,y),...turn(u,v),...rest];
const rotatePoly=([p,...rest])=>[p.map(pair),...rest];
const building=([x,y,w,d,h,a=0,...rest])=>[...turn(x,y),w,d,h,a+32,...rest];
export default {
  period:'Around 1250',stone:'#edd1bd',terrain:'valley',radius:[95,99],
  history:{
    monnow:'Imagine choosing a place to build a castle among these hills. Hubert de Burgh’s builders went right down to the valley floor. Here a change in the river could bring water almost to the foot of the wall. Beyond this bend lay a much wider responsibility. Skenfrith shared the work of governing this part of the Welsh border with two other castles, Grosmont and White Castle.',
    wharf:'Stand on the bank and look back towards the corner tower. Even after unloading, a boat crew would still have had a fair distance to carry a cargo. The stonework found here gives us a rare glimpse of a much larger enclosure outside the walls. It may even have reached as far as the village church. Where its boundary ran on that side is still an open question.',
    bridge:'Follow the bridge with your eye until it meets the wall. A visitor today walks through a wide break in the masonry here. To picture the missing entrance we have to combine the few stones left in place with a view made while more of it stood. The height of the arch above the foot of the wall is a useful clue to the level of the crossing.',
    postern:'Look just above the bank for the shallow curve of the arch. This little opening is easy to miss against such a long stretch of sandstone. Compare the width of a boat with the space a person has to pass through the wall. Even if a load could come right up to this spot, someone would have had to divide it into bundles small enough to carry.',
    'river-steps':'Pause here with the river behind you. The climb ahead tells us something about the ground inside the walls. The builders raised a whole platform for the courtyard. Standing on the grass above, you could easily miss the difference in level. We can follow the stone steps down to the doorway, but the last part of a journey out to a waiting boat would have changed with the water.',
    keep:'At the foot of the stair, look at the way the ground rises around the tower. For years a mound like this might suggest an older earthwork beneath the stone. Excavation showed how it formed. The builders had already laid the foot of the tower when earth was piled against it. Inside, a ladder probably led down from the entrance floor into a dark basement.',
    window:'Think of the last turn of a spiral stair, emerging into a room high over the yard. Here the occupant could warm themselves by a fire, use a private latrine and look out towards the water. A projecting window would have let them look along the river as well as across it. The two narrow lights you see here are one way the opening could have been divided.',
    range:'Imagine arriving in the yard to speak to someone in the hall. Which door would you choose? The western buildings are a good place to start, although the keep itself had a heated room suitable for receiving visitors. A clue to the later arrangements comes from a cellar on this side. One of its windows still had iron bars and the hinges for a shutter.',
    plan:'Trace the walls from corner to corner. Where two stretches meet, a round tower stands out beyond both faces, giving a defender a view back along the stonework. On the landward side there was eventually another tower halfway along the wall. Look for it at the ruins today. We have stopped the clock around twelve fifty, before that extra defence was added.',
  },
  water:[...turn(32.6,0),122,-1.8,24],
  pool:[[[ -60,-62],[32.8,-62],[32.8,63],[-60,63]].map(pair),-1.803],
  walls:walls.map(segment),towers:towers.map(([kind,...args])=>[kind,...building(args)]),
  halls:halls.map(building),gates:gates.map(building),ditches:ditches.map(segment),
  solids:solids.map(rotatePoly),courts:courts.map(rotatePoly),paths:paths.map(segment),stair,
  details:details.map(([kind,x,y,a=0,...rest])=>[kind,...turn(x,y),a+32,...rest]),
  views:views.map(([id,title,eye,look,note])=>[id,title,...(id==='plan'?[eye,look]:[pair(eye),pair(look)]),note]),
};
