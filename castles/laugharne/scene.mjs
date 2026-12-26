// Approximate metres east and north from the inner court, based on the
// orientation and 20 m bar of Cadw's guidebook plan. See the modelling notes.
const solids = []
const walls = []
function run(points, h, d) {
  for (let i=1; i<points.length; i++) walls.push([...points[i-1],...points[i],h,d])
}
function ring(x,y,r,n=16) {
  return Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)])
}
function disk(x,y,r,z,t,mat='stone',n=16) {
  solids.push([ring(x,y,r,n),z,t,mat])
}
function frame(x,y,deg) {
  const a=deg*Math.PI/180, c=Math.cos(a), s=Math.sin(a)
  return (u,v)=>[x+c*u-s*v,y+s*u+c*v]
}
function box(f,x,y,w,d,base,top,mat='stone') {
  solids.push([[f(x-w/2,y-d/2),f(x+w/2,y-d/2),f(x+w/2,y+d/2),f(x-w/2,y+d/2)],base,top,mat])
}

// Work outwards from the arch. Positive distances point towards the town.
const west=frame(-17.9,5.75,-113)
const out=(d,u=0)=>west(u,-d)
const gate=[-17.9,5.75,8.3,9.65,14.6,-113,0,3.12]
const outer=[-14,57,14.2,7.3,7.65,173,0,3.34]
// The lower opening is separate from the timber bridge above. Bring the
// mouth forward of the gate's terrain pad to keep the threshold visible.
for(const s of [-1,1]) {
  box(west,s*1.27,-6.1,1.38,2.75,-4.5,-.37)
  box(west,s*.64,-7.52,.17,.24,-3.4,-1.21,'rock')
}
box(west,0,-6.13,3.95,2.88,-1.28,-.06)
box(west,0,-7.52,1.63,.25,-1.39,-1.15,'rock')
box(west,0,-5.22,1.22,.19,-3.5,-1.22,'wood')
box(west,0,-6.46,1.19,2.65,-4.45,-3.35)
// Three projecting tiers. Slate behind the pale mullions stands for dark glazing.
function bay(f,level,count) {
  for(let i=0;i<count;i++) {
    const z=level+i*3.05
    box(f,0,-.41,3.6,1.05,z,z+.58)
    box(f,0,-.5,3.82,1.2,z+.52,z+.72,'lime')
    box(f,0,-.42,3.38,1.03,z+.72,z+2.86,'tile')
    for(let k=-3;k<=3;k++) box(f,k*.55,-.972,.102,.16,z+.72,z+2.86,'lime')
    for(const k of [-1,1]) box(f,k*1.706,-.43,.125,1.02,z+.72,z+2.86,'stone')
    box(f,0,-.975,3.42,.165,z+2.13,z+2.24,'lime')
    box(f,0,-.46,3.85,1.25,z+2.86,z+3.05,'stone')
  }
}
const front=frame(...out(4.84),-113)
bay(front,5.16,3)
box(front,0,-.5,3.98,1.31,14.31,14.61)
const oriel=frame(4.5,-17.88,3)
bay(oriel,4.28,1)
// Carry the estuary oriel back into the south curtain on stepped corbels.
for(const u of [-1.44,0,1.44])for(let i=0;i<5;i++){
  const d=.54+i*.165
  box(oriel,u,.12-d/2,.34+i*.04,d,3.28+i*.2,3.48+i*.2)
}

// The phase plan marks a curved Tudor stair base (~6.5 m across) north
// of the hall. Try an open winding stair ending at a first-floor landing.
const stair=frame(-4.25,-6.62,3)
const radial=(r,i)=>stair(-r*Math.cos(i*Math.PI/20),r*Math.sin(i*Math.PI/20))
for(let i=0;i<20;i++){
  const h=3.45*(i+1)/20
  const wedge=(a,b)=>[radial(a,i),radial(b,i),radial(b,i+1),radial(a,i+1)]
  solids.push([wedge(1.15,3.2),-.16,h], [wedge(3,3.2),h,h+.78],
    [wedge(2.96,3.24),h+.78,h+.87,'rock'])
}
solids.push([Array.from({length:21},(_,i)=>radial(1.15,i)),-.15,3.68])
box(stair,2.55,-1.29,2.8,2.58,-.16,3.45)
for(const x of [1.26,3.84])box(stair,x,-1.28,.21,2.56,3.45,4.23)
box(stair,2.72,-2.15,2.14,.68,3.45,6.23)
box(stair,2.72,-1.77,1.5,.14,3.45,5.9,'wood')
for(const s of [-1,1])box(stair,2.72+s*.84,-1.74,.21,.24,3.45,5.9,'lime')
box(stair,2.72,-1.74,2.02,.28,5.9,6.12,'lime')

// Concentric masonry courses suggest the keep's conical dome. The stair
// turret is set against the back wall of the entire northern range.
for(let i=0;i<24;i++) disk(-7.8,11.4,4.35*Math.sqrt(1-(i/24)**1.58),14.9+i*.152,15.06+i*.152,'stone',32)
// Two wide triangular feet support the smaller south-west tower.
for(const side of [-1,1]) {
  const foot=frame(-18.8,-14.25,side*46)
  for(let i=0;i<9;i++) {
    solids.push([[foot(-1.9,-1.55),foot(0,-4.7+i*.27),foot(1.9,-1.55)],i*.62-.5,i*.62+.12])
  }
}
// Small octagonal display basin, central shaft and upper bowl. No jet is assumed.
for(const [r,z,h,m] of [[1.64,0,.17],[1.47,.17,.62],[1.54,.62,.76],[1.29,.76,.79,'tile'],
  [.37,.79,.95],[.22,.95,1.52],[.4,1.52,1.65],[.72,1.65,1.83],[.15,1.83,2.08]]) {
  disk(2.6,2.1,r,z,h,m,8)
}
// Low edging defines grass plots in the outer garden, leaving the axes open.
const beds=frame(15,34,-12)
for(const x of [-16,-5.3,5.3,16]) for(const y of [-5.2,5.2]) {
  for(const side of [-1,1]) {
    box(beds,x+side*4.2,y,.27,8.1,-.17,.27)
    box(beds,x,y+side*3.92,8.16,.27,-.17,.27)
  }
}

// Follow the polygon counterclockwise in plan from the outer entrance towards
// the Coran. Low eastern stretches interpret the lost enclosing line.
run([[-20,56],[-52,35],[-68,25],[-46,5],[-31,-7.2],[-17.2,-8.1]],4.05,1.29)
run([[26,-2.9],[42,8],[62,38],[-7.5,56]],3.35,1.07)
run([[-18.8,-14.25],[-16.9,-2.9],out(-3.6,3.64)],9.1,2.12)
run([out(-3.6,-3.68),[-7.8,11.4]],9.9,1.98)
run([[-18.8,-14.25],[-5.25,-18.05],[10.12,-17.26]],9.25,1.73)
run([[12.5,-17.15],[15,-16.5],[14,-7.72],[26,-2.9],[13.4,12.1]],8.45,1.54)

export default {
  period:'Around 1592',
  stone:'#f5dbca',
  terrain:'coast',
  radius:[83,68],
  water:[0,-30,15,-7.4],
  walls,solids,
  towers:[
    ['round',-7.8,11.4,10.15,10.15,14.9],
    ['round',13.4,12.1,9.55,9.55,17.25],
    ['D',2.6,17.36,4.34,4.96,14.63,190,0,'cap'],
    ['round',-18.8,-14.25,5.75,5.75,13.25],
    ['square',14.35,-14.59,3.48,5.16,10.42,5],
    ['D',...out(5.6,-3.73),3.73,4.19,11.35,-113],
    ['D',...out(5.6,3.73),3.28,4.07,10.61,-113],
    ['square',-18.51,-1.42,2.59,2.47,9.26,-23],
    ['square',-12.76,-16.79,2.76,3.43,8.91,-18],
  ],
  gates:[gate,outer,[11.34,-17.18,3.63,2.83,8.52,3,0,1.44]],
  watch:outer,
  roofs:[[...out(4.38),3.95,3.51,14.58,2.29,-23]],
  halls:[
    [2.12,13.24,13.83,6.16,13.73,10,0,'hall'],
    [.96,-12.82,15.12,7.97,10.35,183,0,'hall'],
    [-11.17,-11.86,10.23,6.39,8.84,162,0,'service'],
    [17,2.17,14.77,5.41,8.01,-50,0,'house'],
  ],
  courts:[[[[-15.1,-7.56],[8.28,-8.51],[12.95,-6.23],[17,-2.16],[9.2,8.87],[-6.46,7.76],[-11.8,3]],.008]],
  ditches:[[...out(10.33,-10),...out(10.33,9.23),12.1,3.55]],
  paths:[
    [-9.4,-2,8.65,-2,2.7],
    [-9.4,-2,...out(-4.83),2.56],
    [...out(4.8),...out(17.02),3.04,0,0,'bridge'],
    [...out(6.15),...out(12.8),1.98,-3.35,-3.35],
    [...out(17.02),-40,23,3],[-40,23,-34,32,3],[-34,32,-13.6,47.2,3],
    [-13.6,47.2,-14.85,64,3.1],
    [-.64,37.32,32.72,30.23,1.9],[12.05,20.13,17.92,47.74,1.81],
    [-.63,37.32,-13.6,47.2,2.13],
    [-2,-2,1.6,10.2,1.72],[-2,-2,1.16,-8.92,1.88],
    [8.65,-2,11.72,-9.17,1.62],[11.72,-9.17,11.34,-17.2,1.53],
    [11.34,-17.2,11.68,-23.3,1.56,0,-3.07,'steps'],
    [11.68,-23.3,7,-28,1.6,-3.07,-6.72,'steps'],
  ],
  details:[
    ['well',7.14,-6.43],['barrels',-13.08,-5.61],['cart',-28,30,19],
    ['flag',13.4,12.1,18,17.25],['boat',7,-34,41,-7.4],
  ],
  history:{
    taf:'The little cliff above the Taf has carried more than one castle. Excavators found a great hearth here, a trace of life inside what may have been a timber enclosure. In twelve fifty-seven, an attack left the castle burnt. The de Brian family rebuilt in stone. Look for the pair of round towers that still marked the northern edge of their stronghold three centuries later.',
    garden:'Imagine coming down the winding stair and seeing the garden open out through a narrow window. From this side you can pick out the curve of the stair tower against the long straight wall. It gave access to the upper rooms between the old towers. We know that Perrot had gardens here, but the formal planting visitors saw in later centuries belongs to another chapter.',
    arrival:'Look up from the arch to the gable and count the floors of the bay. A visitor walking across the bridge could have been seen from three different levels. The de Brians had pushed the entrance out in front of the older wall. Perrot took advantage of that commanding position, raising the gatehouse and giving its upper rooms a view back towards the town.',
    ditch:'The sound of feet on timber would carry down here. Above your head is the way into the courtyard. Ahead, the much smaller door opens at the edge of the ditch. When the builders brought the gatehouse forward in the late thirteenth century, they had a whole extra storey to play with. What the household kept in that basement is harder to say.',
    court:'Picture the sound of water falling onto water, with footsteps ringing on the cobbles around it. Excavation gives us the surface underfoot. Written accounts give us the sound, describing a fountain at work in the courtyard. The well near the hall is a separate feature on the plan. How the household supplied the fountain, or even where the water landed, remains an open question.',
    hall:'The plan puts the kitchen and the hall a floor above the foundations. Between the two, a sweep of masonry curves out into the court. Imagine climbing it to dinner, turning as you rise until the hall door comes into sight. The direction of that turn is our guess. In the kitchen, excavators found something much more tangible, a floor of stones laid on edge.',
    keep:'Follow the rings of stone up towards the crown of the roof. The medieval builders covered the keep with a dome, a striking survival at Laugharne. Below it, the tower once guarded a simple opening in the wall. The great gatehouse came later. Later still, long after Perrot, someone found a new use for the space at the very bottom of the tower, as a wine cellar.',
    postern:'Think back to the small doorway beneath the bridge. Here is another way out, on quite a different side of the castle. In the fourteenth century the de Brians reshaped this corner to give access to the estuary. A little farther along the wall a projecting window gave the high end of the hall a view across that same stretch of water.',
    plan:'Trace the narrow approach through the outer gate and notice how far you have to turn before you can enter the inner court. The route follows a castle built in stages. Now trace the long eastern edge of the garden. Parts of the line on the surviving plan belong to much later landscaping. Of all the walls you can see here, these are among the hardest to put back.',
  },
  views:[
    ['taf','Above the Taf',[-90,-104,88],[-2,16,2],
      'Sir John Perrot fitted a house into a medieval castle. Behind its tall river front, the outer ward gave him space for gardens.'],
    ['garden','The outer garden',[-16,50,8],[3,15,7],
      'The stair turret projects into the garden between two older towers. The beds suggest how Perrot might have divided this ground.'],
    ['arrival','A window over the bridge',[-42.3,18.13,2.1],[-22.35,7.65,8.2],
      'Three tiers of windows rise above the inner arch. Imagine watching visitors approach from the highest room.'],
    ['ditch','Under the crossing',[...out(12.56),-1.74],[...out(7.44),-2.35],
      'The gatehouse reached into the old ditch. This little doorway served a basement beneath the main passage. The bridge and the depth of the ditch are estimates.'],
    ['court','A fountain in the court',[-6.8,-2.74,1.72],[3,4.9,3.21],
      'Contemporary accounts describe a playing fountain. Its octagonal stone bowl is a guess. The household also had a well beside the hall.'],
    ['hall','Hall and kitchen',[-4.75,5.35,3.85],[-3.1,-9,3.78],
      'The kitchen stands to the right of the hall. A curved foundation survives in front of them. An open stair is one way to reconstruct the climb.'],
    ['keep','The masonry dome',[-22,23.9,25.7],[-6.42,11.6,13.68],
      'Stone covers the old keep. The projecting stair beside it served rooms in the long north range, which may incorporate an earlier building.'],
    ['postern','Down to the estuary',[10.39,-10.7,1.73],[11.48,-18.25,1.32],
      'This narrow exit led from the hall end of the castle towards the estuary. The steps beyond it suggest a route down the bank.'],
    ['plan','House and gardens',[0,17.9,150],[0,18,0],
      'North is up. Follow the route from the outer gate, around the keep and back through the projecting gatehouse. The eastern boundary is particularly uncertain.'],
  ],
}
