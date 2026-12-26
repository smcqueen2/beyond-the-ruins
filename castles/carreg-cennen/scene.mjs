// Local metres, north up. Zero is the outer yard. The inner rock table
// stands four metres higher. Compare the Lewis / Cadw plans in README.
const walls=[], solids=[]
function line(points,h,d,z=0){
  for(let i=1;i<points.length;i++)walls.push([...points[i-1],...points[i],h,d,z])
}
function box(x,y,w,d,z,H,m='stone'){
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,H,m])
}
// Arc at the south-west corner, no tower. The thicker north and east
// curtains face the accessible shoulder of the hill.
line([[-35,0],[-35,-24.6],[-34.5,-25.9],[-33,-26.65],[-31.2,-26.15],[-13.9,-28.6]],8.7,1.68,4)
line([[-22,0],[-35,0]],10,2.55,4)
line([[0,.4],[-14,0]],10,2.55,4)
line([[-3,-27.6],[-3,0]],10.35,2.7,4)
// Northern and eastern outer walls with a short cross-wall at each end.
line([[34,14],[35,35],[-21,32],[-21,13]],4.85,1.44)
line([[-3,-28.3],[3,-28.3],[32,-21],[34,8]],4.85,1.44)
line([[6,33.5],[6,26]],3.65,1.05)
line([[34,12.8],[19,12.5]],3.65,1.05)
// Short wall closing the east end of the cut between stair and tower.
box(4.2,6.2,1.05,5.9,-3.5,3.25)
// Projecting feet under the clipped angles of the north-east tower.
// Keep the steps down below the lowest loops and clear of the stair.
for(const u of [-1,1])for(const v of [-1,1])for(let i=0;i<6;i++){
  const r=4.63-.21*i
  solids.push([[[1.72*u,4.14*v+.1],[4.23*u,1.7*v+.1],[r*u,r*v+.1]],
    i?3+.43*i:-3,3+.43*(i+1)])
}

// The two upper gates meet at right angles. Leave the floor inside the
// turning tower clear. Its chamber rests above the two archways.
box(-18,11,6.9,6.5,8.48,13.35)
box(-20.9,11,1.1,6.5,-2,13.4)
box(-18,13.85,6.9,.85,-2,13.4)
box(-18,11.2,5.7,5.4,-2,4)
box(-15.2,8.5,1.6,1.6,-2,9)
for(const s of [-1,1]){
  box(-18,11+3*s,6.9,.48,13.3,13.95)
  box(-18+3.17*s,11,.5,6.5,13.3,13.95)
  for(const k of [-2,0,2]){
    box(-18+k,11+3*s,1,.48,13.9,14.75)
    box(-18+3.17*s,11+k,.5,1,13.9,14.75)
  }
}
// Main gatehouse. A square backing to each faceted nose, with projecting
// spurs in diminishing courses. Cistern rims stand against the court face.
for(const s of [-1,1]){
  const x=-18+s*3.95
  box(x,-2.42,5.15,5.4,0,18.25)
  for(const t of [-1,1])for(let k=0;k<5;k++){
    const a=1-k*.13
    solids.push([[[x+t*.6,4.05],[x+t*2.5,2.1],[x+t*(2+1.45*a),4.23+.64*a]],k?4+k*.46:-2,4.46+k*.46])
  }
  const cx=-18+s*5.1
  box(cx,-6,2.48,1.78,4,4.09,'rock')
  for(const t of [-1,1]){
    box(cx,-6+.85*t,2.59,.2,4,4.75)
    box(cx+t*1.21,-6,.23,1.5,4,4.75)
    box(cx,-6+.85*t,2.72,.31,4.75,4.88,'rock')
    box(cx+t*1.21,-6,.31,1.39,4.75,4.88,'rock')
  }
}
// Oven by the western gate pier on the Lewis plan. Represent the
// round chamber and open throat at low level only. The mouth faces west.
box(-25.98,-2.63,2.88,2.62,4,4.69)
for(let j=0;j<20;j++){
  if(j===9||j===10)continue
  const p=(i,r)=>[-25.84+r*Math.cos(i*Math.PI/10),-2.63+r*Math.sin(i*Math.PI/10)]
  solids.push([[p(j,.68),p(j,1.12),p(j+1,1.12),p(j+1,.68)],4.69,5.28])
}
for(const t of [-1,1])box(-27.04,-2.63+t*.43,.91,.37,4.69,5.21)
// An open stair to the upper hall and the storage frontage below it.
box(-8,-15.1,7.22,27.55,3.9,7.15)
for(let i=0;i<18;i++)box(-12.7,-17.54+i*.3,1.95,.305,4,4.175+i*.175)
box(-12.7,-11.53,1.95,1.83,4,7.15)
for(const y of [-4,-9,-21,-25]){
  box(-11.625,y, .13,1.25,4,6.16,'wood')
  box(-11.69,y,.26,1.65,6.16,6.42)
}
// Stair neck between the two bridge pits, with an ascending parapet.
for(let i=0;i<6;i++){
  const x=1.5-(i+.5)*1.95
  for(const s of [-1,1])box(x,11+1.68*s,1.96,.76,-2,2.73+i*.48)
}
for(const s of [-1,1]){
  box(-12,11+1.68*s,4,.76,-2,5.55)
  box(4.3,11+1.68*s,5.7,.76,-2,2.58)
}
line([[7.8,12.6],[15.55,12.6],[15.55,5.4]],2.1,.8)
line([[7.8,9.4],[12.45,9.4],[12.45,5.4]],2.1,.8)
box(11.2,11,8.4,2.56,-1,1)
box(-9.98,11,.58,2.7,-1,4)
box(1.43,11,.55,2.7,-1,1)
// Stone baulks divide the pits on the plan. Leave the leaves free to turn.
box(3.75,11,.34,2.67,-2,.42)
box(-12.34,11,.37,2.66,-2,3.42)
box(-18,5.8,2.59,.4,-2,3.42)

// Cliff gallery. Cut back the upper court beside the stair. Corbelled
// courses approximate the vault. The gallery stops at the cave blocking.
box(-13,-28.76,1.6,1.4,0,4)
for(let i=0;i<21;i++)box(-12.8+i*.34,-30, .341,1.55,-2,4-(i+1)*.17)
box(7.4,-30,26.6,2.76,-2,.43)
box(-6.08,-30,.5,1.7,-2,.43)
box(7.4,-28.95,26.6,.55,.43,3.5)
for(let i=0;i<8;i++){
  const x=-6+i*3.3
  box(x+1.65,-31.1,3.3,.55,.43,1.35)
  box(x+1.54,-31.1,3.08,.55,1.35,2.36)
  box(x+1.65,-31.1,3.3,.55,2.36,2.65)
}
for(let i=0;i<5;i++)for(const s of [-1,1]){
  box(7.2,-30+s*1.04,26.4,.56+.31*i,2.65+i*.17,2.82+i*.17)
}
box(7.2,-30,26.4,2.71,3.5,3.8)
// Dovecote cells cut back into the cave blocking, with a continuous rear skin.
box(20.53,-30,.22,2.7,0,3.8,'rock')
box(20.17,-30,.5,2.7,0,.91)
for(let j=0;j<4;j++){
  const z=.91+j*.42
  for(const t of [-1,1]){
    box(20.17,-30+t*.945,.5,.81,z,z+.25)
    box(20.17,-30+t*.21,.5,.18,z,z+.25)
  }
  box(20.17,-30,.5,2.7,z+.25,z+.42)
}
box(20.17,-30,.5,2.7,2.59,3.8)
// Rubble throat of the kiln, open at the draw-hole on its south side.
for(let i=0;i<20;i++){
  const p=(i,r)=>[20+r*Math.cos(i*Math.PI/10),-14+r*Math.sin(i*Math.PI/10)]
  solids.push([[p(i,1.4),p(i,2.65),p(i+1,2.65),p(i+1,1.4)],i===14||i===15?1.32:-1,2.26])
}
// The limestone lip falls in broken buttresses beneath the gallery.
for(let i=0;i<15;i++){
  const x=-36+i*4,y=Math.min(-28,-28-(x+30)*.14),d=1.3+1.45*Math.sin(i*9.5)**2
  solids.push([[[x,y+3],[x-.9,y-d],[x+1.5,y-d-1],[x+4.95,y-1.2],[x+4.5,y+3]],-25,x<-17?3.52-.27*(i%3):.24])
}

export default {
  period:'Around 1320',stone:'#e0ded6',terrain:'ridge',radius:[46,44],
  walls,solids,
  courts:[[[[-35,0],[-35,-25],[-33,-26],[-13,-28.6],[-11,-28.6],[-3,-28.6],[-3,0]],4]],
  towers:[
    ['round',-35,0,8,8,12.3,0,4],['polygon',0,.1,9.7,9.45,12.8,0,4],
    ['square',-.5,-14.6,5.2,5,11.9,0,4],['square',-4.15,-27.4,3.32,3.1,12.3,0,4],
    ...[-1,1].map(s=>['polygon',-18+s*3.95,1.02,5.65,7.5,14.3,0,4]),
    ['round',-20.45,-5,2.65,2.65,15.55,0,4],
    ['round',-21,32,4.4,4.4,6.4],['round',35,35,4.42,4.42,6.6],['round',32,-21,4.6,4.6,6.4],
    ...[-1,1].flatMap(s=>[['D',35,11+s*2.86,3.15,4.55,6.45,90],['D',7,11+s*2.05,3.04,3.45,6.75,s<0?0:180]])
  ],
  halls:[
    // Only the hall has an upper courtyard entrance. Turn the other
    // door faces into the east curtain, where the mural passages ran.
    [-8,-3.83,5.1,7.2,4.9,90,7.15,'service'],[-8,-11.53,10.25,7.2,5.45,-90,7.15,'hall'],
    [-8,-22.75,12.15,7.2,4.75,90,7.15,'house'],
    [-10.3,28.2,13,5.4,3.35,0,0,'timber'],[24.5,29.9,10,5,3.7,0,0,'service']
  ],
  gates:[
    [34,11,4.25,2.3,6.85,90,0,2.73],[7,11,3.72,2.22,6.8,90,1,2.12],
    [-15.27,11,5.65,1.5,7.3,90,4,2.36],[-18,8.48,4.6,1.5,7.3,0,4,2.36],
    [-18,-.61,3.8,8.82,14.15,180,4,2.65]
  ],
  ditches:[[-13,6.3,4,6.3,4.15,3.2],[28,-15,28,-7,4.42,2.75],[-43,-39,26,-42,15,17],[-44,-30,-44,7,9,9]],
  paths:[
    [23,4,23,-8,3.3],[23,4,23,11,3],[23,11,44,11,2.7],[23,4,14,3,2.7],
    [14,3,14,10,2.3,0,1,'steps'],[14,11,8,11,2.1,1,1,'wallwalk'],
    [6,11,1.5,11,2.15,1,1,'bridge',4.08],[1.5,11,-10.2,11,2.46,1,4,'steps'],
    [-10.2,11,-14.5,11,2.28,4,4,'bridge',-4],[-18,7.75,-18,3.8,2.35,4,4,'bridge',-3.78],
    [-18,-4.95,-18,-17,2.6,4,4],[-18,-17,-12.65,-17.82,2,4,4],
    [23,14,13,21,2.4],[13,21,-10,23,2.4],[13,21,24,25,2.3]
  ],
  details:[
    ['flag',-14.05,1,36,18.3],['cart',17,18,46],['barrels',-6,24],['barrels',-11.85,-20,0,4],['barrels',22,25]
  ],
  history:{
    summit:'Imagine looking up from the River Cennen, some ninety metres below the crag. A Welsh prince could have looked down from here long before these walls went up. In twelve forty-eight we hear of Rhys Fychan recovering the castle. Edward the First later gave it to John Giffard. The rebuilding by John and his son has left us very little to go on when we try to picture that earlier Welsh stronghold.',
    east:'Imagine bringing a packhorse up to this gate. The easiest ground for a laden animal was also the ground an attacking force could use. That helps explain why the outer enclosure reaches so far round this side of the rock. There would have been room inside for a stable and a smithy. We can make a much better case for the gate towers than for the position of either workshop or stall.',
    ascent:'Follow the route with your eye from the foot of the stair. For much of the climb you would have had the high wall of the inner castle at your left shoulder. Anyone watching from above could follow your progress almost step by step. Look how little of the approach points straight at the inner doorway. Even with every gate open, a visitor had to slow down and turn.',
    stair:'Listen in your imagination for the change underfoot as timber gives way to stone. The bridge pits leave a clue to how the carpenters might have worked. If one end of a deck swung up, the short end could dip into a pit behind its pivot. The masonry gives us the gaps to cross. How the crew above hauled the timber back into place is much harder to recover.',
    gatehouse:'Just behind you is a room with an unexpected history. A record from thirteen sixty-nine mentions a prison, usually identified with the basement of the square tower at the turn. We cannot be sure anyone was held there in the earlier castle shown here. Ahead, the gatehouse rose through three storeys. A stair in a little round turret on the courtyard side linked the rooms above the passage.',
    hall:'Imagine a dish coming from the kitchen hearth. It could travel straight into the hall while a guest arriving from the yard had to climb a whole flight of steps. There was another, much narrower route away from the gathering. A stair inside the thickness of the east wall led up to the chapel. The remains of a stone altar help identify that little room high above the yard.',
    cisterns:'Think back to the climb from the outer gate and imagine making it again with two full buckets. Every shower that ran off the roofs into these tanks saved someone a journey. There was work to do here too. Beside the western end of the gatehouse the plan shows a round bread oven. Water and flour could have come together within a few paces of the guards at the gate.',
    gallery:'Look into the little recesses at the far end. Pigeons could nest in the very wall that closed the mouth of a fissure in the limestone. Why go to the trouble of building a covered passage out along the cliff? One suggestion is that the builders feared someone could work their way beneath the defences through the rock. The dovecote gives us a more familiar reason to come down here.',
    plan:'Find the hollow beside the lime kiln in the eastern yard. The builders could quarry limestone here and burn it to make lime for mortar. A century and a half later, taking the stonework apart became a formidable job in itself. After the Yorkists captured Carreg Cennen in fourteen sixty-two, five hundred men spent four months dismantling the castle. Even then, great stretches of the walls remained standing on the crag.'
  },
  views:[
    ['summit','On the limestone ridge',[90,95,81],[-3,1,5],'The Giffards built up the summit in stages. Low outer walls wrap around two sides of the higher courtyard, where a pair of faceted towers guards the only main entrance.'],
    ['east','The outer gate',[49,6,4.1],[31,11,3.55],'The little drums flank the entrance from the east. Inside, a cross-wall separates the approach to the barbican from the northern yard.'],
    ['ascent','Three crossings',[25,25,26],[-5,10,4],'Turn north, then west up the long stair. Two timber spans interrupt that climb. At the square tower the route turns again for the final crossing.'],
    ['stair','Inside the barbican',[5.5,11,2.72],[-15,11,6.2],'Beyond the first gate, the next bridge lies at the head of the steps. Its length and the rise of the stair are estimates.'],
    ['gatehouse','The last drawbridge',[-18,7.5,5.75],[-18,-2,7.9],'At the turn the great gatehouse fills the view. Use Settings to lift the decks. The positions of the pivots are conjectural.'],
    ['hall','The hall above the stores',[-31,-19,5.68],[-9,-12.3,9.6],'A stone stair leads up to the hall. The kitchen lies to the left and private chambers to the right. The projecting tower beyond the hall held a small chapel.'],
    ['cisterns','Water for the household',[-20,-18,11],[-19.4,-5.2,5.5],'Two tanks behind the gatehouse collected rainwater. Here low stone rims mark their positions. Their covers and pipework remain uncertain.'],
    ['gallery','Along the cliff',[11.2,-30,1.91],[20,-30,1.8],'Light enters through slits on the valley side. The built gallery ends at a blocking wall with nesting holes. The natural cave beyond is outside this reconstruction.'],
    ['plan','The two wards',[0,-.1,117],[0,0,0],'North is up. Look for the rounded south-west bend, the angled corners of the north-east tower and the lime kiln beside the eastern quarry.']
  ]
}
