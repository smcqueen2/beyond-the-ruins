// Dolbadarn · about 1260. See the site notes for evidence, phasing and limits.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {parseGuide,siteRecord} from '../community/content.mjs'
import {setting} from './relief/setting.mjs'
import {fileURLToPath} from 'node:url'

const dir = new URL('../../sites/dolbadarn/',import.meta.url)
const path = name=>new URL(name,dir)
const parts = [], rad=Math.PI/180, round=n=>Math.round(n*1000)/1000
const base = 33.4, hearthFloor = 3.6, upper = 7.59, roof = 13.36
const cos = a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const at = ([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const radial = (a,r)=>[r*cos(a),r*sin(a)]
const angle = ([x,y],[u,v])=>Math.atan2(v-y,u-x)/rad
const dist = ([x,y],[u,v])=>Math.hypot(u-x,v-y)
const addZ = ([x,y,z])=>[x,y,z+base].map(round)
let seed = 1260
const rand = ()=>((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

// Cadw 21854 distinguishes the tight courses of the drum from the dry curtain.
const slate = {material:'coursed',colour:'#87858c'}
const ashlar = {material:'coursed',colour:'#a6a19a'}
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
// Use an interpreted flat crest under the castle and join the flank to the
// generalised Welsh DTM. A nominal shift puts the lakes just above low returns.
// The modern surface includes quarrying, roads and altered water margins.
function shoulder(x,y) {
  const edge=Math.max(0,distanceToSpur(x,y)-1.8)
  const grain=.12*Math.sin(.68*x+.39*y)+.14*Math.cos(.35*x-.27*y)
  return base-edge*(.68+grain)
}
const terrain={
  size:257,step:1.26,crs:'EPSG:27700',east:258603,north:359793,datum:0,
  source:'Beyond the Ruins · interpreted crest centred near Cadw 21854. Nominal 104 m shift, no historic level implied.'
}
setting(terrain,'dolbadarn',shoulder,{
  start:14,end:54,level:104,
  shape(x,y,h) {
    const t=clamp((distanceToSpur(x,y)-1.8)/16)
    return shoulder(x,y)+(h-shoulder(x,y))*t*t*(3-2*t)
  }
})
terrain.source=terrain.source.replace('shore and tidal levels','lake margins')
make('floor',[0,0],-base-.62,2278,2278,.37,0,{material:'water',colour:'#416977'})
const groves=[
  [-43,26,8,6],[-34,54,7,7],[-27,68,9,7],[-59,24,7,5],[-65,19,9,9],
  [-47,10,7,5],[-34,-10,5,4],[-39,-24,5,8],[-30,-42,9,5],[-23,-46,6,7],
  [-13,-52,7,8],[1,-38,6,5],[10,-26,7,6],[15,-15,6,5],[25,9,7,7],[23,22,6,6],
  [16,42,7,9],[12,54,9,8],[1,66,9,6],[0,81,9,10],[12,87,9,7],[26,83,8,6],
  [-98,-29,12,11],[-109,3,9,8],[-117,7,11,9],[-87,-71,10,7],[-51,-78,12,9],
  [-6,-115,10,7],[-19,-105,12,9],[83,-13,11,8],[111,-31,9,10],[51,29,10,7],
  [-132,81,34,10],[-152,91,29,12],[-183,106,45,10],[-131,29,27,11],
  [-199,-42,39,11],[-98,-132,33,9],[61,-93,28,9],[128,-141,39,10],
  [59,201,31,9],[145,214,41,11],[281,204,40,10],[376,217,43,10],
  [-201,242,52,12],[-313,235,62,11],[-418,140,60,11],[-354,-132,66,10]
]

// Each surviving wall has uneven top courses. A gap interrupts every layer.
function run(a,b,top,d=.98,passages=[],later=false) {
  const {length,point,rotation}=span(a,b)
  let start=0
  function solid(lo,hi,ceiling=top) {
    if(hi-lo<.05)return
    const mid=point((lo+hi)/2), full=hi-lo
    box(mid,-.48,full,d,.81,rotation,later?now:dry)
    // A continuous lost upper wall leaves space in the mobile budget for
    // individual stones in the ruin, without coincident faces in either era.
    if(!later) box(mid,.33,full,d,ceiling-.33,rotation,before)
    const n=Math.ceil(full/1.28)
    for(let i=0;i<n;i++) {
      const rise=.12+.34*rand()
      const p=point(lo+full*(i+.5)/n)
      box(p,.33,full/n,d*(.91+.06*rand()),rise,rotation,now)
      if(rand()<.51) box(at(p,0,.08*(rand()-.5),rotation),.33+rise,full/n*.9,d*.82,.155,rotation-4+rand()*8,
        {...now,broken:true})
    }
    if(!later && ceiling===top)box(mid,top,full,d+.09,.14,rotation,oldTrim)
  }
  for(const [u,w,h,sill=0] of passages) {
    const lo=u-w/2,hi=u+w/2
    assert(lo>start && hi<length,'Gap outside wall '+a)
    solid(start,lo)
    if(sill)solid(lo,hi,sill)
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
  // These small lights in the upper rooms are conjectural. Pierce the
  // lost wall only. Preserve an unbroken low course beneath each opening.
  run(p(-dx,-dy),p(-dx,dy),level,.98,[[dy,.45,level-.39,level-1.37]])
  box(p(-dx-.04,0),level-1.49,1.32,.79,.12,rot,oldTrim)
  make('roof',center,level+.14,w+1.43,d+1.36,1.72,rot,greyRoof)
  box(center,level+1.81,w+1.51,.22,.19,rot,beam)
  box(center,2.58,w,d,.19,rot,oak)
}
lodge([-18.36,-21.34],8.5,4.96,-15,4.77)
lodge([-16.45,18.47],6.94,7.96,-12,5.16)

// Proposed patterns of wear inside the ridge. Keep the routes off the
// cliff edge and away from the later east building. Vary the joins in height.
const pathMaterial={material:'path',colour:'#b59e7a',phase:'past'}
const track=[[-24.4,-6.5],[-16.8,-5.8],[-10.23,-2.1],[-8.65,2.6],[-8.66,11.5],
  [-8.17,20.73],[-6.19,28.21],at([-10.85,37.92],3.64,-4.17,21)]
for (let i=1;i<track.length;i++)
  lintel(track[i-1],track[i],-.048,2.47-.04*i,.073+.002*(i%2),pathMaterial,.7)
// Bury the low end just below the sloping ground. The wear fades into grass.
incline([-26.6,-7.14],track[0],-1.06,-.534,2.36,.58,pathMaterial)
lintel([-10.33,-1.87],[-16.48,-18.88],-.048,1.71,.071,pathMaterial)
lintel([-8.22,19.95],[-15.54,22.28],-.048,1.65,.071,pathMaterial)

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
    roundel(hall(u,v),.837,.129,.026,clay)
    make('ring',hall(u,v),.863,.313,.313,.046,21,{...clay,thickness:.029})
    roundel(hall(u+.21,v-.14),.837,.075,.144,oak)
  }
}
const fire=hall(-1.77,0)
roundel(fire,.05,.85,.11,{...dark,phase:'past'})
for(let n=0;n<12;n++)box(at(fire,.84,0,n*30),.08,.24,.45,.15,n*30,oldTrim)
for(const a of [12,77,114])box(fire,.16+a*.0012,1.03,.13,.15,a,beam)
// A removable dining arrangement, including a pot on three iron legs,
// serving board and earthenware, gives a scale to the proposed hall.
for(const a of [32,151,273])incline(at(fire,.59,0,a),fire,.15,1.61,.049,.054,iron)
roundel(fire,.87,.017,.76,iron)
make('arch',fire,.67,.58,.046,.25,21,iron)
roundel(fire,.48,.246,.09,iron)
make('ring',fire,.57,.57,.57,.172,0,{...iron,thickness:.052})
box(hall(-6.99,.12),.86,.83,3.25,.103,21,oak)
for(const side of [-1,1]) {
  box(hall(-6.99,side*1.25),.046,.68,.19,.82,21,beam)
  incline(hall(-6.99,side*1.25),hall(-6.99,side*.64),.26,.85,.105,.107,beam)
  for(let i=0;i<4;i++)roundel(hall(-6.86,.92*side),.96+i*.048,.198,.051,clay)
}
function jug(p,z) {
  roundel(p,z,.138,.184,clay)
  roundel(p,z+.184,.106,.074,clay)
  make('ring',p,z+.258,.148,.148,.074,0,{...clay,thickness:.018})
  make('arch',at(p,.12,0,21),z+.095,.204,.033,.158,21,clay)
}
jug(hall(-6.77,-.05),.963)
jug(hall(.96,2.32),.837)
jug(hall(-3.03,-2.23),.837)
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
  if(a===90) {
    // A slot between the two arches lets a raised grille enter the upper
    // recess without projecting through a solid lintel.
    pierce(a,throat,4.79,cuts)
    pierce(a,4.79,5.53,cuts)
    pierce(a,5.53,5.77,[[hearthFloor,upper+1.8-hearthFloor,1.34,1.29]])
    pierce(a,5.77,outside,cuts)
    continue
  }
  if(cuts || [15,45,75,105,165,195,240,270,300,330].includes(a)) {
    for (const [lo,hi] of [[throat,4.79],[4.79,5.53],[5.53,outside]])pierce(a,lo,hi,cuts || [])
  } else {
    pierce(a,throat,outside,[])
  }
}
const parapet={...slate,phase:'past'}
for(let a=0;a<360;a+=15) {
  const top = 14.12 + .92*rand()
  const p=radial(a,5.42)
  if(a!==150) {
    box(p,14.06,1.672,1.66,top-14.06,a+90,slate)
    box(p,top,1.672,1.66,15.74-top,a+90,{...slate,phase:'past'})
  }
  const edge=radial(a,5.93)
  if(a!==150)box(edge,15.74,1.69,.68,.6,a+90,parapet)
  if(a%30===0&&a!==150) {
    box(radial(a,5.47),top,1.03,.86,.17,a+90,{...slate,broken:true,phase:'present'})
    box(edge,16.34,1.64,.72,.82,a+90,parapet)
    box(edge,17.16,1.71,.79,.1,a+90,{...ashlar,phase:'past'})
  }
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
  box(stairWall(4.1,s*.629),hearthFloor+k*.442,.25,.206,.433,120,k%2?ashlar:slate)
box(stairWall(4.1,0),hearthFloor+2.21,.33,1.59,.19,120,grey)
box(stairWall(4.31,0),hearthFloor-.22,1.03,1.45,.22,120,grey)
roundel([0,0],-.04,4.16,.12,{material:'earth',colour:'#90846c'})
const lowerPivot=radial(120,5.12), higherPivot=radial(150,5.12)
// Lighter illustrative wear keeps the shaded turn legible in both eras.
const wornStone = {...grey,colour:'#ccc8bf'}
const wornAshlar = {...ashlar,colour:'#bcbab5'}
const lowerCount=19, upperCount=32
for(let i=0;i<lowerCount;i++) {
  const a=299+i*15
  box(at(lowerPivot,.441,0,a),hearthFloor+.19*i,.85,.243,.19,a,i%3===0?wornStone:wornAshlar)
}
for(let i=0;i<5;i++) {
  const dz=i<2 ? hearthFloor+.19*(19+i) : upper+(i-2)*.2
  box(at(lowerPivot,.972+i*.193,0,225),dz,.229,.75,i<2 ? .19 : .2,225,wornStone)
}
for(let i=0;i<upperCount;i++) {
  const a=45-i*20
  // The ruined flight ends at the broken shell in this interpretation.
  // The number of lost treads is uncertain. No free-standing steps in the sky.
  const tread=i%4===0?wornStone:wornAshlar
  box(at(higherPivot,.343,0,a),upper+.6+i*.235,.64,.253,.235,a,
    i<25?tread:{...tread,phase:'past'})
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
for(let i=-3;i<=3;i++)box([i*.164,5.66],hearthFloor+1.98,.067,.08,2.95,0,iron)
for(let j=0;j<7;j++)box([0,5.66],hearthFloor+2.21+j*.42,1.23,.081,.062,0,iron)
box([0,5.66],hearthFloor-.14,1.66,2.89,.14,0,grey)

// View back through the entrance. The bar is stowed to one side of the
// opening and the door is folded against the opposite reveal. Ryder p.177
// records a drawbar. Brackets, boarded leaf, ironwork and storage are guesses.
const leaf=(x,y)=>[.46+x,4.65+y]
for(let i=-2;i<=2;i++)box(leaf(0,i*.214),hearthFloor+.012,.071,.209,2.091,0,oak)
for(const lift of [.27,1.71]) {
  box(leaf(-.043,0),hearthFloor+lift,.046,1.06,.12,0,iron)
  roundel(leaf(-.042,.54),hearthFloor+lift-.06,.045,.24,iron)
}
incline(leaf(-.068,-.46),leaf(-.068,.46),hearthFloor+1.71,hearthFloor+.26,.068,.104,beam)
const bar=radial(105,3.86)
box(bar,hearthFloor,.18,.165,1.82,105,oak)
for(const lift of [.53,1.51]) {
  for(const side of [-1,1])box(at(bar,.062,side*.12,105),hearthFloor+lift,.48,.055,.064,105,iron)
  box(at(bar,-.155,0,105),hearthFloor+lift,.058,.29,.064,105,iron)
}
box([0,5.66],upper+1.39,1.84,.196,.2,0,beam)
for(const x of [-.39,.39])box([x,5.66],upper+.82,.048,.052,.58,0,iron)
for (const [z,height,w] of [[hearthFloor,2.16,.77],[upper+.32,1.48,.75]]) {
  for(const dir of [-1,1])for(let j=0;j<5;j++)
    box([dir*(w+.11),6.233],z+height*j/5,.28+(j%2)*.105,.205,height/5-.012,0,ashlar)
}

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
      box(c(-.41,.66*side),floor+.4,1.31,.51,.112,a,ashlar)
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
  for(const a of [75,141,281]) {
    box(radial(a,4.04),z+.69,.23,.14,.72,a,beam)
    box(radial(a,3.81),z+1.33,.54,.19,.11,a,beam)
    roundel(radial(a,3.62),z+1.44,.081,.22,{material:'plaster',colour:'#c6b080',phase:'past'})
  }
}
// A short open stair hood on the western rim, where the last steps turn onto
// the wall walk. No claim about the exact profile of the original tower roof.
// Leave a side exit onto the walk. Close the outer face of the hood.
box(radial(158,5.35),15.71,1.67,.23,1.56,158,parapet)
box(radial(142,5.35),17.09,1.67,.23,.18,142,beam)
box(radial(150,6.13),14.06,.26,1.91,3.21,150,parapet)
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

// Low shelves of exposed rock at the grass margin of the approach.
// Position in the flat part of the shoulder so all bases are embedded.
for(const [x,y,a] of [[-22.37,-11.49,35],[-19.7,-3.22,12],[-21.44,3.24,7],[3.27,-5.19,41],[14.34,14.75,33]]) {
  for(let i=0;i<4;i++)make('column',at([x,y],.68*i-.86,rand()*.48,a),-.32,
    .68+rand()*1.21,.5+rand()*.58,.36+.31*rand(),a+rand()*17,{material:'rock',sides:6,colour:'#898680'})
}

const camera=(key,eye,look)=>({key,eye:addZ(eye),look:addZ(look)})
const views=[
  camera('pass',[-63,-47,38],[-6.8,12,-.4]),
  camera('slabs',[-23,-8.23,1.9],[-11,4.18,3.2]),
  camera('hall',[...hall(5.34,.22),1.76],[...hall(-3.87,-.2),2.19]),
  camera('thread',[-8.27,30.24,5.65],[-2.4,1.37,7.21]),
  camera('threshold',[-8.79,19.2,1.84],[-.42,5.32,5.26]),
  camera('drawbar',[-1.32,.09,5.17],[-.35,4.79,5.12]),
  camera('sockets',[2.12,.54,5.88],[-.63,-.2,3.56]),
  camera('turn',[...stairWall(1.65,.4),5.02],[...stairWall(4.95,-.16),4.61]),
  camera('seats',[-1.36,1.78,9.11],[2.12,-2.1,9.24]),
  camera('watch',[...radial(315,5.01),19.13],[8.57,3.14,15.22]),
  camera('timber',[47,54,37],[-5.42,11.35,3.3])
]
const scene={finish:'castle',terrain:true,ground:'#859668',parts,views,groves}

// Interpolate the same two triangles per cell as the viewer. Check the
// edges and centre of the supports, including the pitched approach.
function ground(x,y) {
  const {size,step,heights:h}=terrain
  const col=(size-1)/2+x/step,row=(size-1)/2-y/step
  const i=Math.floor(row)*size+Math.floor(col),a=col%1,b=row%1
  return a+b<1 ? h[i]*(1-a-b)+h[i+1]*a+h[i+size]*b :
    h[i+size+1]*(a+b-1)+h[i+1]*(1-b)+h[i+size]*(1-a)
}
for (const {type,material,at:p,size:[w,d],rotate,pitch=0} of parts) {
  if (p[2]>base || material==='water')continue
  if(type==='ring') {
    for(let a=0;a<360;a+=5)assert(ground(...radial(a,w/2))>=p[2]-.001,'Unsupported drum')
    continue
  }
  for(let i=0;i<=24;i++)for(const v of [-d/2,0,d/2]) {
    const u=w*(i/24-.5)
    const foot=at(p,u*cos(pitch),v,rotate)
    assert(ground(...foot)>=p[2]+u*sin(pitch)-.001,'Unsupported '+material+' at '+foot)
  }
}

// Test passage clearance in the real rotated parts, conservatively treating each
// arch as solid above springing height. No external renderer is needed.
function atPoint(part,[x,y,z]) {
  const [cx,cy,cz]=part.at,[w,d,h]=part.size
  const [u,v]=at([0,0],x-cx,y-cy,-part.rotate)
  const [X,Z]=at([0,0],u,z-cz,-(part.pitch||0))
  if(Z<=.001 || Z>=h-.001 || Math.abs(X)>w/2 || Math.abs(v)>d/2) return false
  if(part.type==='column' || part.type==='ring') {
    return Math.hypot(2*X/w,2*v/d)<1 && (!part.thickness || Math.hypot(X,v)>w/2-part.thickness)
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
  // Keep the way to the stair clear of the stowed bar. Check the centre
  // and both sides of each passage at three heights.
  for(const [a,b,z] of [
    [[0,2.87],[0,7.47],hearthFloor],
    [stairWall(2.14,0),stairWall(4.27,0),hearthFloor],
    [hall(3.64,-5),hall(3.64,5),0]
  ]) {
    const {point,length}=span(a,b)
    for(const side of [-.28,0,.28])for(const h of [.7,1.58,1.86])for(let u=0;u<length;u+=.08) {
      const eye=addZ([...point(u,side),z+h])
      const hit=phase.find(p=>atPoint(p,eye))
      assert(!hit,key+' obstruction at '+eye+' in '+JSON.stringify(hit))
    }
  }
  for(const side of [-1,1]) {
    const jamb=addZ([side*.86,6.21,hearthFloor+1.58])
    assert(phase.some(p=>atPoint(p,jamb)),key+' missing door jamb')
  }
  // Test the two west-facing lights above the low course in the lost walls.
  if(key==='past') for(const [center,w,a,z] of [
    [[-18.36,-21.34],8.5,-15,3.88],
    [[-16.45,18.47],6.94,-12,4.29]
  ])for(let d=-.72;d<=.72;d+=.04) {
    const eye=addZ([...at(center,-w/2+d,0,a),z])
    assert(!phase.some(p=>atPoint(p,eye)),'Blocked upper light at '+eye)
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
console.log('Dolbadarn ·',parts.length,'parts,',views.length,'views, support, camera and through-opening checks passed in both eras')
