// Metres east and north of an approximate local origin at SS 80070 82480.
// Working offsets from Wessex 77509 figs 1–2, not surveyed coordinates.
const solids=[],ditches=[],halls=[],walls=[],roofs=[];
function strip(a,b,w,z,h,mat='stone'){
  const [x,y]=a,[u,v]=b,k=w/(2*Math.hypot(u-x,v-y)),dx=(y-v)*k,dy=(u-x)*k;
  solids.push([[[x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy]],z,h,mat]);
}
function box(x,y,w,d,z,h,mat){
  strip([x-w/2,y],[x+w/2,y],d,z,h,mat);
}
// Separate stone faces around a 10 x 11 m void. Angle zero faces south.
// Doorway at the west end of the south side. No later north gun loop.
for(let side=0;side<4;side++){
  const r=side%2?7:7.5,l=side%2?7.5:7;
  const pt=(u,v)=>[[21+u,105-v],[21+v,105+u],[21-u,105+v],[21-v,105-u]][side];
  function face(a,b,d,w,z,h,mat){strip(pt(a,d),pt(b,d),w,z,h,mat)}
  const half=l-(side%2?2:0);
  if(side===0){
    face(-7,-5,r-1,2,-.3,2.4);
    face(-3,7,r-1,2,-.3,2.4);
    for(let i=0;i<8;i++){
      const z=2.4+i*.125,run=Math.sqrt(1-((i+.5)/8)**2);
      face(-7,-4-run,r-1,2,z,z+.125);
      face(-4+run,7,r-1,2,z,z+.125);
    }
    for(const sign of [-1,1]) for(let i=0;i<8;i++){
      const x=-4+sign*1.18;
      face(x-.18,x+.18,r,.23,i*.3,i*.3+.289,'rock');
    }
  } else face(-half,half,r-1,2,-.3,3.4);
  face(-half,half,r-1,2,3.4,5.25);
  // Recessed paired openings with oak mullions and deep stone sills.
  for(const z of [5.25,9.4]){
    let last=-half;
    for(const x of [-2.7,2.7]){
      face(last,x-.55,r-1,2,z,z+1.6);
      face(x-.067,x+.067,r-.32,.18,z,z+1.6,'wood');
      face(x-.55,x+.55,r-.32,.18,z+1.18,z+1.3,'wood');
      face(x-.79,x+.79,r,.32,z-.17,z,'rock');
      face(x-.76,x+.76,r,.2,z+1.6,z+1.79,'rock');
      last=x+.55;
    }
    face(last,half,r-1,2,z,z+1.6);
    face(-half,half,r-1,2,z+1.6,z+4.15);
  }
  // Shallow corner and mid-face pilasters. Carrying them up to the
  // restored wall head on all four elevations is a visual hypothesis.
  for(const x of [.53-l,0,l-.53]){
    face(x-.51,x+.51,r+.065,.21,-.18,13.26,'rock');
    face(x-.62,x+.62,r+.09,.34,-.18,.58);
    for(const z of [.58,4.14,8.32,13.15])
      face(x-.58,x+.58,r+.08,.31,z,z+.15,'rock');
  }
  face(-l,l,r-.22,.69,13.29,13.55,'rock');
  face(-l,l,r-.32,.64,13.55,14.22);
  for(let j=0;j<7;j++){
    const x=(j-3)*2;
    face(x-.55,x+.55,r-.32,.64,14.22,15.19);
    face(x-.59,x+.59,r-.32,.78,15.19,15.33,'rock');
  }
}
for(const z of [4.18,8.36,13.45]){
  for(let y=100;y<=110;y++)box(21,y,10.2,.24,z-.39,z-.1,'wood');
  box(21,105,10.03,11.03,z-.1,z,'wood');
}
box(21,105,10.02,11.02,-.18,.025,'rock');
// Keep court. The southern fragments have deliberately open ends.
for(const [a,b,h] of [[[25,94],[33,94],1.6],[[33,94],[33,88],1.3],
  [[33,88],[27,88],.8],[[11,90],[7,90],1.25],[[7,90],[7,91.4],.94]])strip(a,b,.95,-.3,h);
function bank(points){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(let j=0;j<6;j++)strip(a,b,6.3-j*.93,j*.3-.1,(j+1)*.3,'gravel');
    // Timber on the borough bank is a possible reading of gully 109.
    strip(a,b,.24,1.79,3.22,'wood');
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.55);
    for(let k=0;k<n;k++){
      const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;
      box(x,y,.34,.34,1.76,3.37+.07*(k%3),'wood');
    }
  }
}
function ditch(points,w,d){
  for(let i=1;i<points.length;i++)ditches.push([...points[i-1],...points[i],w,d]);
}
// Around 1300. Roughly 37 m across, gate opening towards the borough.
// Traverse anticlockwise to put the curtain parapets on the outside.
const court=[[12.85,77.93],[20,77],[30,81],[36,90],[37,100],[33,109],
  [27,114],[17,116],[6,111],[-1,103],[-2,94],[1,85],[7.15,80.47]];
for(let i=1;i<court.length;i++)walls.push([...court[i-1],...court[i],4.5,1.25]);
ditch([[-10,104],[-11,92],[-6,80],[6,70],[21,68],[36,74],[45,87],[46,103],[39,115]],11,2.1);
// Separate stretches of the borough bank. Preserve gaps under the dunes.
// The long straight run on the south-west measures 76 m.
bank([[-110,24],[-91,1]]);
bank([[-78,-21],[-30.5,-80.33]]);
bank([[30,-109],[85,-67],[114,-46],[121,-32],[122,-11],[115,10],[98,38],[76,60]]);
ditch([[-119,23],[-93,-9]],10,2.3);
ditch([[-84,-26],[-36.5,-85.33]],10,2.3);
ditch([[25,-116],[82,-75],[120,-51],[129,-34],[130,-11],[123,13],[105,42],[81,66]],10,2.3);
// Narrow street fronts and long back plots (Evaluation 7.4). A lighter
// gravel apron marks each threshold. The yard fences are illustrative.
const details=[['flag',25,110,15,13.55],['barrels',28.5,95.7,0],
  ['well',11,106],['cart',11,96,77]];
function street(x,y,angle,bays){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const pt=(u,v)=>[x+c*u-s*v,y+s*u+c*v];
  for(const [p,d,w,depth,h,kind,back] of bays){
    const side=Math.sign(d),mid=pt(p,d),rot=angle+(side<0?180:0);
    halls.push([...mid,w,depth,h,rot,0,kind]);
    strip(pt(p,side*2.9),pt(p,d-side*depth*.44),2.4,-.12,.016,'gravel');
    if(!back)continue;
    const far=side*back,u=p-w*.5,start=d+side*depth*.5;
    strip(pt(u,start),pt(u,far),.15,-.1,1.14,'wood');
    strip(pt(u,far),pt(u+w,far),.15,-.1,1.07,'wood');
    strip(pt(u+w,far),pt(u+w,start),.15,-.1,1.11,'wood');
    if(back>22){
      const loc=pt(p-1,far-side*3);
      strip(pt(p-3,far-side*3),pt(p+1,far-side*3),3.15,-.12,.46);
      strip(pt(p-3,far-side*3),pt(p+1,far-side*3),3.03,.46,2.16,'lime');
      roofs.push([...loc,4.1,3.16,2.16,1.33,rot]);
    }
  }
  return pt;
}
const west=street(-62,1,41,[
  [-13,8,8,5.5,3.1,'timber',18],[-2,8.4,10,6.1,3.4,'timber',23],[10,8.7,9,6,3.7,'house',25],
  [19,8,6.3,5,2.8,'timber',21],[30,9,10,6,3.7,'timber',24],[43,8,9,5.5,3,'timber',22],
  [54,8,10,6,4.1,'house',27],[65,8,8,5,3.3,'timber',17],
  [-10,-8.9,9.7,6,3.6,'timber',20],[3,-9,11,6,3.2,'house',26],
  [15,-8,8,5,3,'timber',23],[26,-8,9,6,3.2,'timber',19],
  [41,-9,12,6,3.6,'timber',24],[53,-8,8,5,3,'house',17]
]);
const east=street(40,17,-47,[
  [-29,8,9,5.5,3.6,'timber',22],[-19,8,7,5,3,'house',24],
  [-8,8,10,6.3,4.35,'house',26],[4,8.1,10.4,6.4,3.95,'house',24],
  [15,7,7,5,3,'timber',21],[25,8,9,5.7,3.3,'timber',25],[37,8,10,6,3.1,'house',20],
  [-21,-8,10,6,3.4,'house',18],[-7,-8,10,5.6,3.2,'timber',24],[7,-8,11,6,3.7,'house',25],
  [21,-8,10,6,3,'timber',24],[32,-8,8,5,3.6,'house',20]
]);
details.push(['market',...west(33,-4.95),41],['barrels',...west(20,-4.25),41],
  ['cart',...east(14,-4.6),43],['market',...east(-14.8,-3.45),133]);
halls.push([5.3,98,12,5.8,5.7,90,0,'hall'],[31.8,100,8.4,4.65,3.6,-90,0,'service']);
export default {
  period:'Late 13th century',terrain:'dunes',stone:'#e7e0d1',radius:[157,154],
  water:[0,117,210,-2.2,13],
  walls,towers:[],gates:[[10,79.2,6.3,4.3,7.5,-24,0,3.2]],solids,halls,ditches,roofs,details,
  paths:[[10,84,25,84,2.6],[12.15,84,9.16,77.32,2.95],[9.16,77.32,2.45,62.25,3.05,0,0,'bridge'],
    [2.45,62.25,-1,54.5,3.3],[12.15,84,17,95,2.1],[17,95,17,99.7,1.86],
    [...west(-25,0),...west(27,0),7],[...east(-16,0),...east(18,0),6],
    [...west(27,0),...west(74,0),4.4],[...east(18,0),...east(45,0),4.1],
    [...east(-16,0),...east(-43,0),4.1]],
  history:{
    town:'Imagine arriving here towards the end of the thirteenth century. The lord of Glamorgan had founded a castle by this river nearly two centuries earlier. The water curled around the low rise on which it stood, protecting two sides. Follow our straight stretch of blue towards the town. Even that familiar landmark has moved. A bend shown on a nineteenth century map was cut off when a railway came through.',
    streets:'Pick out a pair of roofs facing one another across the wider street. Under the town ordinances, keeping that stretch of road in good order seems to have fallen to the people whose properties faced it. One neighbour might lay a different surface from the next. That would help explain the changes archaeologists saw under the sand. The two roads might also have been paved at different times.',
    west:'Look past the first doorway and imagine taking a few steps sideways off the road. In the second trench, excavators found a strip of rough masonry between two hard surfaces. One appears to have carried street traffic. The other may have been a floor inside a building. Follow the roof ridges and you can see how little of a long household plot a passer-by would have glimpsed.',
    east:'A dark mark on the survey near this street looked like a pit. When the sand came off, a stone wall emerged instead. Someone had deliberately packed an opening with rubble. On one side the excavators thought they saw the marks of hooves. On the other, traces of rotted plants hinted at rushes spread on a floor. Imagine that threshold before someone decided to close it.',
    mound:'Trace the stone circuit from the gate until it disappears behind the keep. Imagine the work of making room for it. The builders pulled down the earlier bank and spread the material to even up the ground inside. That changed the level at which people crossed the yard. The hall here recalls a building known from the earlier court. Where its occupants gathered after the rebuilding is harder to tell.',
    gate:'The gates here needed attention long before this stone entrance took shape. After an uprising in the eleven eighties, the town and its mill lay burnt and the castle needed repairs. In eleven eighty-five the work included gates and a timber palisade. Picture the contrast for a traveller a century later, crossing the ditch into a passage enclosed in masonry.',
    keep:'Follow the slender strips of dressed stone up the corners of the keep. Another rises down the middle of each face. Their shadows would have broken up the great stretches of masonry that people saw above the roofs. In twelve thirty-two an attack badly damaged the town, yet the keep and the church held out. The tower you see here includes another generation of building work.',
    door:'Take a step in your imagination from the dim interior into the light. The ground under your feet is one of the hardest things to put back. Builders raised the yard and rebuilt the south-west side of the keep. Even today, the surviving south wall measures higher from the inside than it does from outside. We have let you look straight through at an assumed threshold level.',
    bank:'A silver penny of Henry the Third turned up in soil used to raise this bank. The face of the bank had changed several times, its crest edging closer to the ditch. The coin was already badly worn when it went into the earth. It gives us an idea of how late people were still tending these defences, though it cannot tell us the year they did the work.',
    plan:'Let your eye travel out beyond the bank. Saint James’s church stood outside the defences, part of a settlement that grew alongside the streets within. Now imagine the roofs disappearing one by one. Soil formed on some deposits of blown sand before fresh sand buried it again. People had time to carry off useful building stone. By the early sixteenth century the castle itself stood in ruins.'
  },
  views:[
    ['town','The borough by the river',[-163,-186,167],[2,23,1],
      'Look for the keep beside the Afon Cynffig. The detached banks in front belong to a much larger enclosure around the town.'],
    ['streets','Two roads to the castle',[-28,-75,112],[0,48,0],
      'The broad strips follow the surveyed roads. Narrower tracks suggest how travellers might have approached the gate. Their meeting point is unknown.'],
    ['west','Along the western street',[-77,-12,1.68],[-49,12.4,2.1],
      'In Trench 2 a low wall stood beside a metalled road. These timber fronts suggest how closely houses might have lined it.'],
    ['east','The other approach',[51,5,1.69],[31,26,2.7],
      'Archaeologists found substantial masonry near this cobbled route. The stone houses test one possible reading of those walls.'],
    ['mound','The castle enclosure',[-42,34,53],[16,95,4],
      'Around 1300 a stone curtain replaced the timber defences. Its outline here takes the earlier court, about 37 metres across, as a guide.'],
    ['gate','Over the ditch',[.5,57.8,2.5],[10,79.2,3.8],
      'The rebuilt gateway faced the borough. We have given it a fixed timber bridge and an arched passage. The details of the crossing are uncertain.'],
    ['keep','At the foot of the keep',[12,81,2.4],[20,99,6.8],
      'The keep measures about fourteen by fifteen metres. Low walls survive to its south. Their purpose and the height of the tower are uncertain.'],
    ['door','The south-west doorway',[17.66,100.65,1.65],[15.1,93,1.45],
      'Look back through two metres of masonry. The opening lies at the south-west corner. Its arch and the alignment with the gate are proposals.'],
    ['bank','Across the town ditch',[-104,-73,19],[-59,-46,1],
      'The straight stretch of bank runs for about 76 metres. Sand hides much of the perimeter today. The breaks here mark gaps in our knowledge.'],
    ['plan','The defended town',[0,-.2,349],[0,0,0],
      'North is up. Compare the small castle enclosure against the estimated 3.34 hectares of the borough. The houses and yards show sample plots only.']
  ]
};
