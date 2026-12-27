// Local axes follow the hall and its gable, with the yard at zero.
const solids = [], vaults = [], arcades = [], lights = [];
function face([x,y],[X,Y]) {
  const length = Math.hypot(X-x,Y-y), c = (X-x)/length, s = (Y-y)/length;
  const pt = (u,v) => [x+c*u-s*v,y+s*u+c*v];
  function box(u,v,w,d,z,h,m='stone') {
    solids.push([[pt(u-w/2,v-d/2),pt(u+w/2,v-d/2),pt(u+w/2,v+d/2),pt(u-w/2,v+d/2)],z,h,m]);
  }
  return {length,box,pt};
}
const {box} = face([0,0],[1,0]);
const south = face([-11,-17],[8.65,-17]);
const front = face([8.65,-18.9],[16.75,-18.9]);
const east = face([16.75,-18.9],[23.45,-6.55]);
const end = face([23.45,-6.55],[15.25,-2.55]);
const stair = face([15.25,-2.55],[11.35,-7.45]);

// Three transverse vaults. Follow the spring, crown and span of each chamber.
// The third ordinate locates each light independently of the vault axis.
// The interior mouths are roughly 24–28 pixels wide on the Williams plan.
const chambers = [[-9.9,-5.25,-7.76],[-4.3,-.12,-1.87],[.85,6.68,4.95]];
let cursor=-11;
for(const [a,b,slot] of chambers) {
  box((a+cursor)/2,-12.2,a-cursor,9.49,-1,4.4);
  const x=(a+b)/2, r=(b-a)/2;
  box(x,-11.625,2*r,8.35,-.15,.04,'gravel');
  box(x,-16.4,2*r,1.2,-1,.76);
  box(x,-16.4,2*r,1.2,2.13,4.4);
  box(slot,-16.41,1.58,1.37,.645,.76,'rock');
  box(slot,-17.015,.55,.18,2.13,2.31,'lime');
  for(const side of [-1,1]) {
    const edge=x+side*r, throat=slot+side*.105;
    solids.push([[[edge,-17],[throat,-17],[throat,-16.76],
      [slot+side*.76,-15.8],[edge,-15.8]],.76,2.13]);
    for(let j=0;j<6;j++){
      const width=j%2 ? .19 : .156;
      box(throat+side*width/2,-16.977,width,.224,.76+j*1.37/6,.76+(j+1)*1.37/6-.004,'lime');
    }
    box(x+side*(r+.62)/2,-7.92,r-.62,.94,-1,4.4);
  }
  box(x,-7.92,1.24,.94,2.12,4.4);
  vaults.push([[a,-15.8],[b,-15.8],7.41,.83,2.99,4.4]);
  cursor=b;
}
box((cursor+8.65)/2,-12.2,8.65-cursor,9.49,-1,4.4);
// Leave the hall roofless in the ruin. Its two long walls are assembled
// around the actual openings below, with stepped access on the court side.
box(-1.175,-12.225,17.45,7.47,4.37,4.406,'gravel');
box(-10.43,-12.225,1.14,7.45,4.4,9.56);
box(8.08,-12.225,1.14,7.45,4.4,9.56);
box(-12.96,-16.32,3.94,1.36,-1,10.1);

// The solar descends one more storey towards the river. Offset courses
// around the foot stand in for the surviving slope of the masonry.
const solar = [[8.65,-18.9],[16.75,-18.9],[23.45,-6.55],[15.25,-2.55],[11.35,-7.45],[8.65,-7.45]];
solids.push([solar,-7.1,9.59]);
for(let i=0;i<7;i++) {
  const k=1+.016*(7-i);
  solids.push([solar.map(([x,y])=>[15+(x-15)*k,-11+(y+11)*k]),-7.3+i*.48,-6.82+i*.48]);
}

// Windows in the hall pass through both faces. The solar and north block
// remain closed, using the same surrounds with a shallow recess.
const court=face([0,-7.45],[-1,-7.45]);
const openings=new Map([[south,[]],[court,[]]]);
function light(wall,x,z,w,h,door=false) {
  const {box,pt}=wall, row=openings.get(wall), depth=row ? 1.05 : 0;
  const r=w/2, rise=Math.min(.8,r*1.12), spring=z+h-rise;
  lights.push([pt(x-r,0),pt(x+r,0),z,spring,z+h,door,depth,depth ? 9.56 : 0]);
  if(row)row.push([x-r,x+r,z]);
  box(x,-.072,w+.44,.29,z-.12,z,'rock');
  if(door) {
    for(const h of [.35,1.42])box(x,-.083,w*.93,.06,z+h,z+h+.085,'strap');
    box(x,-.084,.048,.06,z,spring,'wood');
  } else if(w>1) {
    box(x,-.083,w,.083,spring-.14,spring-.06,'wood');
  }
}
for(const x of [-.05,4.82]) {
  light(south,11+x,5.36,1.39,3.15);
  light(court,-x,5.36,1.39,3.15);
}
light(south,5.5,5.82,.64,1.21);
light(court,4.7,4.4,1.38,2.45,true);
light(court,8.45,5.8,.74,1.42);
for(const [wall,row] of openings){
  const panel=(a,b,h)=>wall.box((a+b)/2,.525,b-a,1.05,4.4,h);
  let at=wall===south ? 0 : -8.65;
  for(const [a,b,z] of row.sort(([x],[y])=>x-y)){
    panel(at,a,9.56);
    if(z>4.4)panel(a,b,z);
    at=b;
  }
  panel(at,wall===south ? 19.65 : 11,9.56);
}
light(stair,2.36,4.4,1.23,2.32,true);
light(east,11.4,-4.35,1.21,2.05,true);
for(const x of [4.7,8.58])light(east,x,-2.59,.18,1.16);
for(const x of [3.79,9.57])light(east,x,.66,.57,1.64);
light(east,5.12,5.44,1.23,2.62);
light(east,10.62,5.55,.72,1.6);
light(end,4.89,5.57,1.5,2.87);
for(const x of [1.48,3.58,5.77])light(front,x,1.4+x*.49,.19,1.24);

// Outer parapet. Each arch is open between the shafts except where
// a stair or passage backs the recess. Keep this phase separate.
function arcade({box,pt,length},start,n,blind=[],corner=false) {
  const step=(length-start)/n, centre=start+n*step/2;
  box(centre,.2,n*step,.73,9.44,9.68);
  for(let i=0;i<=n;i++) {
    const x=start+i*step;
    box(x,.14,.19,.44,9.35,10.83,'lime');
    box(x,.14,.3,.6,10.72,10.86,'lime');
    box(x,.1,.32,.68,9.18,9.49);
    if(i===n)break;
    // Set the last blind panel within its own corner pier. A full-depth
    // return would close the first open light on the north-east face.
    if(corner&&i===n-1)box(x+step/2,.028,step,.104,9.58,11.74);
    else if(blind.includes(i))box(x+step/2,.65,step,.81,9.58,11.74);
    else {
      // The projected drip beneath each open bay sheds roof water.
      box(x+step/2,.02,step-.2,.81,9.61,9.7,'rock');
      box(x+step/2,-.34,step-.2,.12,9.54,9.64,'lime');
    }
    arcades.push([pt(x+.095,-.08),pt(x+step-.095,-.08),.44,10.83,11.62,11.77]);
  }
  box(centre,.17,n*step,.62,11.77,12.49);
  box(centre,.17,n*step,.73,12.49,12.6,'rock');
  const count=Math.round(n*step/2.55);
  for(let j=0;j<count;j++){
    const x=start+(j+.5)*n*step/count;
    box(x,.17,1.43,.62,12.6,13.78);
    box(x,.17,1.54,.74,13.78,13.9);
    box(x,-.155,.08,.04,12.61,13.53,'tile');
    box(x,-.156,.41,.045,13.11,13.19,'tile');
  }
}
arcade(south,3.03,11);
arcade(front,0,5,[0,1,2,3,4]);
arcade(east,0,8,[0,7],true);
arcade(end,0,5);
box(8.36,-17.93,.59,1.86,8.4,12.6);
box(-9.48,-16.66,3.04,.68,9.56,12.58);
box(7.36,-11.5,1.49,1.36,9.56,14.05);
box(7.36,-11.5,1.72,1.58,14.05,14.33);

// Independent court stairs, keeping the three cellar doorways free.
function flight(f) {
  const {box,length}=f;
  box(.82,0,1.64,1.76,0,4.4);
  for(let i=0;i<24;i++){
    const step=(length-1.64)/24;
    box(1.64+step*(i+.5),0,step,1.76,0,4.4*(24-i)/25);
  }
}
flight(face([-4.7,-7.45],[-4.7,1.65]));
flight(face(stair.pt(2.36,0),[5.91,-.16]));
const north=face([13.8,9.47],[25.65,7.59]);
for(const x of [3,8.85]){
  light(north,x,0,1.17,2.08,true);
  north.box(x,-.065,.13,.15,5.02,6.55,'tile');
  north.box(x,-.065,.72,.15,5.82,5.96,'tile');
}
// The bank drops below the curtain's usual -2.4 m footing at the
// solar. Continue the two runs into the slope, including the same
// 6 cm overlap at either end. Their buried depth is illustrative.
const eastCurtain=[
  [22.56,-6.27,24.85,.33,3.5,1.79],[24.85,.33,24.9,8.8,3.5,1.79],
];
for(const [x,y,u,v,,d] of eastCurtain){
  const run=face([x,y],[u,v]);
  run.box(run.length/2,0,run.length+.12,d,-4.6,-2.4);
}
const [px,py]=east.pt(11.4,0);
export default {
  period:'Mid-14th century',stone:'#c9c7bd',terrain:'valley',
  radius:[39,42],water:[24,-19,75,-6.6,36],
  walls:[
    [-17.45,-16.31,-14.9,-16.31,8.2,1.4],
    ...eastCurtain,
    [15.3,20.85,-17.45,25.45,7.8,1.81],
    [-17.45,25.9,-17.45,7.1,7.3,1.8],[-17.45,.9,-17.45,-16.94,7.3,1.8],
  ],
  gates:[[-17.45,4,6.2,4.1,9.1,-90,0,3.05]],
  towers:[
    ['D',-15.04,-16.66,4.1,5.28,13.91],
    ['square',-12.35,-16.24,2.71,2.68,16.26],
    ['square',15.35,-17.46,2.86,2.91,14.66],
    ['square',20.56,14.71,12,12.5,10.5,-9],
    ['square',15.94,20.42,3.23,3.1,11.31,-9],
  ],
  roofs:[[-1.34,-12,19.31,8.56,9.56,3.87],[15.65,-10.75,11.6,7.04,9.59,3.58,61.53]],
  solids,vaults,arcades,lights,
  halls:[[-10.02,20.47,10.6,5.1,3.03,-8,0,'timber'],[3.53,18.72,11.48,5.62,3.92,-8,0,'service']],
  paths:[
    [-10,4,8,4,3.45],[-33,4,-10,4,3.3],[-4.7,4,-4.7,1.65,1.94],
    [8,4,16.79,9,1.93],[8,4,5.91,-.16,1.92],[-8,4,-8.03,-7.41,1.59],
    [0,4,3.2,15.8,2.25],[-10,4,-10.38,17.88,1.8],
    [px,py,px+2.6,py-1.4,1.73,-4.35,-4.35],
    [px+2.6,py-1.4,26.56,-13.3,1.71,-4.35,-6.25,'steps'],
  ],
  details:[['well',10.34,2.28],['barrels',11.3,11.55],['cart',-12.26,11,-23],['barrels',-10,-4],['flag',15.94,20.42,18,11.31]],
  history:{
    tawe:'Imagine coming up from the harbour with the river at your back. Anyone heading inland to the lowest crossing of the Tawe would pass under the eye of the castle. That mattered to the first Norman lords of Gower. By the time these windows looked out over the water, their successors had built a handsome residence here, though the de Braose family often preferred to stay at Oystermouth.',
    west:'There were gates beyond this gate. A visitor approaching across the outer enclosure might already have passed through one of them. We even know the names of some of the outlying defences, including Harold’s Gate and Donald’s Tower. In the early fourteenth century the lords sold several of them off. The west entrance into this smaller court is recorded, but we have little to go on for its appearance.',
    hall:'Let your eye travel from the two tall windows towards the round tower. A much smaller opening marks the service end of the building. Upstairs, three doorways linked a side room with the hall. Imagine the traffic through them when a meal was ready to serve. Where the food was cooked is harder to say. A kitchen has been suggested beyond the west end, but its walls have yet to be found.',
    arcade:'Picture the roof in a downpour. Rain could run between the little columns and drip clear of the wall below. Round the corner the same pattern continues against solid stone, where the arches can do no such work. The bishops’ palaces at Lamphey and St Davids share this taste for arcades. It is tempting to imagine the same people at work here, but the resemblance alone cannot tell us who designed them.',
    court:'Suppose you had business with someone in the private chamber. You could climb straight to it from the yard without walking the length of a crowded hall. There was a second way in, through a curious wedge of space where the two buildings met. The doors could be barred. Even with the household gathered for a meal, the people at the far end could choose who joined them.',
    vault:'Stand just inside the doorway and follow the sides of the window recess. They draw together until only a narrow strip of daylight can get through. Outside, that slit gives little hint of the breadth of the room. To reach the neighbouring chamber at this date you would have to go back out into the court. A stair turret built later changed the way people moved between these rooms.',
    river:'Try counting the floors from this side. Below the level of the yard there was space for another vaulted room, with a small entrance that could be secured with a bar. Goods coming up from the water might have been put away here. Two openings in the vault led to the storey above. We can trace those links more confidently than we can follow the path back down to the river.',
    north:'Look past the well to the two doorways facing the yard. Behind them the plan shows two vaulted rooms and a third, much narrower space tucked along the back wall. The upper floor tells a different story. In the late eighteenth century builders fitted four rooms into the tower for a debtors’ prison. Even the surviving stonework needs careful reading before we can picture the medieval building.',
    plan:'Take the well as a starting point and look across to the bend in the east wall. The short stretch of masonry here still links the two surviving blocks. Much of the opposite side of the court has to be supplied by guesswork. Farther north, excavators found the edge of a deep ditch. It belonged to the earthwork castle that stood here long before anyone laid out this courtyard.',
  },
  views:[
    ['tawe','The New Castle',[52,-61,40],[3,2,4.2],'The Tawe once ran below the east wall. The buildings here occupied just the south-east corner of a much larger enclosure.'],
    ['west','From the outer bailey',[-32,2,1.74],[-17.45,4,4.12],'Visitors entered from the west. The lost gate is shown as a single arched passage. Its height and grille are conjectural.'],
    ['hall','Windows over vaults',[-4,-40,6.2],[-.3,-17,7.14],'Two pointed windows light the first-floor hall. The three narrow openings below belong to separate vaulted rooms. The round tower at the left housed latrines.'],
    ['arcade','Above the hall',[-6.8,-25,11.73],[.61,-16.7,10.82],'The pale arches stop short of the west tower. They may be a later addition. Look for the change to blind arches on the projecting corner.'],
    ['court','Two ways upstairs',[-1,11.76,1.72],[3.68,-7.1,4.47],'One stair leads to the hall, the other to a private chamber called the solar. Their exact flights are reconstructed. The low doors lead beneath the hall.'],
    ['vault','Below the hall',[3.35,-8.93,1.36],[4.28,-14.35,1.58],'The curve overhead carries the hall floor. Look for the light set off centre in the far wall of this eastern vault.'],
    ['river','The lowest door',[37,-18,1.47],[20.7,-10.34,1.18],'The slope allowed an extra cellar beneath the solar. Its low doorway faced the river. The bank, steps and water level are suggestions.'],
    ['north','The north tower',[2.6,-1.66,2.1],[19.19,10.3,5.72],'A low curtain connects the solar to this separate tower. Look for cross-shaped arrow loops above the doors. The prison rooms came centuries later.'],
    ['plan','A bend in the wall',[3,3.9,78],[3,4,0],'Follow the river side of the court from the angled solar to the north tower. The hall runs across the bottom. The earlier Old Castle lay farther north.'],
  ],
};
