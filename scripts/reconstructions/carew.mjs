// Carew Castle. Run with Node 24, optionally --check. See the site README for the evidence.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {checkScene, checkTerrain} from '../heritage/model.mjs'
import {parseGuide} from '../community/content.mjs'
const glazing=[]
const dir = new URL('../../sites/carew/',import.meta.url)
const parts=[], rad=Math.PI/180, round=n=>Math.round(n*1000)/1000
const past='past',now='present',wood='timber'
function add(type,xy,z,w,d,h,a=0,phase,material='stone',extra={}) {
  const tint = phase===past ? {colour:'#a7a18f'} : phase ? {} : {colour:'#8f8d82',pastColour:'#aaa18f'}
  parts.push({type,at:[...xy,z].map(round),size:[w,d,h].map(round),rotate:round(a),phase,material,...(material==='stone'?tint:{}),...extra})
}
const box=(...v)=>add('box',...v)
const ring=(p,z,r,h,t,phase)=>add('ring',p,z,2*r,2*r,h,0,phase,'stone',{sides:32,thickness:round(t)})
function off([x,y],a,u,v=0){return [x+u*Math.cos(a*rad)-v*Math.sin(a*rad),y+u*Math.sin(a*rad)+v*Math.cos(a*rad)]}
function frame(p,q){
  const a=Math.atan2(q[1]-p[1],q[0]-p[0])/rad, l=Math.hypot(q[1]-p[1],q[0]-p[0])
  return {l,a,at:(u=0,v=0)=>off(p,a,u+l/2,v)}
}
function cren(p,a,l,z,phase){
  const n=Math.max(1,Math.floor(l/2.55))
  for(let i=0;i<n;i++)box(off(p,a,((i+.5)/n-.5)*l),z-.04,1.42,.78,.92,a,phase)
}
function curtain(p,q,h=10.5,base=-4,d=2.25,phase,top=true){
  const {l,a,at}=frame(p,q)
  box(at(),base,l+.43,d,h-base,a,phase)
  if(!top)return
  box(at(0,-d/2+.33),h-.04,l+.19,.8,.85,a,phase)
  box(at(0,-d/2+.33),h-.16,l,.98,.24,a,phase)
  cren(at(0,-d/2+.33),a,l,h+.8,phase)
}
function crown(p,r,z,phase,n=Math.floor(r*2.6)){
  ring(p,z-.12,r+.12,.27,.95,phase)
  ring(p,z,r,.88,.78,phase)
  for(let i=0;i<n;i++){
    const a=i*360/n
    box(off(p,a,r-.39),z+.84, .78,r*3.55/n,.96,a,phase)
  }
}
function passage(p,a,width,deep,z,w,spring,h,phase,rise=w*.48){
  for(const s of [-1,1])box(off(p,a,s*(width+w)/4),z,(width-w)/2,deep,h,a,phase)
  add('arch',p,z+spring,w,deep,rise,a,phase)
  box(p,z+spring+rise,w,deep,h-spring-rise,a,phase)
}
function stair(p,a,n,hi,run,w,phase,z=0){
  for(let i=0;i<n;i++)box(off(p,a,(i+.5)*run/n),z-.18,w,run/n+.01,(i+1)*hi/n+.18,a+90,phase)
}

// The local datum is at the gate thresholds. Great Hall runs N–S. The east
// range and north frontage use the same skewed frame, based on Thorstad fig 4.
const A=12,E=(x,y)=>off([22,0],A,x,y)
const local=([x,y])=>off([0,0],-A,x-22,y)
const pale={colour:'#ccb88f',pastColour:'#e6d5ab'}
const oak={colour:'#a2754d'}
const ashlar=(p,z,w,d,h,a)=>box(p,z,w,d,h,a,undefined,'stone',pale)
function wall(p,q,z,h,d=1.2,phase){
  const {at,l,a}=frame(p,q)
  box(at(),z,l+.14,d,h,a,phase)
}
function hearth(p,a,z,phase){
  const f=(x,y)=>off(p,a,x,y)
  box(f(0,-.36),z,2.96,1.4,.14,a,phase)
  box(f(0,0),z+.09,1.87,.08,1.71,a,phase,'rock',{colour:'#403b33'})
  for(const side of [-1,1])box(f(side*1.09,-.31),z+.14,.33,.7,1.77,a,phase,'stone',{colour:'#dfcdaf'})
  box(f(0,-.32),z+1.85,2.71,.81,.39,a,phase,'stone',{colour:'#dfcdaf'})
  box(f(0,-.4),z+2.22,2.94,.96,.15,a,phase)
}
function stack(p,a,z,phase){
  box(p,z,2.1,1.42,2.09,a,phase)
  box(p,z+1.97,2.27,1.61,.25,a,phase)
  for(const s of [-1,1]){
    box(off(p,a,s*.53),z+2.2,.68,.69,1.34,a,phase)
    box(off(p,a,s*.53),z+3.45,.88,.89,.21,a,phase)
  }
}
// Real through lights. The opened apertures, mullions and transoms survive.
// Only some lights receive the speculative glass described in the brief.
function light(p,a,z,w,h,n=4,rows=3,glass=false){
  for(let i=1;i<n;i++)ashlar(off(p,a,w*(i/n-.5)),z,.14,.46,h,a)
  for(let i=1;i<rows;i++)ashlar(p,z+h*i/rows-.063,w,.48,.126,a)
  if(glass)box(p,z,w,.03,h,a,past,'glass',{colour:'#8d9a98'})
}
// Gentle ridge overlooking a tidal creek. Simulate the southern orchard,
// sheltered terraces west of the castle, more distant fields and a low shore.
function height(x,y){
  const [u,v]=local([x,y])
  const wobble=.49*Math.sin(.48*x-.09*y)+.27*Math.cos(.82*y+x*.51)
  const bank=38+.168*x+3*Math.cos(x*.11)+wobble
  const opposite=132+15*Math.cos(.023*x)+6*Math.sin(.14*x)+wobble
  const meadow=Math.max(0,-y-25,x-65,-x-68)
  let z=-.1+meadow*(.031+.03*Math.sin(x*.08)+.014*Math.sin(y*.1))
  if(x< -34&&y> -25)z-=Math.min(5,(-34-x)*.064)
  if(y>bank-3){
    const down=y-bank+3
    z-=down*.37
    // Small folds in the illustrative grassy bank above the pond.
    // Fade to the original crest and stop before the waterline.
    const slope=Math.min(1,down/4,Math.max(0,(-1-z)/2),Math.max(0,(z+6.6)/2))
    z+=slope*(.38*Math.sin(.39*x+.23*y)+.21*Math.cos(.94*x-.73*y)+.17*Math.sin(1.58*y+.65*x))
  }
  if(y>opposite-12)z=Math.max(z,-10+(y-opposite+12)*.31+1.36*Math.sin(.1*x)*Math.sin(.138*y))
  // Cut the eastern ditch below the crossing without opening it under the gate.
  if(v> -10&&v<22)z-=Math.max(0,2.05-.78*Math.abs(u-25.45))
  return round(Math.max(-10,z))
}
const terrain={size:257,step:1.5,east:0,north:0,datum:0,crs:'LOCAL:1',
  source:'Original illustrative heights relative to the court at Carew Castle. Setting after Cadw PE001 and Coflein 301206. No survey elevations imported.',
  licence:'CC BY-SA 4.0',heights:Array.from({length:257**2},(_,i)=>height((i%257-128)*1.5,(128-Math.floor(i/257))*1.5))}
box([0,92],-7.27,382,190,.23,0,undefined,'water',{colour:'#506d6b'})
const groves=[[-149,152,33,12],[-83,156,29,10],[-30,172,26,14],[57,159,33,9],[108,151,34,12],
  [164,166,22,9],[-97,-17,22,10],[-113,-78,34,11],[-81,-139,26,14],[22,-132,40,9],
  [71,-121,39,11],[143,-58,31,14],[94,24,13,7],[110,-3,14,8],[125,35,14,8],
  [-43,-54,17,6],[-5,-53,15,6],[38,-52,18,7],[69,-32,12,7]]
for(let i=0;i<4;i++)box([-43-i*6.35,-3],-2.3-i*.38,6.62,30,1.92,-3,undefined,'grass')
for(const s of [-1,1]){
  const end=E(78,s*11)
  wall(E(33,s*9),end,-.64,1.56,.72)
  wall(E(33,s*9),E(33,s*17),-.65,1.59,.75)
  for(let j=0;j<3;j++)box(E(46+j*9,s*12),-.5,8.55,2.6,.99,A,past,'grass',{colour:'#56743c'})
}
// Civil War earthwork on the approach, later reduced to a low bank.
for(const [p,q] of [[E(29,7.6),E(36,5.5)],[E(36,5.5),E(33,.87)]]){
  const {at,l,a}=frame(p,q)
  box(at(),-.43,l,2.93,.78,a,now,'grass')
  box(at(),.32,l-1.1,1.83,.26,a,now,'grass')
}


// Perrot's north range. The eastern section is just over 31 m, on a
// different axis from the older western work. Two blind projections divide
// six upper window pairs on the river elevation. See Thorstad fig. 3.
const gallery=9.17
function galleryBay(p,a,w,glass,loop=true,cols=4){
  const g=Math.min(w-1.12,2.94)
  const side=(w-g)*.5
  if(loop){
    const r=Math.min(.95,g*.41)
    box(p,-1,w,1.36,3.36,a)
    for(const s of [-1,1])box(off(p,a,s*(w+r)/4),2.36,(w-r)/2,1.36,1.23,a)
    box(p,3.59,w,1.36,1.78,a)
  }else box(p,-1,w,1.36,6.37,a)
  for(const s of [-1,1]){
    box(off(p,a,s*(g+side)/2),5.35,side,1.34,8.1,a)
    ashlar(off(p,a,s*(g+.08)/2),5.28,.2,1.43,8.28,a)
  }
  box(p,8.85,g,1.34,.99,a)
  for(const z of [5.35,9.83]){
    ashlar(p,z-.11,g+.36,1.59,.16,a)
    ashlar(p,z+3.4,g+.36,1.49,.22,a)
    light(p,a,z,g,3.5,cols,3,glass&&(z<8||cols===2))
  }
  box(p,13.42,w,1.36,1.36,a)
}
for(let i=0;i<8;i++){
  const x=-40.5+6*i
  if(i===1||i===4){
    // Half-round oriels with two string courses that return into the wall.
    const p=E(x,30.3)
    for(let j=0;j<7;j++){
      const a=180-j*180/7
      wall(off(p,A+a,2.92),off(p,A+a-180/7,2.92),-2.5,17.31,1.21)
    }
    for(const z of [4.83,9.04,14.28])for(let j=0;j<7;j++){
      const a=A+180-j*180/7
      wall(off(p,a,3.36),off(p,a-180/7,3.36),z,.26,.66)
    }
    for(const z of [4.51,gallery-.26,14.13])add('column',p,z,6.01,6.01,.23,A,past,wood,{sides:18,...oak})
    for(const a of [28,73,118,163])box(off(p,a+A,2.89),14.71,.79,1.37,.84,a+A)
    box(off(p,90+A,3.48),2.18,.91,.18,1.16,A,undefined,'rock',{colour:'#363a35'})
  }else galleryBay(E(x,30.3),A,6.06,i%3!==1)
}
// The curved termination is faceted into seven chords. Four are open.
const end=E(4.5,26.35)
for(let j=0;j<7;j++){
  const a=A+90-j*180/7
  const {at,l,a:b}=frame(off(end,a,3.95),off(end,a-180/7,3.95))
  if(j%2===0)galleryBay(at(),b,l+.31,j===2,false,2)
  else box(at(),-1,l+.35,1.34,15.8,b)
  if(j%2===1)box(at(),14.72,1.44,.8,.82,b)
}
for(const z of [4.83,9.04,14.28]){
  // The visible half of each band sits outside the semicircle.
  for(let j=0;j<7;j++){
    const a=A+90-j*180/7
    wall(off(end,a,4.48),off(end,a-180/7,4.48),z,.24,.61)
  }
}
for(const z of [4.51,gallery-.26,14.13])add('column',end,z,8,8,.23,A,past,wood,{sides:20,...oak})
// Broad bands at the feet of the two north bays and shallow returns on
// the recessed basement lights frame the openings close to water level.
for(const x of [-34.5,-16.5]){
  const p=E(x,30.3)
  for(let j=0;j<7;j++){
    const a=A+180-j*180/7
    wall(off(p,a,3.36),off(p,a-180/7,3.36),-1.95,2.85,.96)
  }
}
for(const x of [-38.5,-30.6,-22.7,-6.9])galleryBay(E(x,22.4),A,7.95,true,false)
passage(E(-14.8,22.4),A,7.94,1.42,-.5,2.69,2.88,15.3,undefined,1.16)
box(E(.81,22.4),-1,7.54,1.34,15.8,A)
for(const v of [22.4,30.3]){
  for(const z of [4.83,9.04,14.28])box(E(-19.55,v),z,48.16,1.62,.22,A)
  for(let i=0;i<19;i++){
    const u=-42.32+i*2.51
    if(v<30||Math.min(Math.abs(u+34.5),Math.abs(u+16.5))>3)box(E(u,v),14.72,1.45,.94,.85,A)
  }
}
box(E(-42.91,26.35),-1,1.64,8.3,15.8,A)
box(E(-27.38,26.35),-1,.99,8.52,10.18,A)
for(const z of [4.51,gallery-.18,14.02])box(E(-19.47,26.35),z,47.9,7.76,.18,A,past,wood,oak)
for(let i=0;i<11;i++)box(E(-40.1+4.21*i,26.35),13.72,.27,7.93,.31,A,past,wood,oak)
add('roof',E(-19.4,26.35),14.18,48.14,7.55,1.36,A,past,'slate')
hearth(E(-14.8,23.13),A+180,gallery)
stack(E(-14.8,22.57),A,14.46,past)
// The inventory records prepared boards and glass. Their placement, like
// the incomplete fitting out, is illustrative.
for(const x of [-10.5,-4.5]){
  for(const s of [-1,1])ashlar(E(x+1.51*s,29.54),9.67,.23,.34,3.89,A)
  ashlar(E(x,29.53),9.52,3.36,.34,.25,A)
}
for(let i=0;i<4;i++)box(E(-5.45,24.05+(i%2)*.39),gallery+Math.floor(i/2)*.094,3.65,.36,.089,A+i,past,wood,{colour:'#c49462'})


// Rhys's hall. Real paired voids through the western wall. Cross arches
// below are a constrained interpretation of Cobb's two files of nine bays.
const SW=[-24,-17.5],NW=[-26.8,18.8],hallZ=4.44
function westTower(p,a,north){
  // Hollow square plinth on a skew, rising into a circular room.
  const f=(u,v)=>off(p,a,u,v)
  for(const s of [-1,1])box(f(s*4.88,0),-1.41,1.58,11.25,6.51,a)
  box(f(0,4.87),-1.41,10.15,1.63,6.51,a)
  if(north){
    passage(f(1.76,-4.86),a,5.17,1.62,-.28,1.66,2.16,5.38)
    box(f(-2.7,-4.86),-1.41,3.85,1.62,6.51,a)
  }else box(f(0,-4.87),-1.41,9.52,1.62,6.51,a)
  for(const u of [-1,1])for(const v of [-1,1]){
    const q=f(u*4.22,v*4.22)
    box(q,-1.31,2.95,2.95,5.96,a)
    if(north||u<0||v<0){
      const b=a+Math.atan2(v,u)/rad
      add('roof',off(p,b,5.03),4.57,2.22,4.91,2.16,b+90,undefined,'stone')
    }
  }
  box(p,-.76,9.87,10.71,.76,a)
  ring(p,4.58,5.25,11.84,2)
  for(let i=0;i<14;i++){
    const b=a+i*360/14
    box(off(p,b,5.21),15.65,.64,.41,1,b)
    if(i%3===0&&(north?i!==0:i!==3))for(const z of [6.86,11.61]){
      add('window',off(p,b,5.24),z,1.31,.12,2.15,b+90,undefined,'glass',{colour:'#485459'})
      ashlar(off(p,b,5.23),z-.14,1.63,.55,.21,b+90)
    }
  }
  for(const z of [4.47,9.94,16.18])add('column',p,z,8.81,8.81,.19,0,past,wood,{sides:26})
  crown(p,5.48,16.36)
}
westTower(SW,0,false)
westTower(NW,-30,true)
for(let i=0;i<9;i++){
  const y=2.91*(i-4)
  if(i<8)box([-18.65,y+1.45],-.25,.62,.73,2.58,0,past)
  for(const x of [-20.89,-16.41])add('arch',[x,y],2.28,4.57,2.91,1.97,0,past)
}
box([-18.65,0],4.24,10.4,26.3,.2,0,past,wood,oak)
function hallWall(p,a,w,d,lights){
  const f=t=>off(p,a,t)
  if(p[0]>-16){
    passage(p,a,w,d,-.24,2.87,2.22,5.92)
    add('door',off(p,a,-1.23,-1.28),0,1.32,.18,2.34,a+90,past,wood)
  }else box(p,-.77,w,d,6.45,a)
  const opening=w*.49
  for(const s of [-1,1])box(f(s*(opening+w)*.25),5.64,(w-opening)*.5,d,5.44,a)
  add('arch',p,9.66,opening,d,1.42,a)
  light(p,a,5.65,opening,4.12,lights,2,false)
  const facing=a+(p[0]>-16?180:a===0?180:0)
  glazing.push(pane([...p,5.65],facing,opening,9.66-5.65,1.42))
  for(let i=0;i<lights;i++){
    const q=f(opening*((i+.5)/lights-.5))
    add('arch',q,9.32,opening/lights,.51,.67,a)
  }
  ashlar(p,5.51,opening+.39,d+.29,.23,a)
  box(p,11.06,w,d,3.1,a)
}
box([-18.58,0],-.63,10.79,26.8,.63)
for(const y of [-8.72,0,8.72])hallWall([-23.85,y],90,8.76,2,3)
hallWall([-13.6,-1.78],90,9.91,1.31,3)
hallWall([-18.6,-13.14],0,9.81,1.48,4)
box([-18.6,13.13],-.71,11.39,1.48,14.87)
for(const x of [-23.85,-13.6]){
  box([x,0],14.02,26.4,1.5,.27,90)
  cren([x,0],90,26.4,14.26)
}
add('roof',[-18.65,0],13.58,26.04,9.73,1.42,90,past,'slate')
for(let i=-2;i<=2;i++){
  box([-18.6,i*4.6],12.68,9.73,.32,.36,0,past,wood,oak)
  for(const s of [-1,1])box([-18.59+3.29*s,i*4.6],11.66,3.54,.24,.28,0,past,wood,{pitch:-s*38,...oak})
}
// Polygonal oriel projecting into the court at the high end.
box([-13.6,8.08],-.95,9.96,1.31,5.34,90)
for(const y of [4.38,11.78])box([-13.6,y],4.36,1.38,2.6,9.8)
box([-13.6,8.08],11.03,1.4,5.4,3.14)
const bow=[[-13.56,5.42],[-11.31,6.31],[-11.31,9.85],[-13.56,10.74]]
for(let i=0;i<3;i++){
  const {at,l,a}=frame(bow[i],bow[i+1])
  box(at(),-.6,l+.43,.91,6.18,a)
  light(at(),a,5.54,l,4.51,i===1?3:2,2,i!==1)
  if(i===1)glazing.push(pane([...at(),5.54],a+180,l,4.51))
  ashlar(bow[i],5.45,.46,.64,4.71,a)
  box(at(),10.01,l+.43,.93,1.28,a)
}
box([-12.26,8.03],11.14,2.89,5.63,.34)
box([-12.58,8.03],4.27,2.52,4.23,.17,0,past,wood)
// Porch and flight after the remains in Thorstad fig 2. Three plain plaques
// locate the heraldry. Neither a facsimile nor an attribution of pigments.
box([-13.6,-9.87],-.42,1.41,6.34,4.84)
passage([-13.6,-9.87],90,6.34,1.41,4.39,3.43,2.54,9.76)
for(const y of [-12.43,-7.23]){
  box([-10.42,y],-.42,6.41,.97,11.09)
  box([-4.32,y],-.42,6.27,.77,1.31)
  box([-4.3,y],2.82,7.44,.37,.32,180,past,'stone',{pitch:35.7})
  box([-4.38,y],1.84,5.67,.33,1.19,180,past,'stone',{pitch:35.7})
}
passage([-7.88,-9.84],90,5.08,1.26,4.38,3.06,2.29,4.96)
box([-7.88,-9.84],-.44,1.26,5.08,4.82)
box([-7.88,-9.84],9.34,1.29,5.19,1.43)
for(const s of [-1,1])box([-7.88,-9.84+s*2.11],10.75,1.29,1.02,1.8)
light([-7.88,-9.84],90,10.74,3.32,1.8,3,1,true)
ashlar([-7.88,-9.84],10.53,1.68,3.69,.25,0)
box([-7.88,-9.84],12.51,1.3,5.19,.78)
cren([-7.88,-9.84],90,5.16,13.25)
for(let i=-1;i<=1;i++)ashlar([-7.22,-9.84+i*.89],8.58,.24,.75,.92,0)
stair([-1.23,-9.84],180,20,hallZ,6.15,4.32,past)
box([-10.6,-9.84],4.22,6.94,4.92,.22,0,past)
add('roof',[-10.56,-9.84],10.62,5.71,6,1.44,0,past,'slate')
// Lost musicians' platform and an illustrative stair against the wall.
box([-18.61,-10.88],8.1,8.7,2.96,.21,0,past,wood,oak)
box([-18.61,-9.41],9.19,8.67,.18,.18,0,past,wood,oak)
for(let i=-4;i<=4;i++)box([-18.61+i,-9.41],8.29,.12,.12,1.01,0,past,wood,oak)
for(const x of [-21.94,-15.28])box([x,-9.61],hallZ,.29,.29,3.8,0,past,wood,oak)
stair([-22.21,-4.28],-90,17,3.87,5.43,1.41,past,hallZ)


// Approach from the east. A narrow pit, upper chamber and watch turret.
// No drawbridge chains. Sources disagree on the crossing mechanism.
const gateY=.22
box(E(19.04,gateY),-.54,6.08,3.81,.55,A)
box(E(-.08,-6.51),-.57,9.64,3.51,.58,A)
box(E(6.78,-6.51),-.47,5.03,3.18,.48,A)
box(E(0,12.89),-.83,7.72,18.47,.83,A,undefined,'stone',{colour:'#938775',pastColour:'#baad95'})
for(const s of [-1,1])for(const t of [1,2,3])box(E(s*3.04,6.21+t*4.41),-.46,.34,4.48,.67,A)
box(E(-4.02,6.18),-.51,1.73,2.1,.52,A)
passage(E(19.1,gateY),A+90,6.35,5.5,-.21,3.31,2.51,4.66)
for(const s of [-1,1]){
  const y=gateY+s*2.61
  box(E(19.1,y),4.39,5.5,1.15,3.86,A)
  const x=19.1+s*2.25
  box(E(x,gateY),4.36,1.05,4.26,1.04,A)
  for(const t of [-1,1])box(E(x,gateY+t*1.73),5.37,1.05,1.28,1.71,A)
  light(E(x,gateY),A+90,5.37,2.21,1.72,2,1,true)
  box(E(x,gateY),7.06,1.05,4.26,1.15,A)
  for(let j=0;j<6;j++)box(E(19.1+2.74*s,gateY+(j-2.5)*1.01),7.53,.65,.41,.72,A)
  cren(E(x,gateY),A+90,5.6,8.45)
  cren(E(19.1,y),A,5.5,8.45)
}
box(E(19.1,gateY),8.18,6.28,7.1,.32,A)
box(E(19.1,gateY),4.36,5.36,5.97,.21,A,past,wood)
box(E(16.95,gateY+2.3),7.75,1.95,1.85,2.49,A)
box(E(16.95,gateY+2.3),10.12,2.16,2.04,.3,A)
for(const s of [-1,1])add('door',E(20.52,gateY+s*1.41),0,1.45,.17,2.4,A,past,wood)
box(E(25.46,gateY),-.29,7.56,3.27,.31,A,past,wood,oak)
for(const s of [-1,1]){
  for(let i=0;i<4;i++)box(E(22.12+i*2.23,gateY+s*1.48),-1.17,.16,.16,2.21,A,past,wood)
  box(E(25.46,gateY+s*1.48),.94,7.16,.14,.13,A,past,wood)
  box(E(25.46,gateY+s*1.42),-2.8,7.4,.32,2.8,A,now)
}
box(E(25.46,gateY),-2.41,7.55,2.73,2.42,A,now,'earth')
for(const [p,q] of [[E(5,-13),E(19.1,-13)],[E(19.1,-13),E(19.1,gateY-3)],
  [E(19.1,gateY+3),E(19.1,32.21)],[E(19.1,32.21),E(7.26,28.68)]])curtain(p,q,2.13,-1.9,1.24)
for(const [u,v] of [[-11.6,-8.32],[-4.66,9.3]])wall(E(9,u),E(9,v),-.34,3.27,.89)
passage(E(0,-6.51),A+90,5.68,9.22,-.2,3.44,2.77,4.98)
for(const y of [-8.85,-4.17])box(E(0,y),4.76,9.22,1,5.52,A)
for(const s of [-1,1]){
  const x=s*4.12
  box(E(x,-6.51),4.73,.98,4.19,5.52,A)
  add('window',E(x+s*.53,-6.51),6,1.69,.13,2.23,A+90,undefined,'glass',{colour:'#516162'})
  cren(E(x,-6.51),A+90,5.66,10.22)
  add('door',E(-2.54,-6.51+s*1.53),0,1.68,.19,2.65,A,past,wood)
}
for(let i=-5;i<=5;i++)box(E(-.31,-6.51+i*.28),2.65,.14,.11,1.68,A,past,wood)
box(E(-.31,-6.51),3.19,.16,3.06,.14,A,past,'metal')
box(E(0,-6.51),10.09,9.36,5.73,.26,A,past,wood)
// Old tower. The blocked arch retains a narrow slit. Avoid creating an
// accidental alternative through route beside the working inner gate.
passage(E(3.79,.24),A+90,8.02,1.43,-.38,3.66,2.42,5.5)
box(E(3.76,.24),-.42,.71,3.49,4.76,A,undefined,'stone',{colour:'#736f61',pastColour:'#998d7b'})
box(E(4.13,.24),1.06,.086,.21,1.73,A,undefined,'rock',{colour:'#201f1c'})
for(const y of [-3.24,3.67])box(E(.2,y),-.52,8.63,1.18,16.45,A)
for(const x of [-3.68,3.79]){
  box(E(x,.25),5.07,1.45,6.88,10.83,A)
  for(const z of [6.26,11.78]){
    const s=Math.sign(x)
    add('window',E(x+s*.77,.2),z,2.54,.19,2.22,A+90,undefined,'glass',{colour:'#4f6164'})
    ashlar(E(x+s*.77,.2),z-.1,2.89,.48,.22,A+90)
  }
  cren(E(x,.28),A+90,8,15.86)
}
box(E(-3.68,.25),-.35,1.4,6.92,5.49,A)
box(E(.23,.29),15.72,8.93,8.11,.26,A,past,'slate')
for(const y of [-3.24,3.67])cren(E(.2,y),A,8.52,15.86)
box(E(4.97,-2.88),-.38,1.65,1.56,14.38,A)
stack(E(-1.38,-3.22),A,15.7,past)
// The solar and chapel stand over the great undercroft and its neighbour.
const first=3.86
for(const s of [-1,1]){
  const x=s*3.81
  for(let i=0;i<4;i++){
    const y=6.21+i*4.41
    if(i===0&&s<0)passage(E(x,y),A+90,4.42,1.41,-.29,2.03,2.15,4.2,undefined,.64)
    else if(i===2&&s<0){
      box(E(x,y),-.55,1.41,4.42,1.85,A)
      for(const t of [-1,1])box(E(x,y+t*1.34),1.27,1.41,1.77,1.16,A)
      box(E(x,y),2.4,1.41,4.42,1.5,A)
    }else box(E(x,y),-.55,1.41,4.42,4.45,A)
    if(s>0&&(i===1||i===2))continue
    for(const level of [first,8.91]){
      box(E(x,y),level,1.41,4.42,1.03,A)
      for(const t of [-1,1])box(E(x,y+t*1.68),level+1,1.41,1.07,2.48,A)
      box(E(x,y),level+3.44,1.41,4.42,1.66,A)
      light(E(x,y),A+90,level+1,2.36,2.48,3,2,i%2===1)
      if(i%2===0)glazing.push(pane([...E(x,y),level+1],A-90*s,2.36,2.48))
      ashlar(E(x,y),level+.87,2.71,1.65,.19,A+90)
    }
    cren(E(x,y),A+90,4.48,13.99)
  }
}
// The flat segmental vault survives. The missing transverse ribs belong
// to the earlier view. Repeated blind side arches pick out its bays.
add('arch',E(0,12.73),2.36,6.72,17.69,1.38,A)
for(let i=0;i<=4;i++){
  const y=4.02+i*4.41
  for(const s of [-1,1]){
    box(E(s*3.01,y),-.22,.5,.67,2.67,A)
    ashlar(E(s*2.97,y),2.18,.66,.81,.16,A)
  }
  add('arch',E(0,y),2.24,6.38,.29,1.34,A,past)
  if(i<4)for(const s of [-1,1])add('arch',E(s*3.04,y+2.21),1.8,4.42,.26,.84,A+90)
}
box(E(0,12.89),3.69,7.75,17.92,.17,A)
box(E(0,12.89),8.72,7.75,17.92,.19,A,past,wood)
for(const [phase,h] of [[past,2.57],[now,2.13]])add('roof',E(0,12.89),13.73,18.28,7.63,h,A+90,phase,'slate')
hearth(E(.21,21.67),A,first)
stack(E(1.13,21.77),A,13.85)


// Chapel. A three-sided apse seen from the west doorway, and a lower
// opening through to the Lesser Hall. The dressing tones are illustrative.
const C=(x,y=0)=>E(x,12.84+y)
const chapel=[C(3.87,-3.19),C(13.89,-3.19),C(15.76,-1.31),C(15.76,1.31),C(13.89,3.19),C(3.87,3.19)]
box(C(9.07),3.6,10.41,6.42,.26,A)
add('column',C(12.81),3.52,6.52,6.52,.34,A+22.5,undefined,'stone',{sides:8})
for(const s of [-1,1])box(C(3.87,s*3.65),3.8,1.45,1.76,10.29,A)
box(C(3.85),3.76,1.24,5.79,1.24,A)
passage(C(3.85),A+90,5.87,1.24,5,1.51,.82,4.03,undefined,.61)
for(let i=0;i<5;i++){
  const p=chapel[i],q=chapel[i+1]
  const {l,a,at}=frame(p,q)
  wall(p,q,-.92,6.22,1.22)
  if(i%2===0){
    const u=(i===0?2.21:i===4?-2.21:0),w=1.57
    for(const s of [-1,1]){
      const width=(l-w)/2-s*u
      box(at(u+s*(width+w)/2),5.28,width+.21,1.23,3.42,a)
    }
    add('arch',at(u),7.49,w,1.22,1.21,a)
    ashlar(at(u),5.22,w+.23,1.54,.14,a)
    if(i===2){
      ashlar(at(u),5.28,.14,.37,2.57,a)
      for(const s of [-1,1])add('arch',at(s*.35),7.22,.76,.42,.61,a)
    }
  }else wall(p,q,5.26,3.5,1.24)
  wall(p,q,8.69,1.94,1.22)
  wall(p,q,10.58,3.5,1.24)
  if(i<3)cren(at(),a,l,14.03)
}
add('arch',C(8.96),7.47,6.15,10.55,2.42,A+90)
for(const x of [4.68,9.01,13.46])add('arch',C(x),7.45,5.74,.26,2.21,A+90,past,'stone',{colour:'#c9b593'})
add('column',C(12.82),9.34,6.29,6.29,.52,A+22.5,undefined,'stone',{sides:8})
add('roof',C(9.55),13.91,11.98,6.53,2.11,A,past,'slate')
for(const s of [-1,1]){
  const q=C(14.25,s*1.68),b=A-s*45
  ashlar(q,4.63,1.04,.53,.16,b)
  box(q,4.76,.79,.22,.82,b,undefined,'rock',{colour:'#8e8068'})
  for(const t of [-1,1])ashlar(off(q,b,t*.46),4.73,.14,.45,.65,b)
  add('arch',q,5.35,.98,.43,.58,b,undefined,'stone',{colour:'#c5aa83'})
}
add('ring',C(13.96,-1.42),4.71,.74,.61,.21,A+45,undefined,'stone',{thickness:.08,sides:12,colour:'#d0bc9b'})
// Old stair block, on the inner face of the east range.
passage(E(-8.37,.18),A+90,7.53,1.04,-.32,2.74,2.47,11.83,undefined,.78)
for(const y of [-3.18,3.54])box(E(-6.32,y),-.57,5.34,.98,12.11,A)
for(const y of [-1.41,1.77])add('window',E(-8.94,y),6.23,1.73,.16,2.4,A+90,undefined,'glass',{colour:'#4b5554'})
stair(E(-6.28,-2.81),A+90,16,first,5.88,2.26,past)
add('roof',E(-6.33,.16),11.53,5.35,7.42,1.68,A,past,'slate')
cren(E(-8.32,.17),A+90,7.56,11.46)
// Horseshoe tower. Simplify the basement route to one low vaulted opening.
const SE=E(.76,-14.66)
ring(SE,3.86,4.82,10.77,1.98)
passage(SE,A+90,9.38,9.06,-.33,4.37,2.31,4.24,undefined,1.65)
crown(SE,5.1,14.54)
for(let j=0;j<14;j++){
  const b=A+j*360/14
  box(off(SE,b,4.81),13.94,.68,.41,.62,b)
  if(j%3===0)for(const z of [5.38,10.22])add('window',off(SE,b,4.85),z,1.23,.14,2.15,b+90,undefined,'glass',{colour:'#414c4b'})
}
for(const z of [8.64,14.42])add('column',SE,z,9.12,9.12,.15,0,past,'slate',{sides:20})
// The kitchen follows the feet recorded in 1532. The wall, gable, loft
// and exact location shown here are inferred. Preserve the later breach.
const kitchen=[2,-18.19],k=(x,y)=>off(kitchen,0,x,y)
for(const s of [-1,1]){
  box(k(4.54*s,0),-.57,1,8.54,11.79,0,past)
  box(k(0,-3.81*s),-.57,9.37,.97,11.79,0,past)
  box(k(0,-3.82*s),-.64,9.37,.98,.89,0,now)
  for(const x of [-2.59,2.59])add('window',k(x,4.34*s),5.97,1.4,.14,2.14,0,past,'glass',{colour:'#514e42'})
}
add('door',k(0,4.34),0,1.67,.21,2.82,0,past,wood)
for(const z of [3.83,8.53])box(k(z>5?2:0,0),z,z>5?4.78:9.54,7.96,.22,0,past,wood)
add('roof',k(0,0),11.2,10.22,8.72,2.51,0,past,'slate')
stack(k(-3.57,-.06),0,10.86,past)
box(k(4.07,3.68),-.51,3,3.33,14.41,0,past)
cren(k(4.07,5),0,3.21,13.82,past)
box(k(4.07,3.68),13.76,3.28,3.49,.31,0,past)
curtain([-19.2,-15.24],k(-4.4,3.05),8.65,-1,1.95,past)
curtain(k(4.51,3.05),E(-3.56,-14.47),8.65,-1,1.95,past)
for(const [p,q,h] of [[[-19.23,-15.24],[-15.3,-15.18],6.17],[[-15.3,-15.18],[-12.84,-15.14],2.85],
  [[-12.84,-15.14],[-8.68,-15.14],.84],[[12,-15.11],[15.67,-15.14],1.1],
  [[15.67,-15.14],[18.24,-15.12],3.6],[[18.24,-15.12],E(-3.56,-14.47),7.42]])wall(p,q,-.51,h+.51,1.95,now)


// Narrow recess lighting and a screen at the musicians' end of the hall.
// A lightly set board provides scale without asserting a particular occasion.
for(const [x,y] of [[-15.28,-9.61],[-21.94,-9.61]]){
  for(const s of [-1,1])box([x+s*.64,y],7.37,1.74,.21,.17,0,past,wood,{pitch:s*42,...oak})
}
for(const x of [-16.3,-21]){
  box([x,-9.61],hallZ,1.94,.22,2.44,0,past,wood,oak)
  box([x,-9.61],hallZ+2.39,2.19,.39,.24,0,past,wood,{colour:'#c49b72'})
}
for(const y of [0,4.21]){
  box([-18.87,y],hallZ+.79,4.01,1.27,.13,90,past,wood,{colour:'#ce9b74'})
  box([-18.87,y],hallZ+.92,3.95,.76,.025,90,past,'plaster',{colour:'#eadabb'})
  for(const s of [-1,1]){
    box([-18.87,y+s*1.35],hallZ,.17,1.16,.84,90,past,wood,oak)
    box([-18.87+s*1.16,y],hallZ+.44,4,.38,.13,90,past,wood,{colour:'#c38f65'})
    for(const t of [-1,1]){
      box([-18.87+s*1.16,y+t*1.44],hallZ,.21,.34,.47,90,past,wood,oak)
      add('column',[-18.87+s*.36,y+t*.95],hallZ+.94,.33,.33,.038,0,past,'metal',{colour:'#989891',sides:16})
    }
  }
}
for(const y of [-8.72,0,8.72]){
  ashlar([-23.09,y],5.1,4.87,.9,.35,90)
  for(const s of [-1,1])box([-22.77,y+s*2.56],5.55,.11,.92,3.86,0,past,wood,oak)
}
for(const x of [-22.93,-14.29])for(const y of [-4.6,4.6]){
  box([x,y],10.9,.85,1.08,1.04)
  box([x,y],11.85,.96,1.16,.21)
}
hearth([-18.68,12.36],0,hallZ,past)
stack([-18.68,12.85],0,13.73,past)
// Suggest stores within the dark undercroft. Two small binding bands
// distinguish wooden tubs from columns under the shallow barrel.
for(const [x,y,r] of [[2.19,6.54,.46],[2,7.63,.49],[-2.23,10.32,.45]]){
  add('column',E(x,y),0,2*r,2*r,.98,A,past,wood,{sides:16,...oak})
  for(const z of [.16,.74])add('ring',E(x,y),z,2*r+.04,2*r+.04,.066,A,past,'metal',{sides:16,thickness:.043})
}


// A single matched point per chapter. Both eras and the extra portrait
// stand-off need to clear the same stonework.
const views=[
  ['millpond',[...E(3,108),-1.32],[...E(-19,26),5.04]],
  ['grassy-courts',[...E(54.02,-2.31),1.75],[...E(17.44,.47),5.24]],
  ['wrong-door',[...E(17.18,-5.46),5.12],[...E(4.51,-3.51),3.29]],
  ['chapel-light',[...C(6.22,.14),5.53],[...C(11.51,-.23),6.32]],
  ['undercroft',[...E(1.73,19.67),1.59],[...E(.57,15.69),1.93]],
  ['kitchen-tower',[20,13,32.03],[1.44,-11.81,5.13]],
  ['two-endings',[17.08,-8.86,1.73],[14.51,-8.29,2.18]],
  ['music-stair',[-15.48,.76,6.13],[-18.53,-6.64,6.85]],
  ['hidden-postern',[-35.07,-1.78,2.13],[-28.36,12.89,4.15]],
  ['glass-in-waiting',[...E(-5.94,28.36),10.84],[...E(-11.24,26.88),11.52]]
].map(([key,eye,look])=>({key,eye:eye.map(round),look:look.map(round)}))

// Local-space solid checks catch a buried view, doorway blocked by a
// neighbouring range or portrait camera pulled back through another wall.
// This tests the main solids only. Final lighting and crops require renders.
function inside([x,y,z],p){
  const [w,d,h]=p.size
  const [u,v]=off([0,0],-p.rotate,x-p.at[0],y-p.at[1])
  const [a,b]=off([0,0],-(p.pitch||0),u,z-p.at[2])
  if(Math.abs(a)>=w/2||Math.abs(v)>=d/2||b<=0||b>=h)return false
  if(p.type==='roof')return b<h*(1-2*Math.abs(v)/d)
  if(p.type==='arch'){
    const t=Math.min(w*.1,h*.24)
    return (a/(w/2-t))**2+(b/(h-t))**2>1
  }
  if(p.type==='ring'||p.type==='column'){
    const r=t=>(a/(w/2-t))**2+(v/(d/2-t))**2
    return r(0)<1&&(!p.thickness||r(p.thickness)>1)
  }
  return true
}
function clear(point,name){
  assert(height(point[0],point[1])<point[2],name+' below terrain')
  const blocker=parts.find(p=>inside(point,p))
  assert(!blocker,name+' blocked at '+JSON.stringify(point)+' by '+JSON.stringify(blocker))
}
for(const {key,eye,look} of views){
  for(const bias of [1,1.1,1.19])clear(look.map((p,i)=>p+(eye[i]-p)*bias),key)
  for(const fraction of [.07,.15,.23,.3])clear(eye.map((p,i)=>p+(look[i]-p)*fraction),key+' sightline')
}
for(let i=0;i<20;i++){
  clear([...E(16.26+i*.29,gateY),1.71],'forecourt gate')
  clear([...E(-4.6+i*.48,-6.51),1.71],'inner gate')
  clear([...off(NW,-30,1.76,-6.1+i*.14),1.66],'postern')
}
// Off-axis checks include portrait clearance of the stair block when
// facing the two projections from near the inner gate.
for(const [key,targets] of [
  ['wrong-door',[[...E(4.13,.24),1.92],[...E(4.67,-6.51),1.62]]],
  ['two-endings',[[-7.13,-9.84,9.09],[-10.53,9.61,8.73]]],
  ['hidden-postern',[[...off(NW,-30,1.76,-5.88),1.44]]],
  ['glass-in-waiting',[[...E(-14.8,23.8),10.75]]]
]){
  const {eye,look}=views.find(v=>v.key===key)
  for(const bias of [1,1.1]){
    const from=look.map((n,i)=>n+(eye[i]-n)*bias)
    for(const to of targets)for(let t=0;t<.97;t+=.023)clear(from.map((n,i)=>n+(to[i]-n)*t),key+' outline')
  }
}
const scene={finish:'castle',ground:'#7b925d',terrain:true,groves,parts,glazing,views}
console.log(parts.length+' parts, '+views.length+' views')
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
checkScene(scene,chapters)
checkTerrain(terrain)
for(const [file,data] of [['scene.json',scene],['terrain.json',terrain]]){
  const path=new URL(file,dir),json=JSON.stringify(data).replaceAll('},{','},\n{')+'\n'
  if(process.argv.includes('--check'))assert(readFileSync(path,'utf8').replaceAll('\r\n','\n')===json,file+' is out of date')
  else writeFileSync(path,json)
}
