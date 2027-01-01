// Two eras at Caerphilly. See the site README for the limits of these dimensions.
import { pane } from './glazing.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {parseGuide} from '../community/content.mjs'

const glazing=[]
const dir = new URL('../../sites/caerphilly/',import.meta.url)
const parts = []
const d = Math.PI/180
const cos = a => Math.cos(a*d), sin = a => Math.sin(a*d)
const round = n => Math.round(n*1000)/1000
const shift = ([x,y],a,u,v=0) => [x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const stone = {colour:'#948d82',pastColour:'#ada395'}
const trim = {colour:'#b6ac98',pastColour:'#cbc2a7'}
const bristol = {colour:'#c6b794',pastColour:'#e4d5b5'}
const oak = {material:'timber',colour:'#8c6346'}
const tile = {material:'slate',colour:'#62636a'}
const shadow = {material:'metal',colour:'#222728'}
const turf = {material:'grass',colour:'#869353'}
const path = {material:'path',colour:'#a19076'}
const past = {phase:'past'}, today = {phase:'present'}
const ancient = {...past,colour:stone.pastColour}
const ruin = {...today,colour:stone.colour}
const beam = {...oak,...past}
const roof = {...tile,...past}
const both = [-1,1]
function part(type,p,z,w,b,h,a,style) {
  parts.push({type,at:[...p,z].map(round),size:[w,b,h].map(round),rotate:round(a),...style})
}
const frame = (p,a=0) => (x,y,z,w,b,h,style=stone,type='wall') =>
  part(type,shift(p,a,x,y),z,w,b,h,a,style)
const draw = frame([0,0])
const box = (x,y,z,w,b,h,a,style,pitch=0) => part('box',[x,y],z,w,b,h,a,{...style,pitch})
function drum(p,r,z,h,style=stone,thickness,sides=32) {
  part(thickness?'ring':'column',p,z,2*r,2*r,h,0,{...style,thickness,sides})
}
const line = (p,q,z,b,h,style=stone) => {
  const x=q[0]-p[0],y=q[1]-p[1]
  const a=Math.atan2(y,x)/d
  const L=Math.hypot(x,y)
  const f=frame(p,a)
  f(L/2,0,z,L+.13,b,h,style)
  return {L,f}
}
function merlons(f,x,y,z,len,count,finish=stone,b=.79) {
  for (let i=0;i<count;i++) f(x+len*((i+.5)/count-.5),y,z,len/count*.6,b,.97,finish)
}
function crest(p,r,z,n,style=stone) {
  drum(p,r+.05,z,.78,style,.68)
  for (let i=0;i<n;i++) {
    const a=360*i/n
    part('wall',shift(p,a,r-.3),z+.78,3.73*r/n,.69,1.05,a+90,style)
  }
}
function arrows(p,r,a,z,style=shadow,cross=false) {
  const face = frame(shift(p,a,r),a+90)
  face(0,-.021,z,.135,.063,1.33,style,'box')
  if (cross) face(0,-.033,z+.76,.81,.071,.116,style,'box')
}

// Water is a single surface, visible through the cuts between the banks.
// The low north bank splits the lake from the moat. The hornwork sits west.
const clamp = t => Math.min(1,Math.max(0,t))
function rise(a,b,x) {
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
const horn = [[-74,44],[-107,66],[-175,42],[-202,-16],[-169,-41],[-112,-53],[-74,-33]]
function polygonDistance(x,y) {
  let value=Infinity
  for (let i=0;i<horn.length;i++) {
    const [u,v]=horn[i], [j,k]=horn[(i+1)%horn.length]
    value=Math.min(value,((j-u)*(y-v)-(k-v)*(x-u))/Math.hypot(j-u,k-v))
  }
  return value
}
function relief(x,y) {
  const noise=cos(x*3+y)*sin(y*2.2)+.31*sin(x*11-y*6)
  const edge=Math.max(-y-123+.11*x+11*noise,y-150+7*noise,-x-226+6*noise,x-129+4*noise)
  const margin=rise(-6,4,edge)
  const heights=rise(2,122,edge)
  const hillside=27+11*cos(x*1.9+y*.31)+9*sin(y*2.51-x*.21)+noise*4
  const land=3.85*margin+heights*hillside
  const north=2.9*rise(10,3,Math.abs(y-66-6*cos(x*1.5)))*rise(-73,-60,x)*rise(106,98,x)
  const west=3.3*rise(-3,4,polygonDistance(x,y))
  const east=4.32*rise(5,0,Math.max(68+32*rise(9,45,y)-x,x-107,-y-87,y-121))
  return round(-1.1+Math.max(west,north,land,east))
}
const size=257, step=2.65
const terrain={size,step,crs:'EPSG:27700',east:315526,north:187066,datum:0,
  source:'Original illustrative basin around Cadw 13539. Approximate earthworks and local elevations, no surveyed height datum.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',
  heights:Array.from({length:size**2},(_,i)=>relief((i%size-128)*step,(128-Math.floor(i/size))*step))}
const groves=[
  [-244,32,22,9],[-237,95,18,12],[-193,140,20,10],[-149,157,15,8],
  [-99,169,26,11],[-33,170,21,8],[16,166,20,10],[62,171,21,9],[110,168,22,11],
  [157,146,12,7],[161,80,22,8],[155,-38,18,8],[149,-79,16,10],[143,-120,12,9],
  [105,-160,25,12],[52,-164,24,9],[-18,-154,22,10],[-70,-143,16,9],
  [-120,-130,16,8],[-151,-138,26,10],[-211,-155,14,9],[-245,-88,23,8],
  [-136,-14,20,6],[-164,14,16,7],[-132,26,12,5],[-87,-17,7,4],
  [-25,71,5,4],[38,67,4,4],[-203,211,28,11],[75,240,36,14]
]
draw(-45,5,-.5,415,350,.75,{material:'water',colour:'#436f6d'},'floor')
for (let i=0;i<horn.length;i++) {
  const a=horn[i], b=horn[(i+1)%horn.length]
  line(a,b,-1,1.7,3.65)
  line(a,b,2.65,1.73,.68,ancient)
}
line([-61,58],[0,64],-.1,.8,2.1)
line([0,64],[61,58],-.1,.8,2.1)
const ground = 4.2
function island(x,y,w,b) {
  draw(x,y,-1.2,w,b,5.18,stone,'floor')
  draw(x,y,3.98,w,b,.22,turf,'floor')
}
island(0,3.5,100,69)
for (const s of both) {
  island(s*25.85,40.5,48.3,5)
  const edge=-8+1.7*s
  island((s*50+edge)/2,-37,Math.abs(s*50-edge),12)
  draw(-8+2.15*s,-36,0,.9,11.5,4.35)
}
for (let i=0;i<17;i++) draw(-8,-41.57+i*.63,.18,3.4,.64,.33+.216*i)
draw(0,39.79,3.98,3.4,3.58,.22,stone,'floor')
draw(0,0,4.17,100,4.58,.1,path,'floor')
draw(0,-9.32,4.19,57,4.23,.064,path,'floor')
draw(11,-5.35,4.18,3.3,8.3,.085,path,'floor')

// Middle circuit and low bastions. Gaps for two bridges and both water doors.
function parapet(p,q,base,depth,top,style=stone,pace=3.5) {
  const {L,f}=line(p,q,base,depth,top-base,style)
  f(L/2,-depth/2+.42,top,L,.84,.74,style)
  merlons(f,L/2,-depth/2+.42,top+.74,L,Math.round(L/pace),style)
}
for (const s of both) {
  for (const j of both) {
    const p=[46*s,39*j]
    drum(p,6,-1,6.85)
    crest(p,6,5.85,8)
    const x=s*49, a=j*7, b=j*39
    parapet([x,s*j>0?a:b],[x,s*j>0?b:a],3.68,2.6,5.85)
  }
  const x=s>0?-8:0, y=s>0?-42:42
  parapet([s>0?-46:46,y],[x-s*1.7,y],-1,2.3,5.85)
  parapet([x+s*1.7,y],[s>0?46:-46,y],-1,2.3,5.85)
  // The supporting island has corresponding cuts for these passages.
  draw(x,y,2.79,3.45,2.31,1.42,trim,'arch')
  draw(x,y,4.21,3.45,2.31,2.38)
  draw(x,y,6.59,1.86,1.2,.97)
}
// Inner wall, higher south gallery, damaged north-east corner.
for (const s of both) {
  const atX=30.5*s
  parapet([atX,s>0?-24.4:-8.8],[atX,s>0?-8.8:-24.4],4,2.63,11.55)
  parapet([atX,s>0?8.8:24.4],[atX,s>0?24.4:8.8],4,2.63,11.55)
}
parapet([30.5,24.4],[-30.5,24.4],4,2.65,11.55)
parapet([-30.5,-24.4],[30.5,-24.4],4,3.12,14.21)
for (let j=0;j<8;j++) draw(-24.5+j*7,-25.98,9.57,.17,.09,1.43,shadow)
for (let j=0;j<10;j++) draw(-26+j*5.6,25.75,7.29,.17,.11,1.57,shadow)
for (const s of both) for (const j of both) {
  const p=[30.5*s,24.4*j]
  const east=s>0, style=east?ancient:stone
  drum(p,5.49,4,14.04,style,2.74)
  drum(p,5.03,17.74,.3,east?roof:tile)
  drum(p,5.71,17.62,.36,style,1)
  crest(p,5.53,18.04,11,style)
  for (let k=-1;k<=1;k++) {
    const a=Math.atan2(j,s)/d+58*k
    for (const z of [6.15,10.66,15.21]) arrows(p,5.49,a,z,east?{...shadow,...past}:shadow)
  }
  if (east) {
    drum(p,5.49,3.8,j>0?1.01:1.67,ruin,2.74)
    for (let k=0;k<10;k++) {
      const a=k*36
      part('wall',shift(p,a,4.19),j>0?4.81:5.47,2.8,2.41,.25+1.38*cos(a+37)**4,a+90,ruin)
    }
  }
}
// A standing curved fragment leans about 10 degrees from vertical. Vertical
// strips approximate the arc. Everything pivots from the same fracture plane.
for (let i=-7;i<=7;i++) {
  const v=i*.64, out=Math.sqrt(5.49**2-v*v)
  const deep=out-Math.sqrt(Math.max(.1,2.75**2-v*v))
  const high=14.2-.118*i*i+.43*sin(i*107)
  const p=shift([30.5,-24.4],-44,out+high*Math.tan(10*d)/2,v)
  part('box',p,4.24+high/2,high/cos(10),.654,deep/cos(10),-44,{...ruin,pitch:80})
}
for (const z of [7,11,15]) {
  const p=shift([30.5,-24.4],-44,5.525+(z-4.23)*Math.tan(10*d),.05)
  part('box',p,z,.96,.14,.075,-44,{...shadow,...today,pitch:80})
}

// Axial gates. The inner west has a lower profile and no rear stair turrets.
function gate(x,y,a,kind) {
  const f=frame([x,y],a)
  const front=kind==='first', main=kind==='east', inner=main||kind==='west'
  const width=inner?19:front?15.2:14.6
  const r=inner?3.86:2.89
  const h=main?19.4:front?17.8:inner?15.1:11.1
  const depth=inner?10.3:front?10.65:7.1
  const side=(width-4)/2
  const middle=kind==='middle'
  const mainDepth=middle ? 2.68 : depth
  const centreY=(mainDepth-depth)/2
  const z=4.25
  // The outer towers project beyond the island edge. Carry them down to the water.
  if (middle||front) f(0,0,-1.12,width,depth,z+1.12)
  for (const s of both) {
    const u=(width/2+2)/2*s
    f(u,centreY,z-.5,side,mainDepth,h-z+.5)
    if (middle) {
      f(u,mainDepth/2,z-.5,side,depth-mainDepth,1.62)
      f(u,mainDepth/2,z+1.12,side,depth-mainDepth,h-z-1.12,ancient)
    }
    const p=shift([x,y],a,s*(2.19+r),-depth/2+.2)
    if (front) {
      f(s*(2.19+r),-depth/2+.2,-.8,5.14,5.14,7.21)
      part('cone',p,4.9,8.76,8.76,3.36,a+45,{...stone,sides:5})
    }
    if (middle) drum(p,r+.18,-1.21,5.32)
    drum(p,r,front?6.2:3.97,h-(front?6.2:3.97),stone,1.39,front?8:32)
    drum(p,r-.25,h-.37,.35,tile,undefined,front?8:32)
    crest(p,r+.06,h,front?8:7)
    for (let i=0;i<(main?5:inner?4:front?3:2);i++) {
      const sill=front?7.15:5.02
      arrows(p,r,a-90,sill+i*(h-sill-.36)/(main?5:inner?4:front?3:2),shadow,front)
    }
    if (main) {
      const stair=shift([x,y],a,s*7.47,depth/2-.1)
      drum(stair,2.27,4,17.85)
      crest(stair,2.3,21.85,6)
      arrows(stair,2.27,a+90,10.7)
    }
    if (inner||front) {
      f(s*2.95,depth/2+.05,h-4.38,1.9,.28,2.96,{colour:'#3f4540'},'window')
      f(s*2.95,depth/2+.08,h-1.42,2.16,.37,1.15,trim,'arch')
    }
  }
  f(0,centreY,z+3,4.11,mainDepth,1.96,trim,'arch')
  if (middle) {
    f(0,mainDepth/2,z+3,4.11,depth-mainDepth,1.96,ancient,'arch')
    f(0,mainDepth/2,z+4.96,4.01,depth-mainDepth,h-z-4.96,ancient)
  }
  for (const s of both) {
    f(s*2.09,-depth/2,z-.12,.46,.97,3.16,trim)
    f(s*2.09,-depth/2,z+2.8,.74,1.12,.27,trim)
    if (inner) {
      f(s*2.2,depth/2,z,.37,.39,3.01,trim)
      f(s*2.2,depth/2,z+2.8,.64,.62,.31,trim)
    }
  }
  f(0,centreY,z+4.96,4.01,mainDepth,h-z-4.96)
  f(0,-depth/2,z+3,4.58,.49,2.42,trim,'arch')
  f(0,-depth/2,z+5.44,4.65,.49,.22,trim)
  for (const s of both) f(s*2,-depth/2,z,.33,.67,3,trim)
  f(0,centreY,h,width,mainDepth,.7)
  if (middle) f(0,mainDepth/2,h,width,depth-mainDepth,.7,ancient)
  if (main) {
    f(0,depth/2,z+3,4.56,.64,2.32,trim,'arch')
    f(0,depth/2,h-5.01,11.31,.73,.29,trim)
    f(0,depth/2,h-1.85,1.4,.52,1.73,trim)
    for (const s of both) {
      f(s*2.96,depth/2+.17,h-4.33,.18,.23,2.94,trim)
      f(s*2.96,depth/2+.17,h-4.49,2.51,.46,.23,trim)
      f(s*2.96,depth/2+.19,h-1.56,2.57,.4,.18,trim)
      f(s*5.02,depth/2,h-9.45,.7,.17,2.16,{colour:'#3c413e'},'window')
    }
  }
  merlons(f,0,depth/2-.37,h+.7,width,inner?7:5,middle?ancient:stone)
  merlons(f,0,-depth/2+.37,h+.7,5,2)
  if (front||main) {
    for (const v of (main?[depth/2-1,1-depth/2]:[1-depth/2])) {
      for (let j=-4;j<=4;j++) f(j*.38,v,7.22,.092,.15,2.35,beam)
      for (const z of [7.46,8.1,8.7]) f(0,v,z,3.66,.12,.13,beam)
    }
    f(0,-depth/2-.035,10.03,1.17,.19,2.38,{colour:'#485049'},'window')
  }
  if (front) {
    f(0,-depth/2,12.81,4.41,.51,3.11,trim,'arch')
    f(0,-depth/2,15.93,5.2,.45,.38,trim)
    for (const s of both) f(s*1.9,-depth/2,9.93,.31,.5,2.89,trim)
  }
  if (!inner&&!front) {
    f(0,depth/2-1.7,h-1,width,3.4,1.83,ancient)
    f(0,.24,h+.73,width-1,depth-.26,2.72,roof,'roof')
  }
}
gate(30.5,0,90,'east')
gate(-30.5,0,-90,'west')
gate(48.55,0,90,'middle')
gate(-48.55,0,-90,'middle')
gate(104,0,90,'first')

function bridge(start,end,y,level) {
  const span=end-start, mid=(start+end)/2
  draw(mid,y,level-.36,span,4.16,.32,oak,'floor')
  const planks = Math.ceil(span/1.38)
  for (let j=0;j<planks;j++) draw(start+(j+.5)*span/planks,y,level-.04,
    span/planks-.018,4.21,.063,oak,'floor')
  const count=Math.ceil(span/5.96)
  for (const s of both) {
    draw(mid,y+s*1.47,level-.67,span,.35,.37,oak)
    draw(mid,y+s*1.94,level+.98,span,.17,.15,oak)
    for (let j=0;j<count;j++) {
      draw(start+(j+.5)*span/count,y+s*1.94,level,.16,.16,1.04,oak)
      if (j>0) draw(start+j*span/count,y+s*1.47,-.5,.39,.39,level-.17,oak)
    }
  }
  for (const x of [start,end]) draw(x,y,-1,1.94,4.6,level+.7)
}
bridge(51.34,69.18,0,4.26)
bridge(-75.2,-51.36,0,4.26)
bridge(108,136,0,4.24)
draw(122,0,-1.1,7.6,7.1,5.01)
for (const [x,count,sign] of [[-76,8,-1],[137,6,1]]) {
  for (let j=0;j<count;j++) draw(x+sign*j*.49,0,1.53,.51,4.36,2.69-.23*j)
}
// Central and northern platforms. The tower groups communicate with different levels.
draw(85,0,-1.28,36.9,17.74,5.24)
draw(85,0,3.96,36.9,17.74,.24,turf,'floor')
draw(85,0,4.2,36.9,4.1,.07,path,'floor')
draw(87,8.24,3.99,31.3,1.7,4.72)
draw(102,10.3,-1,9.83,7.08,19.85)
draw(102,10.3,18.85,10.04,7.32,.68)
merlons(frame([102,10.3],90),0,-4.48,19.53,7,3)
parapet([106,12],[106,114],-1,3.54,8.56,stone,4.5)
draw(100.5,64,-1,7.6,104,5.25)
for (const y of [30,64,96]) {
  const p=[108,y]
  draw(108,y,-1,5.17,5.17,6.8)
  part('cone',p,4.63,8.03,8.03,2.19,0,{...stone,sides:6})
  drum(p,3.21,5.78,4.58,stone,1.19,6)
  crest(p,3.21,10.36,7)
  arrows(p,3.21,0,7.56,shadow,true)
}
for (const [x,y,a] of [[100,115,180],[72,-82,-90]]) {
  const f=frame([x,y],a)
  for (const s of both) {
    const p=shift([x,y],a,s*4.52,0)
    drum(p,2.88,-1,9.84,stone,1.3)
    drum(p,2.88,8.84,3.21,ancient,1.3)
    crest(p,2.9,12.05,7,ancient)
  }
  f(0,0,-1,5,5,4.3)
  f(0,0,6.46,4.8,5,2.28,trim,'arch')
  f(0,0,8.74,5.8,5,3.3,ancient)
}
// Buttresses on the older, broader dam. Keep the spillway and mill race legible.
parapet([106,-67],[106,-7],-1,3.56,8.9,stone,4.02)
for (let j=0;j<7;j++) {
  const y=-13-j*8.31
  draw(108.29,y,-.43,1.79,1.72,10.12)
  box(109.8,y,2.2,6.94,2.01,1.17,0,stone,-68)
}
draw(103.5,-68,-1,8.49,8.44,13.21)
merlons(frame([103.5,-68]),0,-3.84,12.21,8.35,3)
parapet([96,-78],[104,-69],-1,2.84,8.56)
parapet([72,-87],[96,-78],-1,2.84,8.56)
drum([96,-78],4.15,-1,10.4)
crest([96,-78],4.15,9.4,9)
draw(69.02,-42,-1,1.84,74,4.37)
draw(98.24,-43,3.14,3.8,70,.16,path,'floor')

// A vertical wheel with pitched spokes. Axle runs north to the mill through its south wall.
const mill = frame([87,-40])
for (const s of both) {
  mill(0,2.25+s*3.65,2.8,11.74,.68,1.63)
  mill(s*5.56,2.25,2.8,.68,7.54,1.63)
  mill(s*5.56,2.25,4.43,.68,7.54,2.07,ancient)
  mill(0,2.25+s*3.65,4.43,11.74,.68,2.07,ancient)
  mill(s*3.03,-1.76,4.7,.97,.2,1.33,{...past,colour:'#3f4540'},'window')
  mill(0,-3.57+s*1.37,2.88,17,.65,.99)
}
mill(0,2.25,6.5,12.49,8.47,2.31,roof,'roof')
mill(0,-3.57,3.15,16.92,2.11,.17,{material:'water',colour:'#495f59',...past},'floor')
mill(0,-3.45,5.23,.43,4.16,.46,beam)
for (const u of [-.49,.49]) mill(u,-4.94,3.87,.31,.42,1.33,beam)
mill(0,-4.94,5.14,1.47,.52,.17,beam)
for (let j=0;j<12;j++) {
  const a=j*30
  for (const s of both) box(87+2.01*cos(a),-43.57+s*.64,5.48+2.01*sin(a),1.1,.16,.18,
    a<180?180:0,beam,a<180?90-a:a-270)
  mill(2.04*cos(a),-3.57,5.42+2.04*sin(a),.25,1.53,.16,beam)
}
for (let j=0;j<4;j++) box(87,-43.57,5.33,4.04,.44,.19,0,beam,j*45-45)
mill(-5.4,-3.57,7.61,10.84,1.45,.17,beam)
for (const s of both) {
  mill(-5.4,-3.57+s*.7,7.78,10.84,.17,.42,beam)
  for (const u of [-9,-4]) mill(u,-3.57+s*.64,3.29,.24,.24,4.33,beam)
}

// The great hall. A pitched skin on either side leaves a real volume above
// the tie beams. Two main pairs of windows face the court across a hearth.
const hallY = -17.5
const centre = -1.25
const lightPlaster = {material:'plaster',colour:'#d3bc91',...past}
const linen = {material:'plaster',colour:'#e5d6b4',...past}
const walnut = {material:'timber',colour:'#976d4c',...past}
draw(centre,hallY,4.21,22.3,10.74,.11,{colour:'#a0907d'},'floor')
const northHall = frame([centre,-11.64])
const openings = [[-8.2,2.28],[-4.39,2.28],[2.9,2.28],[6.61,2.28],[9.74,2.1]]
let last = -11.15
for (const [u,w] of openings) {
  const left = u-w/2, right = u+w/2
  northHall((last+left)/2,0,4.2,left-last,1.02,6.86,bristol)
  last = right
  if (u>9) {
    northHall(u,0,6.68,w,1.02,1.46,bristol,'arch')
    northHall(u,0,8.14,w,1.02,2.92,bristol)
    for (const s of both) northHall(u+s*1.04,.55,4.2,.27,.29,2.48,trim)
    continue
  }
  northHall(u,0,4.2,w,1.02,1.72,bristol)
  northHall(u,0,9.04,w,1.02,1.54,bristol,'arch')
  glazing.push(pane([centre+u, -11.64, 5.92],0,w,9.04-5.92,1.54))
  northHall(u,0,10.58,w,1.02,.48,bristol)
  northHall(u,0,5.91,.14,.42,3.34,bristol)
  for (const s of both) {
    northHall(u+s*.57,0,8.6,1.14,.39,.73,bristol,'arch')
    northHall(u+s*1.15,.53,5.79,.16,.27,3.25,trim)
    northHall(u+s*1.16,-.54,5.79,.16,.27,3.25,trim)
    northHall(u+s*1.15,.54,8.93,.32,.34,.17,bristol)
  }
  northHall(u,0,5.78,w+.44,1.56,.17,trim)
  northHall(u,0,9.19,.18,.39,.64,bristol)
  northHall(u,.58,5.39,w+.43,.18,.11,trim)
}
northHall((11.15+last)/2,0,4.2,11.15-last,1.02,6.86,bristol)
northHall(-.71,-.85,4.28,3.69,.68,.16,trim)
northHall(-.71,-.53,4.44,2.75,.14,1.94,{colour:'#403129'})
northHall(-.71,-1.01,6.19,2.95,.36,.29,bristol)
northHall(-.71,-1.02,6.69,3.83,.33,.16,trim)
for (const s of both) {
  northHall(-.71+s*1.36,-1.04,4.36,.28,.38,1.83,bristol)
  northHall(-.71+s*1.36,-1.04,5.98,.43,.51,.29,trim)
}
for (const s of both) northHall(-.71+s*1.54,-.73,4.4,.42,.59,2.04,trim)
northHall(-.71,-.73,6.44,3.71,.67,.28,trim)
northHall(-.71,-.69,6.72,3.14,.37,4.57,bristol)
northHall(-.71,-.09,11.04,2.4,1.17,3.57,bristol)
northHall(-.71,-.09,14.54,2.69,1.39,.21,trim)
for (let i=0;i<4;i++) box(-2.57+i*.33,-12.45,4.41,.87,.16,.19,i*47,beam)
for (const x of [-12.87,10.37]) {
  for (const s of both) draw(x,hallY+s*3.24,4.2,.94,4.32,6.86)
  const end = frame([x,hallY],90)
  end(0,0,6.55,2.16,.94,1.44,trim,'arch')
  end(0,0,7.99,2.16,.94,3.07)
  draw(x,hallY,11.06,.94,11.9,3.84,stone,'roof')
}
for (const s of both) {
  box(centre,hallY+3.21*s,12.87,7.67,23.64,.22,90,{...tile,pastColour:'#655d53'},-s*32)
  draw(centre,hallY+5.54*s,10.8,22.4,.41,.39,oak)
}
draw(centre,hallY,14.89,23.69,.43,.19,tile)
draw(centre,-22.8,4.31,22.25,.14,6.44,lightPlaster)
for (let j=0;j<7;j++) {
  const x = -11.53+3.41*j
  draw(x,hallY,10.34,.26,10.65,.29,oak)
  draw(x,hallY,10.57,.19,.22,4.25,oak)
  for (const s of both) {
    draw(x,hallY+5.15*s,8.84,.46,.51,.75,bristol)
    draw(x,hallY+5.12*s,9.55,.61,.64,.22,bristol)
    box(x,hallY+3.79*s,10.82,3.82,.26,.24,90,oak,-s*43)
    box(x,hallY+2.81*s,12.98,6.47,.18,.16,90,oak,-s*32)
  }
}
for (const y of [-19.78,-15.91]) {
  draw(-.43,y,5.09,13.14,1.08,.11,walnut)
  draw(-.43,y,5.2,13.03,.57,.023,linen)
  draw(-.43,y+.93,4.78,12.97,.39,.13,walnut)
  for (const x of [-6,-2.3,1.6,5.33]) {
    draw(x,y,4.29,.23,.93,.8,walnut)
    draw(x,y+.93,4.29,.17,.36,.49,walnut)
    drum([x,y+.2],.22,5.22,.043,beam,undefined,16)
    drum([x,y+.2],.22,5.26,.051,beam,.04,16)
    drum([x+.39,y+.16],.1,5.22,.23,{colour:'#a17242',...past},.018,12)
  }
}
// Rooms opening westward. The position of the stair is uncertain.
draw(-20.48,-11.64,4.18,14.31,1.18,1.15)
draw(-20.48,-22.3,4.18,14.31,1.14,.41)
draw(-27.26,-17.4,4.18,.92,11.04,6.18)
draw(-20.48,-15.94,7.42,14.27,7.45,.29,beam)
draw(-23.62,-21.19,7.42,7.99,3.05,.29,beam)
for (const x of [-26.21,-21.04,-15.25]) draw(x,-11.64,5.33,2.71,1.18,4.77)
for (const [x,w] of [[-23.62,2.48],[-18.15,3.1]]) {
  draw(x,-11.64,5.33,w,1.18,2.39)
  draw(x,-11.64,9.62,w,1.18,1.47,trim,'arch')
  draw(x,-11.64,7.72,.21,.48,1.91,trim)
  draw(x,-11.64,7.57,w+.48,1.54,.17,trim)
  for (const s of both) {
    draw(x+s*w/4,-11.64,9.34,w/2,.5,.77,trim,'arch')
    draw(x+s*w/2,-11.01,7.73,.22,.27,1.9,bristol)
    draw(x+s*w/2,-11.01,9.45,.41,.38,.22,bristol)
  }
}
for (const [x,w] of [[-26.23,2.76],[-21.04,2.71],[-15.17,2.89]]) {
  draw(x,-11.64,10.1,w,1.18,.99,stone)
}
draw(-20.48,hallY,11.1,14.91,12.19,3.35,roof,'roof')
for (let j=0;j<14;j++) draw(-15.21-.33*j,-21.29,4.19,.33,1.79,.25+j*.243,beam)
draw(-25.15,-22.24,4.21,2.7,.32,2.16,shadow)
draw(-25.15,-22.11,6.38,3.01,.76,.34,trim)
draw(-25.15,-22.32,6.72,2.74,.76,5.65)
for (const x of [12.75,18.7]) draw(x,hallY,4.16,1.36,11.7,1.38)
draw(15.58,-11.64,4.17,7.27,.97,1.47)
draw(15.58,-11.64,5.64,7.27,.97,4.76,ancient)
draw(15.58,-11.1,7.46,1.17,.28,2.01,{...past,colour:'#354240'},'window')
draw(19.12,hallY,4.23,.78,11.73,6.17,ancient)
draw(15.09,hallY,10.39,9.08,12.36,3.25,roof,'roof')
drum([3,2.71],.99,4.15,.99,trim,.36,16)
drum([3,2.71],1.08,5.14,.18,bristol,.43,16)
drum([3,2.71],.65,4.22,.11,shadow,undefined,16)
for (const s of both) draw(3+s*.85,2.71,5.32,.18,.18,1.84,beam)
draw(3,2.71,7.05,2.32,.18,.16,beam)
draw(3,2.71,4.76,.034,.032,2.33,beam)
drum([3,2.71],.27,4.74,.37,beam,.05,12)

// Domestic services against the southern curtain. The postern opens at lake level.
for (let i=0;i<5;i++) {
  const z=3+i*.76, y=-40.51+i*2.1
  draw(-8,y,z,3.51,2.11,1.33,stone,'arch')
  for (const s of both) draw(-8+s*2.14,y,4,.92,2.13,Math.max(.4,z-2.67))
}
draw(-8,-40.03,5.19,5.24,5.43,.71)
draw(-8,-40.03,4.27,5.24,2.19,.92)
draw(-8,-40.03,5.9,5.24,5.43,2.38,ancient)
draw(-8,-40.03,8.28,5.81,5.96,1.67,roof,'roof')
draw(-8,-42.78,6.25,1.27,.19,1.48,{colour:'#394040',...past},'window')
drum([-.39,-39.96],5.43,-1,11.16,stone,2.36)
drum([-.39,-39.96],5.43,10.16,2.85,ancient,2.36)
crest([-.39,-39.96],5.49,13.01,11,ancient)
for (const a of [227,270,316]) arrows([-.39,-39.96],5.43,a,6.42)
for (const x of [6.37,16.62]) {
  draw(x,-33.43,4.1,.9,16.43,1.99)
  draw(x,-33.43,6.09,.9,16.43,4.42,ancient)
}
draw(11.5,-41.39,5.82,10.32,1.13,4.69,ancient)
draw(11.47,-33.41,10.51,11.86,17.01,2.91,roof,'roof')
draw(9.93,-30.15,10.68,1.26,1.19,4.05,ancient)
drum([19.21,-33.17],2.21,4.12,1.13,stone,.67)
drum([19.21,-33.17],2.21,5.25,1.44,ancient,.67)
part('cone',[19.21,-33.17],6.69,4.61,4.61,1.37,0,roof)
for (const x of [38,46]) draw(x,-20.4,4.14,.8,18.13,1.24)
for (const y of [-29.05,-11.72]) draw(42,y,4.14,7.2,.8,1.24)
draw(42,-20.4,5.38,8.8,18.13,4.28,ancient)
part('roof',[42,-20.4],9.66,18.97,9.15,2.95,90,roof)

// Compare the same authored cameras in both eras, including from the court,
// through the gate sequence, across the hall and from the southern waterline.
const views = [
  ['lakes',[-111,-208,138],[-9,4,6]],
  ['mill',[94.5,-54,7.88],[86.73,-43.62,5.92]],
  ['platform',[144,-6.2,10.2],[104,1.6,10.91]],
  ['second-bridge',[80,1.25,7.07],[45,.59,8.73]],
  ['constable',[-5.25,-5.62,8.21],[29,0,13.11]],
  ['hall',[-1,15.57,7.54],[-1.24,-12,9.41]],
  ['rafters',[7.21,-20.85,6.22],[-2.81,-12.65,8.31]],
  ['apartments',[-19.85,3.89,10.74],[-20,-13.72,7.91]],
  ['water-door',[-14.4,-60,2.17],[-6,-42.85,4.56]],
  ['lean',[13.5,-58.9,11.65],[33.92,-28.21,11.92]],
  ['hornwork',[-156,25,69],[-15,0,7]]
].map(([key,eye,look])=>({key,eye,look}))
const scene={finish:'castle',terrain:true,ground:'#869859',groves,parts,glazing,views}
const chapterText=readFileSync(new URL('guide.md',dir),'utf8')
const chapters=parseGuide(chapterText)
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
console.log('Caerphilly ·',parts.length,'parts and',views.length,'camera pairs')
checkTerrain(terrain)
checkScene(scene,chapters)
// Verify use of the two diagnostic remains and the documented hall width.
assert.equal(parts.filter(p=>p.pitch===80 && p.phase==='present' && p.material!=='metal').length,15)
assert(parts.some(p=>p.type==='floor'&&p.size[0]===22.3))
assert.equal(openings.filter(([x])=>x<9).length,4)
for (const [file,value] of [['scene.json',scene],['terrain.json',terrain]]) {
  const uri=new URL(file,dir)
  const data=JSON.stringify(value)+'\n'
  if (process.argv.includes('--check')) {
    assert(readFileSync(uri,'utf8').replaceAll('\r\n','\n')===data,file+' is stale')
  } else writeFileSync(uri,data)
}
