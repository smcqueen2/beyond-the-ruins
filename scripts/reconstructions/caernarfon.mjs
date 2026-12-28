// Rebuild the two JSON files with Node 24. See sites/caernarfon/README.md for evidence.
// Coordinates in this file are modelling choices in metres, never survey observations.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide } from '../community/content.mjs'

const dir = new URL('../../sites/caernarfon/', import.meta.url)
const parts = []
const angle = 16 // local long axis turns north of east
const deg = Math.PI / 180
const cos = a => Math.cos(a * deg), sin = a => Math.sin(a * deg)
const round = x => Math.round(x * 1000) / 1000
const shift = ([x,y], a, u, v = 0) => [x + u*cos(a) - v*sin(a), y + u*sin(a) + v*cos(a)]
const point = ([x,y,z]) => [...shift([0,0],angle,x,y),z].map(round)
const at = ([x,y],z) => [x,y,z]
const limestone = {colour:'#aca595', pastColour:'#c9bea8'}
const sandstone = {colour:'#807265', pastColour:'#a18568'}
const coping = {colour:'#b1a698', pastColour:'#cfc3ac'}
const dark = {material:'metal',colour:'#1f2322'}
const oak = {material:'timber',colour:'#956e4b'}
const slate = {material:'slate',colour:'#5a6266'}
const past = {phase:'past'}, present = {phase:'present'}
const wood = {...oak,...past}
const copper = {material:'metal',colour:'#ad6740',...past}
function add(type, coords, size, a, options) {
  const part = {type, at:point(coords), size:size.map(round), rotate:round(a+angle), ...options}
  parts.push(part)
}
function local(center,a) {
  return (x,y,z,w,d,h,style = limestone,type = 'wall') =>
    add(type,at(shift(center,a,x,y),z),[w,d,h],a,style)
}
function polygon(center, a, n, r, z, h, style = limestone, thickness) {
  add(thickness ? 'ring' : 'column',at(center,z),[2*r,2*r,h],a,{...style,sides:n,thickness})
}

// An illustrative ridge with a cut on the town side. Tidal water masks its submerged part.
const clamp = t => Math.max(0,Math.min(1,t))
function ramp(a,b,x) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
function profile(pairs,x) {
  for (let j=1;j<pairs.length;j++) {
    const [a,b] = pairs[j-1], [c,d] = pairs[j]
    if (x <= c) return b + (d-b)*clamp((x-a)/(c-a))
  }
  return pairs.at(-1)[1]
}
function relief(east,north) {
  const [x,y] = shift([0,0],-angle,east,north)
  const shore = profile([[-85,1],[-70,-2],[-40,-23],[4,-15],[24,-16],[43,-21],[76,-19],[135,-58]],x)
  const ditch = profile([[-70,4],[-30,20],[13,16],[43,24],[67,14],[80,0]],x)
  const noise = sin(23*x+15*y)*.18 + cos(12*x-7*y)*.16 + cos(4*y)*.3
  const south = ramp(-14,1,y-shore+noise*3+1.25*cos(6*x))
  const west = ramp(-87,-72,x + 2.1*sin(4*y) + noise + clamp((y-11)/45)*8)
  const inner = Math.min(south,west)
  const ridge = 6 + 1.5*ramp(26,62,x)
  const channel = (1-ramp(ditch-1,ditch+8,y)) + ramp(33,39,y)
  const cut = Math.min(1,channel) * (1-ramp(73,83,x)) + ramp(86,98,x)
  const town = ramp(29,39,y)
  const slope = (1+ramp(75,170,Math.hypot(x,y))*8) * (0.6+cos(2*x)*sin(4*y))
  const ground = (ridge-1.25)*Math.min(1,cut) + 1.25 + noise*(1-Math.min(1,cut))
  const bank = Math.max(ramp(-104,-137,y+7*cos(2*x)),ramp(-123,-173,x+8*sin(3*y)),
    ramp(49,81,y+9*cos(3*x)+18*sin(2*x)))
  return round(-1 + (ground+1)*Math.max(inner,town*ramp(-83,-66,x+7*cos(6*y)+.4*(y-32)))
    + (5+slope*.75)*bank + ramp(70,135,y)*slope*.42 + ramp(95,190,x)*slope)
}
const size = 241, step = 2.5
const terrain = {
  size,step,crs:'EPSG:27700',east:247787,north:362663,datum:0,
  source:'Original illustrative relief around the CN079 reference point. Heights and shore are inferred in local metres, without a surveyed datum.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',
  heights:Array.from({length:size*size},(_,i) => relief((i%size-120)*step,(120-Math.floor(i/size))*step))
}
local([0,0],0)(0,-26,-.3,428,278,.62,{material:'water',colour:'#3b7379'},'floor')

// Faceted drum, recessed roof and merlons. The first vertex is half a facet from a face normal.
function battlements(center, n, start, r, deck, compact = false, style = limestone) {
  const step = 360/n
  const side = 2*r*sin(step/2)
  const d = compact ? .42 : .74, h = compact ? .63 : 1.08
  polygon(center,start-step/2,n,r,deck,compact ? .42 : .88,style,d)
  const count = compact ? 1 : 2
  for (let i=0;i<n;i++) {
    const a = start + i*step
    const draw = local(shift(center,a,r*cos(step/2)-d/2),a+90)
    for (let j=0;j<count;j++) {
      const x = side*((j+.5)/count-.5)
      draw(x,0,deck+(compact ? .42 : .88),side/count*.63,d,h,style)
    }
  }
}
function loop(draw,x,z) {
  draw(x,-.018,z,.17,.07,1.44,dark,'box')
  if (z < 11) draw(x,-.022,z+.81,.48,.079,.105,dark,'box')
}
function lights(draw,x,z,near = false) {
  if (!near) return draw(x,-.055,z,1.27,.18,2.02,{colour:'#384444'},'window')
  draw(x,-.04,z,1.24,.15,2.04,dark,'box')
  draw(x,-.13,z,.13,.18,2.04,coping)
  draw(x,-.12,z-.17,1.57,.34,.19,coping)
  draw(x,-.12,z+2,1.53,.3,.22,coping)
  draw(x,-.13,z+1.3,1.31,.17,.11,coping)
  for (const s of [-1,1]) draw(x+s*.67,-.12,z,.14,.29,2.07,coping)
}
function turret(center,n,a,r,z,h) {
  polygon(center,a-180/n,n,r,z,h)
  polygon(center,a-180/n,n,r+.12,z+h-.22,.23,coping)
  battlements(center,n,a,r+.08,z+h,true)
  for (const face of [a,a+180]) {
    const draw = local(shift(center,face,r*cos(180/n)),face+90)
    draw(0,-.016,z+h*.53,.15,.055,1.18,dark,'box')
  }
}
function tower(t) {
  const {pos,r,n,h,front,banded,cap = [], offset = 0,small = false} = t
  const turn = offset-180/n
  const apothem = r*cos(180/n)
  polygon(pos,turn,n,r,-.3,h+.28,limestone,r*.42)
  polygon(pos,turn,n,r-.68,h-.46,.46,t===cistern ? coping : slate)
  polygon(pos,turn,n,r+.12,h-.35,.35,coping,.92)
  if (banded) {
    for (const level of [4.2,8.2,12.3,16.5,20.7,24.9]) {
      if (level < h-1) polygon(pos,turn,n,r+.035,level,.6,sandstone,.25)
    }
  }
  for (let i=0;i<n;i++) {
    const a = offset + i*360/n
    const exterior = cos(a-front) > .3
    const draw = local(shift(pos,a,apothem),a+90)
    if (exterior && banded) {
      loop(draw,0,9.35)
      if (h>16) loop(draw,0,13.9)
      if (h>22) loop(draw,0,18.62)
    } else if (!small && Math.abs(cos(a-front))>.58) {
      if (h>21) lights(draw,0,18.1,t.gate && exterior)
      lights(draw,0,13.3,t.gate && exterior)
      if (exterior) loop(draw,0,8.8)
    }
  }
  battlements(pos,n,offset,r,h,small)
  for (const [bearing,height,radius] of cap) {
    turret(shift(pos,bearing,r-radius-1),8,bearing,radius,h-.12,height)
  }
}
const eagle = {pos:[-70,0],n:10,r:10.4,h:26.8,front:207,banded:true,
  cap:[[180,11,2.5],[55,9.4,2.15],[304,8.5,2.1]]}
const queen = {pos:[-39,-22],n:10,r:9.4,h:22.25,front:260,banded:true,offset:18,cap:[[240,7.3,1.93]]}
const chamberlain = {pos:[3,-14],n:8,r:7,h:22.35,front:270,banded:true,cap:[[306,6.7,1.95]]}
const black = {pos:[42,-21],n:8,r:6.7,h:21.5,front:270,banded:true,cap:[[252,6.45,1.75]]}
const cistern = {pos:[57,-20],n:6,r:3.45,h:17.25,front:270,banded:true,small:true,offset:30}
const watch = {pos:[73,4],n:8,r:2.95,h:28,front:0,banded:true,small:true}
const northeast = {pos:[67,13],n:8,r:8.15,h:22.1,front:30,banded:true,offset:20}
const granary = {pos:[42,24],n:8,r:6.75,h:22.5,front:90,cap:[[80,6.1,1.8]]}
const well = {pos:[-27,21],n:8,r:7.3,h:22.8,front:90,cap:[[125,6.8,1.75]]}
for (const t of [eagle,queen,chamberlain,black,cistern,watch,northeast,granary,well]) tower(t)
for (let i=0;i<3;i++) polygon([-40+i*1.4,-18],0,8,.49,22.1,2.45+i*.34,coping)
local(well.pos,0)(-6.4,0,0,3.6,3.3,22.7)
polygon(cistern.pos,0,6,2.5,17.25,.84,limestone,.38)
polygon(cistern.pos,0,6,2.14,17.26,.49,{material:'water',colour:'#426e66',...past})
// A small silhouette marks the surviving carving, without claiming a sculptural likeness.
const carving = local(shift(eagle.pos,180,6.9),270)
carving(0,-2.12,38.7,.39,.4,.8,coping)
carving(0,-2.24,39.41,.26,.31,.31,coping)
carving(0,-2.44,39.48,.12,.22,.13,coping)
for (const x of [-.31,.31]) carving(x,-2.09,39.08,.3,.18,.49,coping)

// Only the river and east fronts carry the coloured courses. Connect in perimeter
// order, keeping ward to the left so the exterior is always local negative y.
function curtain(from,to,banded,options = {}) {
  const [x,y] = from.pos, [u,v] = to.pos
  const a = Math.atan2(v-y,u-x)/deg
  const l = Math.hypot(u-x,v-y) - (from.r+to.r)*.65
  const origin = shift(from.pos,a,from.r*.65 + l/2)
  const draw = local(origin,a)
  const depth = banded ? 4.1 : 3.1, deck = 16.15, face = depth/2
  draw(0,0,-.2,l,depth,deck+.2)
  if (banded) for (const z of [4.2,8.2,12.3]) draw(0,-face,z,l,.085,.6,sandstone)
  if (options.base) for (let i=0;i<6;i++) draw(0,-face,0,l,1.9-.3*i,1.3+i*.8)
  const boxes = Math.max(1,Math.round(l/5.5))
  const edge = local(shift(origin,a,0,-face),a)
  for (let j=0;j<boxes;j++) {
    const q = l*((j+.5)/boxes-.5)
    if (banded) {
      loop(edge,q,9.42)
      loop(edge,q+.35,13.67)
    } else if (j%2) lights(edge,q,11.5)
    else loop(edge,q,10.63)
  }
  const walk = Math.max(1,Math.round(l/2.76))
  draw(0,-face+.42,deck,l,.84,.85)
  draw(0,face-.25,deck,l,.5,.82)
  draw(0,-face,deck-.28,l,.36,.3,coping)
  for (let j=0;j<walk;j++) {
    const q = l*((j+.5)/walk-.5)
    draw(q,-face+.42,deck+.85,l/walk*.66,.84,1.05)
    if (j%2 === 0) draw(q,-face-.015,deck+.9,.16,.075,.86,dark,'box')
  }
  if (options.hall) {
    const inside = local(shift(origin,a,0,face),a+180)
    for (const x of [-10,-3,4,11]) lights(inside,x,11.59)
  }
  return {a,l,draw,origin}
}
const king = {pos:[12,16],a:0,r:6.2,half:7.86,deck:23.1,level:6.13,outer:1}
const east = {pos:[72,-13],a:58,r:5.28,half:6.98,deck:21.3,level:11.4,outer:-1}
for (const g of [king,east]) {
  for (const side of [-1,1]) {
    const t = {pos:shift(g.pos,g.a,g.half*side), n:8, r:g.r, h:g.deck,
      front:g.a+90*g.outer, offset:g.a, banded:g===east,gate:g===king}
    tower(t)
    g[side<0 ? 'left' : 'right'] = t
  }
}
const pinch = {pos:[25,-16.6],r:-.62}
curtain(eagle,queen,true)
const hall = curtain(queen,chamberlain,true,{hall:true})
curtain(chamberlain,pinch,true)
curtain(pinch,black,true,{base:true})
curtain(black,cistern,true,{base:true})
curtain(cistern,east.left,true,{base:true})
curtain(east.right,watch,true,{base:true})
curtain(watch,northeast,true,{base:true})
curtain(northeast,granary,false)
curtain(granary,king.right,false)
const kitchen = curtain(king.left,well,false)
curtain(well,eagle,false)

// Twin towers flank actual openings. Neither rear gets a conjectural completed hall.
for (const g of [king,east]) {
  const {pos,a,r,half,deck,level,outer} = g
  const draw = local(pos,a)
  const depth = 1.32*r, front = outer*depth/2
  const w = 2*(half-r*cos(22.5))+.15
  draw(0,0,-.2,w+.9,depth,level+.2)
  for (const side of [-1,1]) draw(side*(w/2+.1),0,level,.52,depth,3.35,coping)
  draw(0,0,level+3.35,w,depth,2.06,coping,'arch')
  draw(0,0,level+5.41,w+.86,depth,deck-level-5.41)
  draw(0,front,level+3.35,w+.48,.54,2.42,coping,'arch')
  draw(0,front,level+5.73,w+.95,.68,.31,coping)
  draw(0,front+outer*.23,level+3.35,w+.71,.19,2.35,{colour:'#c7b698'},'arch')
  for (const s of [-1,1]) {
    draw(s*(w/2+.19),front+outer*.26,level,.21,.26,3.36,{colour:'#c7b698'})
    draw(s*(w/2+.19),front+outer*.26,level+3.17,.41,.47,.18,coping)
  }
  for (const side of [-1,1]) draw(side*w/2,front,level,.37,.6,3.35,coping)
  draw(0,front-outer*.34,deck,w+.6,.81,.85)
  for (const x of [-1.5,0,1.5]) draw(x,front-outer*.34,deck+.85,1.14,.81,1.05)
  const y = front-outer*.91
  for (let i=-4;i<=4;i++) draw(i*.38,y,level+3.15,.105,.15,2.23,wood,'box')
  for (const lift of [3.39,4,4.58]) draw(0,y,level+lift,w-.1,.135,.12,wood,'box')
  if (g===east) continue
  // King’s Gate. Paired upper lights, a canopy above an abstract stone effigy.
  const face = local(shift(pos,a,0,front),a+180)
  lights(face,0,level+7.24,true)
  for (const z of [6.18,9.72,13.82]) face(0,-.07,level+z,w+.87,.65,.16,coping)
  for (const s of [-1,1]) {
    face(s*1.03,-.21,level+10.36,.24,.45,3.06,coping)
    add('cone',at(shift(pos,0,s*1.03,front+.21),level+13.39),[.62,.62,.87],0,{...coping,sides:6})
  }
  face(0,-.16,level+10.37,1.56,.37,.25,coping)
  face(0,-.03,level+10.62,1.16,.12,2.6,dark)
  for (const s of [-1,1]) face(s*.65,-.16,level+10.6,.16,.37,2.69,coping)
  face(0,-.17,level+13.25,1.62,.58,.22,coping)
  face(0,-.24,level+10.62,.69,.42,1.68,coping)
  face(0,-.25,level+12.29,.4,.38,.42,coping)
  add('cone',at(shift(pos,0,0,front+.22),level+13.46),[1.62,1.18,1.18],0,{...coping,sides:6})
  draw(-8,-7.1,.25,9.8,8.6,17.4)
  draw(-8,-7.1,17.65,9.97,8.7,.33,slate)
}
// The deck connects the town bank at y=39 to the gate at y=20.
const bridge = local([12,29.5],0)
bridge(0,0,5.85,4.45,19.3,.28,wood,'floor')
bridge(0,0,5.79,4.58,19.3,.34,{...present,colour:'#b6ad9f'},'floor')
local([12,29.5],90)(0,0,1.8,19.3,4.22,4,{...present,colour:'#9d9485'},'arch')
for (const s of [-1,1]) {
  bridge(0,s*8.89,0,4.22,1.59,1.83,{...present,colour:'#9d9485'})
  bridge(s*1.82,0,5.36,.41,19.28,.49,wood)
  bridge(s*2.15,0,6.13,.17,19.26,.93,{...present,colour:'#a99d8d'})
  for (const y of [.9,6.45]) bridge(s*1.82,y,.3,.42,.42,5.06,wood,'box')
  for (let i=0;i<5;i++) bridge(s*2.05,i*2.15+.6,6.13,.14,.14,.99,wood,'box')
  bridge(s*2.05,4.9,7.04,.16,8.95,.14,wood,'box')
}
for (let i=0;i<17;i++) bridge(0,-9.23+i*.58,6.11,4.46,.554,.05,wood,'floor')

// The controversial hall is one possibility only, laid over the recorded outline.
// A real gap under the arch opens from the lower ward into the conjectural room.
const range = hall.draw
const built = {colour:'#b8ae9a',...past}
const limewash = {material:'plaster',colour:'#d8c6a2',...past}
const floor = {colour:'#8f826d',...past}
const ridge = {...slate,...past}
range(-1,7.8,5.76,30.5,11.53,.38,floor,'floor')
for (const x of [-15.8,13.8]) {
  range(x,7.86,5.52,1.03,11.76,1.1)
  range(x,7.86,6.62,1.03,11.76,4.47,built)
}
for (const [x,width] of [[-3.8,25],[12.5,3.65]]) {
  range(x,13.23,5.77,width,.94,.89)
  range(x,13.23,6.66,width,.94,1.63,built)
  range(x,13.23,10.44,width,.94,.65,built)
}
range(9.69,13.23,8.17,2.11,.94,1.36,built,'arch')
range(9.69,13.23,9.53,2.11,.94,1.56,built)
range(-1,7.96,11.09,31.56,12.6,4.29,ridge,'roof')
range(-1,7.96,15.32,31.5,.26,.19,ridge)
range(-1,13.78,10.85,31.15,.34,.33,wood)
for (const [start,end,lights] of [[-16.3,8.7,5],[10.67,14.32,1]]) {
  const span = (end-start)/lights
  for (let i=0;i<lights;i++) {
    const x = start+span*(i+.5)
    const width = (span-1.63)/2
    for (const s of [-1,1]) range(x+s*(span-width)/2,13.23,8.29,width,.94,2.15,built)
    range(x,13.23,8.29,.16,.77,2.15,built)
    range(x,13.23,9.75,1.64,.77,.16,built)
    range(x,13.23,8.16,1.96,1.39,.15,built)
    range(x-span/2+.26,13.77,5.93,.5,.62,4.98,built)
  }
}
for (const x of [-12,-6,0,6,12]) {
  range(x,7.9,10.8,.38,11.2,.36,wood)
  for (const y of [2.36,12.61]) range(x,y,6.09,.33,.34,4.71,wood)
}
for (const y of [5,8.25]) {
  range(-1,y,6.95,17,.9,.1,wood)
  for (const x of [-8,-3,2,6]) range(x,y,6.13,.19,.78,.82,wood)
}
for (const y of [4.05,9.18]) {
  range(-1,y,6.56,17,.39,.1,wood)
  for (const x of [-8,-3,2,6]) range(x,y,6.13,.27,.36,.43,wood)
}
for (const x of [-7.5,-4.2,.7,5.1]) {
  const c = shift(hall.origin,hall.a,x,8.3)
  polygon(c,0,12,.22,7.05,.04,wood)
  polygon(c,0,12,.22,7.09,.075,wood,.045)
  polygon(shift(c,hall.a,.46,0),0,10,.09,7.05,.21,{colour:'#946745',...past},.018)
}
for (const x of [-15.19,13.19]) range(x,7.84,6.15,.2,9.7,4.77,limewash)
for (const x of [-12,-6,0,6,12]) {
  for (const s of [-1,1]) {
    add('box',at(shift(hall.origin,hall.a,x,7.52+s*4.1),9.56),[3.61,.25,.22],hall.a+90,
      {...wood,pitch:-s*44})
  }
}
for (const x of [-6,-3,1.57,5.6]) {
  const c = shift(hall.origin,hall.a,x,8.18)
  polygon(c,0,12,.21,7.05,.07,{colour:'#b89162',material:'timber',...past})
  polygon(c,0,12,.21,7.12,.051,{colour:'#b89162',material:'timber',...past},.043)
  polygon(shift(c,hall.a,.42,.06),0,12,.096,7.05,.23,{colour:'#af7e4e',...past},.027)
}

// Cooking range, two circular settings and an open end to reveal the hearths.
const cook = kitchen.draw
cook(0,4.24,5.84,20,5.66,.24,{colour:'#938678'},'floor')
cook(0,7.01,5.75,20.34,.51,.7)
for (const x of [-10,2.78,10]) cook(x,4.26,5.79,.64,5.3,.7)
for (const x of [-10,2.78]) cook(x,4.26,6.49,.64,5.3,3.21,built)
cook(-3.61,7,6.48,12.75,.49,3.2,built)
cook(-3.61,4.52,9.67,14,6.44,2.07,ridge,'roof')
cook(-4.48,7.28,6.47,1.36,.27,2.19,wood,'door')
cook(-8,7.27,7.29,1.12,.15,1.6,{colour:'#374039',...past},'window')
cook(.16,7.27,7.29,1.12,.15,1.6,{colour:'#374039',...past},'window')
cook(-.5,3.19,6.05,1.75,1.58,7.66,built)
cook(-.5,3.19,13.67,1.9,1.71,.32,built)
for (const x of [3.05,6.52,9.8]) cook(x,6.76,6.39,.23,.23,3.12,wood)
cook(6.48,6.76,9.38,7.19,.27,.22,wood)
cook(6.48,4.33,9.58,7.45,5.97,1.78,ridge,'roof')
for (const s of [-1,1]) {
  cook(6.48+s*.61,6.74,9.02,1.59,.2,.16,{...wood,pitch:32*s},'box')
}
for (const x of [5.05,8.15]) {
  const c = shift(kitchen.origin,kitchen.a,x,3.84)
  polygon(c,0,16,1.1,6.05,.51,{colour:'#877d6a'},.39)
  polygon(c,0,16,.77,6.55,.24,copper,.18)
  polygon(c,0,16,.86,6.74,.38,copper,.13)
  polygon(c,0,16,.827,7.12,.09,copper,.12)
  polygon(c,0,16,.9,7.21,.06,copper,.22)
  polygon(c,0,16,.73,6.74,.2,{...dark,...past})
  for (const s of [-1,1]) cook(x+s*.88,3.84,7.06,.42,.15,.1,copper)
}
for (const [x,y] of [[3.74,6],[8.85,5.58],[8.82,6.42]]) {
  const c = shift(kitchen.origin,kitchen.a,x,y)
  polygon(c,0,14,.39,6.08,1.09,wood)
  for (const z of [6.25,6.9]) polygon(c,0,14,.408,z,.07,{...dark,...past},.06)
}
// The removed earthwork approaches the high threshold. The layered contour is illustrative.
for (let i=0;i<16;i++) {
  const x = 48+i*.56
  add('column',[x,-3-i*.33,7.05+i*.26],[48-i*1.39,33-i*.87,.48],-8,
    {material:'grass',colour:'#8a8d5c',...past})
}
local(east.pos,east.a)(0,7.4,10.93,3.82,8.75,.47,{material:'earth',colour:'#917b54',...past})
for (let i=0;i<13;i++) {
  local(east.pos,east.a)(0,4.1+i*.34,7.26,3.5,.37,4.12-i*.316,{...present,colour:'#938b7c'})
}
local([0,0],0)(9.88,3.29,5.93,3.9,18.98,.16,{material:'earth',colour:'#a7997d'},'floor')
local([-22,0],0)(0,0,5.92,61,3.54,.16,{material:'earth',colour:'#a7997d'},'floor')
const outer = local(eagle.pos,0)
outer(0,9.84,.72,3.02,4.05,11.45)
const entry = local(eagle.pos,90)
entry(0,-9.9,6,1.93,.21,2.7,oak,'door')
entry(0,-9.97,8.7,2.2,.22,1.28,coping,'arch')
for (let j=0;j<13;j++) {
  const p = shift(hall.origin,hall.a,11,-2.19-j*.39)
  local(p,hall.a)(0,0,.35,2.1,.42,5.75-j*.33,{colour:'#948778'})
}
const river = local(hall.origin,hall.a)
river(11,-2.16,6.09,1.72,.21,2.25,oak,'door')
river(11,-2.17,8.34,2.07,.32,.27,coping)

// Rough ledges on the riverbank. A fixed seed keeps the aperture views repeatable.
let seed = 1294
function random() {
  seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
  return seed/4294967296
}
for (let j=0;j<82;j++) {
  const x = random()*148-76
  const y = profile([[-76,-5],[-70,-2],[-40,-23],[4,-15],[24,-16],[43,-21],[76,-19]],x)-random()*10-2
  const z = relief(...point([x,y,0]))
  const r = .68+random()*1.54
  if (x < -57 || Math.abs(x+6) < 1.9) continue
  add('box',[x,y,-.6],[r*(1.35+random()),r,Math.max(1.03,z+1.11+random()*.55)],random()*80-40,
    {material:'rock',colour:random()>.4 ? '#817d70' : '#686961',pitch:random()*23-11})
}
// The quay is attested. Timber framing and the choice of a low landing here are illustrative.
const jetty = local([-72,-14.1],-20)
jetty(0,0,1.39,20,3.28,.26,wood,'floor')
for (const s of [-1,1]) {
  jetty(0,s*1.18,1.13,20,.25,.28,wood)
  for (let j=0;j<6;j++) polygon(shift([-72,-14.1],-20,-9+j*3.5,s*1.38),0,8,.18,-1,3.33,wood)
}
for (let i=0;i<4;i++) {
  const c = shift([-72,-14.1],-20,-7.6+i*.83,.46)
  polygon(c,0,14,.39,1.65,1.06,wood)
  for (const z of [1.83,2.49]) polygon(c,0,14,.41,z,.066,{...dark,...past},.06)
}

const views = [
  ['seiont',[-127,-135,73],[-15,0,15]],
  ['bands',[-24,-62,11],[-34,-21,14]],
  ['kings-gate',[6,47,9.5],[12,18,13.8]],
  ['kitchens',[-19,6.68,9.45],[-19.3,15.65,7.67]],
  ['hall',[-29,10.5,14.97],[-16.45,-10.2,10.08]],
  ['trestles',at(shift(hall.origin,hall.a,7.58,6.16),7.71),at(shift(hall.origin,hall.a,-1.42,10.13),8.21)],
  ['eagle',[-109,-36,25.8],[-70,0,21.8]],
  ['cistern',[60,-31,27],[57,-20,17.2]],
  ['queens-gate',[97,-26,23],[67,-10,13.9]],
  ['two-wards',[118,-17,93],[9,4,12]]
].map(([key,eye,look])=>({key,eye:point(eye),look:point(look)}))
// Illustrative distant vegetation only, leaving the town and approach clear.
const groves = [[-141,144,44,8],[-102,184,36,9],[24,191,48,10],[76,128,39,6],
  [132,138,32,9],[161,101,62,11],[181,41,44,8],[123,34,26,6],[166,-79,40,9],
  [-138,-186,60,9],[-62,-167,56,7],[44,-169,50,9],[92,-142,38,7]]
const scene = {finish:'castle',ground:'#83905c',terrain:true,parts,views,groves}
const chapters = parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
checkTerrain(terrain)
console.log('Caernarfon ·',parts.length,'parts,',views.length,'matched views')
checkScene(scene,chapters)

const records = [['terrain.json',terrain],['scene.json',scene]]
for (const [file,record] of records) {
  const json = JSON.stringify(record)+'\n'
  if (process.argv.includes('--check')) {
    assert(readFileSync(new URL(file,dir),'utf8').replaceAll('\r\n','\n')===json,file+' needs regenerating')
  } else writeFileSync(new URL(file,dir),json)
}
