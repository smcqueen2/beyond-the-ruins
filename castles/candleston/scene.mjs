// Local north follows the hall, about 30 degrees west of grid north.
// Facets estimated from the RCAHMW site plan's 50 m bar. Square up the
// small skew between the hall and the tower for the shared thresholds.
const solids=[]
function box(x,X,y,Y,z,Z,m='stone'){
  solids.push([[[x,y],[X,y],[X,Y],[x,Y]],z,Z,m])
}
const line=[[11.2,16.25],[-14.2,14.9],[-18.3,13.6],[-21.7,9.2],[-23.1,5.7],
  [-22.5,0],[-16.6,-9.4],[-7.8,-12.65],[7.45,-9.85]]
// A plain parapet. The extant merlons on the enclosure are later.
for(let i=1;i<line.length;i++){
  const [x,y]=line[i-1], [X,Y]=line[i], l=Math.hypot(X-x,Y-y)
  const p=(t,d)=>[x+((X-x)*t+(Y-y)*d)/l,y+((Y-y)*t-(X-x)*d)/l]
  for(const [u,v,z,Z,m] of [[-.55,.55,-1,2], [.19,.55,2,2.94], [.15,.59,2.94,3.06,'rock']]){
    solids.push([[p(-.15,v),p(l+.15,v),p(l+.15,u),p(-.15,u)],z,Z,m])
  }
}
// The gate form is unknown. Keep the entrance small, with open oak leaves.
for(const x of [6.85,10.45]){
  box(x,x+1.2,-10.5,-9,-.5,4.9)
  box(x-.08,x+1.28,-10.58,-8.92,2.79,2.98,'rock')
}
for(const x of [8.07,10.29]){
  box(x,x+.13,-9.55,-8.37,0,2.45,'wood')
  for(const z of [.4,1.91])box(x-.04,x+.17,-9.59,-8.33,z,z+.15,'wood')
}
box(8.05,10.45,-10.46,-9.04,3,3.33,'wood')
box(8.05,10.45,-10.5,-9,3.33,4.9)
box(6.85,11.65,-10.5,-10.09,4.9,5.83)
box(6.8,11.65,-10.55,-10.04,5.83,5.95,'rock')
for(let i=0;i<15;i++)box(2.35+i*.3,2.65+i*.3,-10.04,-9.21,-.1,2.1+.2*i)

// Perforated walls. Each opening is [centre,width,sill,head].
function face(vertical,a,b,c,d,lo,hi,holes=[]){
  const piece=(u,v,z,Z,m,offset=0)=>vertical?
    box(c-offset,d+offset,u,v,z,Z,m):box(u,v,c-offset,d+offset,z,Z,m)
  let last=a
  for(const [t,w,s,h] of holes){
    const u=t-w/2,v=t+w/2
    if(last<u)piece(last,u,lo,hi)
    if(s>lo)piece(u,v,lo,s)
    if(h<hi)piece(u,v,h,hi)
    if(w>1&&s>0){
      piece(u-.1,v+.1,s-.12,s,'rock',.09)
      piece(u-.1,v+.1,h,h+.14,'rock',.06)
      piece(t-.06,t+.06,s,h,'rock')
    }
    last=v
  }
  if(last<b)piece(last,b,lo,hi)
}
const west=(...args)=>face(true,...args), south=(...args)=>face(false,...args)
// Hall and northern chambers. The original west doorway opens into a
// cross passage with a timber stair to the first floor.
for(const [a,b] of [[11,12.05],[16.95,18]]){
  west(-9,16.8,a,b,-.4,2.9,a===11?
    [[-5.8,.55,1,1.77],[-2.8,.55,1,1.77],[.92,1.3,0,2.22],[6,.39,1,1.8],[10,.39,1,1.8],[14.4,.39,1,1.8]]:
    [[-3,.55,.92,1.9],[7,.48,1,1.8],[13,.48,1,1.8]])
  west(-9,16.8,a,b,2.9,6.35,(a===11?[-5.65,-2.36,4.8,9.6,14]:[-3.95,6,13]).map(t=>[t,1.26,3.72,5.65]))
  box(a-.08,b+.08,-9,16.8,6.2,6.36,'wood')
}
south(12.05,16.95,15.8,16.8,-.4,6.35)
south(12.05,16.95,-1.15,-.35,-.4,2.72,[[13.3,1,0,2.09]])
south(12.05,16.95,2.1,2.3,2.9,6.35,[[15.9,1,2.9,5.02]])
box(11,11.65,-9.08,-8.96,-.2,6.35)
box(12.05,16.95,-9,.23,2.7,2.9,'wood')
box(12.05,16.95,1.54,15.8,2.7,2.9,'wood')
box(15.7,16.95,.23,1.54,2.7,2.9,'wood')
for(let i=0;i<15;i++)box(12.4+.22*i,12.62+.22*i,.23,1.54,.19*i,.19*(i+1)+.05,'wood')
for(const y of [-7.36,-4.2,-.9,2.2,5.7,9.1,12.5,15.65]){
  box(12,17,y-.11,y+.11,6,6.29,'wood')
  box(14.4,14.6,y-.09,y+.09,6.29,9.5,'wood')
  box(12,17,y-.1,y+.1,2.51,2.7,'wood')
}
// Low pointed Tudor head and filleted jambs. Approximate the silhouette
// with short courses. The lost foliage and shelf profile are unknown.
box(13.08,15.51,-9,-8.16,4.82,6.36)
box(13.38,15.23,-9,-8.18,6.36,10.23)
box(13.26,15.35,-9.12,-8.06,10.23,10.46,'rock')
box(12.91,15.68,-9,-7.89,5.23,5.36,'rock')
box(12.99,15.6,-8.19,-7.95,5.14,5.23,'lime')
for(let i=0;i<36;i++){
  const x=13.36+1.87*i/36, t=Math.abs((i+.5)/18-1)
  const head=4.82-.14*t-.17*t**4
  box(x,x+1.87/36,-9,-8.16,head,4.82)
  box(x,x+1.87/36,-8.16,-8.075,head,head+.19,'lime')
}
for(const x of [13.07,15.23]){
  box(x,x+.29,-9,-8.1,2.9,4.82)
  const centre=x+.145
  solids.push([Array.from({length:8},(_,i)=>[centre+.124*Math.cos(i*Math.PI/4),-8.078+.115*Math.sin(i*Math.PI/4)]),2.98,5.14,'lime'])
  box(centre-.024,centre+.024,-8,-7.94,3.19,5.14,'lime')
  for(const [z,h,w] of [[2.98,.21,.17],[3.19,.05,.15],[4.54,.055,.15],[4.62,.04,.14],[5.06,.08,.16]])
    box(centre-w,centre+w,-8.14,-8.09+w,z,z+h,'lime')
}
box(13.04,15.54,-9,-7.92,2.9,2.98,'rock')
// Tower. Separate the intramural stairs from the cellar, and leave the
// high east opening clear of the small projecting garderobe.
south(11.65,19.55,-10,-9,-.4,2.9,[[12.63,.91,0,2.07],[14.34,.93,0,2.08]])
south(13.08,19.55,-10,-9,2.9,8,[[16.18,.94,2.9,4.98]])
box(12.18,13.08,-10,-9,2.9,4.02)
box(12.18,13.08,-10,-9,6.8,8)
box(12.18,13.08,-9.15,-9,4.25,6.8)
// Both cellar lights widen to the inside. Build the reveals in plan.
function cellarLight(vertical,t,outer,inner,sill,head){
  const p=(u,d)=>vertical?[d,t+u]:[t+u,d]
  const insert=(vertical?west:south)
  insert(...(vertical?[-14.26,-10]:[11.65,19.55]),Math.min(outer,inner),Math.max(outer,inner),-.4,2.9,[[t,1.92,sill,head]])
  for(const s of [-1,1]){
    const throat=outer+.2*(inner-outer)
    solids.push([[p(s*.96,outer),p(s*.23,outer),p(s*.23,throat),p(s*.96,inner)],sill,head,'stone'])
  }
}
cellarLight(false,15.96,-15.4,-14.26,.55,1.45)
south(11.65,19.55,-15.4,-14.26,2.9,8,[[12.65,.24,3.34,4.16],[15.96,1.31,3.64,5.51]])
cellarLight(true,-12.12,19.55,18.55,.74,1.48)
west(-14.26,-10,18.55,19.55,2.9,8,[[-12.28,1.17,3.69,5.5],[-10.48,.77,2.9,4.83]])
// Close the return to the hall. Leave a narrow shaft below the stone seat.
box(18,19.55,-9,-8.67,-.4,5.49)
box(18,18.55,-10,-9,-.4,5.49)
box(18,19.5,-10,-8.67,5.49,5.71,'rock')
box(19.55,20.56,-11.16,-9.63,-.4,2.9)
box(19.55,20.56,-9.08,-8.67,-.4,2.9)
for(const x of [19.55,20.26])box(x,x+.3,-9.63,-9.08,-.4,2.9)
for(const x of [19.55,20.05])box(x,x+.21,-9.63,-9.08,2.9,3.26)
for(const y of [-9.63,-9.19])box(19.76,20.05,y,y+.11,2.9,3.26)
for(const x of [19.55,20.05])box(x,x+.21,-9.63,-9.08,3.26,3.38,'rock')
for(const y of [-9.63,-9.19])box(19.76,20.05,y,y+.11,3.26,3.38,'rock')
box(19.55,20.56,-11.16,-10.91,2.9,5.49)
box(19.55,20.56,-8.97,-8.67,2.9,5.49)
west(-10.91,-8.97,20.26,20.56,2.9,5.49,[[-9.59,.19,3.9,4.49]])
box(19.5,20.62,-11.23,-8.6,5.49,5.71,'rock')
west(-14.26,-10,11.65,12.18,-.4,8,[[-13.65,.2,3.31,4.16],[-11.91,.19,4.75,5.47]])
west(-10,-9,11.65,12.18,2.9,8,[[-9.55,.84,4.9,6.77]])
west(-14.26,-10,13.08,13.45,-.4,8,[[-13.72,.97,2.9,4.9],[-11.25,.86,2.9,5]])
for(let i=0;i<15;i++)box(12.18,13.08,-10.23-i*.23,-10-i*.23,-.24,2.9*(i+1)/15)
box(12.18,13.08,-14.26,-13.45,-.24,2.9)
box(12.18,13.08,-11.25,-11.03,2.81,2.9)
for(let i=0;i<10;i++)box(12.18,13.08,-11.03+i*.18,-10.85+i*.18,2.86+i*.2,3.1+i*.2)
// Slightly flattened vault approximated in narrow strips.
for(let i=0;i<32;i++){
  const u=(i+.5)/16-1
  box(13.45,18.55,-14.26+4.26*i/32,-14.26+4.26*(i+1)/32,2.38-.48*u*u,2.9)
}
box(13.45,18.55,-14.26,-10,5.94,6.1,'wood')
box(11.65,19.55,-15.4,-9,7.8,8,'tile')
for(const [x,X,y,Y,n] of [[11.46,19.74,-15.61,-15.18,5],[11.46,19.74,-9.21,-8.79,5],[11.46,11.9,-15.18,-9.21,3],[19.3,19.74,-15.18,-9.21,3]]){
  box(x,X,y,Y,7.88,8.59)
  for(let i=0;i<n;i++){
    const block=(a,b,z,Z,m)=>X-x>1?box(x+a*(X-x),x+b*(X-x),y,Y,z,Z,m):box(x,X,y+a*(Y-y),y+b*(Y-y),z,Z,m)
    block((i+.2)/n,(i+.8)/n,8.59,9.36)
    block((i+.16)/n,(i+.84)/n,9.36,9.48,'rock')
    for(const t of [.26,.74])block((i+t-.08)/n,(i+t+.08)/n,7.56,7.88,'rock')
  }
}
export default {
  period:'Around 1510',stone:'#ebe6d8',terrain:'dunes',radius:[30,26],water:[-34,0,-108,-3.9,3.6],
  walls:[],gates:[],towers:[],halls:[],solids,roofs:[[14.5,3.9,25.8,7,6.35,3.22,90]],
  paths:[[-9,1,5,1,3.2],[5,1,11.2,.92,2.1],[5,1,9.25,-5,2.2],[9.25,-5,9.25,-15,2.18],[9.25,-15,7,-23,2.6],[7,-23,-1,-31,2.7],[-9,1,-14,6,1.28]],
  details:[['cart',-5,8,-21],['barrels',9,6],['barrels',-12,-4,12],['well',-14,7.53]],
  history:{
    warren:'Follow the water to the little shelf of level ground above it. Here, on the inland edge of the dunes, the de Cantelupe family built a fortified home in the fourteenth century. Pick out the short tower at the near end of the roof. By the time the family living here could entertain guests in the new upstairs hall, that tower was already generations old.',
    gate:'Imagine bringing a loaded cart up this last stretch. As you turn towards the entrance, the tower comes alongside on your right. Someone looking down from its parapet could follow you all the way in. That advantage helps explain why the tower stands so far forward. The opening beside it gives us a likely route into the court, but very little to go on for the gate itself.',
    court:'A visitor would have to climb before reaching the hall. The first clue survives at ground level, where the sides of two arches mark the way through the thickness of the house wall. Imagine stepping into a passage across the building. From here our timber stair brings you up into the light of the hall. The precise turn of those stairs is lost.',
    landing:'Trace the slender shafts at either side of the hearth. They carry on past the arch, all the way up to a shelf. On the surviving stone you can still make out trails of leaves in the hollows of the carving. Imagine what a guest would see from the far end of the hall, with the fire lighting that stonework and the household gathered close for warmth.',
    cellar:'Stand back from the openings and look at the thickness of the wall. Each little patch of sky sits at the far end of a funnel of masonry. Cut the sides back like this and daylight can reach a much broader part of the room. The two windows face different ways, so the pattern of light on the stone would shift through the day.',
    solar:'Think how short the journey to bed could be after supper. A few paces from the great hearth would bring you into this much smaller room. The family even had a private convenience tucked into the corner. A tiny opening in its outside wall gave just enough light to find the stone seat. Where the waste went once it left the tower is less certain.',
    walk:'Look back in your mind to the little slits in the side of the tower. They bring light to stairs hidden in the masonry. A person coming up from the chamber could reach this high point over the entrance without going down into the yard. The puzzle comes at your feet. How did the builders get from here to the much lower wall beyond?',
    plan:'Follow the long straight side of the enclosure and picture another range pushing out into the court. The Herbert family added a wing on that side and stables beyond the tower. Centuries later, Sir John Nicholl lived here while his new house at Merthyr Mawr was going up. Brickwork among the stones of the ruin helps us pick out alterations from his time.',
  },
  views:[
    ['warren','Above Merthyr Mawr Warren',[-42,-48,36],[-1,0,2.1],'A long house closes one side of this fortified manor. On the valley side the wall changes direction in short lengths above the stream.'],
    ['gate','Under the tower',[6.8,-22,2],[11,-10.4,3.42],'The tower projects beyond the line of the wall. A gate here would have been easy to watch. Its timber doors and raised crossing are conjectural.'],
    ['court','Across the court',[-14.5,-5,1.68],[13,1.1,4.32],'The entrance near the middle of the range leads to a stair. A later wing would hide this doorway from the court.'],
    ['landing','From hall to chamber',[14.42,-1.45,4.55],[15.15,-9.28,4.23],'Look left of the fireplace. The doorway leads to the older tower, though it may have been cut after the hall was built.'],
    ['cellar','Beneath the chamber',[13.92,-10.43,1.27],[17.16,-13.41,1.23],'A shallow stone vault carries the floor of the private chamber. Two small windows open wide on this side of the walls.'],
    ['solar','The private chamber',[14.26,-13.61,4.53],[17.85,-10.15,4.19],'A narrow passage in the far corner reaches a latrine. The larger opening on the left returns to the hall.'],
    ['walk','Over the gateway',[10.92,-9.63,6.49],[-6,-11.34,2.72],'Steps within the thick tower wall lead out here. The descent to the lower curtain is a possible solution to the change in level.'],
    ['plan','A faceted enclosure',[-2,-.12,61],[-2,0,0],'The house runs up the right side. Grid north is about thirty degrees to the right of the top. The later stable and west wing are absent.']
  ]
}
