// Metres east and north of an approximate local origin at SS 80070 82480.
// Working offsets from Wessex 77509 figs 1–2, not surveyed coordinates.
const solids=[],ditches=[],halls=[];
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
  [[33,88],[27,88],.8],[[11,90],[7,90],1.25],[[7,90],[7,95],.94]])strip(a,b,.95,-.3,h);
function bank(points,fence){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(let j=0;j<5;j++)strip(a,b,6.3-j*1.1,j*.36-.1,(j+1)*.36,'rock');
    if(!fence)continue;
    strip(a,b,.24,1.8,3.58,'wood');
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.84);
    for(let k=0;k<n;k++){
      const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;
      box(x,y,.32,.32,1.76,3.85+.1*(k%3),'wood');
    }
  }
}
function ditch(points,w,d){
  for(let i=1;i<points.length;i++)ditches.push([...points[i-1],...points[i],w,d]);
}
bank([[14.2,76],[6,76],[-2,81],[-7,93],[-6,106],[4,116],[18,121],[32,118],
  [41,108],[43,95],[38,83],[29,77],[19.8,76]],true);
ditch([[-13,107],[-14,92],[-8,76],[4,69],[30,69],[43,78],[50,94],[47,111]],8,2.1);
// Separate stretches of the borough bank. Preserve gaps under the dunes.
// The long straight run on the south-west measures 76 m.
bank([[-110,24],[-91,1]],false);
bank([[-78,-21],[-30.5,-80.33]],false);
bank([[30,-109],[85,-67],[114,-46],[121,-32],[122,-11],[115,10],[98,38],[76,60]],false);
ditch([[-119,23],[-93,-9]],10,2.3);
ditch([[-84,-26],[-36.5,-85.33]],10,2.3);
ditch([[25,-116],[82,-75],[120,-51],[129,-34],[130,-11],[123,13],[105,42],[81,66]],10,2.3);
// Sample plots face each other across each metalled strip. Only approximate
// lengths indicated by the geophysics are surfaced.
function frontage(x,y,angle,bays){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  for(const [p,d,w,depth,h,kind] of bays)
    halls.push([x+c*p-s*d,y+s*p+c*d,w,depth,h,angle+(d<0?180:0),0,kind]);
}
frontage(-62,1,41,[
  [-13,8,8,5.5,3.1,'timber'],[-2,8.4,10,6.1,3.4,'timber'],[10,8.7,9,6,3.7,'house'],
  [19,8,6.3,5,2.8,'timber'],[-10,-8.9,9.7,6,3.6,'timber'],[3,-9,11,6,3.2,'house'],
  [15,-8,8,5,3,'timber'],[1,-21,8,5,2.9,'service']
]);
frontage(40,17,-47,[
  [-10,8,11,6.3,4.35,'house'],[4,8.1,10.4,6.4,3.95,'house'],[15,7,7,5,3,'timber'],
  [-7,-8,10,5.6,3.2,'timber'],[7,-8,11,6,3.7,'house']
]);
halls.push([4,100,14,6.5,5.7,90,0,'hall'],[35.5,103,11,5.4,3.6,-90,0,'service']);
export default {
  period:'Late 13th century',terrain:'dunes',stone:'#e7e0d1',radius:[157,154],
  water:[0,128,210,-2.2,13],
  walls:[],towers:[],gates:[[17,76,5.8,4.25,7.3,0,0,2.8]],solids,halls,ditches,
  paths:[[10,84,25,84,2.6],[17,84,17,75,2.45],[17,75,17,62.5,3,0,0,'bridge'],
    [17,62.5,14,54,3.3],[17,84,17,99.7,1.86],
    [-81,-15.5,-42,18.4,7],[29,28.8,52,4.1,6]],
  details:[['flag',25,110,15,13.55],['barrels',30.5,99,18],['well',10,106],
    ['cart',10.2,97,77],['market',-38,15,41],['barrels',-42,10],['cart',49,-.8,-47]],
  views:[
    ['town','The borough by the river',[-227,-254,221],[2,8,1],
      'Look for the keep beside the Afon Cynffig. The detached banks in front belong to a much larger enclosure around the town.'],
    ['streets','Two roads to the castle',[-50,-93,128],[1,45,0],
      'Survey suggests roads about seven and six metres wide. We stop the surfaces short of the keep because their meeting point remains elusive.'],
    ['west','Along the western street',[-77,-12,1.68],[-49,12.4,2.1],
      'In Trench 2 a low wall stood beside a metalled road. These timber fronts suggest how closely houses might have lined it.'],
    ['east','The other approach',[51,5,1.69],[31,26,2.7],
      'Archaeologists found substantial masonry near this cobbled route. The stone houses test one possible reading of those walls.'],
    ['mound','The castle enclosure',[-42,34,53],[16,95,4],
      'Early excavators cut through a ditch and gravel bank. The curve of this enclosure and the timber defences on its crest are conjectural.'],
    ['gate','Over the ditch',[15,57,2.5],[17,77,3.8],
      'Repairs to gates and a palisade appear in the records for 1185. The bridge and arched gateway imagine a later crossing.'],
    ['keep','At the foot of the keep',[12,81,2.4],[20,99,6.8],
      'The keep measures about fourteen by fifteen metres. Low walls survive to its south. Their purpose and the height of the tower are uncertain.'],
    ['door','The south-west doorway',[17,100.65,1.65],[17,94,1.45],
      'Look back through two metres of masonry. The opening lies at the south-west corner. Its arch and the alignment with the gate are proposals.'],
    ['bank','Across the town ditch',[-104,-73,19],[-59,-46,1],
      'The straight stretch of bank runs for about 76 metres. Sand hides much of the perimeter today. The breaks here mark gaps in our knowledge.'],
    ['plan','The defended town',[0,-.2,349],[0,0,0],
      'North is up. Compare the small castle enclosure against the estimated 3.34 hectares of the borough. The scattered houses show sample plots only.']
  ]
};
