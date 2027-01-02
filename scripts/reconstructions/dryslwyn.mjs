// Local study, late Welsh occupation. See the evidence limits in the site README.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {checkScene,checkTerrain} from '../heritage/model.mjs'
import {parseGuide} from '../community/content.mjs'
const glazing=[]
const dir=new URL('../../sites/dryslwyn/',import.meta.url)
const parts=[]
const rad=Math.PI/180, sin=a=>Math.sin(a*rad), cos=a=>Math.cos(a*rad)
const round=x=>Math.round(1000*x)/1000
const shift=([x,y],a,u,v=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const angle=([x,y],[u,v])=>Math.atan2(v-y,u-x)/rad
const len=([x,y],[u,v])=>Math.hypot(u-x,v-y)
const stone={colour:'#88847c',pastColour:'#cec6ad'}
const pale={colour:'#b3a995',pastColour:'#dbc29e'}
const ashlar={colour:'#b6a484',pastColour:'#d0b390'}
const ruin={phase:'present',colour:'#857d6c'}
const today={phase:'present'}
const lime={phase:'past',material:'plaster',colour:'#eee4ca'}
const chalk={...lime,colour:'#fff3d7'}
const red={...lime,colour:'#a85539'}
const gold={...lime,colour:'#deb265'}
const old={phase:'past',colour:'#d4c9ae'}
const dress={phase:'past',colour:'#d2a982'}
const timber={phase:'past',material:'timber',colour:'#895e41'}
const oak={...timber,colour:'#ad8056'}
const iron={phase:'past',material:'metal',colour:'#3d403e'}
const slate={phase:'past',material:'slate',colour:'#555b67'}
const earth={material:'earth',colour:'#a99175'}
const rock={material:'rock',colour:'#90897b'}
const both=[-1,1]
function frame(p,a=0) {
  const f=(u,v,z,w,b,h,style=stone,type='wall',r=0)=>{
    const at=[...shift(p,a,u,v),z].map(round)
    parts.push({type,at,size:[w,b,h].map(round),rotate:round(a+r),...style})
  }
  f.point=(x,y)=>shift(p,a,x,y)
  return f
}
const draw=frame([0,0])
const hall=frame([-23,-8],-20)
const local=(u,v,z)=>[...hall.point(u,v),z].map(round)
const tilt=(style,pitch)=>({...style,pitch})
function course(p,q,z,b,h,style=stone) {
  const f=frame(p,angle(p,q)), l=len(p,q)
  f(l/2,0,z,l+.12,b,h,style)
  return {l,f}
}
function roof(f,u,v,z,w,b,h,finish=slate,a=0) {
  f(u,v,z,w,b,h,finish,'roof',a)
  f(u,v,z+h-.06,w+.11,.26,.17,finish,'box',a)
}
function smooth(a,b,t){
  const q=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return q*q*(3-2*q)
}
// The Tywi floodplain is the local zero. Two unequal summits over a saddle.
// Narrow shelves lower the ground where excavated rooms should remain open.
const homes=[
  [-30,72,-12,9.1],[-16,69,-16,8.6],[0,66,-11,9.4],[15,62,-17,8.7],
  [-22,91,-8,9.7],[-7,88,-9,8.3],[10,84,-13,8.7],[26,81,-12,9.1],
  [45,90,13,10.2],[62,94,10,8.7],[81,100,6,9.4],[100,118,-9,10.1]
]
function terrace(x,y) {
  return 44.6+.19*y/10+1.3*sin(x*4+y*.9)
}
const bank=[[-63,52],[-55,86],[-40,111],[-6,122],[27,125],[77,144],[116,142],[127,120],[122,94],[91,79]]
function segment(x,y,[p,q],[u,v]){
  const dx=u-p,dy=v-q
  const t=Math.max(0,Math.min(1,((x-p)*dx+(y-q)*dy)/(dx*dx+dy*dy)))
  return Math.hypot(x-p-t*dx,y-q-t*dy)
}
const river=x=>-101+14*sin(1.79*x-38)+8*sin(2.86*x+12)
function ground(x,y) {
  const n=sin(9*x-3*y)*cos(y*6+x*2)+.46*sin(22*x+y*19)*cos(7*y-11*x)
  const outer=Math.max(Math.abs(x+10)-181,Math.abs(y)-185)
  const fields=1.74+.62*sin(x*2+y*1.3)+.34*cos(y*5)+.22*n
  const plain=fields+smooth(0,110,outer)*(19+8*sin(x*2-y*.53)+9*cos(2*y+.24*x)+n*2)
  const dist=Math.max(-y-7-.26*x,x-y-7,y-38-.51*Math.max(0,x),-x-34,.6*(x+y)-88)
  const height=50.13-.074*Math.max(0,x-8)-.046*Math.max(0,y-13)
  const rockNoise=n+1.3*sin(7*x+2*y)+cos(2.6*y-x*.5)
  const southLine=Math.min(-30+.14*x,-10+.53*x)
  const south=smooth(southLine-65,southLine+18,y+rockNoise*1.54)
  const east=smooth(-58,4,y-x+15+rockNoise)
  const west=smooth(-113,-47,x+rockNoise)
  const north=smooth(192,98,y+rockNoise*2)
  const face=south*east*west*north
  let slope=plain+face*(height-plain+rockNoise*.6)
  const peak=Math.hypot((x-92)*.78,(y-112))
  slope=Math.max(slope,plain+smooth(87,17,peak+rockNoise*1.5)*(50-plain+n))
  let ditch=1e3
  for (let i=1;i<bank.length;i++) ditch=Math.min(ditch,segment(x,y,bank[i-1],bank[i]))
  slope+=1.27*smooth(4.3,0,ditch)-2.45*smooth(4.5,0,Math.abs(ditch-5.62))
  for (const [u,v,a,w] of homes) {
    const [i,j]=shift([0,0],-a,x-u,y-v)
    const k=smooth(4.8,0,Math.max(Math.abs(i)-w*.5,Math.abs(j)-2.7))
    slope+=k*(terrace(u,v)-slope)
  }
  const castle=Math.min(smooth(16,0,dist),smooth(-52,-42,x))
  // Keep the rocky edge immediately beneath the south apartments.
  const [u,v]=shift([0,0],20,x+23,y+8)
  const plan=Math.max(-u-11.4,u-20,-v-(u>10?16.4:13.3),v-5.4)
  const top=50.02-.053*Math.max(0,x-7)-.029*Math.max(0,y-13)+n*.06
  const ridge=smooth(8,0,Math.max(-y+.26*x-5,x-y-13.5-.29*Math.max(x-8,0),y-40-.54*Math.max(x,0),-x-34,x-75))
  const keep=smooth(7.9,.3,plan)
  const blend=Math.max(castle,ridge,keep)*smooth(79,74,y)
  slope+=blend*(top-slope)
  const drop=smooth(-10.67,-25.63,v)*smooth(-22,-10,u)*smooth(34,19,u)*smooth(-54,-31,v)
  slope-=10.4*drop
  const cellar=smooth(1.12,-.11,Math.max(Math.abs(u)-10.88,Math.abs(v)-5.05))
  const stairCut=smooth(1.65,.35,Math.abs(u-.8))*smooth(9,5.12,v)*smooth(1,3,v)
  slope-=Math.max(stairCut,cellar)*2.39
  slope-=smooth(.83,-.16,Math.max(Math.abs(u+8.65)-2.04,Math.abs(v-7.1)-1.65))*1.26
  // Shallow approaches to the two gates. They also support the path edges.
  for(const [p,a,z] of [[[68,67],-29,45.35],[[7,11],-78,50.1]]) {
    const [dx,dy]=shift([0,0],-a,x-p[0],y-p[1])
    const k=smooth(8,2.27,Math.abs(dx))*smooth(10,3.91,Math.abs(dy))
    slope+=k*(z-.11-slope)
  }
  const stream=Math.abs(y-river(x))-.94*sin(x*3)
  return round(slope+smooth(23,10,stream)*(-1.9-slope))
}
const size=257,step=2.2
const terrain={size,step,crs:'EPSG:27700',east:255436,north:220365,datum:0,
  licence:'Beyond the Ruins · CC BY-SA 4.0',
  source:'Illustrative ridge and floodplain. Local vertical zero. CM030 pin for context, no survey registration. Caple fig. 1.2 and DAT 2021-18 p. 1.',
  heights:Array.from({length:size*size},(_,i)=>ground((i%size-128)*step,(128-Math.floor(i/size))*step))}
draw(0,-119,-.68,555,134,.84,{material:'water',colour:'#4a7064'},'floor')
const groves=[
  [-216,-171,19,8],[-146,-162,23,11],[-178,-128,15,10],[-117,-120,12,8],
  [-182,-43,25,12],[-147,-7,18,11],[-122,18,18,9],[-98,-10,10,6],
  [-116,49,14,9],[-132,99,13,7],[-108,135,23,9],[-78,151,14,10],
  [-27,173,18,10],[9,193,26,13],[62,175,21,10],[95,187,20,9],
  [155,163,22,12],[169,119,15,10],[148,83,17,7],[151,28,29,12],
  [114,-14,22,9],[83,-28,19,10],[135,-61,16,11],[87,-79,12,7],
  [47,-73,13,9],[56,-50,14,8],[5,-81,11,7],[-70,-53,9,6],
  [-62,-41,6,4],[-76,-22,11,6],[-45,36,4,4],[-29,111,5,5],
  [38,109,5,5],[98,87,5,3],[27,2,4,3],[43,-19,8,5],
  [199,-149,21,8],[114,-161,20,8],[93,-176,12,9],[8,-178,15,9],
  [-197,196,34,11],[201,213,30,11],[211,26,27,10],[-236,85,29,12],
  [-30,-48,5,4],[-7,-57,8,5],[48,73,4,4],[28,54,4,4]
]

// Fragmented foundations are independent of the conjectural plaster above.
// Avoid turning archaeologically inferred courses into standing masonry.
function crest(f,x,y,z,l,n,b=.76) {
  f(x,y,z,l,b,.68,old)
  for (let i=0;i<n;i++) f(x+((i+.5)/n-.5)*l,y,z+.68,l/n*.54,b,1.04,lime)
}
function curtain(p,q,z,h,b=1.67,remains=true,n=0) {
  const f=frame(p,angle(p,q)), l=len(p,q)
  // Depth below ground allows the foundations to follow the slope.
  if (remains) {
    const count=Math.max(1,Math.round(l/3.17))
    for (let i=0;i<count;i++) {
      const x=(i+.5)*l/count, pos=f.point(x,0)
      const base=ground(...pos), top=base+.54+.37*sin(13*pos[0]+22*pos[1])
      f(x,0,z-6,l/count+.06,b,top-z+6.03)
      f(x,0,top,l/count+.012,b,h+z-top,lime)
      if (i%2===0) f(x-.47,.14,top-.04,.82,b*.68,.22,ruin)
    }
  } else f(l/2,0,z-5,l+.11,b,h+5,lime)
  crest(f,l/2,.5*(b-.74),z+h,l, n||Math.round(l/3.45))
}
function range(nodes,z,h,standing) {
  for (let i=1;i<nodes.length;i++) curtain(nodes[i-1],nodes[i],z,h,1.61,standing)
}
function steps(f,x,y,z,count,run,rise,w,style,depth=.23) {
  for (let i=0;i<count;i++) f(x+(i+.5)*run,y,z-depth,Math.abs(run)+.015,w,depth+rise*(i+1),style)
}
function grill(f,v,z,w) {
  for (let j=-4;j<=4;j++) f(j*w/10,v,z,w*.034,.16,2.46,timber)
  for (let j=0;j<3;j++) f(0,v,z+.24+.56*j,w*.95,.145,.11,timber)
}
function gate(p,a,z,isW) {
  const f=frame(p,a), w=isW?10.2:9.6, side=(w-3.2)/2, deep=isW?8.6:8.1
  const high=isW?8.57:6.42
  f(0,0,z-1.9,3.53,deep+.2,1.97,{colour:'#8f8372'},'floor')
  for (let i=0;i<12;i++) {
    const n=3+i%2
    for(let j=0;j<n;j++) f((j+.5-n/2)*3.2/n,(i-5.5)*deep/12,z+.065,
      3.2/n-.036,deep/12-.04,.055+.01*cos(i*63+j*31),{colour:'#a29b88'},'floor')
  }
  for (const s of both) {
    const x=s*(side/2+1.6), t=isW?1.22:.93
    f(x,0,z-3,side-.11,deep,3+t)
    f(x,0,z+t,side-.11,deep,high-t,lime)
    // A gap between projecting jambs remains after the grille has gone.
    for (const y of (isW?[-2.89,2.89]:[2.84])) {
      for (const v of [y-.41,y+.41]) {
        f(s*1.58,v,z-.13,.43,.54,t+.56,pale)
        f(s*1.58,v,z+t+.43,.43,.54,3.42-t,dress)
        f(s*1.58,v,z+3.13,.63,.72,.17,dress)
      }
    }
    for (const j of both) {
      f(s*1.67,j*deep/2,z-.08,.53,.51,t+.3,pale)
      f(s*1.67,j*deep/2,z+t+.22,.53,.51,2.98-t,dress)
      f(s*1.66,j*deep/2,z+3.01,.84,.68,.24,dress)
    }
    if (isW) {
      f(s*2.68,deep/2,z+5.48,.57,.22,1.56,{phase:'past',colour:'#5f6963'},'window')
      f(s*2.68,deep/2+.03,z+5.36,.92,.4,.18,dress)
      f(s*2.68,deep/2+.04,z+7.01,.97,.42,.73,dress,'arch')
    }
    // Place doors open, to either side of the centre line.
    f(s*1.49,.92,z+.14,.14,1.49,2.94,timber)
    for (const dz of [.63,2.48]) f(s*1.41,.92,z+dz,.07,1.46,.14,iron)
  }
  f(0,0,z+3.16,3.49,deep,1.65,old,'arch')
  f(0,0,z+4.81,3.44,deep,high-4.81,lime)
  for (const s of both) {
    f(0,s*deep/2,z+3.19,3.98,.51,1.85,dress,'arch')
    f(0,s*deep/2,z+5,4.21,.62,.21,dress)
    crest(f,0,s*(deep/2-.35),z+high,w,4)
    crest(frame(f.point(s*(w/2-.35),0),a+90),0,0,z+high,deep-1.35,3)
  }
  grill(f,2.84,z+2.8,2.81)
  if (isW) grill(f,-2.89,z+2.81,2.79)
  f(0,0,z+high-.24,w,deep,.24,slate)
  const sideStair=frame(f.point(-w/2-.76,-3.9),a+90)
  steps(sideStair,0,0,z-.1,6,.36,.21,1.47,stone,2)
  steps(sideStair,2.16,0,z+1.16,15,.36,.216,1.47,old,1.4)
  f(-w/2-.71,1.02,z-3,1.54,5.65,4.21,old)
}
gate([68,67],-29,45.35,true)
gate([7,11],-78,50.1,false)
range([[63.6,69],[53,68],[40,61],[38,42],[42,28]],46.8,5.4,false)
range([[72,64.5],[69,47],[58,31],[44,21]],46.8,5.4,false)
range([[44,21],[25,9],[9,1]],48.9,5.47,false)
range([[42,28],[29,33],[17,36],[-4,36]],48.9,5.47,false)
curtain([39.98,26.31],[39.17,34.22],48.8,5.57,2.07)
curtain([39.17,34.22],[42,34],48.8,5.57,2.4)
curtain([44,21],[40.54,22.5],48.8,5.57)
const middle=frame([40.2,24.41],-83)
middle(0,0,51.74,4.19,1.82,1.87,old,'arch')
middle(0,0,53.61,4.51,1.81,1.05,lime)
crest(middle,0,.52,54.66,4.34,2)
// A partly earthen boundary on the less certain western side.
for (const [p,q] of [[[-4,36],[-28,33]],[[-28,33],[-32,4]]]) {
  course(p,q,46,3.53,4.53,{material:'grass',colour:'#7d8a4b'})
  course(p,q,50.49,.42,1.29,timber)
}
// Guest hall X. Let the surviving pieces stop short of the inferred span.
const guest=frame([-3.72,35.92],-81)
for (const y of [0,8.4]) {
  for (const [u,w] of [[2.27,4.54],[10.8,12.52],[19.1,4.08]]) {
    const survives=w<6
    const top=survives?50.78:47
    if (survives) guest(u,y,46,w,1.16,top-46)
    guest(u,y,top,w,1.16,55.21-top,lime)
  }
}
for (const u of [0,21.15]) {
  guest(u,4.2,46,1.13,8.53,4.52)
  guest(u,4.2,50.52,1.13,8.53,4.69,lime)
}
guest(15.5,9,50.17,2.14,.24,2.89,timber,'door')
steps(frame(guest.point(15.5,10.17),-171),0,0,49.48,4,.33,.173,2.28,old,.77)
guest(15.5,9,53,2.4,.37,1.14,dress,'arch')
for (const u of [3.14,7.66,11.46,18.61]) {
  guest(u,9,51.48,1.07,.25,2,{phase:'past',colour:'#495856'},'window')
  guest(u,9,53.48,1.46,.32,.91,dress,'arch')
  guest(u,9.08,51.36,1.62,.48,.16,dress)
}
roof(guest,10.57,4.2,55.21,22.56,10.1,3.17)
// Interpretive stores in the outer court and the small north range by X.
for (const [x,y,a,l,b,z] of [[44.8,47.9,80,15,6.44,48.34],[57,35,37,11.66,5.7,48.33],[10.24,31.4,-3,9.41,6.8,49.17]]) {
  const f=frame([x,y],a)
  f(0,0,z-3.1,l,b,3.54,old)
  f(0,0,z+.44,l-.28,b-.12,3.24,lime)
  roof(f,0,0,z+3.68,l+.6,b+.84,2.08)
  f(.7,-b/2,z+.11,1.85,.32,2.54,timber,'door')
  for(const s of both) f(l*.34*s,-b/2,z+1.64,.7,.17,1.12,timber,'window')
}
// Hilltop settlement. A representative handful, unconnected to the later census.
for (const [x,y,a,w] of homes) {
  const f=frame([x,y],a), z=terrace(x,y)
  f(0,0,z-1.3,w,4.8,1.71,old)
  f(0,0,z+.41,w-.18,4.66,2.21,lime)
  f(0,0,z+2.62,w+.73,5.51,2.21,{...timber,colour:'#a58253'},'roof')
  f(-w*.18,-2.36,z+.24,1.08,.24,1.98,timber,'door')
  f(w*.26,-2.36,z+1.32,.93,.2,.74,timber,'window')
  for (const u of [-.47,0,.47]) f(w*u,-2.37,z+.41,.16,.18,2.25,timber)
  f(0,-2.37,z+2.46,w,.21,.18,timber)
}

// The upper court. The early curtain survives low. The east entrance
// and upper stairs through the curtain wall were rebuilt in stages.
curtain([-30.06,4.52],[7.12,15.96],50,5.61,1.82,true,11)
curtain([-30.06,4.52],hall.point(-10.73,4.76),50,5.61,1.59)
curtain([8.71,6.78],[9,1],50,5.11,1.83)
curtain([9,1],hall.point(19.4,4.7),50,5.11,1.81)
curtain(hall.point(19.4,4.7),hall.point(19.4,-10.6),50,5.17,1.48)
// Two small stone chutes open down the eastern face of the wall.
const privy=frame([1.8,-6.19],-134)
for (const s of both) {
  privy(s*.81,0,45.87,1.62,2.87,5.11)
  privy(s*.81,1.95,46.54,.6,2.69,3.92,{colour:'#534c42'})
  privy(s*.81,1.71,50.41,1.23,2.19,.26,timber)
}
privy(0,1.29,50.66,3.72,1.31,3.58,lime)
roof(privy,0,1.29,54.24,4.1,2.45,1.03)
const D=[0,0]
function band(z,r,t,h,style) {
  partRing(D,z,r,t,h,style)
}
function partRing(p,z,r,t,h,style,n=32) {
  frame(p)(0,0,z,2*r,2*r,h,{...style,sides:n,thickness:t||undefined},t?'ring':'column')
}
// Segment the two entrance tiers so both the elevated Welsh entrance
// and the later low door are real passages. End jambs adjust to the radius.
function piercedTier(a,z,h,finish,door) {
  const n=28, spacing=360/n, r=5.97
  for(let k=1;k<n;k++){
    const v=a+k*spacing
    const f=frame([0,0],v+90)
    f(0,-4.47,z,2*r*Math.tan(spacing*rad/2)+.037,3,h,finish)
    if (door&&k%3===0) f(0,-4.64,z+h-.02,.5+.64*sin(k*14)**2,1.42,.16+.45*cos(k*34)**2,ruin)
  }
  const f=frame([0,0],a+90)
  // No trace of the later low opening should mark the pre-siege masonry.
  const surround=door?{...today,colour:pale.colour}:dress
  for (const s of both) f(.78*s,-4.49,z,.29,3.15,h-.43,surround)
  f(0,-4.48,z+h-.47,1.74,3.07,.46,surround,'arch')
}
band(45.6,6.27,3.36,4.49,stone)
partRing(D,49.89,3.06,0,.23,{colour:'#887e71'})
piercedTier(110,50.09,2.36,stone,true)
frame([0,0],200)(0,-4.48,50.08,1.69,3.02,2.37,old)
band(52.43,5.96,2.99,1.95,lime)
piercedTier(141,54.38,2.74,lime,false)
band(57.12,5.96,2.37,6.66,lime)
band(63.75,6.09,.83,.34,dress)
band(64.09,5.98,.87,1.04,lime)
for (let i=0;i<12;i++) {
  const f=frame([0,0],i*30+90)
  f(0,-5.6,65.13,1.67,.83,1.18,old)
  if (i%2===0) {
    f(0,-5.92,60.13,.71,.27,1.81,{phase:'past',colour:'#47524f'},'window')
    f(0,-5.96,61.93,1.21,.29,.69,dress,'arch')
    f(0,-5.98,59.98,1.09,.43,.19,dress)
  }
}
partRing(D,63.54,5.34,0,.57,slate)
draw(0,0,64.11,10.31,10.31,1.96,slate,'cone')
const approach=frame([0,0],141)
approach(6.75,0,48.7,2.51,2.35,2.68)
approach(6.75,0,51.38,2.49,2.14,2.78,old)
approach(6.81,0,54.16,2.51,2.37,.24,oak)
const stair=frame(approach.point(7.19,6.1),51)
for(let i=0;i<18;i++) stair((i+.5)*.293,0,50.15+i*.24,.34,1.57,.17,oak)
for (const s of both) {
  stair(2.6,.76*s,53.24,6.88,.13,.12,tilt(oak,39.2),'box')
  stair(2.61,.63*s,51.85,6.97,.17,.39,tilt(timber,39.2),'box')
  for (const j of [1,6,12,17]) stair(j*.293,.76*s,50.1+j*.24,.12,.12,1.26,timber)
}
// Solid floor on either side of the ladder well.
draw(0,-.86,54.18,5.98,4.21,.2,oak,'floor')
draw(1.24,2.05,54.18,3.25,1.91,.2,oak,'floor')
for (const s of both) draw(-1.05+.4*s,1.7,50.06,.11,.12,4.44,timber)
for (let i=0;i<13;i++) draw(-1.05,1.7,50.34+.31*i,.91,.1,.103,oak)
draw(0,0,58.76,7.31,7.31,.23,oak,'column')

// The cellar, hall and upper storey share the same skew axes. Recover
// the drop to the cellar, not just the wall outline around the grass.
const H=hall
H(0,0,47.41,21.44,10.12,.62,earth,'floor')
for (const y of [-5.05,5.05]) {
  const runs=y<0?[[-10.7,10.7]]:[[-10.7,-.1],[1.73,10.7]]
  for (const [start,end] of runs) H((start+end)/2,y,46.53,end-start,1.14,4.24,stone)
}
H(.81,5.05,49.62,1.95,1.16,.73,pale,'arch')
H(.81,5.05,50.35,1.93,1.16,.42)
steps(frame(H.point(.81,5.45),70),0,0,47.85,11,.304,.205,1.71,stone,.32)
for (const s of both) H(.81+.99*s,7.27,47.97,.34,3.79,2.27,stone)
for (const y of [5.78,6.28]) H(5.9,y,49.8,7.76,.21,.54,stone)
H(5.9,6,50.02,7.76,.39,.09,{colour:'#5a5b4d'},'floor')
H(-2.4,0,47.39,2.47,2.33,3.07)
H(-2.4,0,50.46,2.83,2.64,.32,pale)
H(0,0,50.55,20.85,9.33,.24,oak,'floor')
for (let i=0;i<8;i++) H(-9.6+i*2.71,0,50.32,.23,9.58,.24,timber)
const openings=[[-7.12,1.37],[-2.4,2.56],[2.23,1.32],[6.71,1.78]]
let start=-10.73
for (const [u,w] of openings) {
  const lo=u-w/2, hi=u+w/2
  H((start+lo)/2,5.05,50.77,lo-start,1.14,5.09,chalk)
  start=hi
  const door=u>6, low=door?50.77:51.72, spring=door?53.17:53.91
  const peak=spring+(w>2?1.46:.91)
  if (!door) {
    glazing.push(pane(local(u,5.05,low),-20,w,spring-low,peak-spring))
    H(u,5.05,50.77,w,1.14,low-50.77,chalk)
    H(u,5.05,low-.14,w+.33,1.49,.18,dress)
  }
  for (const s of both) {
    H(u+s*(w/2-.03),5.05,low,.16,1.27,spring-low,dress)
    H(u+s*(w/2-.03),5.05,spring-.08,.36,1.42,.18,dress)
  }
  H(u,5.05,spring,w,1.14,peak-spring,dress,'arch')
  H(u,5.05,peak,w,1.14,55.86-peak,chalk)
  if (w>2) {
    // Five small lobes, interpreted from the description of the north light.
    for (let j=-2;j<=2;j++) {
      const a=90+j*36
      H(u+1.04*cos(a),4.84,spring+1.1*sin(a)-.14,.34,.39,.31,dress,'column')
    }
    H(u,5.05,low,.11,.35,2.41,dress)
    for(const s of both) H(u+s*.61,5.05,53.62,1.21,.41,.83,dress,'arch')
  }
}
H((start+10.73)/2,5.05,50.77,10.73-start,1.14,5.09,chalk)
steps(H,5.89,6.31,50,4,.41,.19,1.37,old)
H(0,5.05,55.86,21.46,1.14,2.57,lime)
for (const x of [-6.99,-2.39,2.21,6.69]) H(x,5.65,56.48,.68,.17,1.21,timber,'window')
H(0,-5.05,50.77,21.44,1.17,7.66,chalk)
for (const x of [-10.74,10.74]) {
  H(x,0,46,.99,11.23,4.89)
  const end=frame(H.point(x,0),70)
  for (const s of both) end(s*3.24,0,50.89,4.46,1.02,7.54,lime)
  if(x<0) {
    end(0,0,50.78,2.11,1.04,3.89,lime)
    end(0,-.53,51.93,1.24,.2,1.35,{phase:'past',colour:'#69665d'},'window')
    end(0,-.54,51.81,1.58,.31,.17,dress)
  }
  end(0,0,53.19,2.09,1.02,1.3,dress,'arch')
  end(0,0,54.49,2.09,1.02,3.94,lime)
}
roof(H,0,0,58.43,22.75,11.97,3.36)
H(0,0,55.87,21.43,9.74,.22,timber,'floor')
for (const y of [-4.4,4.4]) {
  H(0,y,55.08,20.93,.19,.29,red)
  H(0,y,55.36,20.93,.17,.06,gold)
  H(0,y,55.42,20.93,.2,.14,red)
}
for (let i=0;i<6;i++) {
  const u=-9.7+3.84*i
  H(u,0,55.56,.27,9.27,.33,timber)
  for (const s of both) {
    H(u,s*4.31,54.31,.57,.53,.37,dress)
    H(u,s*4.31,54.67,.77,.62,.15,dress)
    H(u,s*3.81,55.07,1.63,.19,.21,tilt(timber,-s*36),'box',90)
  }
}
// Hearth at the top of the support and staggered trestles. The assemblage
// permits dining here but gives no placement for any single vessel.
H(-2.4,0,50.76,2.89,2.52,.19,dress)
H(-2.4,0,50.94,2.46,2.13,.07,{phase:'past',colour:'#50483c'})
for(let i=0;i<6;i++) H(-2.75+i*.15,.12*sin(i*60),51+.055*i,1.26,.19,.18,timber,'box',65*i)
for (const y of [-3.19,3.19]) {
  H(-1.96,y,51.57,11.93,.85,.11,oak)
  H(-1.96,y,51.67,11.82,.53,.038,{...chalk,colour:'#e6d8bf'})
  const by=y+Math.sign(y)*.85
  H(-1.96,by,51.16,11.83,.42,.14,timber)
  for(let i=0;i<4;i++){
    const u=-7.26+3.44*i
    H(u,y,50.77,.24,.73,.8,timber)
    H(u,by,50.77,.26,.36,.39,timber)
    H(u,y,51.69,.37,.37,.07,oak,'column')
    H(u+.41,y+.16,51.69,.14,.14,.27,{...red,material:'brick'},'column')
    if (i%2) {
      H(u+.94,y,51.69,.29,.29,.36,{...red,colour:'#86734c'},'column')
      H(u+.94,y,52.03,.14,.14,.21,{...red,colour:'#86734c'},'column')
    }
  }
}
// Probable single cell, with a lowered floor and outward opening door.
H(-8.71,7.01,48.37,3.36,3.34,.49,earth,'floor')
H(-8.69,8.86,47.8,4.08,.64,2.93)
H(-8.69,8.86,50.73,4.08,.64,1.71,lime)
H(-10.44,7.1,47.68,.87,3.94,3.08)
H(-10.44,7.1,50.76,.87,3.94,1.68,lime)
for (const j of both) {
  H(-6.86,7+j*1.31,48.33,.68,1.27,2.49)
  H(-6.86,7+j*1.31,50.82,.68,1.27,1.62,lime)
}
H(-6.86,7,52.01,.68,1.44,.43,old)
H(-6.49,7,51.93,.23,1.68,.24,timber)
for(const s of both) H(-6.46,7+.59*s,49.88,.23,.14,2.06,timber)
H(-5.74,7,49.56,1.81,1.7,.53,{colour:'#847b69'},'floor')
steps(H,-8.4,7,48.83,6,.264,.21,1.22,stone)
H(-5.78,6.38,50.11,1.26,.13,1.77,timber)
for (const z of [50.32,51.62]) H(-5.78,6.3,z,1.24,.07,.11,iron)
H(-8.69,7.23,52.43,4.76,3.96,.24,slate,'box')
H(-6.32,7.26,52.39,.24,4.02,.17,timber)

// Apartments I/J. The western return and two levels of lights are the
// diagnostic survival. Preserve irregular jambs where the arch is lost.
const south=-12.74
H(0,south,40,21.46,1.66,10.92,stone)
H(0,south-.86,45.61,10.16,21.42,.45,tilt(stone,83),'box',90)
H(0,-8.87,50.44,21.54,6.88,.34,{colour:'#9a8b76'},'floor')
H(0,-8.87,54.03,21.37,6.87,.22,oak,'floor')
for (const x of [-10.68,10.68]) {
  const h=x<0?56.92:51.69
  H(x,-9.21,43,1.39,8.34,h-43)
  H(x,-9.21,h,1.39,8.34,57.74-h,lime)
}
H(-10.68,-11.3,56.88,1.39,3.82,.43)
H(-10.68,-12.4,57.3,1.39,1.57,.36)
function fragment(u,y,w,b,z,h,edge) {
  const top=Math.min(Math.max(edge,z),h)
  if(top>z) H(u,y,z,w,b,top-z,stone)
  if(top<h) H(u,y,top,w,b,h-top,lime)
}
function pointed(u,y,w,b,z,h,style,cap) {
  H(u,y,z,w,b,h,style,'arch')
  if (cap) H(u,y,cap,w+.56,b+.25,.16,style)
  for (const s of both) H(u+s*(w/2-.034),y,z-1.39,.19,b+.14,1.41,style)
}
for (let i=0;i<2;i++) {
  const low=i?54.16:50.92, top=i?57.74:54.16, ledge=low+.47, spring=ledge+1.41
  const lights=[-7.82,-3.52,.78,5.08,8.6]
  let start=-10.7
  for (const [j,u] of lights.entries()){
    const w=1.51
    const edge=[57.62,57.71,54.66,51.73,51.31][j], surv=j+i<2
    const left=u-w/2
    fragment((start+left)/2,south,left-start,1.67,low,top,edge)
    // The third lower arch has gone. Its upper sill would hang in mid-air.
    fragment(u,south,w,1.67,low,ledge,i && j===2?low:edge-.23)
    pointed(u,south,w,1.67,spring,.95,surv?pale:dress,ledge-.13)
    fragment(u,south,w,1.67,spring+.95,top,surv?57.47:low)
    if (j+i===2) H(left,south,ledge,.25,1.72,1.43,pale)
    // Wooden shutters folded beside the opening, leaving a view through it.
    for (const s of both) {
      H(u+s*1.11,south+.91,ledge,.64,.09,1.42,oak)
      H(u+s*1.11,south+.97,ledge+.25,.62,.05,.11,iron)
    }
    start=u+w/2
  }
  fragment((10.7+start)/2,south,10.7-start,1.67,low,top,51.31)
}
for (let i=0;i<10;i++) {
  const u=-10.31+.77*i, z=i<8?57.43:54.54
  H(u,south,z-.11,.78,1.37,.21+.24*sin(109*i)**2,{...ruin,material:'stone',broken:true})
}
roof(H,0,-8.88,57.74,22.2,9.92,2.79)
for (let j=0;j<7;j++) {
  const u=-9.6+3.16*j
  H(u,-8.97,53.82,.23,6.38,.23,timber)
  H(u,-5.67,51.22,.27,.14,2.43,red)
}
H(0,-5.69,53.56,20.7,.15,.18,red)
H(0,-5.71,53.3,20.7,.14,.08,gold)
// Chamber G, with a north door and passage to H. Keep the lost upper
// floor separate, so the chapel can still be seen against the sky today.
const g=15.12
for(const u of [10.8,19.44]) {
  H(u,-2.92,45,1.09,15.61,5.76)
  if (u>11) H(u,-2.92,50.76,1.09,15.61,7.52,lime)
  else H(u,-8.17,50.76,1.09,5.08,7.52,lime)
}
H(g,-2.75,50.09,8.42,15.41,.23,earth,'floor')
H(g,-2.73,53.63,8.42,15.32,.22,oak,'floor')
for (const y of [4.79,-10.41]) {
  for(const s of both) {
    H(g+s*2.61,y,45,3.48,1.19,5.84)
    H(g+s*2.61,y,50.84,3.48,1.19,7.44,lime)
    if(y>0) {
      H(g+s*2.29,y+.56,54.97,1,.34,1.67,{phase:'past',colour:'#647a74'},'window')
      H(g+s*2.29,y+.61,56.64,1.24,.37,.84,dress,'arch')
    }
  }
  H(g,y,52.49,1.87,1.19,1.04,dress,'arch')
  H(g,y,53.53,1.87,1.19,.33,lime)
  if (y<0) {
    H(g,y,56.26,1.87,1.19,1.34,dress,'arch')
    H(g,y,57.6,1.87,1.19,.68,lime)
  } else H(g,y,53.86,1.87,1.19,4.42,lime)
}
roof(H,g,-2.9,58.28,16.98,10.53,3.75,slate,90)
const apse=-16.39
H(g,apse,38.5,9.02,1.44,16.11)
H(g,-13.61,46.3,7.64,5.25,4.18,stone,'floor')
H(g,-13.61,53.62,7.64,5.41,.23,oak,'floor')
for (const s of both) {
  const u=g+s*3.91
  H(u,-13.46,39,1.29,6.04,15.87)
  H(u,-13.46,54.87,1.29,6.04,3.91,lime)
  H(u,-15.7,54.85,1.29,1.48,.77,ruin)
  H(u,-16.24,55.54,1.29,.58,.74,ruin)
  H(g+s*3.21,-13.44,54.08,.11,4.68,.24,red)
  H(g+s*3.21,-13.44,54.36,.11,4.68,.09,gold)
  H(g+s*3.21,-13.44,57.64,.11,4.68,.38,red)
  for (const v of [-15.3,-11.75]) H(g+s*3.2,v,54.43,.14,.13,3.22,red)
}
let lip=g-4.51
for (const u of [g-2.19,g,g+2.19]) {
  const edge=u-.68
  H((lip+edge)/2,apse,54.61,edge-lip,1.44,3.61)
  glazing.push(pane(local(u,apse-.39,54.61),160,1.36,56.67-54.61,1.13))
  pointed(u,apse,1.36,1.44,56.67,1.13,pale,54.57)
  for (const s of both) {
    H(u+s*.625,apse,54.67,.2,1.5,.69,pale)
    H(u+s*.625,apse+.71,56.52,.37,.28,.21,pale)
  }
  H(u,apse,57.79,1.36,1.44,.43)
  lip=u+.68
}
H((lip+g+4.51)/2,apse,54.61,g+4.51-lip,1.44,3.61)
H(g,apse,58.22,9.02,1.44,.56,lime)
for (let j=0;j<11;j++) H(g-4.1+.82*j,apse,58.16,.83,1.27,.14+.28*cos(j*31)**2,
  {...ruin,material:'stone',broken:true})
roof(H,g,-13.74,58.78,10.09,7.86,2.33)
H(g,-14.89,53.83,2.69,.77,.94,{phase:'past',colour:'#b3a79a'})
H(g,-14.88,54.76,2.86,.94,.12,chalk)
for (const s of both) {
  H(g+.91*s,-14.9,54.87,.2,.2,.1,gold,'column')
  H(g+.91*s,-14.9,54.95,.084,.084,.34,chalk,'column')
}

// Low limestone outcrops on the approaches. Irregular bases support
// short pieces of masonry beside the turn and the broken east stair.
for (const [x,y,r,n] of [[39.1,29.5,2.5,6],[32.1,14.12,2.34,4],[15.18,7.2,3.16,7],
  [17.4,2.25,2.81,6],[26.05,9.1,2.66,5],[60.3,65.7,1.38,5],
  [-37.5,-15.8,2.77,5],[-40.3,-13.7,2.45,4],[-46.1,2.11,2.03,4]]) {
  for(let i=0;i<n;i++) {
    const u=x+r*sin(i*139),v=y+r*cos(i*62)
    // Below the south apartments let the exposed limestone recede
    // into the scarp. These pieces carry no masonry or stair treads.
    const scarp = x<0 && y<0
    draw(u,v,ground(u,v)-2.57,r*(.67+sin(63*i)**2),r*.83,2.76+r*(scarp ? .16 : .36)*cos(i*94)**2,
      {...rock,sides:5+i%3,colour:scarp?'#797973':rock.colour},'column',31*i)
  }
}
for (const [p,q,high] of [[[38.7,33],[40.08,26.7],2.17],[[40.08,26.7],[42.57,27.41],1.65],[[60.36,68.4],[63.88,69.2],1.09]]) {
  const n=5
  for(let j=0;j<n;j++) {
    const m=(j+.5)/n, pos=shift(p,angle(p,q),len(p,q)*m)
    const f=frame(pos,angle(p,q))
    f(0,0,ground(...pos)-1.5,len(p,q)/n+.06,1.87,1.64+high*(.82+.18*sin(j*90)),ruin)
  }
}
// Loaves, fruit and a knife set the scale for the trestle boards.
for (const y of [-3.19,3.19]) {
  for(const x of [-4.38,-1.95,.76]) {
    H(x,y,51.71,.55,.37,.096,{...lime,colour:'#be874b'},'column')
    H(x+.54,y,51.71,.21,.27,.061,{...lime,colour:'#d19f61'},'column')
    H(x-.3,y+.24,51.72,.43,.039,.018,iron,'box',12)
  }
  for(let j=0;j<6;j++) H(2.97+.16*sin(61*j),y+.16*cos(61*j),51.73,.119,.126,.11,
    {...lime,colour:j%2?'#9d442b':'#d68c40'},'column')
}
// Broken earth tracks lead across the courts. The long axis follows
// each slope and the outer edges taper into turf in the full viewer.
function track(nodes,w,depth=.19) {
  for (let i=1;i<nodes.length;i++) {
    const p=nodes[i-1], q=nodes[i], size=len(p,q)
    const a=angle(p,q), l=Math.ceil(size/4.25)
    for (let j=0;j<l;j++) {
      const u=shift(p,a,size*j/l), v=shift(p,a,size*(j+1)/l)
      const z=ground(...u), h=ground(...v)
      const pitch=Math.atan2(h-z,size/l)/rad
      frame(u,a)(size/(2*l),0,(z+h)/2-depth,Math.hypot(h-z,size/l)+.43,w,.273,
        {material:'path',colour:'#a68f71',pitch},'box')
    }
  }
}
// Allow for the coarse height grid where the track meets the outer gate.
track([[74,78],[70,70.7]],3.23,.127)
track([[66,63.54],[57,48],[51.54,37],[45.11,27.21],[40,24.31],[24,16],[10.83,11.83]],3.02)
track([[3.1,10.17],[-7,8],[-17.04,3.17]],2.44)
const views=[
  ['tywi',[122,-210,103],[-5,-24,20.5]],
  ['terraces',[-80,157,106],[2,55,46.8]],
  ['outer-gate',[77.49,85.1,50.65],[68,67,48.41]],
  ['elbow',[51.1,30.45,49.66],[40.4,25.21,50.26]],
  ['guest-hall',[26.7,20.31,51.14],[1.41,24.65,52.57]],
  ['slot',[18.74,13.74,51.47],[8.31,11.17,51.9]],
  ['round-tower',[-13.23,7.96,53.63],[-4.11,3.87,53.18]],
  ['low-room',local(-.65,9.53,52.57),local(-7.87,7.05,50.64)],
  ['hearth',local(6.49,-1.89,52.51),local(-2.67,.91,51.87)],
  ['three-lights',local(g,-8.92,55.54),local(g,apse,56.01)],
  ['return-wall',local(4.23,-36.27,54.28),local(-4.67,-12.84,53.19)]
].map(([key,eye,look])=>({key,eye,look}))
const scene={finish:'castle',terrain:true,ground:'#839253',groves,parts,glazing,views}
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
console.log('Dryslwyn ·',parts.length,'parts ·',views.length,'paired views')
checkTerrain(terrain)
checkScene(scene,chapters)
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
assert.equal(views.length,11)
assert(Math.abs(len([68,67],D)-95)<1)
assert(parts.some(p=>p.type==='ring'&&p.thickness>=2.98&&p.at[0]===0))
assert(parts.filter(p=>p.type==='arch'&&p.at[2]===56.67).length===3)
for (const [name,data] of [['scene.json',scene],['terrain.json',terrain]]) {
  const file=new URL(name,dir), result=JSON.stringify(data)+'\n'
  if (process.argv.includes('--check')) {
    assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n')===result,true,name+' is stale')
  } else writeFileSync(file,result)
}
