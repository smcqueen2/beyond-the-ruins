// Castell Casnewydd, about 1450. See sites/newport/README.md for the plan
// comparisons, limits of the fabric model and reasons for the two water levels.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {siteRecord,parseGuide} from '../community/content.mjs'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {ringHeight,ringPoint} from '../heritage/rings.mjs'
import {entrance,portraitDistance,approaches} from '../heritage/newport/entrance.mjs'
import {bearing,onBoat,approach,dockTravel} from '../heritage/newport/river.mjs'
import {passage,passageDuration} from '../heritage/newport/passage.mjs'

const glazing=[]
const {CatmullRomCurve3,Vector3}=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))('three')
const folder=new URL('../../sites/newport/',import.meta.url)
const file=name=>new URL(name,folder)
const {cos,sin,hypot,atan2,abs,min,max,PI}=Math
const rad=PI/180, round=n=>Math.round(1000*n)/1000
// The plan runs along the river, upstream positive. Turn into grid axes once.
function move([x,y],u,v,a) {
  return [x+u*cos(a*rad)-v*sin(a*rad),y+u*sin(a*rad)+v*cos(a*rad)]
}
const world=([x,y,z])=>[...move([0,0],x,y,bearing),z].map(round)
const parts=[]
const finish=(material,colour,pastColour)=>({material,colour,...pastColour && {pastColour}})
const lost=({material,colour,pastColour})=>({material,colour:pastColour||colour,phase:'past'})
const stone=finish('stone','#9e8276','#b28c76'), trim=finish('coursed','#bab7a8','#e4d6b6')
const red=finish('coursed','#907b71','#b69580'), dark=finish('stone','#574a42')
const rubble=lost(stone), cream=lost(trim), russet=lost(red)
const remnantStone={material:'stone',colour:stone.colour,phase:'present'}
const ruin={...remnantStone,broken:true}
const oak=lost(finish('timber','#95613b')), beam=lost(finish('timber','#643e2c'))
const lead=lost(finish('metal','#4e5353')), brass=lost(finish('metal','#dfae59'))
const slate=lost(finish('slate','#586878')), tile=lost(finish('earth','#b96242'))
const linen=lost(finish('plaster','#f0dbac')), dye=lost(finish('plaster','#9c3432'))
const path=lost(finish('path','#af8760'))
function solid(type,p,z,w,d,h,a,s) {
  assert(min(w,d,h)>.001,'Invalid dimensions at '+p)
  parts.push({type,at:world([...p,z]),size:[w,d,h].map(round),rotate:round(bearing+a),...s})
}
const box=(x,y,z,w,d,h,s=stone,a=0)=>solid('box',[x,y],z,w,d,h,a,s)
function drum(x,y,z,r,h,s,sides=12,a=0) {
  solid('column',[x,y],z,r*2,r*2,h,a,{sides,...s})
}
function span([x,y],[u,v]) {
  const a=atan2(v-y,u-x)/rad
  return {a,len:hypot(u-x,v-y),at:(i,j=0)=>move([x,y],i,j,a)}
}
// The ends of a sloping beam are at the centres of its end faces.
function timber(p,q,w,h,s=beam) {
  const {a,len,at}=span(p,q), dz=q[2]-p[2],t=atan2(dz,len)
  box(...at((len+h*sin(t))/2),(p[2]+q[2]-h*cos(t))/2,hypot(len,dz),w,h,{...s,pitch:round(t/rad)},a)
}
function barrel(x,y,z,r=.39,h=.95) {
  drum(x,y,z,r,h,oak,14)
  for(const t of [.12,.8])drum(x,y,z+h*t,r+.013,h*.075,lead,14)
}
function table(x,y,z,w,d) {
  box(x,y,z+.73,w,d,.1,oak)
  for(const yy of [y-d*.36,y+d*.36]) {
    box(x,yy,z,w*.7,.15,.74,beam)
    box(x,yy,z,w*.97,.22,.1,beam)
  }
  box(x,y,z+.23,.12,d*.88,.13,oak)
}
function hearth(x,y,z,w,a=0) {
  const slab=(u,v,rise,depth,width,h,s=trim,angle=0)=>
    box(...move([x,y],u,v,a),z+rise,depth,width,h,s,a+angle)
  slab(0,0,0,.1,w,1.68,dark)
  slab(-.37,0,0,1.05,w+.32,.1)
  for(const sign of [-1,1]) {
    slab(-.18,sign*w/2,0,.52,.26,1.55)
    slab(-.24,sign*w/2,1.43,.66,.38,.21)
  }
  slab(-.25,0,1.63,.71,w+.54,.26)
  slab(-.19,0,1.89,.59,w+.14,.93,russet)
  for(let i=-1;i<=1;i++)slab(-.43+i*.15,0,.1,.16,w*.73,.14,beam,i*7)
}

// Usk, tidal margin, the dock cut and three landward arms of the ditch.
// The river banks and the distant hills are sketches, not survey elevations.
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
const north=x=>28.4+.155*(x+14)
// Morgan, p. 277. About 46 ft from the Usk arch to the inner landing.
const landing=-7.4
function ground(e,n) {
  const [x,y]=move([0,0],e,n,-bearing)
  const f=sin(.31*x+.22*y)+.6*sin(.46*y-.19*x)+.31*cos(.91*x-1.2*y)
  const far=smooth((max(abs(x),abs(y))-65)/90)
  const bank=3.8+far*(14*sin(.023*y)+25*sin(.008*y))+.45*f
  const river=min(x-bank,134+17*sin(.025*y)-x)
  const channel=smooth((x-landing+1.4)/1.8)*smooth((4.1-abs(y))/1.65)
  const low=max(channel,smooth((river+3.2)/6.5))
  // Knight fig. 1 shows the ditch returning to the Usk on both sides.
  // Bend the inner bank around the foot of each tower, and flare the
  // opposite bank towards the river. Continue the cuts into the riverbed
  // so the grid cannot leave a causeway across either mouth at low tide.
  const west=max(-65.8-x,(-x-y-81)*.707), garden=north(min(-14,x))
  const inner=max(west,y-max(garden,32.25+min(0,x+4.3)),
    -y-max(25.7,31.25+min(0,x+4.3)))
  const outer=max(west,y-garden,-25.7-y)
  const flare=3.7*smooth((x+12)/17)
  const ditch=smooth((inner-1)/4)*smooth((16+flare-outer+.21*f)/4)*smooth((16-x)/6)
  const hills=far*(1.9+1.2*f+(14+10*sin(.033*y+.022*x)+6*cos(.014*y-.024*x))
    *smooth((abs(x-59)-75)/110))
  // Do not carry the noise from the distant hills into the channel.
  // Otherwise their peaks break through the broad water sheet as islands.
  // Blend the two slopes into a rounded riverbank at the mouths.
  const bed=low+ditch-low*ditch
  const z=-.12+.046*f + hills*(1-bed) - 4.9*bed
  const r=max(abs(e),abs(n))
  return round((1-smooth((r-530)/165))*z)
}
const grid={crs:'EPSG:27700',east:331161,north:188460,datum:0,
  source:'Original illustration of the Usk and castle ditch, nominal centre at Coflein 93389. Relative levels, planting and both tides are conjectural.',
  licence:'CC BY-SA 4.0',size:257,step:1,heights:[],rings:[]}
for(let row=128;row>=-128;row--)for(let col=-128;col<=128;col++)grid.heights.push(ground(col,row))
for(let radius=136;radius<700;radius+=16) {
  grid.rings.push({radius,heights:Array.from({length:1024},(_,i)=>ground(...ringPoint(256,i,radius)))})
}
const groves=[
  [-29,62,10,8],[-30,48,7,6],[-43,56,13,10],[-61,47,9,11],[-83,39,14,9],
  [-96,21,10,8],[-110,6,15,11],[-97,-12,8,9],[-85,-31,9,9],[-70,-55,10,6],
  [-41,-62,7,10],[-16,-68,8,7],[-20,-65,6,7],[-8,79,13,9],[-22,99,19,10],
  [-69,95,26,12],[-97,79,21,9],[-123,34,18,12],[-133,-36,20,8],[-85,-90,15,11],
  [163,-77,18,11],[153,-24,17,8],[171,4,22,9],[171,39,16,9],[171,77,26,14],
  [159,127,30,13],[143,-130,17,9],[-60,150,35,12],[-156,110,28,13],[-135,-126,34,12],
  [-184,16,37,16],[-213,93,39,15],[-202,-102,35,14],[215,-11,32,13],[264,116,53,16],
  [204,-136,40,17],[-180,204,51,15],[-112,-197,38,13],[165,218,32,15]
].map(([x,y,r,h])=>[...move([0,0],x,y,bearing).map(round),r,h])
// The two water sheets meet the terrain below datum, behind the bends.
for(const [phase,z] of [['past',-1.65],['present',-3.45]]) {
  box(44,0,z-.16,270,1200,.16,{material:'water',colour:'#476969',phase})
}

// Wall sections in a local frame. Openings run through the full thickness.
// Each cut has a centre, overall width, sill, springing, rise and optional
// mullions. One part spans the distance between consecutive bays.
function wall(p,q,bottom,top,d,cuts=[],mat=stone,courtFacing=false) {
  const {at,len,a}=span(p,q)
  const dress=mat.phase?cream:trim
  // Slightly bed the masonry in its neighbours. Millimetre-rounded
  // positions can otherwise leave pinholes in rotated window reveals.
  const add=(x,z,w,h,s=mat,depth=d)=>box(...at(x),z-.003,w+.006,depth,h+.006,s,a)
  let end=0
  for(const [x,w,sill,spring,rise,bars=0] of cuts) {
    const left=x-w/2
    assert(left>=end && spring+rise<=top && bottom<=sill,'Bad opening on '+p+' to '+q)
    if(left>end)add((end+left)/2,bottom,left-end,top-bottom)
    if(bottom<sill)add(x,bottom,w,sill-bottom)
    if(spring+rise<top)add(x,spring+rise,w,top-spring-rise)
    const jamb=rise?min(.1*w,.24*rise):min(.22,w*.14)
    if(rise)solid('arch',at(x),spring,w,d+.066,rise,a,dress)
    else add(x,spring-.19,w+.15,.19,dress,d+.095)
    for(const side of [-1,1])add(x+side*(w-jamb)/2,sill,jamb,spring-sill,dress,d+.071)
    if(sill>bottom+.15)add(x,sill-.14,w+.25,.14,dress,d+.21)
    if(bars) {
      // The missing stone tracery is suggested by inset pairs of cusped lights.
      // Only the mullioned rooms. The east-facing range runs upstream,
      // the court-facing openings and the western return face the yard.
      glazing.push(pane(world([...at(x),sill]),bearing+a+(courtFacing?0:180),w,spring-sill,rise))
      const aperture=w-2*jamb, n=bars+1
      for(let i=1;i<n;i++)add(x+aperture*(i/n-.5),sill,.11,spring-sill+.09,cream,.34)
      for(let i=0;i<n;i++)solid('arch',at(x+aperture*((i+.5)/n-.5)),spring-.41,
        aperture/n,.32,.49,a,cream)
    }
    end=x+w/2
  }
  if(end<len)add((len+end)/2,bottom,len-end,top-bottom)
}
function band(p,q,z,d,h,s=trim) {
  const {len,at,a}=span(p,q)
  box(...at(len/2),z,len,d,h,s,a)
}
function crest(p,q,z,d,n) {
  const {len,at,a}=span(p,q)
  for(let i=0;i<n;i++)box(...at(len*(i+.5)/n),z,len*.56/n,d,.78,russet,a)
}
function chimney(x,y,z,h) {
  box(x,y,z,1.28,1.76,h,rubble)
  box(x,y,z+h-.36,1.4,1.9,.16,cream)
  for(const side of [-1,1]) {
    drum(x,y+.42*side,z+h,.41,.71,russet,8)
    drum(x,y+.42*side,z+h+.59,.46,.19,cream,8)
  }
}

// The two terminal towers. A square foot narrows into the angled faces.
// Incline each spur into the squared foot below and the angled face above.
function endTower(y,south) {
  // Knight fig. 2 and pp. 33, 36. Only the south lodging has rooms on
  // three levels. Its third spur faces south-west, away from the river.
  const centre=[0,y], r=4.28, base=-5.32, standing=south?13.3:11.84, high=south?14.25:12.45
  box(0,y,base,10,10,-base,red)
  for(const angle of south?[-135,-45,45]:[-45,45]) {
    const corner=(r,z)=>[...move(centre,r,0,angle),z]
    timber(corner(5.26,-.23),corner(4.33,7.59),2.12,1.43,stone)
  }
  // A single octagonal course per level keeps the string continuous at
  // the corners. Measure its radius normal to the flat face.
  const course=(z,r,t,h,s)=>{
    const diameter=2*r/cos(PI/8)
    solid('ring',centre,z,diameter,diameter,h,22.5,{...s,thickness:t,sides:8})
  }
  if(south) {
    course(8.31,5.07,.16,.14,trim)
    course(high-.27,5.18,1.02,.32,cream)
    course(high+.05,5.16,.69,.63,russet)
  }
  const crown=south?[.28,.64,.42,.29,.21,.37,.24,.19]:[.65,.33,.44,.18,.22,.29,.35,.91]
  for(let i=0;i<8;i++) {
    const a=i*45, at=(u,v)=>move(centre,u,v,a)
    const half=2.09
    if(!south&&(i===3||i===5))continue
    // The two landward corners of the north tower are square. Return
    // its side walls to the back wall, with a door into the hall.
    const left=!south&&i===6?-5.02:!south&&i===4?-3.54:south&&i===3?-1.17:-half
    const right=!south&&i===2?5.02:!south&&i===4?3.54:half
    const p=at(r,left), q=at(r,right), length=right-left
    const cuts=[]
    if(south) {
      // Return the string only along the exposed faces. A complete ring
      // here would run across the stairs at head height.
      if(i!==2&&i!==3)band(at(4.99,-half),at(4.99,half),3.82,.2,.17,trim)
      if(i===0||i===6)cuts.push([half,.86,1.2,2.45,.48],[half,1.84,5.12,6.78,1.04,1])
      if(i===2)cuts.push([half+1.1,1.94,.79,4.22,.73])
      if(i===0||i===4||i===6)cuts.push([half,1.76,9.33,11.19,.93,1])
    } else {
      if(i===6)cuts.push([2.92,1.49,4.05,6.12,.65])
      if(i===0||i===2)cuts.push([half,1.39,4.86,6.95,.58],[half,i===0?2.12:.93,9.14,10.76,.63])
      if(i===0) {
        // The wider upper four-light opening belongs to a later phase.
        for(const offset of [-.42,0,.42])box(r,y+offset,9.14,.35,.11,1.69,{...remnantStone,colour:trim.colour})
        for(const sign of [-1,1])box(r,y+sign*.62,9.14,1.47,.46,1.7,russet)
      }
      for(const [z,d,h,s] of [[3.82,1.62,.17,trim],[8.31,1.58,.14,trim],
        [high-.27,1.77,.32,cream],[high+.05,1.75,.63,russet]])band(p,q,z,d,h,s)
    }
    let bottom=0
    for(const cut of cuts) {
      const crown=cut[3]+cut[4]
      const top=crown<=4.05?4.05:crown<=8.6?8.6:standing
      wall(p,q,bottom,top,1.48,[cut],red)
      bottom=top
    }
    if(bottom<standing)wall(p,q,bottom,standing,1.48,[],red)
    band(p,q,standing,1.48,high-standing,russet)
    const n=length>4.2?2:1
    // The thin, squared returns on the north tower carry one row of
    // broken stones. Use a deeper bed on the exposed facets.
    for(let j=0;j<n;j++)box(...at(4.48,left+length*(j+.5)/n),standing,
      min(3.74,length/n-.14),n===2 ? .55 : .86,crown[i],ruin,a+90)
    crest(at(4.84,left),at(4.84,right),high+.68,.64,Math.round(length/2))
    if(south) {
      const angle=a+22.5, corner=d=>move(centre,d,0,angle)
      box(...corner(3.75),11.81,.57,.46,.66,trim,angle)
      box(...corner(3.68),12.36,.65,.57,.18,trim,angle)
      timber([...corner(3.5),12.49],[0,y,13.74],.23,.29)
    }
  }
  for(const z of [4.05,8.6,high-.21]) {
    if(south&&z===4.05) {
      // Leave a stairwell beneath the gallery doorway. Keep the joists
      // and floorboards out of the descending visitor's headroom.
      box(0,y-1.08,z-.18,7.09,4.92,.18,oak)
      box(-2.78,y+2.46,z-.18,1.53,2.17,.18,oak)
      box(1.76,y+2.46,z-.18,3.57,2.17,.18,oak)
      for(const v of [-1.86,1.28])box(0,y+v,z-.45,7.31,.24,.28,beam)
      continue
    }
    solid('column',centre,z-.18,8.6,8.6,.18,22.5,{...oak,sides:8})
    if(!south)box(-2.75,y,z-.19,1.95,7.26,.184,oak)
    if(south||z>4.05)for(const t of [-1.85,0,1.85])box(0,y+t,z-.45,t?6.86:7.5,.22,.28,beam)
  }
  solid('cone',centre,high-.21,9.25,9.25,2.34,22.5,{...slate,sides:8})
  if(south) {
    // The fireplace and the household staged round it are separate phases.
    const corner=d=>move(centre,d,0,45)
    hearth(...corner(3.53),8.6,1.68,45)
    box(...corner(3.48),10.49,.2,1.28,2.8,red,45)
    box(...corner(3.48),13.29,.41,1.19,2.59,russet,45)
    box(...corner(3.48),15.87,.6,1.4,.19,cream,45)
    table(.07,y-.41,8.6,1.01,2.86)
    box(.07,y-.41,9.43,1.04,1.54,.025,dye)
    box(.07,y-.41,9.46,.53,.43,.025,linen,-15)
    drum(.22,y-.75,9.46,.102,.18,brass)
    for(const t of [-1.04,1.13]) {
      box(t,y-.42,9.03,.37,2,.11,oak)
      for(const k of [-1,1])box(t,y-.42+k*.78,8.6,.32,.18,.43,beam)
    }
    // Small stair projection on the north-west return.
    box(-5.47,y+2.45,-5.32,3.36,3.36,16.95)
    box(-5.47,y+2.45,11.63,3.36,3.36,2.82,rubble)
    solid('roof',[-5.47,y+2.45],14.45,3.72,3.72,1.18,90,slate)
  } else {
    box(-6.16,y,-5.32,3.1,5.08,11.36,rubble)
    solid('roof',[-6.16,y],6.04,5.44,3.76,1.52,90,slate)
  }
}
endTower(30.25,false)
endTower(-29.25,true)

// Hall and ante-room. The hearth occupies the pier between the tall lights.
// Set the transverse arch bed just below the level of the hall boards.
const hallCuts=[[2.01,1.9,4.92,7.12,1.19,1],[8.72,2.26,4.85,7.23,1.38,1],
  [16.72,2.26,4.85,7.23,1.38,1]]
wall([0,5.3],[0,25.97],-4.94,9.18,1.48,hallCuts)
for(const z of [-.85,2.22,3.97])box(0,15.66,z,1.51,20.69,.21,trim)
for(let i=0;i<10;i++)box(.11,6.33+i*2.06,9.18,2.06,1.19,.24+.46*abs(sin(i*3.8)),ruin,90)
box(0,15.65,9.18,1.48,20.7,.56,rubble)
crest([.34,5.35],[.34,25.9],9.74,.58,10)
hearth(-.78,18.03,4.05,2.26)
chimney(.07,18.03,8.7,4.42)
for(const y of [14.02,22.02])for(const s of [-1,1])
  box(-.98,y+s*.93,4.05,1.36,.44,.45,trim)
const courtWall=-10.15
wall([courtWall,5.03],[courtWall,25.94],-.52,4.05,1.02,[
  [4,1.75,.03,2.23,.58],[10.51,1.07,.96,1.94,.47],[17.6,1.92,.03,2.22,.71]],rubble)
wall([courtWall,5.03],[courtWall,25.94],4.05,9.69,1.02,[
  [3.88,1.48,4.94,6.04,.72],[9.71,2.37,4.94,7.03,1.32,1],
  [14.25,2.37,4.94,7.03,1.32,1],[18.49,1.51,4.94,6.09,.58]],rubble,true)
// The tower's south face and the former hall lining both lay at 25.23.
// Project the reconstructed lining, including the doorway and cellar,
// 115 mm into the hall so the two materials cannot fight for depth.
const hallEnd=25.6-.115
for(const y of [5.23,10.86,hallEnd]) {
  wall([-10.52,y],[-.45,y],-.51,4.04,.74,y===10.86?[[5,1.8,0,2.1,.8]]:[],rubble)
  wall([-10.52,y],[-.45,y],4.04,9.66,.74,y===hallEnd?[[8.42,1.49,4.05,6.12,.65]]:[[3,1.64,4.05,6.12,.65]],rubble)
}
box(-5.22,15.5,-.32,10.37,21,.33,cream)
solid('arch',[-5.19,18.21],2.24,9.84,14.81,1.62,0,rubble)
box(-5.1,15.51,3.86,9.93,20.95,.19,oak)
box(-5.21,7.85,3.51,9.33,5.89,.35,beam)
for(const y of [12.62,16.48,20.34,24.2]) {
  box(-5.17,y,9.01,10.23,.28,.33,beam)
  box(-5.17,y,9.34,.25,.25,3.81,oak)
  for(const s of [-1,1]) {
    timber([-5.17+4.8*s,y,9.24],[-5.17,y,13.08],.23,.27)
    timber([-5.17+4.61*s,y,7.73],[-5.17+2.94*s,y,9.1],.19,.2,oak)
  }
}
// Two inclined surfaces leave the timber roof open to the hall below.
for(const s of [-1,1])timber([-5.17+5.92*s,15.47,9.29],[-5.17,15.47,13.28],21.56,.22,slate)
box(-5.17,15.47,13.3,.29,21.57,.19,tile)
for(const y of [5.16,25.59])solid('roof',[-5.17,y],9.52,.75,10.6,3.72,90,rubble)
for(const y of [14.02,22.02])box(0,y,6.4,1.86,.39,.115,cream,90)
// Stores visible past the barrel-vault springing. Keep the middle aisle clear.
for(const y of [13.3,14.34,15.38,20.4,21.39,22.38,23.37])barrel(-2.51,y,.01,.45,1.13)
for(const y of [13.39,14.32,15.25,18.89,19.82]) {
  box(-7.92,y,.01,1.15,.88,.75,oak)
  for(const x of [-8.34,-7.5])box(x,y,.01,.09,.926,.79,beam)
}
for(const x of [-3.55,-6.61]) {
  table(x,18.08,4.05,1.04,9.22)
  box(x,18.08,4.88,1.085,8.51,.046,linen)
  for(const s of [-1,1]) {
    box(x+s*1.09,18.08,4.46,.38,8.56,.1,oak)
    for(const y of [14.29,18.07,21.87])box(x+s*1.09,y,4.05,.28,.19,.43,beam)
  }
  for(let i=0;i<5;i++) {
    const y=14.73+i*1.67
    drum(x-.14,y,4.926,.23,.038,oak)
    drum(x+.23,y+.18,4.926,.074,.15,tile)
  }
}

// The water gate projects beyond both flanking ranges. Model the recessed
// arch, a channel beneath it and a second, much taller opening overhead.
// The broken profile of the storey above the vault is illustrative. Use
// the sill as a limit on the lowest stretch of each former opening.
function remnant(p,q,heights) {
  const {len,at,a}=span(p,q)
  const w=len/heights.length
  for(const [i,h] of heights.entries())box(...at((i+.5)*w),11.53,w,.88,h,ruin,a)
}
remnant([5.97,-2.77],[5.97,2.77],[1.92,1.36,.71,.46,.29,.73,1.17])
remnant([-2.84,-5.37],[-2.84,3.16],[.49,.61,.95,.75,.62,1.27,.81,.72])
remnant([-3.39,-5.22],[4.77,-5.22],[.44,1.49,2.26,1.62,1.31,.73,.48,1.36])
remnant([-2.19,5.22],[4.77,5.22],[1.42,.71,.97,.59,.57,.48,.29])
for(const s of [-1,1]) {
  const y=5.05*s
  box(1.62,y,-5.32,9.87,1.47,8.53,red)
  box(1.62,y,3.21,10.32,1.65,.24,trim)
  wall([-3.33,y],[6.57,y],3.45,11.53,1.48,[[6.08,2.41,4.15,7.12,1.47]],stone)
  for(const z of [.59,9.21,10.92])box(1.62,y,z,9.93,1.51,.17,trim)
  wall([-3.33,y],[6.57,y],11.53,16.35,1.28,[[5.9,1.71,12.35,14.22,.94]],rubble)
  band([-3.42,y],[6.7,y],16.35,1.46,.24,cream)
  crest([-3.45,y],[6.69,y],16.59,.75,5)
  const yy=4.12*s
  box(6.05,yy,-5.19,2.98,2.94,5.95,red)
  drum(6.05,yy,.76,1.64,2.46,red,8,22.5)
  drum(6.05,yy,3.22,1.81,.25,trim,8,22.5)
  drum(6.05,yy,3.47,1.73,8.44,stone,8,22.5)
  // The two corners survive to different heights. A ragged lip on the
  // upstream side leaves a lower line than the broad turret downstream.
  const rise=s<0?1.73:.42
  drum(6.05,yy,11.91,1.73,rise,remnantStone,8,22.5)
  for(const [i,h] of (s<0?[.17,.49,.37,.15]:[.31,.22,.62,.74]).entries()) {
    const a=i*90+45
    box(...move([6.05,yy],.96,0,a),11.91+rise,1.42,.79,h,remnantStone,a+90)
  }
  drum(6.05,yy,11.91,1.73,5.61,rubble,8,22.5)
  drum(6.05,yy,17.51,1.85,.24,cream,8,22.5)
  solid('cone',[6.05,yy],17.75,3.69,3.69,1.89,22.5,{...slate,sides:8})
  for(const z of [4.68,13.82]) {
    const srf=z<10?trim:cream
    box(7.66,yy,z,.11,.62,1.47,srf)
    box(7.73,yy,z+.12,.046,.28,1.24,z<10?dark:lost(dark))
  }
  for(const z of [-.14,6.91,10.79])drum(6.05,yy,z,1.75,.17,trim,8,22.5)
  // Returned courses and inset jambs leave the passage through to the
  // dock clear. Run pale string mouldings up to each projecting turret.
  box(6.57,2.39*s,-4.99,.32,.34,5.68,trim)
  box(6.57,2.33*s,.5,.44,.59,.19,trim)
  box(6.51,1.77*s,4.11,.31,.43,3.74,trim)
  box(6.51,1.77*s,7.65,.43,.57,.2,trim)
  // Springing piers terminate beside the channel, clear of the boat.
  box(1.48,3.32*s,-5.17,8.64,2.45,8.3,stone)
  box(5.3,2.13*s,-2.76,.22,.17,5.13,dark)
}
wall([5.97,-4.31],[5.97,4.31],-5.21,3.39,1.23,[[4.31,4.93, -5.21,.69,2.17]],red)
// Leave the arch legible above a slightly recessed modern flood wall.
// Its profile and the top of the silt are illustrative (Knight, p. 34).
box(5.01,0,-5.32,.54,4.3,5.19,remnantStone)
box(1.55,0,-5.32,6.64,4.28,4.1,{...remnantStone,material:'earth',colour:'#645345'})
for(const z of [3.14,3.76,10.82])box(6.53,0,z,.23,5.48,.18,trim)
// The axial passage continues west (Knight fig. 2 and pp. 34–35).
// Carry the surviving vault through the piers, then into the lost range.
solid('arch',[1.28,0],.66,5.12,8.26,2.33,90,stone)
// Spring the wider inner bay from the side walls. A narrow tunnel here
// would leave the arch unsupported above the steps and the store.
solid('arch',[-6.48,0],.03,10.1,7.28,3.18,90,rubble)
box(1.61,0,2.99,9.75,10.48,.46,trim)
wall([5.87,-4.32],[5.87,4.32],3.45,11.53,1.27,[[4.32,3.72,4.11,7.85,2.27,2]])
wall([-2.72,-4.83],[-2.72,4.83],3.45,11.53,1.23,[[4.83,5.34,3.45,7.59,2.44]])
for(const x of [-2.72,5.87]) {
  wall([x,-5.09],[x,5.09],11.53,16.35,1.22,[[5.09,2.27,12.38,14.16,1.41,1]],rubble,x<0)
  box(x,0,16.35,1.38,10.33,.24,cream)
  crest([x,-5.1],[x,5.1],16.59,.78,5)
}
solid('roof',[1.58,0],15.68,10.34,9.78,2.83,90,slate)
for(const y of [-4.99,4.99])solid('roof',[1.58,y],15.73,1.13,9.41,2.71,90,rubble)
box(1.58,0,18.48,.29,10.37,.21,tile)
// West gable scar visible in the catalogue photograph. The adjoining
// roof and chamber vanish, leaving the arch and its weathering behind.
for(const s of [-1,1])timber([-3.36,4.49*s,10.33],[-3.36,0,11.35],.23,.2,trim)
drum(-3.21,4.49,-.55,1.52,12.26,red,8,22.5)
drum(-3.21,4.49,11.71,1.52,1.49,remnantStone,8,22.5)
drum(-3.21,4.49,13.08,1.57,.19,{...remnantStone,colour:trim.colour},8,22.5)
drum(-3.21,4.49,11.71,1.52,5.78,russet,8,22.5)
for(const z of [3.11,7.26,11.39,17.24])drum(-3.21,4.49,z,1.59,.22,z<12?trim:cream,8,22.5)
for(const z of [1.09,5.47,9.42,13.73])box(-4.62,4.49,z,.064,.33,1.17,z<11?dark:lost(dark))
solid('cone',[-3.21,4.49],17.49,3.64,3.64,2.43,22.5,{...slate,sides:8})
wall([-10.25,-5.25],[-10.25,5.22],-.58,9.85,1.13,[[1.83,1.79,3.45,5.68,.89],
  [5.25,2.79,.01,2.05,1.14],[8.22,1.59,4.46,6.41,.96,1]],rubble,true)
box(-6.6,0,3.21,7.5,10.28,.24,oak)
// Morgan pp. 277–279, S. Keep the court dry behind the landing. A low
// store opens to the north, opposite the stair on the south side. The
// position of the treads against each tide is an interpretation.
box((landing-10.675)/2,0,-5.3,10.675+landing,10.38,5.33,cream)
for(const s of [-1,1])box((landing-2.8)/2,3.64*s,-5.29,-2.8-landing,3.1,5.32,rubble)
solid('arch',[-6.55,3.49],1.98,3.72,7.45,1.23,90,rubble)
for(let i=0;i<16;i++)
  box(landing+.36*(i+.5),-1.51,-5.28,.36,1.2,5.31-(i+1)*.212,cream)
// A timber stair to the westward extension. Posts land in the yard, and
// a pair of raking strings carry the treads up to the doorway sill.
const rise=3.45/18
for(let i=0;i<18;i++)box(-17.92+.31*i,-3.42,rise*(i+1)-.09,.33,1.78,.09,oak)
box(-11.51,-3.42,3.28,2.06,1.82,.17,oak)
for(const side of [-1,1]) {
  const y=-3.42+side*.81
  timber([-18.14,y,-.17],[-12.37,y,3.397],.18,.25)
  timber([-17.92,y,1.12],[-12.65,y,4.39],.13,.11,oak)
  for(const i of [0,8,17])box(-17.92+.31*i,y,-.31,.15,.15,1.5+rise*i,beam)
  box(-12.38,y,-.31,.21,.21,4.76,beam)
  box(-11.6,y,4.32,2.17,.13,.12,oak)
  timber([-12.38,y,2.13],[-11.27,y,3.28],.14,.18)
  solid('door',[-11.39,side*1.45],.03,1.18,.12,2.18,-side*26,oak)
  for(const z of [.49,1.87])box(-11.39,side*1.45,z,1.14,.17,.097,lead,-side*26)
}
// Open boarded shutters at the upper lights.
for(const [y,z] of [[2.97,4.46],[8.91,4.94],[14.74,4.94]])for(const s of [-1,1]) {
  const x=y<5?-10.855:-10.70
  const v=y+s*(y===14.74?1.64:1.16)
  solid('door',[x,v],z,.73,.087,1.87,90,oak)
  for(const h of [.31,1.54])box(x,v,z+h,.143,.74,.09,beam)
}
for(const [x,y] of [[-11.27,3.44],[-11.38,4.31],[-12.07,3.92]])
  barrel(x,y,ground(...move([0,0],x,y,bearing))-.02)
solid('roof',[-6.98,0],9.85,7.86,11.58,1.52,0,slate)
for(const s of [-1,1])wall([-10.61,5.07*s],[-2.94,5.07*s],-.47,9.88,.76,[[3.07,1.49,3.45,6,.63]],rubble)

// Bridge the 0.6 m change from the west lobby to the adjoining chambers.
for(const side of [-1,1]) {
  box(-7.54,side*4.17,3.45,1.46,.37,.2,cream)
  box(-7.54,side*4.52,3.45,1.46,.36,.4,cream)
  box(-7.54,side*5.08,3.45,1.46,.8,.6,cream)
}

// Stone vault over the dock. A barrel-shaped web supports a simplified
// star of ribs. Fit each rib to the same elliptical intrados as the arch.
const centre=1.56
solid('arch',[centre,0],8.48,9.31,7.87,2.51,90,stone)
box(centre,0,10.99,8.93,9.19,.54,stone)
function intrados(y) {
  return 8.48+2.51*.76*Math.sqrt(max(0,1-(y/(4.655-2.51*.24))**2))
}
function rib(a,b) {
  const {len,at}=span(a,b)
  // Step by angle around the ellipse so the steep springing gets short
  // segments and the flatter crown needs fewer joints.
  const n=3,angle=Math.asin(a[1]/(4.655-2.51*.24))
  const points=Array.from({length:n+1},(_,i)=>{
    const [x,y]=at(len*(1-sin(angle*(1-i/n))/sin(angle)))
    return [x,y,intrados(y)-.08]
  })
  for(let i=1;i<=n;i++)timber(points[i-1],points[i],.19,.27,trim)
}
for(const side of [-1,1]) {
  for(const sign of [-1,1]) {
    const corner=[centre+3.55*side,4.04*sign]
    rib(corner,[centre,0])
    rib(corner,[centre+side*1.95,0])
    drum(...corner,8.11,.33,.59,trim,8)
  }
  drum(centre+side*1.95,0,9.93,.28,.51,trim,8)
}
box(centre,0,10.14,7.89,.19,.29,trim)
// Stagger the two whorls of petals within the same boss. The outline
// and the number of lobes are illustrative, not a cast of the carving.
drum(centre,0,9.78,.56,.69,red,16)
for(let j=0;j<9;j++) {
  const a=40*j
  solid('column',move([centre,0],.368,0,a),9.69,.49,.24,.18,a,{sides:10,...trim})
  solid('column',move([centre,0],.206,0,a+20),9.59,.32,.17,.15,a+20,{sides:10,...trim})
}
drum(centre,0,9.51,.127,.27,red)
box(-.03,0,3.45,1.32,6.5,.027,dye)
for(const sign of [-1,1])box(-.03+.53*sign,0,3.477,.046,6.5,.014,linen)
// Raised grille and a small open boat, at a high tide chosen for the tour.
for(let i=-4;i<=4;i++)box(5.22,i*.369,1.87,.124,.112,1.08,beam)
box(5.22,0,2.14,.18,4.05,.13,lead)
const startHull=parts.length
// Two overlapping hexagonal boards follow the tapered planking all the
// way to bow and stern. Offset their surfaces to avoid coplanar faces.
const boat=(x,y,z,w,d,h,s)=>box(approach+x,y,z,w,d,h,s)
for(const s of [-1,1]) {
  solid('column',[approach+s*.82,0],-1.91+s*.004,5.2,1.31,.44,0,{...beam,sides:6})
  boat(0,s*.57,-1.77,4.31,.12,.54,oak)
  for(const dir of [-1,1]) {
    const x=approach+dir*2.12
    timber([x,s*.57,-1.56],[x+dir*1.3,0,-1.42],.145,.74,oak)
  }
}
for(const x of [-1.53,0,1.53])boat(x,0,-1.39,.27,1.11,.09,oak)
// A scale cue in the dock view. Stow two oars across the thwarts so
// neither crosses the line of the stone jambs.
for(const s of [-1,1]) {
  boat(0,s*.57,-1.26,4.31,.16,.08,beam)
  boat(-.08,s*.29,-1.30,3.65,.054,.056,oak)
  boat(1.74,s*.29,-1.30,.68,.13,.05,oak)
}
const hull=parts.slice(startHull)

// The gallery between the central tower and the south lodging. Preserve a
// clear passage behind four lights including the lower stair lancet.
wall([0,-24.84],[0,-5.23],-5.21,7.95,1.04,[[1.89,.72,4.12,5.94,.72],[4.99,.87,4.93,6.59,.44],
  [9.57,.87,4.93,6.59,.44],[14.27,.87,4.93,6.59,.44]],red)
for(const z of [.42,1.06,3.89,7.36])box(0,-15.01,z,1.08,19.57,.17,trim)
for(let i=0;i<9;i++)box(.05,-23.73+2.18*i,7.95,2.18,.86,.18+.48*abs(cos(i*2)),ruin,90)
box(-1.25,-12.91,3.83,2.73,15.18,.22,rubble)
// Knight pp. 35–36. Descend past the last lancet to the lower chamber.
// The number and going of the treads are an interpretation.
const stairTop=-20.5, going=.35, steps=20
const stairLevel=y=>4.05*(1-min(1,max(0,(stairTop-y)/(steps*going))))
for(let i=1;i<=steps;i++) {
  const y=stairTop-going*i
  box(-1.1,y+going/2,-.14,1.91,going,.14+stairLevel(y),russet)
}
wall([-2.34,-24.85],[-2.34,-5.32],-.58,7.86,.48,[[16.26,1.67,4.05,6.14,.63]],rubble)
solid('arch',[-1.29,-15.03],6.83,2.34,19.51,.91,0,rubble)
box(-1.08,-15.03,7.74,3.16,19.51,.21,russet)
for(let i=0;i<9;i++)box(.51,-24+i*2.2,7.49,.48,.31,.33,cream)
box(.18,-15.17,7.82,1.18,19.68,.29,russet)
crest([.36,-25.1],[.36,-5.3],8.11,.69,9)
// The catalogue photo and Irma Hale's west view show a low return
// beside the great arch. Its extent and the openings here are inferred.
wall([-10.43,-25.22],[-10.43,-5.19],-.47,3.67,.83,[
  [3.18,1.88,0,2.16,.62],[8.55,2.12,1.13,2.59,.71],[12.31,2.15,.02,2.48,.92]])
box(-6.73,-5.07,-.47,7.8,.76,3.92,remnantStone)
box(-7.56,-24.93,-.47,6.03,.77,3.39,remnantStone)
for(const [i,h] of [.33,.17,.29,.15,.27,.42,.32,.16,.21,.37].entries())
  box(-10.43,-24.21+i*2,3.67,.76,2,h,remnantStone)
wall([-10.43,-25.22],[-10.43,-5.19],3.67,7.46,.83,[[17.1,1.61,4.15,5.97,.73,1]],rubble,true)
wall([-10.67,-10.65],[-2.41,-10.65],-.49,7.46,.73,[[3.41,1.74,0,2.12,.69]],rubble)
box(-6.34,-15.21,-.39,8.44,20.3,.41,cream)
box(-6.34,-7.9,3.84,8.44,5.39,.21,oak)
solid('roof',[-6.36,-15.15],7.46,20.58,9.15,2.66,90,slate)
box(-6.36,-15.15,10.12,.2,20.58,.18,tile)
// Close the gap between the south curtain and the kitchen eaves. Keep
// the end of the gallery clear for the passage to the tower.
box(-6.47,-24.94,6.45,8.73,.73,1.01,rubble)
for(const y of [-23,-19,-15,-11])box(-6.34,y,6.86,8.52,.29,.39,beam)
// A low oven beside a preparation table. The stacked rings suggest a dome
// whose historical relationship to the kitchen remains unresolved.
const oven=[-5.11,-18.67]
box(...oven,.02,4.25,4.25,.96,rubble)
for(let i=0;i<6;i++)drum(...oven,.98+i*.15,1.9*Math.sqrt(1-(i/6)**2),.156,russet,20)
box(-5.11,-16.85,.97,1.02,.35,.41,lost(dark))
solid('arch',[-5.11,-16.75],1.29,1.19,.38,.51,0,cream)
box(-5.11,-16.76,.87,1.39,.87,.15,cream)
for(const x of [-5.64,-4.58])box(x,-16.75,1.02,.18,.33,.27,cream)
table(-8.53,-16.81,.02,1.16,5.26)
for(let j=0;j<7;j++)solid('column',[-8.68+.41*(j%2),-16.35-j*.33],.85,.41,.32,.13,j*13,{sides:9,...lost(finish('earth','#bf843b'))})
for(const x of [-4.17,-5.06,-5.93])barrel(x,-12.22,.02)
chimney(-3.48,-18.9,5.84,5.64)
box(-3.48,-18.9,.02,1.28,1.76,5.82,rubble)

// Lost landward envelope. The clipped corner and splayed north wall follow
// the plan's approximate geometry. No extra flanking towers are assumed.
const outline=[[-13.3,north(-13.3)],[-65.8,north(-65.8)],[-65.8,-15.2],[-55.3,-25.7],[-24.9,-25.7]]
for(let i=1;i<outline.length;i++) {
  const p=outline[i-1],q=outline[i],h=i===1?7.12:6.45
  band(p,q,-1.03,1.84,h+1.03,rubble)
  band(p,q,h-.19,1.93,.23,cream)
  crest(p,q,h+.04,.81,Math.round(span(p,q).len/2.46))
}
box(-7.96,27.87,-.51,1.53,2.31,7.64,rubble)
box(-12.57,-25.7,-.54,14.61,2.06,6.99,rubble)
crest([-19.91,-25.7],[-5.37,-25.7],6.45,.84,6)
function entry(x,y,s) {
  const at=d=>y+s*d
  wall([x-3.42,y],[x+3.42,y],-.68,7.57,2.22,[[3.42,4.12,0,3.36,1.58]],russet)
  box(x,y,7.57,7.14,2.41,.23,cream)
  crest([x-3.45,y],[x+3.45,y],7.8,1.21,3)
  box(x,at(8.43),-.31,3.21,18.87,.35,oak)
  for(const sign of [-1,1]) {
    const side=x+sign*1.49
    box(side,at(9.48),-.65,.23,16.94,.36,beam)
    box(side,at(9.48),.88,.16,16.97,.15,oak)
    for(const d of [1.26,4.48,7.67,10.86,14.05,17.39])
      box(side,at(d),d<3?-.7:-5.3,.22,.22,d<3?1.75:6.35,beam)
    for(const d of [4.48,10.86])timber([side,at(d),-2.26],[side,at(d+2.1),-.39],.2,.25)
    solid('door',[x+sign*1.64,at(-.89)],.07,1.67,.14,3.35,90,oak)
    for(const z of [.73,2.59])box(x+sign*1.64,at(-.89),z,.19,1.31,.13,lead)
  }
  if(s>0) {
    // The path to the garden wears away into the grass beyond the bridge.
    box(x,at(21.7),-.28,4.53,8.57,.285,path)
    timber([x,at(25.6),-.143],[x-1.9,at(41),-.39],4.44,.29,path)
  } else box(x,at(21.02),-.28,4.53,7.21,.285,path)
}
entry(-11.53,28.6,1)
entry(-22.36,-25.7,-1)
band([-11.53,28.57],[-17.12,2],-.24,4.61,.26,path)
band([-17.12,2],[-22.36,-25.7],-.24,4.59,.25,path)
band([-17,2],[-9.9,.1],-.22,3.2,.23,path)
// Town crossing downstream. This rhythm of timber bays is conjecture.
// Divide the road and rails at the same stations as the transverse frames.
const crossing=span([-7,-53],[157,-93])
box(...crossing.at(crossing.len/2),.39,crossing.len,5.9,.58,beam,crossing.a)
box(...crossing.at(crossing.len/2),.97,crossing.len,5.37,.15,lost(finish('earth','#bf9c74')),crossing.a)
for(const side of [-1,1])box(...crossing.at(crossing.len/2,side*2.71),2,
  crossing.len,.18,.16,oak,crossing.a)
for(let j=0;j<14;j++) {
  const u=j*crossing.len/13
  box(...crossing.at(u),.11,.44,6.23,.32,oak,crossing.a)
  for(const s of [-1,1]) {
    box(...crossing.at(u,2.72*s),-5.86,.43,.42,8.05,beam,crossing.a)
    timber([...crossing.at(u,2.72*s),-2.18],[...crossing.at(u+2.68*s,2.72*s),.26],.31,.31)
  }
}
for(const [u,v] of [[-8,0],[crossing.len+8,crossing.len]]) {
  timber([...crossing.at(u),-.38],[...crossing.at(v),.83],5.9,.44,oak)
}
band([-22.36,-48.4],crossing.at(-7),-.32,5.38,.34,path)
// A few temporary stalls leave a clear route across the inner court.
for(const [x,y,t] of [[-29,10,9],[-32,1,6],[-32,-8,-10]]) {
  for(const i of [-1,1])for(const j of [-1,1])
    box(...move([x,y],i*1.39,j*2.17,t),-.27,.14,.14,2.51,beam,t)
  solid('roof',[x,y],2.21,5.42,3.64,.81,t+90,y===1?dye:linen)
  box(x,y,.72,2.09,4.52,.17,oak,t)
  for(const s of [-1,1])box(...move([x,y],0,s*1.56,t),-.25,1.48,.16,1.02,beam,t)
}

const camera=(key,eye,look)=>({key,eye:world(eye),look:world(look)})
const views=[
  camera('usk',[54,-23,4],[2,-1,5.78]),
  camera('tide',[-91,14,125],[-33,2,6.4]),
  camera('gate',[-14.92,46.54,2.35],[-10.74,27.63,3.62]),
  // The same eye in both eras must clear the modern railway viaduct.
  camera('steward',[25.17,34.2,6.32],[0,29.7,6.8]),
  camera('undercroft',[-6.27,12.87,1.62],[-3.04,22.76,1.75]),
  camera('hall',[-8.44,12.57,5.94],[-.89,18.04,6.38]),
  camera('stair',[-34.78,7.12,7.63],[-4.82,1.15,8.1]),
  camera('dock',[27.6,2.1,.93],[5.92,0,1.18]),
  camera('vault',[-3.04,.55,4.52],[1.67,0,9.29]),
  camera('gallery',[-1.72,-8.18,5.62],[-.74,-14.59,5.7]),
  camera('kitchen',[-6.32,-12.04,1.68],[-6.17,-18.23,1.33]),
  camera('lodgings',[-2.23,-30.78,10.03],[2.23,-27.97,10.86]),
  camera('crossing',[63,-97,84],[-5,-25.74,3.65])
]
const scene={finish:'castle',terrain:true,ground:'#839063',parts,glazing,views,groves}

// Match camera.js in metres. Rotating these coordinates into Three's
// Y-up space does not change distances or the shape of the curve.
const shots=[{key:'entrance',...entrance},...views]
function cameraEye(key,portrait) {
  const {eye,look}=shots.find(view=>view.key===key)
  const scale=portrait ? portraitDistance[key]??1 : 1
  return new Vector3(...look).lerp(new Vector3(...eye),scale)
}
// Bound the two terrain triangles by the highest vertex in their cell.
function groundLimit(x,y) {
  const n=grid.size, mid=(n-1)/2
  const col=Math.floor(mid+x/grid.step), row=Math.floor(mid-y/grid.step), i=row*n+col
  const h=grid.heights
  return col<0||row<0||col>=n-1||row>=n-1?ringHeight(grid,x,y):max(h[i],h[i+1],h[i+n],h[i+n+1])
}
const routes=[]
for(const [key,via] of Object.entries(approaches))for(const portrait of [false,true]) {
  const [from,to]=key.split('-')
  const line=new CatmullRomCurve3([cameraEye(from,portrait),...via.map(p=>new Vector3(...p)),cameraEye(to,portrait)])
  for(const point of line.getSpacedPoints(120)) {
    const {x,y,z}=point
    assert(z>groundLimit(x,y)+.25,key+' touches terrain')
    routes.push([point.toArray(),key])
  }
}

// Use the viewer's actual rotation order, arch cut and pitch. Conservative
// bounding cylinders cover all of the polygonal turrets and conical roofs.
function inside(part,[x,y,z],margin=0) {
  const [px,py,pz]=part.at,[w,d,h]=part.size
  const [u,v]=move([0,0],x-px,y-py,-part.rotate)
  const [i,k]=move([0,0],u,z-pz,-(part.pitch||0))
  if(k<=-margin||k>=h+margin||abs(i)>=w/2+margin||abs(v)>=d/2+margin)return false
  // Keep the entire camera margin within the clear part of an arch.
  // For all other shapes the expanded oriented box is conservative.
  if(part.type==='arch') {
    const edge=min(w*.1,h*.24)
    return hypot((abs(i)+margin)/(w/2-edge),(k+margin)/(h-edge))>=1
  }
  if(margin)return true
  if(part.type==='ring') {
    const radius=hypot(i,v)
    return radius<w/2&&radius>(w/2-part.thickness)*cos(PI/part.sides)
  }
  if(part.type==='column'||part.type==='cone')return hypot(i/w,v/d)<.5
  return true
}
assert.deepEqual(parts.filter(p=>onBoat(...p.at,p.material)),hull)
// Check the whole hull, including the inclined stems, from the approach
// to the berth. The flood wall belongs only to the modern view.
const dockWalls=parts.filter(p=>p.phase!=='present' && p.material!=='water' && !hull.includes(p))
const bow=approach-3.49, stern=approach+3.49
// Bound the authored parts after pitch and rotation, including both
// tips. Any later change in hull shape must still fit the swept volume.
for(const p of hull) {
  const [w,d,h]=p.size
  for(const u of [-w/2,w/2])for(const v of [-d/2,d/2])for(const k of [0,h]) {
    const [i,z]=move([0,p.at[2]],u,k,p.pitch||0)
    const [x,y]=move([0,0],...move(p.at,i,v,p.rotate),-bearing)
    assert(x>=bow && x<=stern && abs(y)<=.67 && z>=-1.95 && z<=-1.02,'Boat exceeds clearance envelope')
  }
}
assert(bow>7.54 && stern-dockTravel<5.22 && bow-dockTravel>landing,'Boat must clear the turrets and berth inside the grille')
// The restored-only camera passes above the full hull envelope at high
// water (and therefore at lower tides). Keep a 20 cm buffer through both
// arches, over the landing and past the stairs and stalls in the court.
const samples=Math.ceil(passageDuration*60/1000)
for(const portrait of [false,true])for(let i=0;i<=samples;i++) {
  const {eye}=passage(i/samples,portrait), [x,y,z]=eye
  assert(z>max(-1.02,groundLimit(x,y))+.25,'Passage touches boat or terrain')
  const hit=dockWalls.find(p=>inside(p,eye,.2))
  assert(!hit,'Passage at '+eye+' obstructed by '+JSON.stringify(hit))
}
for(let i=0;i<=192;i++)for(const y of [-.67,0,.67]) {
  const x=bow-dockTravel+(dockTravel+stern-bow)*i/192
  const [e,n]=world([x,y,0])
  const cell=Math.floor(128-n)*grid.size+Math.floor(e+128)
  for(const offset of [0,1,grid.size,grid.size+1])
    assert(grid.heights[cell+offset]<-3.75,'Not enough water under the boat')
  for(const z of [-3.75,-2.8,-1.91,-1.02])
    assert(!dockWalls.some(p=>inside(p,world([x,y,z]))),'Boat meets the dock')
}
for(const era of ['past','present']) {
  const solids=parts.filter(p=>!p.phase||p.phase===era)
  function clear(pt,label,obstacles=solids) {
    const hit=obstacles.find(p=>inside(p,pt))
    assert(!hit,era+' '+label+' at '+pt+' obstructed by '+JSON.stringify(hit))
  }
  for(const [point,key] of routes)clear(point,key)
  // Sample between the two faces on either side of the hall floor.
  for(const z of [2,5.5]) {
    const between=world([-4,25.17,z])
    assert.equal(solids.some(p=>inside(p,between)),era==='past','North lining must stand proud of the surviving tower')
  }
  if(era==='past') {
    // A boat fitting beneath the outer arch does not prove a usable
    // landing. Check tread support and headroom right up to the yard.
    for(let i=0;i<16;i++) {
      const x=landing+.36*(i+.5), z=.03-(i+1)*.212
      const tread=world([x,-1.51,z-.04])
      assert(dockWalls.some(p=>inside(p,tread)),'Missing dock step')
      for(const h of [.07,.9,1.8])clear(world([x,-1.51,z+h]),'dock step',dockWalls)
    }
  } else {
    assert(solids.some(p=>inside(p,world([5.01,0,-.65]))),'Missing modern flood wall')
  }
  for(const {key,eye,look} of shots) {
    for(const k of [.965,1,1.08,1.13,portraitDistance[key]].filter(Boolean)) {
      clear(eye.map((x,i)=>look[i]+k*(x-look[i])),key)
    }
  }
  for(const [name,p,q,z] of [
    ['garden gate',[-11.53,31],[-11.53,22],1.66],
    ['town gate',[-22.36,-28],[-22.36,-23],1.66],
    ['water gate',[7.77,0],[-2.96,0],1.38],
    ...(era==='past' ? [['dock to court',[-2.96,0],[-12,0],1.38],
      ['dock channel',[7.77,0],[landing+.1,0],-.75]] : []),
    ['north chamber',[-2.1,24],[-2.1,28],5.56],
    ['cellar entrance',[-12,22.63],[-8.6,22.63],1.85],
    ['gallery',[-1.1,-7],[-1.1,-27.65],1.55],
    ['cellar',[-5.16,11.57],[-5.16,24.6],1.61],
    ['western arch',[-4.26,0],[.04,0],5.12]
  ]) {
    const {len,at}=span(p,q)
    for(const off of [-.3,0,.3])for(let i=0;i<=len;i+=.12) {
      const [x,y]=at(i,off)
      if(name==='gallery') {
        for(const h of [.23,z,1.88,2.05])clear(world([x,y,stairLevel(y)+h]),name)
      } else clear(world([x,y,z]),name)
    }
  }
}
const chapters=parseGuide(readFileSync(file('guide.md'),'utf8'))
assert.equal(glazing.length,15,'Newport mullioned openings')
assert.deepEqual(views.map(v=>v.key),chapters.map(c=>c.key))
checkScene(scene,chapters)
checkTerrain(grid)
for(const [name,data] of [['terrain.json',grid],['scene.json',scene]]) {
  const json=JSON.stringify(data)+'\n'
  if(process.argv.includes('--check')) {
    assert(readFileSync(file(name),'utf8').replaceAll('\r\n','\n')===json,name+' needs regenerating')
  } else writeFileSync(file(name),json)
}
siteRecord(fileURLToPath(folder).slice(0,-1))
console.log('Newport ·',parts.length,'parts,',views.length,'stops plus entrance,',routes.length,'route samples and passage checks passed in both eras')
