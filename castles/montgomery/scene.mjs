// The ridge runs up the drawing. The two crossings share a datum but are on different axes.
const walls=[], solids=[];
function line(points,h,t){
  for(let i=1;i<points.length;i++)walls.push([...points[i-1],...points[i],h,t]);
}
function box(x,y,w,d,z,top,mat='wood'){
  solids.push([[[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]],z,top,mat]);
}

// Middle ward. The north side opens onto the inner ditch between two returns.
// Only the earlier group of small east turrets is shown.
line([[8,-30.5],[23,-32],[25,-5],[25.5,11]],6.5,1.95);
line([[25.5,14.3],[25.5,20],[15,22.1],[6,26.7]],6.5,1.95);
line([[-9,27],[-10.7,18],[-10.6,13.4]],6.5,1.85);
line([[-10.6,10.1],[-10.6,2],[-13.7,1],[-10.1,-18],[-8,-24],[-5,-28],[-1,-30.5]],6.5,1.95);

// Inner ward. A narrow neck expands around the household court.
line([[5.1,29],[6,38],[5.4,68],[4,73],[-1.7,78],[-9,79],[-18,75.5],[-19,51],[-14,46]],8.5,2.15);
line([[-10.5,45],[-10,41],[-8.45,31],[-5,28]],8.5,2.15);
const towers=[
  ['D',-1.7,-30.45,7,8.7,9.8],['D',8.8,-30.45,7,8.7,9.8],
  ['D',23,-31.8,4.1,4.4,7.3,46],
  ['D',25.6,8,4,4.5,7.4,90],['D',25.5,20,4.2,4.6,7.4,131],
  // The solid lower drums carry three upper levels. Raise the first
  // openings clear of the passage without raising the roofline.
  ['round',-5.4,27.75,8.05,8.05,12.5,0,3],['round',5.4,27.75,8.05,8.05,12.5,0,3],
  ['D',-15.6,46,11.5,14.3,11.7,-90],['D',-5.55,80.5,6.2,7.15,9.5,180],
];
// The well projects over the broken west edge. A broad terrain cut
// draws the slope back to the ledges, not a third defensive ditch.
const ledge=[[-19.4,65],[-20,58],[-19.66,53],[-22.18,50.92],[-23.68,48.55],
  [-24.12,45.91],[-23.55,42.68],[-21.38,40.17],[-17.36,39.1],[-14.5,39.33],
  [-13.7,36.86],[-10.3,35.75],[-9.1,32],[-8.2,32],[-8.2,65]];
for(const [spread,lo,hi] of [[1.16,-11,-4.3],[1.085,-4.3,-2.32],[1,-2.32,-.39]]){
  solids.push([ledge.map(([x,y])=>[x*spread,y]),lo,hi,'rock']);
}
for(const [x,y,w,d,h] of [[-23,45.1,1.25,2.9,.42],[-22,49.38,1.8,2.8,.88],
  [-21,41,2.3,2,1.1],[-17,39.97,3.13,1.67,.58],[-12.7,37.5,2.1,2,.82]]){
  solids.push([[[x-w,y],[x-w*.32,y-d],[x+w,y-d*.27],[x+w*.7,y+d],[x-w*.62,y+d*.68]],-3,h,'rock']);
}
// Rectangular shoulders behind the inner drums and two open pairs of door leaves.
for(const s of [-1,1]){
  box(s*4.8,31.35,6.5,7.3,0,14.75,'stone');
  for(const y of [26.8,34.25]){
    box(s*.945,y,.09,1,0,2.72);
    for(const h of [.37,2.31])box(s*.88,y,.06,1,h,h+.11);
  }
  for(const y of [31,33.6])box(s*5.5,y,.85,.91,14.7,15.27,'stone');
}
// Projecting timber chapel on two posts. A separate roof avoids a solid
// foundation under the upper room and leaves the entrance usable.
for(const x of [-2.42,2.42]){
  box(x,39.5,.69,.69,0,.42,'stone');
  box(x,39.5,.38,.38,.42,4.85);
  box(x,37.32,.28,5.05,4.54,4.9);
  box(x*1.16,37.37,.18,4.82,5,9.15);
}
box(0,39.5,5.57,.35,4.45,4.85);
box(0,37.36,5.85,5.08,4.85,5.1);
box(0,37.36,5.63,4.81,5.1,9.1,'lime');
for(const x of [-2.78,-1.25,0,1.25,2.78])box(x,39.8,.17,.18,5.1,9.1);
for(const z of [5.19,6.27,8.87])box(0,39.82,5.84,.19,z,z+.2);
for(const x of [-1.96,-.63,.63,1.96]){
  box(x,39.82,.72,.12,6.54,8.45,'tile');
  box(x,39.9,.069,.1,6.52,8.46);
  box(x,39.9,.74,.1,7.85,7.95);
}
box(-4.1,36.06,2.4,2.2,4.86,5.1);
box(-4.1,35.04,1.45,.13,5.1,7.47);
for(const x of [-5,-3.28])box(x,36.92,.24,.24,0,4.95);
// Courtyard entrance to the eastern guardroom. A closed plank door
// marks access from behind the passage and the position is approximate.
box(4.92,35.04,1.52,.23,0,2.47,'rock');
for(let i=0;i<7;i++)box(4.92+(i-3)*.174,35.16,.168,.12,.04,2.17);
for(const z of [.39,1.81])box(4.92,35.24,1.2,.09,z,z+.13);
box(4.92,35.07,1.8,.36,2.21,2.49,'stone');
for(let i=0;i<26;i++){
  const y=44.56-.29*i,z=5.1*(i+1)/26;
  box(-4.12,y,1.94,.302,z-.19,z);
  for(const x of [-5,-3.24]){
    box(x,y,.16,.31,z-.46,z-.17);
    if(i%5===0)box(x,y,.13,.13,0,z);
    if(i%5===0)box(x,y,.14,.14,z,z+.93);
    box(x,y,.115,.31,z+.73,z+.94);
  }
}

// Two bridge trestles and masonry seats at the inner and outer approaches.
for(const [x,a,b,w,depth] of [[0,9,23.25,2.7,6.1],[3.55,-49.25,-34.55,3.25,6.7]]){
  for(let i=1;i<=2;i++){
    const y=a+(b-a)*i/3;
    box(x,y,w+.86,1.48,-depth-.3,-3.9,'stone');
    for(const s of [-1,1])box(x+s*(w/2-.17),y,.34,.34,-4.05,-.23);
    box(x,y,w+.33,.37,-.77,-.49);
  }
  box(x,b+.68,w+.8,1.41,-depth-.25,.015,'stone');
}
// Southern outworks. Low revetment around the D-shaped mound, a constricted
// timber approach and exposed rock immediately before the first crossing.
const mound=[[-7,-80],[-7,-89],[-5.4,-94],[-2,-97.5],[3.5,-98.8],[9,-97.5],[12.5,-94],[14,-89],[14,-80]];
for(const s of [-1,1]){
  const x=3.5+s*6.45;
  box(x,-68,2.3,26,-.26,.94,'rock');
  box(x,-68,1.48,25.8,.94,1.41,'rock');
  for(let i=0;i<76;i++)box(x,-80.73+i*.338,.3,.323,1.37,3.35+.11*Math.sin(i*2.1));
  for(const z of [1.69,2.8])box(x-s*.19,-68,.13,25.69,z,z+.16);
  box(3.5+s*2.25,-79.6,.39,.46,0,4.23);
  box(3.5+s*4.34,-79.6,4,.24,0,3.07);
}
box(3.5,-79.6,5.43,.52,3.58,4.02);
solids.push([[[-9,-56],[-3,-58],[.2,-54],[-1.5,-50],[-6,-49.8]],-.4,1.45,'rock'],
  [[[-8,-55],[-4,-56],[-2,-53],[-3,-51],[-6.6,-52]],1.45,2.58,'rock'],
  [[[7,-55],[12,-56],[14,-52],[9,-50]],-.4,1.14,'rock']);

export default {
  period:'Around 1290',stone:'#d5dacf',terrain:'ridge',radius:[32,117],
  walls,towers,solids,courts:[[mound,.81]],roofs:[[0,37.36,5.87,4.99,9.09,2.74,0]],
  gates:[[3.55,-30.2,5.35,7,9.1,0,0,2.7],[0,30.5,3.85,9,14.85,0,0,2],
    [25.5,12.65,3.6,2,6.5,90,0,1.55],[-10.6,11.75,3.55,1.87,6.5,-90,0,1.55]],
  halls:[
    [-4.6,-12.55,16,5.1,4.85,81,0,'timber'],[18.6,-14,16,6,4.5,-87,0,'timber'],
    [15.9,-26.38,10.2,5,3.65,175,0,'timber'],[19.6,3.8,10,6,3.75,-90,0,'timber'],
    [-14.32,57.65,10.85,5.96,4.7,90,0,'timber'],[-12,69.22,10.1,7.12,5.37,0,0,'timber'],
    [-2.31,61.26,11.96,7.08,5.81,0,0,'timber'],
  ],
  ditches:[[-23,-42,30,-42,13.7,6.7],[-4.5,16.1,16.7,16.1,13.7,6.1],
    [-34,35,-41,66,40,10]],
  paths:[
    [3.55,-19,2,-6,4],[2,-6,0,9,3.35],[3.55,-19,3.55,-34.55,2.56],
    [3.55,-49.25,3.55,-34.55,3.25,0,0,'bridge',-4.9],[3.55,-49.25,3.55,-75,3.75],
    [3.55,-75,3.55,-80,3.6,0,.81],[3.55,-80,3.55,-95,3.5,.81,.81],
    [0,9,0,23.25,2.7,0,0,'bridge',-4.75],[0,23.25,0,47,1.68],
    [0,47,-2.3,57.7,2.1],[0,47,-8.53,46,1.76],[-7,46,-10.65,58,1.68],
    [2,-6,15.7,-14,2.2],[2,-6,-3,-12.6,1.9],[1,1,16.6,3.8,2.12],
  ],
  details:[['flag',5.4,27.75,6,15.5],['cart',9,-16,12],['barrels',12.3,-21],
    ['barrels',-5,-2.1],['tent',10,5,13],['fire',7.8,.1],['barrels',-9.1,54]],
  views:[
    ['ridge','The Severn ridge',[145,-144,119],[0,-4,0],'From the south, the route to Henry III’s household passes a timber enclosure, two rock-cut ditches and two pairs of gate towers.'],
    ['banks','Between the banks',[3.56,-76,1.82],[3.54,-44,4.4],'The banks of the barbican once carried palisades. Beyond them a boss of rock narrowed the approach to the outer bridge.'],
    ['outer','The first cut',[-11,-53,9],[3.5,-37,2],'The first ditch was about 6.7 metres deep. Its bridge led to the gate built when stone replaced the middle ward’s timber defences in 1251–53.'],
    ['garrison','The middle ward',[5,-22,1.72],[2,8,4.6],'A garrison needed shelter and stores. The timber buildings here are conjectural because later builders cleared much of the medieval court.'],
    ['inner','Royal gatehouse',[1,2,2.1],[0,29,8.65],'The inner crossing ends at a passage scarcely two metres wide. Two sets of doors and a portcullis guarded the rooms of the royal household above.'],
    ['well','Water from the rock',[-48,24,15],[-16,45,3],'The projecting western tower enclosed a well about 64 metres deep. Later rebuilding makes its appearance in 1290 uncertain.'],
    ['chapel','Chapel on posts',[1.8,52,2.18],[-1.1,37.6,5.95],'Look back over the passage. A timber chapel may have stood on two posts here. The stair shows one way to reach the upper rooms.'],
    ['kitchen','The household court',[-5.8,47.5,1.74],[-9.2,62,3.72],'A kitchen and brewhouse occupied the far corner. The position of the timber hall across the court is much less certain.'],
    ['plan','The two crossings',[0,-7.2,249],[0,-7,0],'The ridge runs roughly northwards up the screen. The two gates are slightly offset. Trace the bend in the approach and find the well tower projecting west beyond the inner wall.'],
  ],
  history:{
    ridge:'The first castle of Montgomery stood about a mile away at Hen Domen. Its timber tower may still have had a job to do when Henry the Third ordered work here in twelve twenty-three. From this high spine of greenstone you could look across the Severn valley, yet the river crossing that mattered to travellers was hidden from view. A watch kept at the older castle could cover that blind spot.',
    banks:'Imagine coming up from the town with a packhorse. First you would climb onto a rounded mound with a stone facing. Then the way ahead would narrow between two lines of stakes. This long enclosure is the barbican. The banks tell us where its sides ran. The height of the timber screen is a guess, and even a small change would alter how much of the gate you could see.',
    outer:'Look along the deck towards the two towers. The builders could use the steep sides of the ridge for defence, but here the line of approach ran along its crest. They had to cut a gap through the rock. Imagine the section nearest the gate swinging up. The far end of the bridge could still carry a crowd while the last few paces remained quite impassable. The length of that moving section is uncertain.',
    garrison:'A cart could turn in the open space ahead. Where would its load go next? Food for the king’s table might travel on across the second bridge, while bedding for the soldiers could stay here. We can only suggest where people slept. Centuries later, builders levelled this ground for a mansion for Sir Edward Herbert, wiping away much of the evidence for everyday life in the yard.',
    inner:'Look at the blank stone on either side of the arch. The rounded fronts of the towers were solid low down. Tucked behind each was a room with straight walls. A guard could reach the eastern room from the court and work the bar that secured the gate. Some of the people who made this formidable entrance left surprisingly small traces, marks scratched into the stones of that room.',
    well:'Picture a bucket at the bottom of the shaft. By the time you had hauled it up a distance equal to the height of this tower, most of the climb would still lie ahead. Drawing water within the walls was a great advantage if the bridges were closed. Keeping the tower standing proved difficult. Water seeping through the rock may have added to the strain on foundations perched close to the drop.',
    chapel:'Two people approaching this doorway could end up directly above one another. One would pass between the posts on the way out of the castle. The other could climb from the courtyard to a place of worship over the passage. A later account helps us picture this unusual arrangement. How far the chapel projected in the thirteenth century, and how daylight reached those inside, are harder questions.',
    kitchen:'Find the range beside the well tower. The ground plan preserves the curve of a large oven here. Think of the fuel needed to bring it up to heat, the bread carried out and the water going in for brewing next door. Those journeys help explain the value of a small working court. Two unusually substantial walls may mark the hall that once closed off its far side.',
    plan:'Read the plan backwards, starting at the narrow end beyond the second bridge. The stone enclosure around the king’s rooms came first. For years a visitor would have passed through timber defences before reaching those stone towers. The two entrances look like a pair here. Their resemblance conceals a gap of about a generation between the beginnings of the two great building campaigns.',
  },
};
