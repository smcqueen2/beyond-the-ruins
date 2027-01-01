// Ewloe · about 1270. Bearings and levels are estimates. See the evidence notes.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {parseGuide,siteRecord} from '../community/content.mjs'

const dir=new URL('../../sites/ewloe/',import.meta.url)
const path=name=>new URL(name,dir)
const parts=[], rad=Math.PI/180
const base=23, low=-5.2, ward=0, chamber=3.39
const west=[-46.2,-1.9], sill=-2.69, wFloor=.45
const cos=a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const round=n=>Math.round(n*1000)/1000
const add=([x,y,z])=>[x,y,base+z].map(round)
const at=([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const polar=(p,a,r)=>at(p,r,0,a)
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t*t*(3-2*t)
const clamp=t=>Math.max(0,Math.min(1,t))
let seed=1270
const random=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296
const stone={material:'stone',colour:'#b29977',pastColour:'#c3ab86'}
const pale={material:'stone',colour:'#c6b18e',pastColour:'#cdb790'}
const rock={material:'rock',colour:'#8f7864'}
const moss={material:'stone',colour:'#938467',phase:'present'}
const newWork={material:'stone',colour:'#c1a581',phase:'past'}
const dress={material:'stone',colour:'#d0b995',phase:'past'}
const earth={material:'earth',colour:'#967e63'}
const oak={material:'timber',colour:'#b08961',phase:'past'}
const beam={material:'timber',colour:'#8c6848',phase:'past'}
const metal={material:'metal',colour:'#544f47',phase:'past'}
const rail={material:'metal',colour:'#575550',phase:'present'}
const tread={material:'timber',colour:'#8c7763',phase:'present'}
const roof={material:'slate',colour:'#706f73',phase:'past'}
const clay={material:'earth',colour:'#a76543',phase:'past'}
const ash={material:'stone',colour:'#625751',phase:'past'}

function make(type,p,z,w,d,h,rotation=0,style=stone) {
  assert(Math.min(w,d,h)>.0009,'Invalid part at '+p+' dimensions '+[w,d,h])
  parts.push({type,at:add([...p,z]),size:[w,d,h].map(round),rotate:round(rotation),...style})
}
const box=(...args)=>make('box',...args)
const circle=(p,z,r,h,style)=>make('column',p,z,r*2,r*2,h,0,style)
function line(a,b) {
  const [u,v]=[b[0]-a[0],b[1]-a[1]]
  const rotation=Math.atan2(v,u)/rad, length=Math.hypot(u,v)
  return {length,rotation,point:(s,t=0)=>at(a,s,t,rotation)}
}
function bar(a,b,z,d,h,style=stone,extra=0) {
  const {point,length,rotation}=line(a,b)
  box(point(length/2),z,length+extra,d,h,rotation,style)
}
function slope(a,b,za,zb,d,h,style,extra=0) {
  const {point,length,rotation}=line(a,b)
  const pitch=Math.atan2(zb-za,length)/rad
  box(point(length/2),(za+zb)/2,Math.hypot(length,zb-za)+extra,d,h,rotation,{...style,pitch:round(pitch)})
}
function fall(p,z,w,d,h,rot) {
  box(p,z,w,d,h,rot,moss)
}

// A wooded tongue of ground, not a hilltop. The high bank above the south
// cut is close enough in height to look towards the parapet across the ditch.
const high=[[-17,-5.3],[-14.1,2.4],[-5.8,12.25],[-1.22,15.5],[4.25,16.4],
  [10.35,10.65],[14.38,2.71],[16.1,-5.08],[14.75,-10.77],[12.32,-11.72],
  [1.31,-12.02],[-12.76,-9.54]]
const lower=[[-46.3,-7],[-46.6,4],[-35.48,15.86],[-26.67,21.64],[-18,24.8],
  [-13.86,24.86],[-4,20.94],[-.62,19.52],[-1.22,15.5],[-5.8,12.25],
  [-14.1,2.4],[-17,-5.3]]
function distance(x,y,poly) {
  let inside=false, m=1e9
  for(let i=0;i<poly.length;i++) {
    const [ax,ay]=poly[i],[bx,by]=poly[(i+1)%poly.length]
    const dx=bx-ax,dy=by-ay
    if ((ay>y)!==(by>y) && x<ax+dx*(y-ay)/dy) inside=!inside
    const k=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))
    m=Math.min(m,Math.hypot(x-ax-k*dx,y-ay-k*dy))
  }
  return inside ? 0 : m
}
function height(x,y) {
  const du=distance(x,y,high), dl=distance(x,y,lower)
  const dw=Math.hypot(x-west[0],y-west[1])
  const fold=Math.sin(.21*x+.137*y)+Math.cos(.29*x-.237*y)+.35*Math.sin(.53*x+.48*y)
  const long=Math.sin(x/12+y/29)+.46*Math.cos(x/10-y/7)
  const south=-y-27+2*long-3*clamp((-x-21)/19)
  const bank=-10.9+16.6*smooth(clamp((south+9)/14))+.15*fold+.69*long
    -1.17*smooth(clamp((south-6)/11))
  const approach=-1.72-Math.max(0,Math.abs(x-17.84)-2)*1.12-Math.max(0,y-24.2)*.68
    -Math.max(0,21.1-y)*1.58
  // Two narrow wooded gullies meet. Beyond them the far slope rolls gently
  // towards the plateau, with no alpine ridges or open sheet of water.
  const tributary=Math.abs(x-44-1.86*Math.sin(y*.166)-.73*long)+Math.max(0,y-48)
  const stream=Math.min(Math.abs(y-48-2.14*Math.sin(x*.138)-long),tributary)
  const upland=.42*Math.sin(y/18)+.85*Math.cos((x-y)/31)
  const rise=smooth(clamp((Math.max(y,x,-x)-47)/34))
  const land=-10.78+.34*fold+.85*long+rise*(10.1+upland)
  const valley=Math.min(land,-21.95+.38*Math.max(0,stream-.29)+.92*Math.max(0,stream-2.83))
  const ground=Math.max(-21.95,valley,approach,
    bank-1.1*Math.max(0,x-26)-1.4*Math.max(0,y+20))
  const shaft=Math.max(Math.abs(x+31.8),Math.abs(y+3.66))
  if(shaft<1.06)return base+low-3.08
  return base+Math.max(ground,
    -Math.max(0,du-.02)*(4.98+.06*fold),
    -5.28-Math.max(0,du-1.95)*1.24,
    low-Math.max(0,dl-.72)*(.94+.19*fold),
    sill-Math.max(0,dw-6.3)*1.16)
}
const terrain={size:257,step:1,crs:'EPSG:27700',east:328831,north:367516,datum:0,
  source:'Beyond the Ruins · illustrative terrain around the nominal point SJ 28831 67516 (Coflein 94447). No terrain survey.',
  licence:'CC BY-SA 4.0',heights:[]}
for(let row=0;row<257;row++) for(let col=0;col<257;col++) {
  const x=col-128,y=128-row
  terrain.heights.push(round(height(x,y)*clamp((128-Math.max(Math.abs(x),Math.abs(y)))/14)))
}
const groves=[
  [-60,-20,11,12],[-58,-9,6,14],[-62,1,9,16],[-56,15,9,13],[-48,22,9,12],
  [-42,29,8,15],[-34,34,7,13],[-26,35,8,14],[-13,35,7,13],[-3,33,8,11],
  [8,33,7,13],[18,37,8,15],[29,33,8,14],[32,24,7,13],[30,14,6,9],
  [27,1,7,13],[28,-9,8,10],[31,-19,6,14],[25,-29,8,12],[15,-39,9,14],
  [10,-43,4,6],[-9,75,14,11],[-32,75,12,14],[-48,-32,6,10],[-51,-36,10,16],
  [-63,-41,13,14],[-71,-13,14,14],[-75,18,13,15],[-58,39,14,17],[-49,49,12,17],
  [-35,53,9,15],[-17,60,13,16],[0,53,14,17],[36,51,15,18],[48,28,13,12],
  [55,6,12,16],[45,-15,13,14],[46,-39,13,11],[29,-49,14,14],
  [-69,3,9,14],[-50,-25,6,7],[-61,65,15,13],[12,69,14,15],[26,-21,4,8],
  [1,24,4,8],[-33,24,4,6],[-46,13,5,8],[-61,-19,6,9]
]
// The ditches are dry. Water is confined to the lowest parts of the ravines.
make('floor',[0,0],-21.59,210,210,.14,0,{material:'water',colour:'#446758'})

// Short independent lengths of battered revetment support the upper enclosure.
// The two circuits touch at their junctions instead of sharing a through-gate.
const gateLine=line(high[4],high[5]), gateCentre=4.08
const outerLine=line(lower[5],lower[7]), outerCentre=11.23
function curtain(a,b,z,thick,foot,head,holes=[],glacis=false) {
  const {point,length,rotation}=line(a,b)
  if(z===ward) {
    // Bury the rear backing below the ravine floor. Give the battered
    // facing its own stone toe where it crosses the steep eastern edge.
    box(point(length/2,-.04),-12,length+.31,thick,12+foot,rotation,rock)
    if(glacis)box(point(length/2,thick/2+.47),-11.41,length+.31,1.68,5.63,rotation,rock)
    else if(a[1]<=-5&&b[1]<=-5)
      slope(point(length/2,1.48),point(length/2,.63),foot+.18,-.07,length+.23,.218,stone)
  }
  const footDepth=z-foot
  box(point(length/2),foot,length+.63,thick,footDepth,rotation,stone)
  if(glacis) {
    // Angle the facing down to the toe of the scarp.
    const inner=point(length/2,thick/2-.12), outer=point(length/2,thick/2+1.33)
    slope(outer,inner,foot+.02,z-.16,length+.39,.27,pale)
  }
  function span(lo,hi) {
    const l=hi-lo
    const n=Math.ceil(l/2.24)
    for(let i=0;i<n;i++) {
      const u=lo+l*(i+.5)/n
      const w=l/n, h=head*(.7+.58*random())
      const m=point(u)
      box(m,z,w+.03,thick,h,rotation)
      box(m,z+h,w+.03,thick,3.41-h,rotation,newWork)
      if(random()<.76)fall(point(u,.012),z+h,w*(.67+.28*random()),thick*.89,.09+.19*random(),rotation)
    }
    const m=point((lo+hi)/2,thick/2-.28)
    box(m,z+3.41,l+.05,.58,.62,rotation,newWork)
    const count=Math.max(1,Math.round(l/2.45))
    for(let j=0;j<count;j++)
      box(point(lo+l*(j+.5)/count,thick/2-.28),z+4.03,l/count*.49,.57,.72,rotation,dress)
  }
  let start=0
  for(const [pos,w,h,s=0] of holes) {
    assert(pos-w/2>start && pos+w/2<length)
    span(start,pos-w/2)
    if(s)box(point(pos),z,w,thick,s,rotation)
    box(point(pos),z+s+h,w+.27,thick+.09,.25,rotation,beam)
    box(point(pos),z+s+h+.25,w,thick,3.78-s-h,rotation,newWork)
    start=pos+w/2
  }
  span(start,length)
}
for(let i=0;i<high.length;i++) {
  const openings=i===4?[[gateCentre,2.18,2.63]]:i===2?[[2.2,1.7,2.45]]:[]
  if(i===2) box(line(high[2],high[3]).point(2.2),0,1.7,1.48,2.45,line(high[2],high[3]).rotation,newWork)
  curtain(high[i],high[(i+1)%high.length],ward,1.48,-6.34,
    i===11?2.52:i===0?1.63:i===3?.72:i===5?.33:.79,openings,i>=4&&i<=8)
}
for(let i=1;i<5;i++)
  curtain(lower[i],lower[i+1],low,1.76,low-2.8,1.41,i===1?[[4.25,1.08,1.98],[10.8,.711,1.45,.61]]:[])
curtain(lower[5],lower[7],low,1.76,low-2.8,1.32,[[outerCentre,2.3,2.4]])
curtain(lower[7],lower[8],low,1.76,low-3.1,1)
curtain(high[0],lower[0],low,1.86,low-2.2,1.71)
console.log('Enclosures',parts.length)

// The timber span climbs from a masonry abutment to the north-east gap.
// The ditch and exposed revetment remain visible either side of the bridge.
const bridge=(u,v=0)=>gateLine.point(gateCentre+u,v)
const zBridge=t=>-.02-.125*(t-.93)
box(bridge(0,13.64),-10.61,3.35,2.08,10.61+zBridge(13.64),gateLine.rotation)
for(const u of [-.85,.85]) {
  slope(bridge(u,.63),bridge(u,13.24),zBridge(.63)-.41,zBridge(13.24)-.41,.26,.27,beam)
  for(const v of [1.36,4.33,7.3,10.27,13.24])
    box(bridge(u,v),zBridge(v)-.37,.14,.14,1.33,gateLine.rotation,beam)
  for(const v of [4.33,10.27]) {
    box(bridge(u,v),-10.45,.32,.32,10.23+zBridge(v),gateLine.rotation,beam)
    for(const side of [-1,1])
      slope(bridge(u,v),bridge(u,v+side*1.66),zBridge(v)-2.33,zBridge(v+side*1.66)-.47,.21,.22,oak)
  }
  slope(bridge(u,1.12),bridge(u,13.34),zBridge(1.12)+.91,zBridge(13.34)+.91,.15,.11,oak)
}
slope(bridge(0,.32),bridge(0,13.28),zBridge(.32)-.11,zBridge(13.28)-.11,2,.13,oak)
for(let j=0;j<16;j++) {
  const v=.96+j*.795
  box(bridge(0,v),zBridge(v)+.01,1.98,.061,.052,gateLine.rotation,beam)
}
for(const [side,sw] of [[-1,.06],[1,.49]]) {
  box(bridge(side*1.1,-.98),.03,.16,1.37,2.47,gateLine.rotation+side*sw,oak)
  for(const z of [.33,2.1])box(bridge(side*1.01,-.97),z,.045,1.19,.079,gateLine.rotation,metal)
}
// One separate entrance and two modern flights to the upper court. No
// conjectural permanent stair between wards during the thirteenth century.
const outer=(u,v)=>outerLine.point(outerCentre+u,v)
function flight(a,b,za,zb,width,count,wood,railStyle) {
  const {point,length,rotation}=line(a,b)
  const w=length/count,h=(zb-za)/count
  for(let j=0;j<count;j++)
    box(point(w*(j+.5)),za+(j+1)*h-.125,w+.026,width,.125,rotation,wood)
  for(const side of [-1,1]) {
    const p=t=>point(t*length,side*(width/2-.072))
    slope(p(0),p(1),za-.26,zb-.26,.18,.239,wood)
    slope(p(0),p(1),za+1,zb+1,.092,.09,railStyle)
    for(const t of [0,.5,1])box(p(t),mix(za,zb,t)-.185,.105,.104,1.26,rotation,railStyle)
  }
}
flight(outer(0,7),outer(0,.72),low-3.41,low,1.66,18,tread,rail)
const deck=line(high[2],high[3]).point(2.2,1.01)
const landing=[-9.04,14.42]
flight([-12.18,16.06],landing,low,-3.13,1.47,11,tread,rail)
box(landing,low,1.68,1.6,-3.13-low,0,moss)
flight(landing,deck,-3.13,-.02,1.47,16,tread,rail)
box(deck,-.27,1.54,1.63,.27,line(high[2],high[3]).rotation,tread)
// The old wall stair immediately south of the upper gate.
const steps=line(high[5],high[6])
for(let k=0;k<18;k++)
  box(steps.point(.2+.387*k,-1.12),-.07,.397,.93,.07+3.41*(1-k/18),steps.rotation)
for(let k=0;k<4;k++)
  bar([3.74+k*1.36,-11.42],[3.74+k*1.36,-9.51+k%2],-.07,.52,.43+k*.088)
bar([-4.11,-11.35],[-4.11,-9.23],-.12,.6,.72)
bar([-7.99,4.01],[-8.66,9.03],-.06,.63,.73)
// The lower well. The shaft occupies a depression in the heightfield.
const well=[-31.8,-3.66]
const edge=(j,r,t=0)=>at(well,r,t,90*j)
for(let j=0;j<4;j++) {
  box(edge(j,1.03),low-.47,2.41,.4,1.11,90*j+90,stone)
  for(let i=0;i<3;i++)
    box(edge(j,1.015,(i-1)*.806),low+.64,.789,.445,.184,90*j+90,pale)
  box(edge(j,.766),low-2.97,1.57,.177,3.55,j*90+90,{material:'timber',colour:'#73563f'})
}
box(well,low-2.64,1.43,1.43,.059,0,{material:'water',colour:'#364740'})
for(const sign of [-1,1]) {
  box(edge(0,sign*.97),low+.8,.148,.159,1.32,0,beam)
  box(edge(0,sign*.97),low+2.09,.195,.29,.19,0,oak)
}
box(well,low+1.93,2.36,.206,.201,0,oak)
for(let i=-2;i<=2;i++)box(edge(0,i*.066),low+1.91,.042,.24,.246,0,beam)
box(edge(1,.107),low+.48,.045,.04,1.43,0,beam)
circle(edge(1,.116),low+.09,.21,.39,oak)
for(let j=-4;j<=4;j++)
  box(edge(1,.175*j),low+.607,1.69,.028,.032,0,rail)
for(const j of [-1,1])box(edge(0,.58*j),low+.595,.035,1.66,.023,0,rail)
console.log('Access and well',parts.length)

// The Welsh Tower. One occupied floor above a divided basement. The straight
// flank carries a square external light, pointed inner opening, elevated door
// and a staircase contained in the right wall of the entrance passage.
const door=-1.49, light=-4.81, westLight=.19
const towerRoof=7.42, doorZ=chamber+2.06
const oval=[2.45,0], outerR=5.54,innerR=3.52
function fill(x1,x2,y1,y2,z1,z2,style=stone) {
  box([(x1+x2)/2,(y1+y2)/2],z1,x2-x1,y2-y1,z2-z1,0,style)
}
function top(x1,x2,y1,y2,z,extant,full) {
  fill(x1,x2,y1,y2,z,extant)
  if(extant<full-.01)fill(x1,x2,y1,y2,extant,full,newWork)
}
// High south wall. Widen the inner reveal while keeping the rectangular
// outer daylight opening. A sill and individual sandstone seat slabs survive.
const threshold=door-.754, right=door+.754
const seat=chamber+.45, ledge=chamber+.99
fill(-8,2.45,-5.54,-3.52,-.24,chamber)
for(const [y1,y2,w,baseZ,height] of [[-5.54,-5.06,.69,ledge,1.7],[-5.06,-3.52,1.85,seat,1.86]]) {
  const radius=w/2
  fill(-8,light-radius,y1,y2,chamber,9.56)
  fill(light+radius,threshold,y1,y2,chamber,9.56)
  fill(light-radius,light+radius,y1,y2,chamber,baseZ,pale)
  let z=baseZ+height
  if(w>1) {
    make('arch',[light,(y1+y2)/2],z,w,y2-y1+.005,.94,0,pale)
    z+=.94
  }
  fill(light-radius,light+radius,y1,y2,z,9.56)
}
for(const s of [-1,1]) {
  box([light+s*.699,-4.51],seat,.441,1.08,.088,0,pale)
  box([light+s*.429,-5.584],ledge-.095,.162,.119,1.954,0,pale)
  box([light+s*.409,-5.013],ledge,.127,.081,1.68,0,oak)
}
box([light,-5.56],ledge-.129,1.2,.24,.129,0,pale)
box([light,-5.56],ledge+1.7,1.22,.24,.227,0,pale)
// Shallow inner arch and door hung open against the outer jamb.
make('arch',[door,-4.53],doorZ,1.508,2.02,.43,0,pale)
fill(threshold,right,-5.54,-3.52,doorZ+.43,9.56)
box([door,-4.58],chamber-.109,1.59,2.23,.109,0,pale)
box([threshold+.086,-4.68],chamber+.026,.108,1.41,2.02,0,oak)
for(const h of [.37,1.71])box([threshold+.15,-4.71],chamber+h,.021,1.27,.081,0,metal)
for(const s of [-1,1])for(let j=0;j<6;j++)
  box([door+s*.871,-5.591],chamber+j*.344,.231,.149,.336,0,j%2?stone:pale)
// Concealed stair passage. Keep the jamb mouth open into the door reveal.
fill(right,2.45,-5.54,-5.08,chamber,9.56)
fill(right,2.45,-4,-3.52,chamber,9.56)
for(let j=0;j<13;j++) {
  const x=mix(right,2.45,(j+.5)/13)
  const dz=(j+1)*.178
  box([x,-4.54],chamber,(2.45-right)/13+.007,1.11,dz,0,j%3?pale:stone)
  const cap=chamber+dz+2.14
  box([x,-4.54],cap,(2.45-right)/13+.007,1.12,9.56-cap,0,stone)
}
// West face and the former seat on the inside of the opening.
fill(-8,-6.03,-3.52,3.52,-.23,chamber)
for(const [x1,x2,w,z] of [[-8,-7.61,.89,ledge],[-7.61,-6.03,1.98,seat]]) {
  const a=westLight-w/2,b=westLight+w/2
  top(x1,x2,-3.52,a,chamber,9.12,9.55)
  fill(x1,x2,a,b,chamber,z)
  make('arch',[(x1+x2)/2,westLight],ledge+1.54,w,x2-x1,.82,90,pale)
  top(x1,x2,a,b,ledge+2.36,8.97,9.55)
  top(x1,x2,b,2.57,chamber,8.71,9.55)
  fill(x1,x2,2.57,3.52,chamber,7.11)
  fill(x1,x2,3.24,3.52,7.11,7.54,newWork)
  fill(x1,x2,2.57,3.52,7.54,9.55,newWork)
}
for(const sign of [-1,1]) {
  box([-6.96,westLight+sign*.728],seat,1.23,.49,.117,0,pale)
  box([-7.51,westLight+sign*.58],ledge,.15,.11,1.68,0,oak)
}
// Roof scar, drainage outlet and protected oversailing southern parapet.
// Laid out over a low break on the north end of the west wall.
for(const [edgeY,z] of [[-3.52,towerRoof],[3.31,towerRoof-.26]])
  slope([-6.012,edgeY],[-6.012,-.86],z,9.03,.098,.126,pale)
for(const s of [-1,1])
  slope([-6.3,2.89+.325*s],[-6.3,2.89],7.12,7.48,.59,.132,pale)
box([-6.84,2.89],7.044,2.27,.704,.09,0,pale)
const slots=[-4.52,-2.81,-1.18,.49]
let from=-8
for(const end of [...slots,2.6]) {
  const until=end-.15
  fill(from,until,-5.54,-4.82,9.56,10.17)
  from=end+.15
}
for(const x of [-6.97,-4.04,-2.32,-.84,1.11]) {
  box([x,-5.56],8.856,.116,.061,.174,0,{material:'stone',colour:'#6d5640'})
  box([x,-5.18],10.17,.76,.72,.77,0,newWork)
}
for(const [a,b] of [[-4.82,-1.8],[-1.49,3.64]]) {
  box([-7.66,(a+b)*.5],9.55,.68,b-a,.62,0,newWork)
  for(const t of [.28,.81])box([-7.66,mix(a,b,t)],10.17,.68,1.11,.77,0,newWork)
}
box([-7.66,-1.645],9.13,.68,.31,.41,0,newWork)
// Northern half dismantled almost to ground. Preserve the north-west shaft
// position without claiming certainty for the course of the lost wall passage.
for(let i=0;i<9;i++) {
  const x=-8+(i+.5)*10.45/9, topZ=[5.53,2.68,1.6,.85,.68,.77,.94,.72,.68][i]
  top(x-.582,x+.582,3.52,5.54,-.12,topZ,9.32)
  fall([x,4.45],topZ,1.024,1.76,.067+random()*.28,0)
}
box([-2.77,5.18],9.32,10.45,.72,.76,0,newWork)
for(let j=0;j<5;j++)box([-7.47+j*2.22,5.18],10.08,1.16,.72,.86,0,newWork)
box([-4.38,5.56],.06,.41,.078,.49,0,{material:'stone',colour:'#6c5949'})
// The stair rises east and finishes by following the apse. No spiral stair.
// The outside face stops down in stages on the broken north-east flank.
for(let j=0;j<18;j++) {
  const a=-85+j*10, p=r=>polar(oval,a,r)
  const survive=[9.78,9.92,9.78,9.55,9.62,9.69,9.55,9.31,8.44,6.63,4.59,2.61,1.46,1.04,.87,.72,.69,.79][j]
  const depth=outerR-innerR, width=2*outerR*Math.tan(5*rad)+.009
  if(j<7) {
    box(p(4.53),-.16,depth,width,5.864,a)
    for(const r of [3.76,5.31])box(p(r),5.704,.5,width,survive-5.704,a)
    for(let k=0;k<3;k++) {
      const t=a-10/3+k*10/3, z=5.704+(j*3+k)*.18
      box(polar(oval,t,4.53),z,1.16,.313,.18,t,pale)
    }
  } else box(p(4.53),-.16,depth,width,survive+.16,a)
  if(j>=7&&survive<9.26)
    box(p(4.53),survive,depth,width,9.32-survive,a,newWork)
  if(j<7)box(p(5.3),survive,.5,width,10.12-survive,a,newWork)
  else box(p(5.17),Math.max(survive,9.32),.74,width,10.12-Math.max(survive,9.32),a,newWork)
  if(j%2===0)box(p(5.17),10.12,.74,width,.82,a,newWork)
  if(j>=8)box(p(4.53),survive,1.76,width*.88,Math.max(.10,.085+.11*random()),a,{...moss,broken:true})
}
console.log('Welsh Tower shell',parts.length)

// External flight follows the southern flank. The original screen is uncertain.
// The modern metalwork reads separately from the proposed timber protection.
const start=-7.37,end=door-.89
for(let j=0;j<18;j++) {
  const x=mix(start,end,(j+.5)/18)
  box([x,-6.421],-.062,(end-start)/18+.014,1.77,.062+(j+1)*chamber/18,0,j%3?stone:pale)
}
box([door,-6.421],-.127,1.79,1.77,.127+chamber,0,stone)
for(const style of [beam,rail]) {
  const y=-7.18
  slope([start,y],[end,y],1.01,chamber+1.01,.091,.088,style)
  bar([end,y],[door+.86,y],chamber+1.01,.095,.094,style)
  for(const t of [0,.333,.666,1])box([mix(start,end,t),y],chamber*t,.123,.127,1.047,0,style)
  box([door+.81,y],chamber,.114,.123,1.058,0,style)
}
for(const side of [-1,1])box([start-.1,-6.43+side*.98],-.09,.69,.38,1.47,0,pale)
// Basement partitions run across the keep, leaving open ends at the south.
// A pillar might have carried a hearth or supported joists alone.
const fire=[-.49,-.08]
fill(-.86,-.12,-.84,3.55,0,1.06)
fill(-6.16,-.86,.36,.93,0,.77)
box(fire,0,1.18,1.4,chamber-.21)
box(fire,chamber-.21,1.5,1.52,.21,0,pale)
fill(-6.15,2.5,-3.6,3.61,-.086,.044,earth)
circle(oval,-.086,3.59,.128,earth)
for(const y of [-2.84,-1.68,-.59,.52,2.55,3.21]) {
  const extent=2.45+Math.sqrt(3.57**2-y*y)
  bar([-6.2,y],[extent,y],chamber-.35,.17,.222,beam)
  box([-6.028,y],chamber-.371,.047,.216,.243,0,{...moss,colour:'#68533e'})
}
for(const x of [-3.81,-2.47])
  box([x,1.48],chamber-.35,.16,2.02,.23,0,beam)
const hatch=[-3.14,1.53]
for(let i=0;i<18;i++) {
  const y=(i-8.5)*.4, x=2.45+Math.sqrt(3.61**2-y*y)
  if(i>=11&&i<=13) {
    fill(-6.09,-3.73,y-.201,y+.201,chamber-.128,chamber,oak)
    fill(-2.55,x,y-.201,y+.201,chamber-.128,chamber,oak)
  } else fill(-6.09,x,y-.201,y+.201,chamber-.128,chamber,oak)
}
box([hatch[0],2.018],chamber,1.21,.123,1.19,0,beam)
for(const x of [-3.54,-2.74])box([x,1.94],chamber+.06,.089,.035,1.03,0,metal)
for(const x of [-3.41,-2.87])slope([x,-.29],[x,1.72],.11,chamber+.18,.11,.1,beam)
for(let i=0;i<10;i++)box([hatch[0],-.26+i*.19],.23+i*.322,.68,.077,.081,0,oak)
circle(fire,chamber-.024,.83,.098,ash)
for(let j=0;j<12;j++)
  box(polar(fire,30*j,.74),chamber+.048,.21,.386,.122,30*j,dress)
for(const a of [10,56,132])
  box(fire,chamber+.074+(a-10)*.00084,.91,.1,.111,a,beam)
// One part of the room in use, leaving the door, hatch and hearth accessible.
function trestle(x,y,a,width) {
  const p=(u,v)=>at([x,y],u,v,a)
  box([x,y],chamber+.71,width,.87,.094,a,oak)
  for(const u of [-width*.38,width*.38]) {
    box(p(u,0),chamber,.33,.85,.083,a,beam)
    box(p(u,0),chamber+.081,.17,.69,.64,a,beam)
    box(p(u,.88),chamber,.19,.31,.406,a,beam)
  }
  box(p(0,.88),chamber+.403,width,.35,.102,a,oak)
  for(const u of [-width*.31,0,width*.31]) {
    circle(p(u,.05),chamber+.805,.15,.042,clay)
    circle(p(u+.19,-.17),chamber+.805,.073,.157,beam)
  }
}
trestle(2.44,.64,-75,2.86)
const chest=[-5.17,-2.81]
box(chest,chamber,1.49,.77,.61,0,beam)
box(chest,chamber+.61,1.55,.84,.087,0,oak)
for(const shift of [-.49,.49]) {
  box(at(chest,shift,.4),chamber+.057,.077,.037,.56,0,metal)
  box(at(chest,shift,0),chamber+.699,.08,.84,.021,0,metal)
}
// Offset ridge, pitches and visible trusses under the line on the west wall.
const ridgeY=-.86, peak=9.03
for(const [y,z] of [[-3.57,7.42],[3.57,7.26]]) {
  slope([-1.8,y],[-1.8,ridgeY],z,peak,8.81,.148,roof)
  for(let j=0;j<6;j++) {
    const a=j/6,b=(j+1)/6,y1=mix(y,ridgeY,a),y2=mix(y,ridgeY,b)
    const w=Math.sqrt(3.55**2-((y1+y2)/2)**2)
    slope([2.43+w/2,y1],[2.43+w/2,y2],mix(z,peak,a),mix(z,peak,b),w+.058,.151,roof,.026)
  }
  for(const x of [-5.63,-3.51,-1.3,.82,2.94,4.1])
    slope([x,y],[x,ridgeY],z-.26,peak-.243,.161,.21,beam)
}
box([-.08,ridgeY],peak-.1,11.89,.22,.31,0,oak)
for(const x of [-5.63,-3.51,-1.3,.82,2.94,4.1]) {
  box([x,0],7.01,.228,7.16,.22,0,beam)
  box([x,ridgeY],7.23,.12,.16,1.67,0,oak)
}
// Outer buttressing at contact with the lower court and the stair.
const facet=line(high[0],high[1])
for(let j=0;j<5;j++)
  bar(facet.point(.32,1.3-j*.151),facet.point(facet.length-.08,1.3-j*.151),
    low+j*.9,.27,1.16,stone,.24)
for(const i of [-1,1]) {
  const x=door+i*.78
  box([x,-6.99],-.09,.29,.41,3.45,0,pale)
  for(const z of [.79,2.02,3.04])box([x,-7.203],z,.332,.089,.15,0,stone)
}
// Guard the surviving viewing platform, keeping the crumbling crown separate.
for(const r of [3.65,5.34]) {
  for(const a of [-34,-24,-14]) {
    const p=polar(oval,a,r)
    box(p,8.29,.082,.082,2.27,a,rail)
    if(a< -14)bar(p,polar(oval,a+10,r),10.54,.077,.077,rail)
  }
}
console.log('Welsh Tower interior',parts.length)

// The western rock and its round tower. One surviving high fragment to
// the north, with the ambiguous seat built into it, and a much lower south.
const westPoint=(a,r,t=0)=>at(west,r,t,a)
const foundation={...rock,sides:17}
make('column',west,low-1.16,13.61,13.61,sill-low+1.16,0,foundation)
make('ring',west,sill,13,13,1.73,0,{...stone,thickness:2.26,sides:24})
make('ring',west,sill+1.73,12.81,12.81,1.41,0,{...pale,thickness:2.16,sides:24})
const westTops=[1.11,1.49,1.71,2.89,4.88,7.22,7.64,7.44,6.14,3.33,2.62,1.87,
  1.65,1.22,.96,1.06,.82,.87,1.14,1.22,1.07,.54,1.18,1.36]
for(let j=0;j<24;j++) {
  const a=j*15, r=5.31, w=1.69, h=westTops[j]
  const p=westPoint(a,r)
  if(a===315) {
    for(const s of [-1,1])
      box(westPoint(a,r,s*.751),wFloor,.19,2.17,2.24,a+90,newWork)
    box(p,wFloor+2.24,w,2.17,4.68,a+90,newWork)
  } else if(a>=225&&a<=300) {
    // The upper curve of the stair is a hypothesis. Each step has
    // continuous bearing beneath it, between inner and outer skins.
    for(const ir of [4.49,6.12]) {
      box(westPoint(a,ir),wFloor,w,.55,h-wFloor,a+90,stone)
      box(westPoint(a,ir),h,w,.55,7.37-h,a+90,newWork)
    }
    for(let i=0;i<5;i++) {
      const u=a+6-i*3, rise=(5*(20-j)+i+1)*.204
      box(westPoint(u,r),wFloor,1.32,.321,rise,u,newWork)
    }
  } else {
    box(p,wFloor,w,2.17,h-wFloor,a+90)
    if(h<7.37)box(p,h,w,2.17,7.37-h,a+90,newWork)
    box(p,h,.83+.43*random(),1.94,Math.max(.10,.09+random()*.23),a+90,{...moss,broken:true})
  }
  const top=Math.max(h,7.37)
  box(westPoint(a,6.09),top,1.7,.59,8.02-top,a+90,newWork)
  if(j%2===0)box(westPoint(a,6.09),8.02,1.6,.59,.79,a+90,dress)
}
// An unpierced, interrupted outline of a seat. A timber bond protrudes
// into the break. No glass or functioning window in the north fragment.
const imprint=(x,y)=>at(west,x,y)
for(let j=0;j<5;j++) {
  const z=wFloor+j*.234
  box(imprint(-.71,4.18),z,.224,.19,.214,0,pale)
  box(imprint(.63,4.18),z,.171,.174,.213,0,j>2?stone:pale)
}
for(const side of [-1,1])
  box(imprint(-.1+.63*side,4.08),wFloor-.19,.22,.49,.39,0,pale)
box(imprint(-.19,4.06),wFloor-.09,1.07,.491,.61,0,pale)
box(imprint(-.21,4.05),wFloor+.52,1.13,.51,.111,0,pale)
box(imprint(.32,4.121),wFloor+1.485,.26,.49,.24,0,{material:'timber',colour:'#66513e'})
for(const a of [60,75,90,105,120])
  box(westPoint(a,4.218),4.473,1.144,.099,.187,a+90,{material:'stone',colour:'#73624f'})
for(let i=0;i<4;i++) {
  const a=33+i*14
  box(westPoint(a,4.19),wFloor-.41,.34,.17,.25,a+90,pale)
}
// Wall-walk connection to the west tower. The curtain and tower belong
// together. Keep the elevation change visible above the plaster remnant.
const entry=westPoint(315,6.63)
flight([-35.12,-5.2],entry,low+3.41,wFloor,1.27,11,oak,beam)
box(entry,wFloor-.266,1.32,1.5,.266,45,beam)
for(const x of [-38.12,-39.67,-41.05])
  box([x,-5.92],low+.26,1.57,.18,1.77,3.3,{material:'plaster',colour:'#c1ae87'})
const p1=[-33.75,4.12], p2=westPoint(357,6.66)
flight(p1,p2,low,wFloor-.41,1.32,22,tread,rail)
circle(west,wFloor-.153,4.31,.153,oak)
for(const v of [-3.51,-2.29,-1.06,.17,1.42,2.68,3.76])
  box(imprint(0,v),wFloor-.39,2*Math.sqrt(4.38**2-v*v),.218,.241,0,beam)
make('cone',west,4.59,8.61,8.61,1.86,0,{...roof,sides:24})
for(const v of [-2.72,-1.36,0,1.36,2.72])
  box(imprint(v,0),4.32,.228,2*Math.sqrt(4.36**2-v*v),.28,0,beam)
console.log('West Tower',parts.length)


// Shallow wear changes the colour of the yard underfoot. These interrupted
// swathes follow the ways around the rubble, without asserting metalled roads.
for(const [a,b,z] of [
  [[7.67,12.5],[.04,11.66],0],[[.04,11.66],[-10.9,2.33],0],
  [[-10.9,2.33],[-10.21,-5.98],0],[[-10.21,-5.98],[-6.83,-7.4],0],
  [[-3.01,19.7],[-8.1,18.04],low],[[-8.1,18.04],[-22.16,11.27],low],
  [[-22.16,11.27],[-31.35,-2.75],low],[[-29.99,-3],[-22.36,-2.87],low]
]) {
  const {point,rotation,length}=line(a,b), n=Math.ceil(length/1.32)
  for(let j=0;j<n;j++) {
    const p=point((j+.5)*length/n,(random()-.5)*.36)
    make('column',p,z-.087,2.28+.4*random(),1.02+.6*random(),
      .093+.016*random(),rotation+10*random(),{...earth,sides:11,colour:'#9a896f'})
  }
}
// A narrow stone footing beneath the well coping. Worn flags bridge the
// coarser spacing of the ground grid and the edge of the timber lining.
for(let i=0;i<4;i++) {
  box(edge(i,1.68),low-1.15,5.1,1.7,1.142,i*90+90,earth)
  for(let j=-2;j<=2;j++)
    box(edge(i,1.42,j*.64),low-.1,.606,.84,.121+.017*random(),i*90+90,stone)
}
// Buttressing below the West Tower stair and the modern landing.
box(p2,wFloor-.67,1.35,1.72,.26,0,tread)
for(const side of [-1,1]) {
  const a=at(p2,0,.6*side)
  box(a,low,.154,.148,wFloor-.49-low,0,tread)
  slope(a,at(a,1.94,1.7),low+.13,wFloor-2.4,.132,.151,tread)
  box(at(entry,side*.42,0,45),low,.16,.16,wFloor-low-.21,0,beam)
}
for(const shift of [-.62,.62]) {
  const b=bridge(shift,4.33),c=bridge(-shift,10.27)
  slope(b,c,-6.86,-2.09,.183,.225,beam)
}
for(const side of [-1,1]) {
  const p=outer(side*1.23,-1.45)
  box(p,low,.141,1.17,2.19,outerLine.rotation,oak)
  for(const z of [.28,1.74])box(outer(side*1.147,-1.45),low+z,.031,1,.103,outerLine.rotation,metal)
}
// Bedrock leaves the wall at an angle where the retaining face runs out.
for(const [a,b] of [[high[11],high[10]],[high[9],high[8]],[high[1],high[0]]]) {
  const {length,rotation,point}=line(a,b)
  for(let k=0;k<9;k++) {
    const p=point(length*random(),-1.43-random()*.65)
    make('column',p,-8.26,1.27+random(),.81+random(),2.73+1.68*random(),rotation-14,{...rock,sides:7})
  }
}
// The
// generous light opening and pale reveal are the focus of the chamber.
for(const [x,y] of [[3.46,-1.86],[4.23,-1.42],[3.9,-2.37]]) {
  circle([x,y],chamber,.32,.71,oak)
  for(const h of [.12,.57])circle([x,y],chamber+h,.34,.047,metal)
}
for(let i=0;i<5;i++) {
  const v=(i-2)*.29
  box([light+v,-3.97],seat-.084,.278,.817,.075,0,pale)
}
for(const i of [-1,1]) {
  box([light+i*.736,-3.519],chamber+.54,.19,.135,1.64,0,oak)
  box([light+i*.734,-3.409],chamber+1.17,.12,.058,.068,0,metal)
}
// Light the unpierced seat impression by contrast with the close-jointed
// stone around it. Any surface finish on the medieval upper room is inferred.
for(const a of [30,45,120,135,150,165]) {
  box(westPoint(a,4.209),wFloor+.063,1.09,.026,3.68,a+90,
    {material:'plaster',colour:'#dbcaa8',phase:'past'})
}
for(const a of [60,75,90,105]) {
  box(westPoint(a,4.212),wFloor+1.97,1.09,.026,1.88,a+90,
    {material:'plaster',colour:'#dbcaa8',phase:'past'})
}
// Simple chest with a lid banded in iron, clear of the possible window seat.
const wp=(x,y)=>at(west,x,y,38)
box(wp(-2.97,.14),wFloor,.8,1.62,.64,38,beam)
box(wp(-2.97,.14),wFloor+.64,.88,1.73,.113,38,oak)
for(const u of [-.49,.77]) {
  box(wp(-2.55,u),wFloor+.03,.039,.092,.68,38,metal)
  box(wp(-2.97,u),wFloor+.753,.89,.09,.036,38,metal)
}

// Matched perspectives throughout. The first view clears the earthwork.
// The last is a virtual position over the missing West Tower floor.
const camera=(key,eye,look)=>({key,eye:add(eye),look:add(look)})
const views=[
  camera('hollow',[-24,-73,51],[-17,3,1.1]),
  camera('crossing',[...bridge(1.28,14.44),.38],[...bridge(-.71,.84),1.1]),
  camera('crescent',[11.84,1.65,2.21],[6.19,-5.56,3.91]),
  camera('landing',[-6.38,-9.02,3.03],[-1.55,-5.73,5.27]),
  camera('hearth',[-4.45,-.66,5.14],[-.42,-.29,3.61]),
  camera('daylight',[-2.96,2.49,4.96],[light,-4.71,5.16]),
  camera('gutter',[6.11,-1.54,11.68],[-6.01,1.47,8.58]),
  camera('seam',[-26.67,-1.68,low+1.82],[-16.92,-4.55,-1.97]),
  camera('well',[-28.22,-.18,low+1.89],[-32.51,-3.8,low+.9]),
  camera('change',[-44.85,-1.87,2.03],[-46.39,2.18,1.44])
]
const scene={finish:'castle',terrain:true,ground:'#72835a',parts,views,groves}
// Test passage clearance in the real rotated parts, conservatively treating each
// arch as solid above springing height. No external renderer is needed.
function atPoint(part,[x,y,z]) {
  const [cx,cy,cz]=part.at,[w,d,h]=part.size
  const [u,v]=at([0,0],x-cx,y-cy,-part.rotate)
  const [X,Z]=at([0,0],u,z-cz,-(part.pitch||0))
  if(Z<=.001 || Z>=h-.001 || Math.abs(X)>w/2 || Math.abs(v)>d/2) return false
  if(part.type==='column' || part.type==='ring') {
    const r=Math.hypot(X,v)
    return r<w/2 && r>w/2-(part.thickness||w)
  }
  return true
}

function groundZ([x,y]) {
  const i=Math.floor(x),j=Math.floor(y)
  const g=(a,b)=>terrain.heights[(128-b)*257+128+a]
  return mix(mix(g(i,j),g(i+1,j),x-i),mix(g(i,j+1),g(i+1,j+1),x-i),y-j)
}
for(const era of ['past','present']) {
  const phase=parts.filter(p=>!p.phase||p.phase===era)
  function clear(pos,label) {
    const hit=phase.find(p=>atPoint(p,pos))
    assert(!hit,era+' '+label+' at '+pos+' intersects '+JSON.stringify(hit))
    assert(pos[2]>groundZ(pos),era+' '+label+' in ground at '+pos)
  }
  for(const view of views) {
    for(const scale of [1,1.08,1.13]) {
      const eye=view.eye.map((x,j)=>mix(view.look[j],x,scale))
      clear(eye,view.key+' eye')
      for(let f=.05;f<.88;f+=.05)
        clear(eye.map((x,j)=>mix(x,view.look[j],f)),view.key+' gaze '+f)
    }
  }
  for(const [a,b,z] of [[bridge(0,-2.2),bridge(0,3.75),1.63],
    [outer(0,-1.92),outer(0,1.24),low+1.63],
    [[door,-6.8],[door,-2.21],chamber+1.55],
    [[light,-3.03],[light,-5.85],ledge+.88]]) {
    const {length,point}=line(a,b)
    for(const side of [-.216,0,.216])for(let u=0;u<length;u+=.085)
      clear(add([...point(u,side),z]),'opening')
  }
}
const chapters=parseGuide(readFileSync(path('guide.md'),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
assert(chapters.every(c=>c.sources.length>=2))
checkTerrain(terrain)
checkScene(scene,chapters)
for(const [file,content] of [['terrain.json',terrain],['scene.json',scene]]) {
  const json=JSON.stringify(content)+'\n'
  if(process.argv.includes('--check'))assert(readFileSync(path(file),'utf8').replaceAll('\r\n','\n')===json,file+' needs regenerating')
  else writeFileSync(path(file),json)
}
siteRecord(fileURLToPath(path('site.json')).replace(/[/\\]site\.json$/,''))
console.log('Ewloe ·',parts.length,'parts,',views.length,'paired views, gaze and through-opening checks passed')
