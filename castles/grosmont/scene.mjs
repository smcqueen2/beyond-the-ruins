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
box(hall,0,0,29,12.9,-1,9.15);
roofs.push([...hall(0,0),29,12.9,9.15,5.1,-54]);
for(const s of [-1,1]){
  const face=local(hall(0,s*6.45),s===1?126:-54);
  for(const x of [-10.6,-5.2,5.2,10.6])opening(face,x,0,1.38,.135,1.85);
  for(const x of [-10.5,0,8.7])opening(face,x,0,5.48,.62,2.03);
  for(const x of [-13.9,13.9])box(face,x,0,.98,.49,-.2,9.1);
  box(face,0,0,29.4,.4,8.91,9.13,'rock');
  const end=local(hall(14.5*s,0),s===1?36:216);
  for(const x of s===1?[-2.65,2.65]:[-2.65])opening(end,x,0,1.38,.135,1.85);
  for(const x of [-2.63,2.63])opening(end,x,0,5.48,.52,1.91);
  box(end,0,0,1.92,.84,-.1,9.3);
  box(end,0,.21,1.34,1.2,9.3,15.18);
  box(end,0,.21,1.54,1.4,15.18,15.45,'rock');
}
for(const x of [-1.68,1.58])opening(hall,x,-6.45,0,.6,1.9,true);
opening(hall,-7.5,-6.45,4.54,.65,1.98,true);
// A timber flight to the upper door leaves both lower doorways clear.
box(hall,-7.5,-7.63,2,2.4,4.24,4.54,'wood');
for(const x of [-8.25,-6.75])box(hall,x,-8.55,.24,.24,-.1,5.5,'wood');
for(let i=0;i<22;i++){
  const h=(22-i)*4.54/23;
  box(hall,-6.34+.32*i,-7.96,.325,1.58,h-.23,h,'wood');
  if(i%4===0)box(hall,-6.34+.32*i,-8.59,.17,.17,0,h+.87,'wood');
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
// Eight slender piers, open vents and stepped points suggest the carved crown.
for(let i=0;i<8;i++){
  const f=local(stack,i*45);
  box(f,.29,-.69,.15,.18,15.88,16.83);
  for(let j=0;j<4;j++)box(f,0,-.76,.68-j*.16,.21,16.56+.18*j,16.74+.18*j);
  box(f,.31,-.72,.17,.18,17.27,17.57);
}

const towers=[
  ['D',...point(238,557),7.9,9.45,12.1,-78],
  ['D',...point(374,704),8.2,11.55,13.1,-34],
  ['square',...point(231,423),5.9,6.85,10.85,66],
];
const sw=local(point(374,704),146);
opening(sw,0,-5.78,.35,.77,2.14,true);
for(const x of [-3.3,3.3])box(sw,x,-5.77,.88,1.1,-.12,11.7);
box(sw,0,-6.21,2.55,.94,-.1,.35);
box(sw,0,-6.96,2.55,.6,-.1,.17);
// Drawbridge cheeks project from the single gatehouse over the ditch.
for(const s of [-1,1]){
  box(gate,s*2.22,-10.06,.91,6.88,-3.2,2.33);
  box(gate,s*2.22,-10.06,1.04,6.98,2.33,2.52,'rock');
  box(gate,s*3.58,0,.45,12.95,8.45,9.53);
}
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
  views:[
    ['mound','Grosmont from the south',[31,-80,52],[0,0,4],
      'Across the ditch, the long hall forms one side of the castle. The curtain bends around the other side between two projecting towers.'],
    ['crossing','The drawbridge',[...gate(1,-30),2.2],[...gate(0,-4),4.35],
      'The stone cheeks beside the last span belong to a later addition. A pit beneath the bridge allowed the inner end to tip down as the outer end rose.'],
    ['hall','Windows above the ditch',[40,25,8],[...hall(0,0),6.3],
      'Count the four narrow openings low in the long wall. Bigger windows lit the hall and a probable private chamber on the floor above.'],
    ['ward','An upstairs entrance',[...point(324,560),1.68],[...hall(-3,-6.45),5.3],
      'A wooden stair may have led straight to the upper floor. A second stair wound inside the masonry at the far end of the hall.'],
    ['south-west','Rooms in a tower',[...point(452,503),1.75],[...point(374,704),6.5],
      'The Lancasters enlarged the courtyard side of this tower. Behind the buttresses, fireplaces warmed rooms above a deep basement.'],
    ['chambers','Outside the curtain',[-32,45,26],[-9,14,6.8],
      'The new northern rooms reached out over the slope. They took the place of a third round tower on the earlier circuit.'],
    ['chimney','The stone crown',[-4,3.4,15.1],[...stack,14.58],
      'The shaft has eight faces. On the surviving chimney, masons carved a little pointed gable over each vent. The model simplifies their delicate stonework.'],
    ['plan','The D-shaped ward',[0,-.1,108],[0,0,0],
      'North is up. The hall follows the straight north-east edge. Whether builders reshaped the earlier mound to fit it remains an open question.'],
  ],
};
