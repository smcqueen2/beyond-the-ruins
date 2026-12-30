// Dolbadarn · about 1260. See the site notes for evidence, phasing and limits.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {parseGuide,siteRecord} from '../community/content.mjs'
import {fileURLToPath} from 'node:url'

const dir = new URL('../../sites/dolbadarn/',import.meta.url)
const path = name=>new URL(name,dir)
const parts = [], rad=Math.PI/180, round=n=>Math.round(n*1000)/1000
const base = 24, hearthFloor = 3.6, upper = 7.59, roof = 13.36
const cos = a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const at = ([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const radial = (a,r)=>[r*cos(a),r*sin(a)]
const angle = ([x,y],[u,v])=>Math.atan2(v-y,u-x)/rad
const dist = ([x,y],[u,v])=>Math.hypot(u-x,v-y)
const addZ = ([x,y,z])=>[x,y,z+base].map(round)
let seed = 1260
const rand = ()=>((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

const slate = {material:'stone',colour:'#89888e'}
const dry = {material:'stone',colour:'#7c7d7c'}
const grey = {material:'stone',colour:'#a39e94'}
const greyRoof = {material:'slate',colour:'#586376',phase:'past'}
const dark = {material:'stone',colour:'#514a42'}
const oak = {material:'timber',colour:'#a07956',phase:'past'}
const beam = {material:'timber',colour:'#805b42',phase:'past'}
const iron = {material:'metal',colour:'#595452',phase:'past'}
const clay = {material:'earth',colour:'#aa6349',phase:'past'}
const now = {...dry,phase:'present'}
const before = {...dry,phase:'past'}
const oldTrim = {...grey,phase:'past'}
function make(type,xy,z,w,d,h,rot=0,style=slate) {
  assert(Math.min(w,d,h)>.001,'Non-positive dimension at '+xy)
  parts.push({type,at:addZ([...xy,z]),size:[w,d,h].map(round),rotate:round(rot),...style})
}
const box=(...args)=>make('box',...args)
const roundel=(p,z,r,h,style=slate)=>make('column',p,z,2*r,2*r,h,0,style)
const drum=(z,r,h,t,style=slate)=>make('ring',[0,0],z,r*2,r*2,h,0,{...style,thickness:t})
function span(a,b) {
  const rotation=angle(a,b), length=dist(a,b)
  return {rotation,length,point:(u,v=0)=>at(a,u,v,rotation)}
}
function lintel(a,b,z,d,h,style=slate,extra=0) {
  const {length,rotation,point}=span(a,b)
  box(point(length/2),z,length+extra,d,h,rotation,style)
}
function incline(a,b,za,zb,d,h,style) {
  const {length,rotation,point}=span(a,b)
  const pitch=round(Math.atan2(zb-za,length)/rad)
  box(point(length/2),(za+zb)/2,Math.hypot(length,zb-za),d,h,rotation,{...style,pitch})
}

// The court and north hall occupy an irregular spine above a saddle between lakes.
// Original illustrative elevations. The crest profile protects the footing of each wall.
const summit=[[-26,-24],[-23,4],[-23,24],[-26,46],[-24,58],[-9,54],[2,44],[18,20],[18,10],[10,3],[6,-7],[-13,-27]]
const clamp=n=>Math.min(1,Math.max(0,n))
function distanceToSpur(x,y) {
  let inside=false, nearest=Infinity
  for (let j=0;j<summit.length;j++) {
    const [a,b]=summit[j],[c,d]=summit[(j+1)%summit.length]
    if ((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a) inside=!inside
    const f=clamp(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2))
    nearest=Math.min(nearest,Math.hypot(x-a-(c-a)*f,y-b-(d-b)*f))
  }
  return inside ? 0 : nearest
}
// A folded valley side with a handful of distinct shoulders. Break up the
// surface in world space without repeating a regular pattern on the skyline.
function field(x,y) {
  const hash=(i,j)=>{
    const h=Math.imul(i,0x9e3779b9)^Math.imul(j,0x5bd1e995)
    const m=Math.imul(h^(h>>>16),0x85ebca6b)
    return ((m^(m>>>13))|0)/2147483648
  }
  const i=Math.floor(x),j=Math.floor(y)
  const mix=(a,b,u)=>a+(b-a)*u*u*(3-2*u)
  return mix(mix(hash(i,j),hash(i+1,j),x-i),mix(hash(i,j+1),hash(i+1,j+1),x-i),y-j)
}
function height(x,y) {
  const edge=distanceToSpur(x,y)
  const rough=Math.sin(.42*x+.29*y)+Math.sin(.27*x-.35*y)
  const crease=Math.cos(x/16+y/29)+Math.sin(.025*x+.107*y)
  const spur=base-Math.max(0,edge-1.6)*(1.16+.18*rough+.11*crease)
  const along=.82*x-.57*y, across=.57*x+.82*y
  const saddle=8.1-.19*Math.abs(along+.25*across)+.64*rough+1.32*crease
  const flanks=Math.abs(across)+13*field(along/60,across/120)+.145*Math.abs(along)
  const ridge=clamp((flanks-65)/145)
  const crest=102+27*field(x/84,y/81)+18*field(along/38,across/71)
  const gully=8*field((along+.14*across)/20,across/30)+3*field(x/12,y/15)+field(x/4,y/4)
  const valley=Math.max(-3,saddle,ridge*crest+clamp(ridge*2.5)*gully-4)
  return Math.max(spur,valley)
}
const terrain={
  size:257,step:1.9,crs:'EPSG:27700',east:258603,north:359793,datum:0,
  source:'Beyond the Ruins · illustrative contours centred near Cadw 21854, no survey or historic water-level measurements.',
  licence:'CC BY-SA 4.0',heights:[]
}
for(let row=0;row<terrain.size;row++) for(let col=0;col<terrain.size;col++) {
  const x=(col-128)*terrain.step, y=(128-row)*terrain.step
  terrain.heights.push(round(clamp((243.2-Math.max(Math.abs(x),Math.abs(y)))/29)*height(x,y)))
}
make('floor',[0,0],-base-.62,484,484,.37,0,{material:'water',colour:'#416977'})
const groves=[
  [-43,26,8,6],[-34,54,7,7],[-27,68,9,7],[-59,24,7,5],[-65,19,9,9],
  [-47,10,7,5],[-34,-10,5,4],[-39,-24,5,8],[-30,-42,9,5],[-23,-46,6,7],
  [-13,-52,7,8],[1,-38,6,5],[10,-26,7,6],[15,-15,6,5],[25,9,7,7],[23,22,6,6],
  [16,42,7,9],[12,54,9,8],[1,66,9,6],[0,81,9,10],[12,87,9,7],[26,83,8,6],
  [-98,-29,12,11],[-109,3,9,8],[-117,7,11,9],[-87,-71,10,7],[-51,-78,12,9],
  [-6,-115,10,7],[-19,-105,12,9],[94,43,11,8],[111,26,9,10],[62,60,10,7]
]

// Each surviving wall has uneven top courses. A gap interrupts every layer.
function run(a,b,top,d=.98,passages=[],later=false) {
  const {length,point,rotation}=span(a,b)
  let start=0
  function solid(lo,hi) {
    if(hi-lo<.05)return
    const mid=point((lo+hi)/2), full=hi-lo
    box(mid,-.48,full,d,.81,rotation,later?now:dry)
    const n=Math.ceil(full/1.28)
    for(let i=0;i<n;i++) {
      const rise=.12+.34*rand()
      const p=point(lo+full*(i+.5)/n)
      box(p,.33,full/n,d*(.91+.06*rand()),rise,rotation,later?now:dry)
      if(!later) box(p,.33+rise,full/n,d,top-.33-rise,rotation,before)
      if(rand()<.51) box(at(p,0,.08*(rand()-.5),rotation),.33+rise,full/n*.9,d*.82,.103,rotation-4+rand()*8,now)
    }
    if(!later) box(mid,top,full,d+.09,.14,rotation,oldTrim)
  }
  for(const [u,w,h] of passages) {
    const lo=u-w/2,hi=u+w/2
    assert(lo>start && hi<length,'Gap outside wall '+a)
    solid(start,lo)
    if(!later) {
      box(point(u),h,w+.36,d+.13,.24,rotation,beam)
      box(point(u),h+.24,w,d,top-h-.24,rotation,before)
    }
    start=hi
  }
  solid(start,length)
}

// Left open at the disputed western entrance. The other break is by the north hall.
for (const [a,b] of [
  [[-20.5,-18],[-19.36,-12.35]],[[-16.4,.2],[-14.4,14.42]],
  [[-16.12,22.49],[-16.1,30.45]],[[-16.1,30.45],[-20.48,39.48]],
  [[-20.48,39.48],[-22.26,44.54]],[[-22.26,44.54],[-21.47,53]],
  [[-14,-18.72],[-2.94,-5.32]],[[4.43,4.42],[6.78,8.38]],
  [[-12.9,50.29],[-5.4,45.85]],[[-5.4,45.85],[2.95,33.3]],
  [[2.95,33.3],[3.56,31.09]],[[5.26,29.98],[12.9,19.4]]
]) run(a,b,3.25)
function lodge(center,w,d,rot,level) {
  const p=(u,v)=>at(center,u,v,rot)
  const dx=w/2, dy=d/2
  run(p(-dx,-dy),p(dx,-dy),level)
  run(p(dx,-dy),p(dx,dy),level)
  run(p(-dx,dy),p(dx,dy),level,.98,[[dx,1.46,2.12]])
  run(p(-dx,-dy),p(-dx,dy),level)
  make('roof',center,level+.14,w+1.43,d+1.36,1.72,rot,greyRoof)
  box(center,level+1.81,w+1.51,.22,.19,rot,beam)
  box(center,2.58,w,d,.19,rot,oak)
}
lodge([-18.36,-21.34],8.5,4.96,-15,4.77)
lodge([-16.45,18.47],6.94,7.96,-12,5.16)

// Restore an unpierced stretch underneath the later eastern range. Its exact
// junctions with the low field walls remain an interpretation.
lintel([6.78,8.38],[12.9,19.4],-.16,.98,3.41,before,.22)
lintel([6.78,8.38],[12.9,19.4],3.25,1.07,.14,oldTrim,.23)
// East building belongs only to the later view.
const annex=(u,v)=>at([8.22,17.38],u,v,-35)
for(const [a,b] of [[[-3.34,-6.6],[3.34,-6.6]],[[3.34,-6.6],[3.34,6.6]],[[3.34,6.6],[-3.34,6.6]],[[-3.34,-6.6],[-3.34,6.6]]])
  run(annex(...a),annex(...b),1,.86,b[0]===3.34 && a[0]===3.34 ? [[4.6,1.2,1.9]] : [],true)
console.log('Spur and enclosure',parts.length)

// The hall crosses the ridge at an angle to the long court. Two opposite gaps
// survive as thresholds. The low trestles, roof-trusses and hearth are interpretive.
const hall=(u,v)=>at([-10.85,37.92],u,v,21)
for (const side of [-1,1]) {
  run(hall(-8,side*4.3),hall(8,side*4.3),3.72,.88,[[11.64,1.65,2.39]])
  run(hall(8*side,-4.42),hall(8*side,4.42),3.72,.88)
  for(let j=0;j<4;j++) {
    const width=8.88-2.22*j
    box(hall(8*side,0),3.86+j*.625,.66,width,.63,21,before)
  }
  // Raking rafters carry the planes of a hollow roof over a usable interior.
  incline(hall(0,side*5.04),hall(0,0),3.77,6.65,17.52,.18,greyRoof)
}
box(hall(0,0),6.65,17.72,.29,.28,21,beam)
box(hall(0,0),-.02,15.72,8.19,.068,21,{material:'earth',colour:'#ab9776',phase:'past'})
for(const u of [-6.64,-3.48,-.35,2.68,5.82]) {
  lintel(hall(u,-4.58),hall(u,4.58),3.6,.24,.24,beam)
  for(const side of [-1,1]) {
    incline(hall(u,side*4.62),hall(u,0),3.64,6.4,.18,.24,oak)
    incline(hall(u,side*.16),hall(u,side*2.85),3.81,4.73,.15,.14,oak)
    box(hall(u,side*3.76),.04,.21,.21,3.61,21,beam)
    incline(hall(u,side*3.76),hall(u,side*2.5),2.27,3.6,.16,.17,oak)
  }
  box(hall(u,0),3.86,.18,.18,2.61,21,beam)
}
for (const v of [-2.28,2.28]) {
  box(hall(-2.27,v),.75,6.93,.81,.087,21,oak)
  for(const end of [-1,1]) {
    box(hall(-2.27+end*2.74,v),.05,.19,.69,.71,21,beam)
    box(hall(-2.27,v+end*.77),.41,6.41,.31,.104,21,oak)
    for(const leg of [-4.87,.35])box(hall(leg,v+end*.77),.044,.19,.3,.37,21,beam)
  }
  for(const u of [-4.9,-3.7,-2.1,-.96,.32]) {
    roundel(hall(u,v),.837,.153,.044,clay)
    roundel(hall(u+.21,v-.14),.837,.075,.144,oak)
  }
}
const fire=hall(-1.77,0)
roundel(fire,.05,.85,.11,{...dark,phase:'past'})
for(let n=0;n<12;n++)box(at(fire,.84,0,n*30),.08,.24,.45,.15,n*30,oldTrim)
for(const a of [12,77,114])box(fire,.16+a*.0012,1.03,.13,.15,a,beam)
console.log('Hall and enclosure',parts.length)

// Keep base and storeys. Every pierced sector includes separate outer and inner
// skins so overlong tangent faces cannot close a window deep inside the reveal.
const throat=4.11, outside=6.25
for(let i=0;i<5;i++) drum(-.59+i*.42,6.88-i*.126,.42,2.73-i*.126)
drum(1.51,6.31,1.5,2.2)
drum(3.01,6.35,.23,2.24,grey)

// Windows are genuine voids through the shell. The latrines occupy the east
// side of the entrance. The stair turns in a pocket in the north-west wall.
const slit=(z,h=1.18)=>[z,h,.18]
const windowSlot=z=>[z,1.72,.91]
const gate=[hearthFloor,2.16,1.79,1.16]
const keepSectors=new Map([
  [30,[windowSlot(4.58),windowSlot(8.56)]],
  [60,[[hearthFloor,2.12,.92],[upper,2.09,.93]]],
  [90,[gate,[upper+.32,1.48,1.67,1.29]]],
  [180,[windowSlot(8.56)]],[255,[windowSlot(8.56)]],[315,[windowSlot(8.56)]]
])
const pierce=(a,inner,outer,openings)=>{
  const d=outer-inner,r=(inner+outer)/2,w=2*outer*Math.tan(7.5*rad)+.012
  const face=(u=0)=>at(radial(a,r),u,0,a+90)
  let floor=3.24
  for (const [sill,h,width,rise=0] of openings) {
    assert(sill>=floor)
    if (sill>floor)box(face(),floor,w,d,sill-floor,a+90,slate)
    if (width<w) for(const side of [-1,1])box(face(side*(width+w)/4),sill,(w-width)/2,d,h+rise,a+90,slate)
    if(rise) make('arch',face(),sill+h,Math.min(width,w),d+.03,rise,a+90,grey)
    floor=sill+h+rise
  }
  box(face(),floor,w,d,14.06-floor,a+90,slate)
}
for(let a=0;a<360;a+=15) {
  const cuts=keepSectors.get(a)
  if([120,135,150].includes(a)) {
    const windows=a===120?[slit(4.39),slit(6.46)]:a===150?[slit(10.13),slit(12.47)]:[]
    pierce(a,5.96,outside,windows)
    const voids=a===120?[[hearthFloor,2.21,1.07],[upper,2.16,.97]]:[]
    // The roof door is above the last whole course.
    pierce(a,throat,4.29,a===150?[[roof-.32,.83,1.06]]:voids)
    continue
  }
  if(cuts || [15,45,75,105,165,195,240,270,300,330].includes(a)) {
    for (const [lo,hi] of [[throat,4.79],[4.79,5.53],[5.53,outside]])pierce(a,lo,hi,cuts || [])
  } else {
    pierce(a,throat,outside,[])
  }
}
for(let a=0;a<360;a+=15) {
  const top = 14.12 + .92*rand()
  const p=radial(a,5.42)
  if(a!==150) {
    box(p,14.06,1.672,1.66,top-14.06,a+90,slate)
    box(p,top,1.672,1.66,15.74-top,a+90,{...slate,phase:'past'})
  }
  const edge=radial(a,5.93)
  if(a!==150)box(edge,15.74,1.69,.68,.6,a+90,before)
  if(a%30===0&&a!==150)box(edge,16.34,1.64,.72,.92,a+90,before)
}
// An inset weather roof. No evidence for a tall conical cap.
make('cone',[0,0],roof,9.49,9.49,1.69,0,greyRoof)
drum(roof-.17,4.47,.17,1.02,beam)
roundel([0,0],roof-.17,3.63,.17,oak)
console.log('Keep shell',parts.length)

// Mural stair. Two separate cores with a landing between follow Ryder pp.178–79.
// Black spots would misread sockets in a close view. Leave open access beside the
// floor instead of depicting each unseen joint in stone.
// Dress the lower stair entrance with narrow jambs, a stone sill and lintel.
const stairWall=(r,t)=>at(radial(120,r),0,t,120)
for(const s of [-1,1])for(let k=0;k<5;k++)
  box(stairWall(4.1,s*.629),hearthFloor+k*.442,.25,.206,.433,120,k%2?grey:slate)
box(stairWall(4.1,0),hearthFloor+2.21,.33,1.59,.19,120,grey)
box(stairWall(4.31,0),hearthFloor-.22,1.03,1.45,.22,120,grey)
roundel([0,0],-.04,4.16,.12,{material:'earth',colour:'#90846c'})
const lowerPivot=radial(120,5.12), higherPivot=radial(150,5.12)
// Separate the leading edges from the shaded stair pocket. These shades
// suggest wear underfoot. The colours are illustrative in both eras.
const tread = {material:'stone',colour:'#bcbab5'}
const paleTread = {material:'stone',colour:'#ccc8bf'}
const lowerCount=19, upperCount=32
for(let i=0;i<lowerCount;i++) {
  const a=299+i*15
  box(at(lowerPivot,.441,0,a),hearthFloor+.19*i,.85,.243,.19,a,i%3===0?paleTread:tread)
}
for(let i=0;i<5;i++) {
  const dz=i<2 ? hearthFloor+.19*(19+i) : upper+(i-2)*.2
  box(at(lowerPivot,.972+i*.193,0,225),dz,.229,.75,i<2 ? .19 : .2,225,paleTread)
}
for(let i=0;i<upperCount;i++) {
  const a=45-i*20
  box(at(higherPivot,.343,0,a),upper+.6+i*.235,.64,.253,.235,a,i%4===0?paleTread:tread)
}

// The projected latrine forms a two-storey chamber off the northern approach.
const garderobe=(u,v)=>at(radial(60,6.89),u,v,60)
for(const side of [-1,1]) {
  box(garderobe(0,side*1.03),0,2.58,.52,12.49,60,slate)
  box(garderobe(.95,side*.66),0,.65,.65,12.49,60,slate)
}
for(const [z,end] of [[0,4.86],[5.42,8.55],[9.21,12.49]]) box(garderobe(1.05,0),z,.44,1.1,end-z,60,slate)
for(const z of [hearthFloor,upper]) {
  box(garderobe(0,0),z-.19,2.31,1.83,.19,60,oak)
  box(garderobe(.46,0),z+.38,.62,1.48,.13,60,beam)
  box(garderobe(.23,0),z,.12,1.48,.38,60,beam)
}
incline(garderobe(1.42,0),garderobe(-.86,0),12.48,13.52,2.95,.19,greyRoof)

// Curving external flight, followed by a flat landing and an operable door space.
// The masonry approach and the proposed timber stair never appear together.
const steps=20, treadAngle=3.62
for(let i=0;i<steps;i++) {
  const a=167-i*treadAngle
  const pos=radial(a,7.16)
  const level=(i+1)*hearthFloor/steps
  box(pos,level-.125,1.57,.508,.125,a,oak)
  box(pos,-.1,1.83,.525,level+.1,a,now)
  if(i%4===0)for(const r of [6.57,7.76])box(radial(a,r),0,.17,.17,level-.123,a,beam)
  if(i%4===0) {
    const next=a-4*treadAngle
    // Triangulate the high end of the flight below the stringer.
    if(i>=8) {
      for(const r of [6.57,7.76])
        incline(radial(a,r),radial(next,r),level-1.21,level+.34,.164,.157,beam)
      box(radial(a,7.16),level-.42,1.46,.19,.19,a,beam)
    }
    for(const surface of [oak,{...iron,phase:'present'}]) {
      box(radial(a,7.83),level,.123,.123,.96,a,surface)
      incline(radial(a,7.83),radial(next,7.83),level+.89,level+.89+.72,.13,.102,surface)
    }
    incline(radial(a,7.12),radial(next,7.12),level-.39,level+.33,.19,.27,beam)
  }
}
box([0,7.07],hearthFloor-.21,2.13,1.94,.21,0,oak)
box([0,7.07],-.2,2.13,1.94,hearthFloor+.2,0,now)
for(const x of [-.81,.81]) {
  box([x,7.82],0,.2,.2,hearthFloor+.98,0,beam)
  incline([x,7.82],[x,6.05],1.92,hearthFloor-.39,.165,.16,beam)
}
incline([-.81,7.82],[.81,7.82],1.86,hearthFloor-.41,.18,.17,beam)
box([0,7.82],hearthFloor-.44,2.05,.24,.23,0,beam)
box([0,7.82],hearthFloor+.86,1.81,.16,.14,0,oak)
for(const x of [-.81,.81])box([x,7.82],hearthFloor,.11,.11,.98,0,{...iron,phase:'present'})
box([0,7.82],hearthFloor+.86,1.81,.11,.1,0,{...iron,phase:'present'})
for(const skin of [oak,{...iron,phase:'present'}])
  lintel(radial(167-20*treadAngle,7.83),[-.81,7.82],hearthFloor+1.01,.13,.13,skin,.19)
for(const x of [-.62,.62])box([x,5.6],hearthFloor,.09,.16,2.58,0,beam)
for(let i=-3;i<=3;i++)box([i*.164,5.66],hearthFloor+1.98,.067,.08,1.25,0,iron)
for(const h of [2.21,2.54,2.88])box([0,5.66],hearthFloor+h,1.23,.081,.062,0,iron)
box([0,5.66],hearthFloor-.14,1.66,2.89,.14,0,grey)

// Two independent floor structures. A central void cuts the lower boards and
// the beams beneath them so the trap and its ladder can be seen from below.
for(const z of [hearthFloor,upper]) {
  const first=z===hearthFloor
  if(first) {
    for(let i=-10;i<=10;i++) {
      const y=i*.39, x=Math.sqrt(4.19**2-y*y)
      if (Math.abs(i)<2) {
        for(const s of [-1,1])box([s*(x+.57)/2,y],z-.096,x-.57,.39,.096,0,oak)
      } else box([0,y],z-.096,2*x,.39,.096,0,oak)
    }
    for(const x of [-.622,.622])box([x,0],z-.3,.13,1.72,.204,0,beam)
  } else roundel([0,0],z-.1,4.19,.1,oak)
  for(const y of [-3.44,-2.26,-.82,.82,2.26,3.44]) {
    const end=Math.sqrt(4.14**2-y*y)
    box([0,y],z-.34,end*2,.25,.245,0,beam)
    for (const side of [-1,1]) {
      const p=[end*side,y]
      // Read the empty socket on the inner wall face, flush with its tangent.
      const a=Math.round(angle([0,0],p)/15)*15
      const t=at([0,0],...p,-a)[1]
      box(at(radial(a,throat-.008),0,t,a),z-.36,.033,.301,.277,a,{...dark,phase:'present'})
      box(p,z-.49,.62,.44,.126,0,grey)
    }
  }
}
for(const x of [-.31,.31])incline([x,-.91],[x,.26],0,hearthFloor+.19,.09,.113,beam)
for(let i=0;i<11;i++) box([0,-.91+.105*i],.27+i*.319,.693,.086,.08,0,oak)
const hatch=[-.02,.62]
box(hatch,hearthFloor,1.19,.09,1.13,0,beam)
for(const x of [-.38,.38])box([x,.56],hearthFloor+.06,.12,.064,.87,0,iron)

// Furnished window recesses. Compare the empty seat to the conjectural timber
// shutters folded back against the reveal. No glass is assumed.
for(const [a,openings] of keepSectors.entries()) {
  for(const [sill,h,width] of openings) {
    if(h!==1.72)continue
    const floor=sill<upper?hearthFloor:upper
    const c=(u,v)=>at(radial(a,4.13),u,v,a)
    box(c(-.12,0),sill-.2,.59,width+.32,.2,a,grey)
    for(const side of [-1,1]) {
      box(c(-.27,.66*side),floor-.22,.98,.4,.22,a,slate)
      box(c(-.41,.66*side),floor,1.23,.44,.401,a,slate)
      box(c(-.41,.66*side),floor+.4,1.31,.51,.112,a,grey)
      box(c(-.13,side*.697),sill,.084,.44,h,a,oak)
      for(const lift of [.28,1.4]) box(c(-.186,side*.697),sill+lift,.033,.42,.068,a,iron)
    }
  }
}

// Hearth backs, carved corbels and stone hoods. The two surviving fireplaces are
// documented, their angular positions, dimensions and surrounds approximated.
for (const z of [hearthFloor,upper]) {
  const face=0
  const p=(u,v)=>at(radial(face,3.74),u,v,face)
  box(p(-.26,0),z,1.47,2.15,.118,face,grey)
  box(p(.18,0),z+.118,.49,1.54,1.36,face,dark)
  for(const side of [-1,1]) {
    box(p(-.07,side*.85),z+.118,1.01,.32,1.32,face,grey)
    box(p(-.22,side*.86),z+1.43,1,.38,.22,face,grey)
  }
  for (let j=0;j<6;j++)
    box(p(-.19+.043*j,0),z+1.65+.16*j,1.21-.097*j,2.21-.19*j,.16,face,j%2===0?grey:slate)
  box(p(.1,0),z+2.61,.68,1.01,z===upper?2.99:1.37,face,slate)
  for(let i=0;i<3;i++)box(p(-.34,0),z+.13+i*.105,.16,1.11,.12,face+i*14,beam)
}
console.log('Keep circulation and domestic detail',parts.length)

// A few details of occupation. The whole arrangement can be removed in one
// phase change. Nobody is assigned to a room, including the historical captive.
function board(p,angle,z,length) {
  const loc=(u,v)=>at(p,u,v,angle)
  box(p,z+.74,length,.89,.084,angle,oak)
  for(const u of [-length*.38,length*.38]) {
    box(loc(u,0),z+.02,.19,.74,.74,angle,beam)
    box(loc(u,0),z,.34,.88,.089,angle,beam)
  }
  box(loc(0,.83),z+.44,length*.89,.37,.082,angle,oak)
  for(const u of [-length*.33,length*.33])box(loc(u,.83),z,.19,.32,.45,angle,beam)
  for(const u of [-length*.3,0,length*.3]) {
    roundel(loc(u,.04),z+.824,.147,.055,clay)
    roundel(loc(u,-.246),z+.824,.082,.163,oak)
  }
}
board([-1.68,-1.64],-33,hearthFloor,2.58)
board([-.29,-1.44],-24,upper,2.16)
for(const [x,y] of [[-2.73,.29],[-2.67,-.45],[-3.31,-.1]]) {
  roundel([x,y],hearthFloor,.34,.79,oak)
  for(const h of [.13,.61])roundel([x,y],hearthFloor+h,.357,.066,iron)
}
// Set a chest and iron fittings against the upper wall clear of the stair landing.
const chest=(u,v)=>at(radial(208,3.23),u,v,208)
box(chest(0,0),upper,.79,1.43,.55,208,beam)
box(chest(0,0),upper+.55,.85,1.47,.087,208,oak)
for(const v of [-.47,.47]) {
  box(chest(-.407,v),upper+.03,.034,.086,.61,208,iron)
  box(chest(0,v),upper+.637,.86,.085,.021,208,iron)
}
for(const z of [hearthFloor,upper]) {
  for(const a of [75,106,281]) {
    box(radial(a,4.04),z+.69,.23,.14,.72,a,beam)
    box(radial(a,3.81),z+1.33,.54,.19,.11,a,beam)
    roundel(radial(a,3.62),z+1.44,.081,.22,{material:'plaster',colour:'#c6b080',phase:'past'})
  }
}
// A short open stair hood on the western rim, where the last steps turn onto
// the wall walk. No claim about the exact profile of the original tower roof.
for (const a of [142,158]) {
  box(radial(a,5.35),15.71,1.67,.23,1.56,a,before)
}
make('roof',radial(150,5.35),17.27,1.96,2.19,.76,150,greyRoof)
// Low piles of slate follow surviving wall heads on the western approach.
for (let i=0;i<26;i++) {
  const y=.44+i*.496, x=-16.4+.14*y
  box([x-.82-.58*rand(),y],-.04,.38+.31*rand(),.2+.29*rand(),.08+rand()*.18,rand()*70,now)
}
// Protect the roof access gap and separate the rectangular hearth from the
// timber floor. Substantial roof ties are part of the reconstruction only.
for(const v of [-2.87,-1.45,0,1.45,2.87])
  box([0,v],roof-.44,2*Math.sqrt(4.17**2-v*v),.22,.28,0,beam)

// The broadest surviving dry courses at the gate break and the northern return.
// Offset them by small amounts instead of aligning a neat stack of cut blocks.
for(const [a,b,side] of [
  [[-16.4,.2],[-14.4,14.42],1],
  [[-20.5,-18],[-19.36,-12.35],-1]
]) {
  const {rotation,length,point}=span(a,b)
  for(let i=0;i<3;i++) {
    let s=0
    while(s<length-.24) {
      const w=Math.min(.81+rand()*.85,length-s)
      box(point(s+w*.5,side*(.46+rand()*.06)),i*.132,w-.025,.23,.122,rotation,rand()>.5?slate:dry)
      s+=w
    }
  }
}
// Corner stones return over the rough entrance wall heads. A radial seat and a
// small stone platform link the last surviving stair to the conjectural hood.
for(const a of [142,158])box(radial(a,5.23),14.03,1.52,.331,1.7,a,before)
box(radial(150,6.05),15.48,.55,1.81,.22,150,before)

const camera=(key,eye,look)=>({key,eye:addZ(eye),look:addZ(look)})
const views=[
  camera('pass',[-79,-51,51],[-7.2,12,3.5]),
  camera('slabs',[-23.24,-4.67,2.31],[-13.15,7.65,3.41]),
  camera('hall',[...hall(5.34,.22),1.76],[...hall(-3.87,-.2),2.19]),
  camera('thread',[-8.27,30.24,5.65],[-2.4,1.37,7.21]),
  camera('threshold',[-7.94,16.82,3.42],[-.41,5.64,5.22]),
  camera('sockets',[2.12,.54,5.88],[-.63,-.2,3.56]),
  camera('turn',[...stairWall(1.65,.4),5.02],[...stairWall(4.95,-.16),4.61]),
  camera('seats',[-1.36,1.78,9.11],[2.12,-2.1,9.24]),
  camera('timber',[47,54,37],[-5.42,11.35,3.3])
]
const scene={finish:'castle',terrain:true,ground:'#859668',parts,views,groves}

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
for(const key of ['past','present']) {
  const phase=parts.filter(p=>!p.phase||p.phase===key)
  for(const view of views) {
    for(const k of [1,1.08,1.13]) {
      const eye=view.eye.map((n,j)=>view.look[j]+(n-view.look[j])*k)
      const hit=phase.find(p=>atPoint(p,eye))
      assert(!hit,key+' camera '+view.key+' at '+k+' in '+JSON.stringify(hit))
    }
  }
  for(const [a,b,z] of [[[0,3.8],[0,7.47],hearthFloor+1.58],[hall(3.64,-5),hall(3.64,5),1.58]]) {
    const {point,length}=span(a,b)
    for(const side of [-.28,0,.28])for(let u=0;u<length;u+=.08) {
      const eye=addZ([...point(u,side),z])
      const hit=phase.find(p=>atPoint(p,eye))
      assert(!hit,key+' obstruction at '+eye+' in '+JSON.stringify(hit))
    }
  }
}
const chapters=parseGuide(readFileSync(path('guide.md'),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
checkTerrain(terrain)
checkScene(scene,chapters)
for(const [file,content] of [['terrain.json',terrain],['scene.json',scene]]) {
  const json=JSON.stringify(content)+'\n'
  if(process.argv.includes('--check'))assert(readFileSync(path(file),'utf8').replaceAll('\r\n','\n')===json,file+' needs regenerating')
  else writeFileSync(path(file),json)
}
siteRecord(fileURLToPath(path('site.json')).replace(/[/\\]site\.json$/,''))
console.log('Dolbadarn ·',parts.length,'parts,',views.length,'views, camera and through-opening checks passed in both eras')
