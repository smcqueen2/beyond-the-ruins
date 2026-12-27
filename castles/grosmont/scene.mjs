// Cadw English plan, north up. Convert selected plan landmarks into local metres.
const point=(u,v)=>[(u-415)*30/319,(520-v)*30/319];
const solids=[],roofs=[],walls=[],paths=[],ditches=[];
function local([x,y],deg){
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return (u,v)=>[x+u*c-v*s,y+u*s+v*c];
}
function box(f,x,y,w,d,z,h,m='stone'){
  solids.push([[f(x-w/2,y-d/2),f(x+w/2,y-d/2),f(x+w/2,y+d/2),f(x-w/2,y+d/2)],z,h,m]);
}
function run(list,target,...args){
  for(let i=1;i<list.length;i++)target.push([...point(...list[i-1]),...point(...list[i]),...args]);
}
// Clockwise on the sheet from north to south down the west side, parapets out.
run([[297,370],[238,500],[228,557],[332,668],[364,719],[515,680]],walls,7.25,2.27);
run([[306,371],[390,329]],walls,7.25,2.1);
run([[60,474],[141,305],[261,197],[501,121],[687,335],[797,528],[753,664],
  [657,797],[443,861],[287,851],[104,644],[60,474]],ditches,16,3.65);

// The enclosure meets the gabled hall obliquely beside the gate.
const hall=local(point(526,443),-54),gate=local(point(544,639),36);
const north=local(point(343,351),31);
function opening(f,x,y,z,r,height,door=false){
  // Recesses represented in relief. Step each round head in horizontal courses.
  const toes=door?'wood':'tile';
  box(f,x,y,2*r+.36,.26,z,z+height,'rock');
  box(f,x,y-.135,2*r,.055,z,z+height,toes);
  for(let i=0;i<7;i++){
    const k=Math.sqrt(1-((i+.5)/7)**2),b=z+height+i*r/7;
    box(f,x,y,2*k*r+.36,.26,b,b+r/7+.005,'rock');
    box(f,x,y-.135,2*k*r,.055,b,b+r/7+.005,toes);
  }
  box(f,x,y,z===0?2*r:2*r+.54,.38,z-.13,z+.02);
  if(!door&&r>.35){
    box(f,x,y-.18,.072,.085,z,z+height+r,'wood');
    box(f,x,y-.18,r*2,.085,z+height-.08,z+height,'wood');
  }
}
// Build the hall as two storeys. The bearing walls return around the openings.
box(hall,0,0,29,12.9,-1,.02);
box(hall,0,0,25,8.9,4.33,4.54,'wood');
box(hall,0,0,.45,8.9,0,4.33);
box(hall,-4.3,0,.12,8.9,4.54,9.15,'wood');
function hallWall(f,length,low,high,bays){
  let last=-length/2;
  function pier(a,b,z,t){
    if(b>a&&t>z)box(f,(a+b)/2,1,b-a,2,z,t);
  }
  for(const [x,z,r,h,door] of bays){
    pier(last,x-r,low,high);
    pier(x-r,x+r,low,z);
    pier(x-r,x+r,z+h+r,high);
    for(let i=0;i<8;i++){
      const b=z+h+i*r/8,k=r*Math.sqrt(1-((i+.5)/8)**2);
      pier(x-r,x-k,b,b+r/8);
      pier(x+k,x+r,b,b+r/8);
    }
    for(const side of [-1,1])box(f,x+side*(r+.09),0,.18,.24,z,z+h);
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/8;
      box(f,x+(r+.08)*Math.cos(a),0,(r+.08)*.42,.24,
        z+h+(r+.08)*Math.sin(a)-.11,z+h+(r+.08)*Math.sin(a)+.11,'rock');
    }
    if(door)opening(f,x,.52,z,r,h,true);
    else{
      box(f,x,0,r*2+.44,.46,z-.13,z);
      if(r>.35){
        box(f,x,.28,.065,.08,z,z+h+r,'wood');
        box(f,x,.28,r*2,.08,z+h-.09,z+h,'wood');
      }
    }
    last=x+r;
  }
  pier(last,length/2,low,high);
}
const slit=x=>[x,1.38,.135,1.85],light=x=>[x,5.48,.54,2.03];
roofs.push([...hall(0,0),29,12.9,9.15,5.1,-54]);
for(const s of [-1,1]){
  const face=local(hall(0,s*6.45),s===1?126:-54);
  hallWall(face,29,0,4.54,s===1?[-9,-1.1,3.9,10].map(slit):
    [slit(-9.9),slit(-3.8),[-1.68,0,.6,1.9,true],[1.58,0,.6,1.9,true],slit(3.7),slit(9.2)]);
  hallWall(face,29,4.54,9.15,s===1?[-9.7,.4,9.5].map(light):
    [light(-11.7),[-3.55,4.54,.65,1.98,true],light(2.9),light(9.5)]);
  if(s===1){
    box(face,-2.7,0,2.15,.74,0,9.14);
    for(let j=0;j<5;j++)box(face,0,0,29,.94-.15*j,.18*j,.18*j+.18);
  }
  for(const x of [-13.9,13.9])box(face,x,0,.98,.49,-.2,9.1);
  box(face,0,0,29.4,.4,8.91,9.13,'rock');
  const end=local(hall(14.5*s,0),s===1?36:216);
  hallWall(end,8.9,0,4.54,s===1?[-2.65,2.65].map(slit):[slit(0)]);
  hallWall(end,8.9,4.54,9.15,s===1?[-2.1,2.1].map(light):[light(-1.6)]);
  if(s===1){
    box(end,0,0,1.92,.84,-.1,9.3);
    box(end,0,.21,1.34,1.2,9.3,15.18);
    box(end,0,.21,1.54,1.4,15.18,15.45,'rock');
  }
}
// A timber flight to the upper door leaves both lower doorways clear.
box(hall,-3.55,-7.63,2,2.4,4.24,4.54,'wood');
for(const x of [-4.3,-2.8])box(hall,x,-8.55,.24,.24,-.1,5.5,'wood');
for(let i=0;i<22;i++){
  const h=(22-i)*4.54/23;
  const x=-4.71-.32*i;
  box(hall,x,-7.96,.325,1.58,h-.23,h,'wood');
  if(i%4===0)box(hall,x,-8.59,.17,.17,0,h+.87,'wood');
  box(hall,x,-8.59,.34,.13,h+.77,h+1,'wood');
}

// Northern chambers. The old curved foot survives below the new roof line.
box(north,0,0,11.6,6.9,-1,10.55);
roofs.push([...north(0,0),11.6,6.9,10.55,3.19,31]);
for(const a of [31,211]){
  const f=local(north(0,0),a);
  for(const x of [-4.92,1,4.3])for(const z of [4.17,7.68])opening(f,x,-3.45,z,.44,1.52);
}
opening(north,2.6,-3.45,0,.56,1.98,true);
const stack=point(337,399);
function octagon(x,y,r,b,t,m='stone'){
  solids.push([Array.from({length:8},(_,i)=>{
    const a=(i+.5)*Math.PI/4;
    return [x+r*Math.cos(a),y+r*Math.sin(a)];
  }),b,t,m]);
}
octagon(...point(296,371),3.19,-1,8.5);
box(north,-2.8,-3.6,2.48,2.67,-1,10.45);
for(const [r,b,t] of [[1.24,10.45,10.8],[1.08,10.8,11.16],[.9,11.16,11.45],
  [.73,11.45,15.68],[.86,15.68,15.88],[.93,16.83,17.03],[.81,17.03,17.29]])
  octagon(...stack,r,b,t);
// Open trefoil heads. A pair of lateral lobes steps into the narrow centre lobe.
for(let i=0;i<8;i++){
  const f=local(stack,i*45);
  box(f,.29,-.69,.21,.21,15.88,16.56);
  const widths=[.185,.17,.14,.086,.099,.093,.065,.033];
  for(const [j,r] of widths.entries()){
    const z=16.56+j*.034;
    for(const s of [-1,1])box(f,s*(.325+r)/2,-.69,.325-r,.23,z,z+.034);
  }
  for(let j=0;j<10;j++)for(const s of [-1,1]){
    box(f,s*(.32-j*.033),-.82,.081,.11,16.52+j*.066,16.6+j*.066);
  }
  box(f,0,-.8,.116,.16,17.13,17.34);
  box(f,.31,-.72,.17,.23,17.27,17.53);
}

const towers=[
  ['D',...point(238,557),7.9,9.45,12.1,-78],
  ['D',...point(374,704),8.2,11.55,13.1,-34],
  ['square',...point(231,423),5.9,6.85,10.85,66],
];
const sw=local(point(374,704),146);
// Lancaster refacing masks the stock tower's paired lights on the court side.
box(sw,0,-5.89,8.17,.42,-.12,12.77);
for(const x of [-3.52,3.52])box(sw,x,-6.03,.96,1.22,-.12,12.2);
for(const z of [5.24,9.56])opening(sw,0,-6.1,z,.48,1.51);
box(sw,0,-6.16,3.14,.31,.51,3.15,'rock');
box(sw,0,-6.32,2.56,.07,.51,3.15,'wood');
for(let i=0;i<16;i++){
  const r=1.28*(Math.sqrt(4-3*((i+.5)/16)**2)-1);
  box(sw,0,-6.16,2*r+.6,.31,3.15+i*.11,3.26+i*.11,'rock');
  box(sw,0,-6.32,2*r,.07,3.15+i*.11,3.26+i*.11,'wood');
}
for(let j=0;j<3;j++)box(sw,0,-6.53-j*.36,3.06,.38,-.1,.51-.17*j);
// Drawbridge cheeks project from the single gatehouse over the ditch.
for(const s of [-1,1]){
  box(gate,s*2.22,-10.06,.91,6.88,-3.2,2.33);
  box(gate,s*2.22,-10.06,1.04,6.98,2.33,2.52,'rock');
  box(gate,s*3.58,0,.45,12.95,8.45,9.53);
}
// Only the outer ends of the cheeks hang over the cut. Set their feet
// slightly back beneath the masonry, leaving the drawbridge pit clear.
for(const s of [-1,1])box(gate,s*2.22,-13.07,.88,.83,-4.5,-3.16);
paths.push([...point(318,505),...point(445,522),3.1],
  [...point(445,522),...gate(0,6.8),2.9],
  [...gate(0,6.8),...gate(0,-6.65),2.82],
  [...gate(0,-6.65),...gate(0,-13.48),3.12,0,0,'bridge',4.35],
  [...gate(0,-13.48),...gate(0,-24.3),3.26,0,0,'bridge'],
  [...gate(0,-24.3),...gate(0,-34),3.3],
  [...point(384,515),...north(2.6,-3.6),1.9],
  [...point(411,517),...hall(1.58,-6.45),1.8],
  [...point(407,518),...sw(0,-7.12),1.85]);
export default {
  period:'Around 1350',stone:'#edc6b4',terrain:'hill',radius:[41,43],
  walls,solids,roofs,towers,paths,ditches,
  halls:[[...point(454,675),7.15,4.56,4.05,194,0,'service']],
  gates:[[...gate(0,0),7.67,13.3,8.45,36,0,3.02]],
  details:[['cart',...point(308,451),24],['barrels',...point(421,626)],['flag',...point(238,557),22,12.1]],
  history:{
    mound:'Imagine the first sight of this place when timber still crowned the bank. The great ditch would already have made a stranger stop and look for a crossing. Grosmont was one of three castles held together in this part of the Welsh border country. Its neighbours were Skenfrith and White Castle. A lord who gained Grosmont might find himself responsible for all three.',
    crossing:'Look along the bridge to the narrow strip of masonry between the passage and the hall. There was very little room here. When the builders wanted space for a lifting bridge, they carried the entrance out towards the ditch. The pit survives, but the timber has gone. Even the wooden bridge you can cross on a visit today dates from the twentieth century.',
    hall:'Walk all the way round this building and the tally downstairs comes to eleven. Four slits face the ditch, four more face the court, and the end walls have three between them. Imagine carrying a sack indoors and waiting for your eyes to adjust. Upstairs, at the southern end, two windows flanked a fireplace. That was probably where the household gathered to eat.',
    ward:'Try following a delivery from the courtyard. Two doors close together lead into the lower storey. Between them, a wall runs across the building, dividing the space in two. The remains of that wall may belong to a later alteration. Upstairs the division probably fell in a different place, leaving a small private room at the north end where the lord could withdraw from company.',
    'south-west':'Follow the line from the steps up through the pointed arch to the two windows, one above the other. A spiral stair climbed on the right as you went in. Downstairs an archer could still cover the ground outside through three narrow slits. One floor up, someone sitting in a window recess could look west with a fire burning close by.',
    chambers:'Trace the outside of the wall until you reach the square projection. Beside it, the northern rooms straddle a puzzle. An old tower once stood here, and its curved outline still appears on the ground plan. How much of it stayed standing as the new rooms went up? Here we have kept part of the curve low down and carried a single roof across the rooms above.',
    chimney:'Look at the top of an opening and count the little curves. There are three, like the leaves of a clover. A mason had to repeat that pattern eight times on a piece of work most people would only see from far below. The rooms whose fires sent smoke through these openings have largely vanished. This fragile piece of carving still stands above the court.',
    plan:'Start at the gate and follow the wall clockwise. It changes direction again and again until it meets the long straight side of the hall. Hubert de Burgh had the old timber defences replaced in stone in the early thirteenth century. The hall is harder to date. He may have begun it years before the towers went up, or even adapted a building he found here.',
  },
  views:[
    ['mound','Grosmont from the south',[31,-80,52],[0,0,4],
      'Across the ditch, the long hall forms one side of the castle. The curtain bends around the other side between two projecting towers.'],
    ['crossing','The drawbridge',[...gate(1,-30),2.2],[...gate(0,-4),4.35],
      'The stone cheeks beside the last span belong to a later addition. A pit beneath the bridge allowed the inner end to tip down as the outer end rose.'],
    ['hall','Windows above the ditch',[40,25,8],[...hall(0,0),6.3],
      'Count the four narrow openings low in the long wall. Bigger windows lit the hall and a probable private chamber on the floor above.'],
    ['ward','An upstairs entrance',[...point(324,560),1.68],[...hall(-3,-6.45),5.3],
      'A wooden stair may have led straight to the upper floor. A second stair wound inside the masonry at the far end of the hall.'],
    ['south-west','Rooms in a tower',[...point(419,474),2.15],[...sw(0,-5.9),6.7],
      'The Lancasters enlarged the courtyard side of this tower. Behind the buttresses, fireplaces warmed rooms above a deep basement.'],
    ['chambers','Outside the curtain',[-32,45,26],[-9,14,6.8],
      'The new northern rooms reached out over the slope. They took the place of a third round tower on the earlier circuit.'],
    ['chimney','The stone crown',[-4,3.4,15.1],[...stack,14.58],
      'The shaft has eight faces. On the surviving chimney, masons carved a little pointed gable over each vent. The model simplifies their delicate stonework.'],
    ['plan','The D-shaped ward',[0,-.1,108],[0,0,0],
      'North is up. The hall follows the straight north-east edge. Whether builders reshaped the earlier mound to fit it remains an open question.'],
  ],
};
