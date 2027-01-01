// Llandovery Castle, c.1300. The visible stone, the outcrop and the borough.
// See sites/llandovery/README.md for the two scale bars and limits on the conjecture.
// Local y follows the crown towards the bailey, 30 degrees north of east.
// Levels are estimates relative to meadow, not heights from a measured survey.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide, siteRecord } from '../community/content.mjs'

const dir = new URL('../../sites/llandovery/',import.meta.url)
const path = name => new URL(name,dir)
const parts = []
const base=1.2, turn=-60, rad=Math.PI/180
const cos=a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const rnd=x=>Math.round(x*1000)/1000
const world=([x,y])=>shift([0,0],x,y,turn)
const local=([x,y])=>shift([0,0],x,y,-turn)
const pos=(p,z)=>[...world(p),base+z].map(rnd)
const shift=([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const polar=(p,a,r)=>shift(p,r,0,a)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>t*t*(3-2*t)
const ramp=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
let seed=1300
const random=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296
const stone={material:'stone',colour:'#787774',pastColour:'#a79e87'}
const dressed={material:'coursed',colour:'#998f83',pastColour:'#c3b495'}
const deep={material:'stone',colour:'#5d5d57',pastColour:'#817a70'}
const rock={material:'rock',colour:'#625c55'}
const lost={material:'stone',colour:'#a29782',phase:'past'}
const edge={material:'stone',colour:'#c0b397',phase:'past'}
const remnant={material:'stone',colour:'#686962',phase:'present'}
const lichen={material:'stone',colour:'#6a6a50',phase:'present'}
const salvaged={material:'coursed',colour:'#817d75',phase:'present'}
const roof={material:'slate',colour:'#676669',phase:'past'}
const cover={material:'slate',colour:'#52575d',phase:'present'}
const lime={material:'plaster',colour:'#dfceb3',phase:'past'}
const oak={material:'timber',colour:'#996d48',phase:'past'}
const board={material:'timber',colour:'#b98957',phase:'past'}
const beam={material:'timber',colour:'#69432c',phase:'past'}
const iron={material:'metal',colour:'#4d4038',phase:'past'}
const rail={material:'metal',colour:'#464540',phase:'present'}
const worn={material:'path',colour:'#ac916a'}
const pitch={material:'stone',colour:'#44332b'}
function make(type,center,z,w,d,h,rotate=0,style=stone) {
  assert(Math.min(w,d,h)>.001,'Invalid part at '+center+' '+[z,w,d,h])
  parts.push({type,at:pos(center,z),size:[w,d,h].map(rnd),rotate:rnd(rotate+turn),...style})
}
function frame(center,a=0) {
  const at=(x,y)=>shift(center,x,y,a)
  const draw=(x,y,z,w,d,h,style=stone,type='box',turn=0)=>make(type,at(x,y),z,w,d,h,a+turn,style)
  return {draw,at,a,center,sub:(x,y,theta=0)=>frame(at(x,y),a+theta)}
}
function line(p,q) {
  const [x,y]=[q[0]-p[0],q[1]-p[1]]
  const length=Math.hypot(x,y)
  const a=Math.atan2(y,x)/rad
  return {...frame(shift(p,x/2,y/2),a),length}
}
function bar(p,q,z,d,h,style=stone,extra=.04) {
  const {length,draw}=line(p,q)
  draw(0,0,z,length+extra,d,h,style)
}
function slope(p,q,z1,z2,d,h,style,extra=.04) {
  const {length,draw}=line(p,q)
  draw(0,0,(z1+z2)/2,Math.hypot(length,z2-z1)+extra,d,h,
    {...style,pitch:rnd(Math.atan2(z2-z1,length)/rad)})
}
function drum(p,z,r,h,style=stone,thickness,sides=20,a=0) {
  make(thickness?'ring':'column',p,z,2*r,2*r,h,a,{...style,thickness,sides})
}
function gap(draw,x,y,z,w,d,h,style=dressed) {
  draw(x,y,z,w,d,h,style,'arch')
}
// A flared earthenware jug in the near view. The muted glaze and exposed
// body at the foot are colour studies. No vessel is claimed as a site find.
function jug(p,z,scale=1,handleAngle) {
  const close=handleAngle!==undefined
  const body={material:'plaster',colour:close?'#74804b':'#ae774e',phase:'past'}
  const clay={...body,colour:'#b57849'}, rim={...body,colour:close?'#949552':'#c28b65'}
  const turn=(bottom,r,h,m=body,t)=>drum(p,z+scale*bottom,scale*r,scale*h,m,t&&t*scale,24)
  if(close) {
    turn(0,.078,.025,clay)
    turn(.022,.097,.026,clay)
    turn(.045,.109,.038)
  }
  turn(close ? .08 : 0,.116,close ? .065 : .145)
  make('cone',p,z+.142*scale,.232*scale,.232*scale,.137*scale,0,{...body,sides:24})
  turn(.209,.055,.104,body,.012)
  turn(.309,.065,.023,rim,.022)
  if(!close)return
  turn(.132,.117,.009,rim)
  turn(.278,.044,.008,{...body,colour:'#251813'})
  // The strap turns from the belly to the lip. Each end runs into the pot.
  const shape=[[.101,.103],[.144,.142],[.17,.214],[.158,.276],[.112,.301],[.045,.283]]
  for(let i=1;i<shape.length;i++) {
    const [u,a]=shape[i-1],[v,b]=shape[i]
    slope(polar(p,handleAngle,u*scale),polar(p,handleAngle,v*scale),z+a*scale,z+b*scale,
      .033*scale,.019*scale,body,.014*scale)
  }
}
function cask(p,z,r=.36) {
  drum(p,z,r,.92,oak,undefined,14)
  for(const s of [.13,.752])drum(p,z+s,r+.016,.05,iron,.025,14)
}
function fragment(center,z,w,d,h,turn=0,style=remnant) {
  make('box',center,z,w,d,h,turn,{...style,pitch:rnd(9*random()-4)})
}


// Build up a continuous wall with one or more openings on each vertical.
// A row is [centre, width, sill, springing, rise, ...]. No dark painted doors.
function wall(f,w,d,z,h,openings=[],style=stone) {
  const {draw}=f
  let left=-w/2
  function fill(x,b,low,top) {if(b>.005&&top-low>.005)draw(x,0,low,b,d,top-low,style)}
  for(const [x,width,...gaps] of openings) {
    assert(x-width/2>=left-.005&&x+width/2<=w/2+.005,'wall at '+f.center+' width '+w+' and x '+x)
    fill((left+x-width/2)/2,x-left-width/2,z,h)
    let floor=z
    for(let i=0;i<gaps.length;i+=3) {
      const [sill,spring,rise]=gaps.slice(i,i+3)
      assert(sill>=floor-.03&&spring+rise<=h+.01,'bad gap at '+f.center)
      fill(x,width,floor,sill)
      if(rise)gap(draw,x,0,spring,width,d,rise,style)
      floor=spring+rise
    }
    fill(x,width,floor,h)
    left=x+width/2
  }
  fill((left+w/2)/2,w/2-left,z,h)
}
// Functions below face outward along -y.
function chest(f,z,w=1) {
  f.draw(0,0,z,w,.508,.504,oak)
  f.draw(0,0,z+.5,w+.034,.541,.074,board)
  for(const s of [-1,1])f.draw(s*w*.302,0,z+.016,.059,.556,.574,iron)
}
function table(f,z,w,d) {
  f.draw(0,0,z+.777,w,d,.103,board)
  for(const s of [-1,1]) {
    for(const t of [-1,1])f.draw(s*(w/2-.19),d*t*.358,z,.137,.136,.802,beam)
    f.draw(s*(w/2-.19),0,z+.5,.15,d,.15,oak)
  }
}
function plate(p,z,r=.176) {
  drum(p,z,r,.045,board)
  drum(p,z+.042,r,.031,board,.029)
}


function here(f,x,y,z){return [...f.at(x,y),z]}
const masonry={material:'coursed',colour:'#767675',pastColour:'#a59e92'}
const dirt={material:'path',colour:'#948268',pastColour:'#a18965'}
const slab={material:'stone',colour:'#817d6e',pastColour:'#a39178'}
const straw={material:'earth',colour:'#a88251',phase:'past'}
const ash={material:'stone',colour:'#676258',phase:'present'}
const crown=14.13
const origin=frame([0,0]), tower=frame([0,-6.619])
const well=frame([-5.98,3.52])
const wellShaft=well.at(.183,.042)
// The projections are graphic controls. Opposing returns bracket a small
// northern opening. No surveyed width or reconstruction of a guardroom.
const gapSouth=-2.768,gapNorth=.698,gate=frame([-5.024,(gapSouth+gapNorth)/2],-90)
const phaseStyles=[remnant,{...remnant,colour:'#918c79'},{...remnant,colour:'#646661'},lichen,ash]
const crush=(a)=>phaseStyles[Math.abs(Math.round(a))%phaseStyles.length]
// The seam is part of the present silhouette. A handful of larger cap
// stones interrupt otherwise straight tops. No new mesh type is needed.
function breakTop(f,w,d,z,n=3,max=.362){
  for(let j=0;j<n;j++) {
    const b=w/n
    const y=d*(random()-.5)*.12
    const length=b*(.79+.26*random()), depth=d*(.62+.29*random())
    const height=.189+max*random(), angle=f.a+random()*9-4
    const block=crush(random()*8)
    const c=f.at((j+.5-n/2)*b,y)
    if(j%2===0)make('box',c,z-.077,length,depth,height,angle,{...block,broken:true})
    else fragment(c,z-.077,length,depth,height,angle,block)
  }
}
function block(f,x,y,z,w,d,h,m,angle=0,pitch=0) {
  f.draw(x,y,z,w,d,h,{...m,pitch:rnd(pitch)},'box',angle)
}
function ironBars(f,w,z,h,n) {
  for(let i=0;i<n;i++)f.draw((i-(n-1)/2)*w/(n-1),0,z,.028,.036,h,rail)
  for(const ht of [.106,h-.108])f.draw(0,0,z+ht,w+.09,.051,.042,rail)
}


// River Brân below the spur. An analytic channel bends south through the
// meadow. Its broad water sheet always ends under ground, even at the
// boundary of the grid. Outer slopes represent the sides of the valley.
function stream(e,n){
  const t=(e+n)*Math.SQRT1_2
  const u=(e-n)*Math.SQRT1_2
  const bend=35.42+.00161*t*t+5.74*sin(3.852*t+11)+2.6*sin(1.671*t-28)
  const width=6.31+1.16*sin(6.17*t+17)+.34*cos(14*t)
  return Math.max(Math.abs(u-bend)-width,Math.abs(t)-164)
}
const risers=43,stepRun=.381,stepRise=.203,startY=6.041
const stairBase=crown-risers*stepRise,endY=startY+stepRun*risers
const ridgeway=[[-10.941,-1.049,11.558],[-10.966,.371,11.515],[-10.473,4.581,10.174],
  [-10.504,9.113,8.565],[-10.035,13.247,7.06],[-9.28,17.362,5.731],
  [-8.567,21.504,4.811],[-6.4,25.058,4.394],[-2.945,27.882,4.334],[0,29.027,4.354]]
const ascent=[[-26.405,2.23,.087],[-21.444,4.451,.233],[-19.551,8.21,1.249],[-17.72,12.91,2.701],
  [-15.163,16.593,3.885],[-12.661,20.845,5.119],ridgeway[6]]
function groundLane(x,y,z,path) {
  if(x<-32||x>3||y< -5||y>30)return z
  let best=5.82,h
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],dx=q[0]-p[0],dy=q[1]-p[1]
    const t=clamp(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy))
    const d=Math.hypot(x-p[0]-dx*t,y-p[1]-dy*t)
    if(d>=best)continue
    best=d
    h=mix(p[2],q[2],t)
  }
  if(h===undefined)return z
  return mix(z,h-.076,1-ramp(1.24,3.53,best))
}
function relief(e,n) {
  const [x,y]=local([e,n])
  const ripple=sin(13*e+3.31*n)+.37*cos(24*e-12*n)+.151*sin(49*n-8*e)
  const large=1.366*sin(.983*e+.481*n)+.613*cos(2.53*e-1.413*n)
  const v=.716*e-.698*n
  const t=(e+n)*Math.SQRT1_2
  const valley=Math.min(1,ramp(31,139,Math.abs(.93*v+19.1*sin(t*.986)-6.97)))
  // Irregular, continuous ridges recede on the two sides of the valley.
  const hills=valley*(4.8+1.8*large+.4*ripple+
    29*ramp(82,208,-v+16*sin(t*2.17))+
    25*ramp(102,215,v+29*sin(t*.92+41))+
    5.92*sin(.682*e-2.327*n))
  let z=.069+(.2*large+.087*ripple)+Math.max(0,hills)
  // The roofs sit on a long bench below the receding valley sides.
  z+=.26*ramp(32,99,n)+3.14*ramp(84,202,e+n)
  const terrace=ramp(22,52,n)*(1-ramp(38,89,Math.abs(n-110-.33*e)))*
    (1-ramp(149,214,-e))*(1-ramp(81,168,e))
  z=mix(z,.179+.86*ramp(41,169,n)+.068*ripple+.043*large,terrace)
  z=mix(z,-.432+.075*ripple,ramp(5.26,1.461,Math.abs(y-1.041)-3.827)*
    ramp(-13,-19,x)*(1-ramp(-22,-29,x)))
  // Rounded quadrangular eastern platform under the bank.
  const q=(Math.abs((x+.29)/18.29)**3.3+Math.abs((y-31.744)/18.72)**3.3)**(1/3.3)
  const bailey=(1-ramp(.861,1.312,q+.02*ripple))*(4.304+.084*ripple+.047*large)
  z=Math.max(z,bailey+.334*ramp(.65,.929,q)*(1-ramp(.924,1.18,q)))
  const ratio=Math.hypot((x-.14)/7.763,(y+.334)/9.143)
  const high=1-ramp(.731,2.321,ratio+.054*ripple+.036*large+.033*sin(31*x+13*y))
  const cliff=1.21*ramp(-8.56,-13.76,y)*(1-ramp(-13.74,-17.68,y))
  const crest=crown-.13+.111*ripple-.031*cos(9*y+4*x)
  z=Math.max(z,high*(crest-cliff)+.23*ripple*ramp(.81,1.419,ratio))
  // Exposed bedding follows the hill, leaving a short grassy apron
  // below each steep rib without any separate rectangular rock blocks.
  const rib=ramp(.98,1.571,ratio)*(1-ramp(1.842,2.885,ratio))
  const crag=.68+.56*sin(28*x+17*y)+.271*cos(47*y-31*x)+.34*ripple
  z+=rib*crag
  // The eastern shoulder receives the stair. Let the main scarp ease
  // out into the upper end of the bailey, with a short final ramp.
  const walk=crown-stepRise*clamp((y-startY)/(stepRun*risers))*risers-.275
    -1.011*ramp(endY,27.621,y)
  z=mix(z,Math.max(z,walk-.031+.019*ripple),ramp(-3.3,0,y)*(1-ramp(3.18,10.84,Math.abs(x+.088*y-.716))))
  z=mix(z,walk,(1-ramp(1.96,3.91,Math.abs(x)))*ramp(.428,4.611,y)*(1-ramp(endY,27.392,y)))
  // A narrow working shoulder below the damaged north-west side.
  // A possible approach only. The other side rises from the bailey.
  const bearing=-9.41-.848*sin(8*(y+.86))
  const inward=1-ramp(1.431,4.23,Math.abs(x-bearing))
  const route=11.79-7.34*clamp((y+1.19)/23.94)
  z=mix(z,Math.max(z,route-.075*ripple),inward*ramp(-6.47,-2.182,y)*(1-ramp(18,25.37,y)))
  z=groundLane(x,y,groundLane(x,y,z,ridgeway),ascent)
  // Lower the turf at the well and level the floor on top of the rock.
  const flat=(1-ramp(3.05,5.72,Math.abs(x)))*ramp(-11.942,-9.085,y)*(1-ramp(-2.731,1.369,y))
  z=mix(z,13.901,flat)
  z=mix(z,13.895+.034*ripple,ramp(-3.48,-1.117,y)*(1-ramp(3.147,5.924,y))*
    (1-ramp(4.478,7.55,Math.abs(x+1.19))))
  z-=2.511*(1-ramp(1.327,3.159,Math.hypot(x-wellShaft[0],y-wellShaft[1])))
  const water=stream(e,n)+ripple*.258
  z=mix(-1.878+.113*ripple,z,ramp(-1.015,4.68,water))
  // A distant ridge behind the settlement. Its shoulders fade into the
  // longer slopes described by the outer rings, with a low river gap.
  const back=ramp(134,241,n-.144*e+7.82*sin(e*1.782))
  z+=back*(12.73+9*cos(.869*e)+2.351*large)
  return base+z
}
const size=257,step=1.668
const terrain={size,step,east:276757,north:234226,datum:63.8,crs:'EPSG:27700',
  source:'Original terrain, indicative only, after CM015, 10965 and Murphy 2021 pp.1–3. Relative levels and channel course are estimates.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',heights:[]}
for(let j=128;j>=-128;j--)for(let i=-128;i<=128;i++)
  terrain.heights.push(rnd(relief(i*step,j*step)))
// Continue the valley beyond the dense grid. The long shoulders overlap
// in the view from the summit. Keep the terminal ring at the ground plane.
terrain.rings=[]
for(const radius of [224,241,256,279,302,331,368,413,475,540,610,691,783,904,1028,1162,1306,1455,1610]){
  const heights=[]
  for(let j=0;j<4*256;j++){
    const side=Math.floor(j/256),k=(j%256)/128-1
    const e=radius*[k,1,-k,-1][side],n=radius*[1,-k,-1,k][side]
    const t=(e+n)*Math.SQRT1_2,v=(e-n)*Math.SQRT1_2
    const high=24+68*ramp(122,413,Math.abs(v+83*sin(.429*t)))
    const span=high+22*sin(.545*t)+16*cos(.834*v+.512*t)+6.49*sin(1.34*e-1.47*n)
    // Let overlapping spurs climb over a longer distance. A transition
    // based only on the square ring radius made a single straight rim.
    const reach=Math.hypot(e,n)+36*sin(.71*t)+23*cos(.98*v)
    const crown=span+45*ramp(310,790,reach)+27*sin(.298*n+e*.079)
    const h=mix(relief(e,n),crown,ramp(213.5,351,radius)*ramp(209,561,reach))
    heights.push(rnd(Math.max(1.4,h)*(1-ramp(1149,1610,radius))))
  }
  terrain.rings.push({radius,heights})
}
function ground([x,y]) {
  const a=128+x/step,b=128-y/step,i=Math.floor(a),j=Math.floor(b)
  const p=a-i,q=b-j,H=terrain.heights,l=j*size+i
  return (p+q<=1?H[l]*(1-p-q)+H[l+1]*p+H[l+size]*q:
    H[l+size+1]*(p+q-1)+H[l+size]*(1-p)+H[l+1]*(1-q))-base
}

make('floor',local([43.1335,-43.1335]),-1.517,343,93,.286,45-turn,{material:'water',colour:'#52716a'})
const groves=[
 [-43,-24,12,6],[-43,4,7,6],[-53,39,11,5],[-35,75,18,5],[19,66,10,5],[41,75,17,6],
 [69,50,14,6],[78,39,11,5],[49,31,6,5],[29,50,8,4],[64,86,28,6],[35,92,9,5],
 [-19,86,10,5],[-32,156,14,6],[-60,74,19,6],[-95,93,26,9],[-125,56,28,9],
 [-85,-17,34,7],[-67,-58,23,9],[-38,-59,8,5],[-16,-27,7,5],[1,-27,7,4],
 [5,-47,19,6],[29,-37,17,6],[31,-20,8,4],[48,-2,9,4],[71,14,13,7],
 [91,-26,26,7],[44,-53,21,8],[68,-71,26,6],[88,-117,28,8],[28,-115,18,9],
 [-48,-101,24,8],[-59,-149,29,10],[-102,-78,31,7],[-148,-32,43,9],[-174,19,35,8],
 [-129,130,44,9],[-49,169,45,11],[75,161,56,8],[127,97,36,7],[147,27,31,7],
 [158,42,31,8],[12,-128,25,7],[116,71,21,5],[-40,18,7,5],[50,185,28,7],[169,77,38,8]
]


// A buried circular footing below the exposed D. Only the downhill side
// is shown above the turf. Short inclined faces form a continuous batter.
const td=tower.draw, top=crown+5.861, r=5.225
drum(tower.center,1.146,5.361,9.136,deep,undefined,30)
drum(tower.center,10.236,5.194,3.744,masonry,undefined,30)
for(let i=-9;i<=9;i++) {
  const a=270+i*11.25
  const p=polar(tower.center,a,5.921),q=polar(tower.center,a,5.174)
  slope(p,q,7.466,12.691,1.203,.264,{...stone,colour:'#75716b',pastColour:'#a69f90'})
  const f=frame(p,90+a)
  f.draw(0,.177,1.586,1.234,.663,6.201,deep)
  f.draw(0,.531,7.703,1.145,.626,2.497,deep)
}
drum(tower.center,12.641,5.257,.248,dressed,undefined,30)
const brokenHeights=[3.227,3.102,3.219,3.266,3.388,3.436,3.292,3.264,3.322,3.443,
  3.556,3.621,3.758,4.188,5.294,5.687,5.902]
const partAngle=180/17
const arc=i=>frame(polar(tower.center,270+i*partAngle,r),360+i*partAngle)
const halfChord=r*Math.tan(partAngle*rad/2)
for(let i=-8;i<=8;i++) {
  const f=arc(i),height=crown+brokenHeights[i+8]
  // A worn band, with intermittent dressed blocks. The rear wythe below
  // them is wide enough to read as part of the outcrop from a distance.
  f.draw(0,.396,12.793,2*halfChord+.049,.941,1.127,masonry)
  if(i%3===1)f.draw(.014,.013,12.805,.694,.217,.173,dressed)
  if(Math.abs(i)>1) {
    const outside=f.sub(0,.503)
    const start=i===7?[[.138,.248,15.18,15.904,0]]:[]
    const w=2*halfChord+.036
    wall(outside,w,1.042,13.889,height,start,masonry)
    // The passage along the eastern return sits within a hollowed sector.
    if(i<6)f.draw(0,1.731,13.826,.899,1.553,height-13.812,stone)
    breakTop(f.sub(0,.864),w,1.713,height-.027,2,.28)
    if(i<6)breakTop(f.sub(0,1.926),.919,.881,height-.05,1,.248)
    if(height<top-.013)f.draw(0,.946,height-.019,w,1.929,top-height+.035,lost)
    if(i>4&&i<8) {
      f.draw(0,.468,height-.059,.793,.931,.331,crush(i))
      f.draw(.144,.661,height+.232,.523,.696,.296,remnant)
    }
  }
  f.draw(0,.349,top-.061,2*halfChord+.087,.812,.81,lost)
  f.draw(0,.289,top+.747,2*halfChord+.104,.897,.173,edge)
  if(i%2===0)f.draw(0,.365,top+.896,.787,.801,.698,lost)
}
// The enlarged axial breach and its deeper reveal. The split near the
// outer face is open today. The proposed earlier slit is much narrower.
const nose=tower.sub(0,-4.539)
for(const s of [-1,1]) {
  const lip=nose.sub(.977*s,0)
  lip.draw(0,0,13.821,1.001,1.328,3.393,masonry)
  lip.draw(.118*s,0,17.197,.769,1.318,.479,masonry)
  lip.draw(0,.017,17.666,.996,1.286,s>0?.438:.285,remnant)
  block(lip,-s*.414,-.601,14.797,.283,.242,1.064,remnant,0,s*5.7)
  block(lip,-s*.47,-.586,16.434,.217,.265,.82,remnant,0,-s*6.301)
  for(let j=0;j<3;j++) {
    fragment(lip.at(-.354*s,-.593),14.043+j*1.026,.441,.237,.17+random()*.19,0,crush(j))
    if(s<0)lip.draw(-.142,-.659,13.817+j*.794,.138,.061,.483,{...ash,colour:'#83664c'})
  }
  // The splayed inner reveal retreats in small steps on a rough core.
  for(let i=0;i<3;i++){
    const w=.806-i*.078
    nose.draw(s*(.65+.083*i+w*.5),.895+.451*i,13.88,w,.462,3.441,stone)
  }
  lip.draw(.091*s,-.173,17.208,1.153,.969,top-17.208,lost)
}
nose.draw(0,1.378,13.846,2.81,1.623,.292,dressed)
nose.draw(0,1.381,16.132,1.865,1.438,.743,stone,'arch')
nose.draw(0,1.423,16.86,2.856,1.371,.519,stone)
breakTop(nose.sub(0,1.423),2.744,1.388,17.353,5)
nose.draw(0,1.354,17.379,2.865,1.537,top-17.371,lost)
wall(nose.sub(0,-.244),1.192,.927,13.913,top,[[0,.327,14.956,16.125,0]],lost)
nose.draw(0,-.538,14.858,.581,.326,.119,edge)
for(const s of [-1,1])nose.draw(s*.198,-.586,14.932,.11,.236,1.232,edge)
ironBars(nose.sub(0,.819),1.33,14.117,2.067,9)
// Plinth and shoulder returns. The east cheek is tall, the opposite one
// ends in a low projection. Neither is a second complete circular tower.
const passage=tower.sub(3.717,.282)
td(0,-.571,11.081,10.293,3.319,2.969,deep)
td(0,-.933,crown-.274,7.884,3.771,.272,slab,'floor')
td(0,-2.628,crown-.291,5.899,2.912,.285,slab,'floor')
td(4.741,.591,6.513,.955,1.876,13.463,masonry)
td(4.798,1.386,18.779,.868,.571,1.312,masonry)
td(2.832,-.493,13.771,.56,3.667,5.099,stone)
td(2.854,-.559,18.814,.522,2.985,.756,masonry)
td(2.8,-.488,19.543,.59,3.416,.51,lost)
td(3.644,-2.397,13.82,1.664,.738,5.284)
td(3.733,-2.373,19.062,1.44,.637,.931,lost)
wall(passage,2.185,.987,13.813,19.696,[[0,1.035,14.129,15.96,.446]])
passage.draw(0,.518,13.904,1.302,.304,.221,dressed)
for(const s of [-1,1])passage.draw(s*.562,.489,14.115,.122,.124,1.872,dressed)
passage.draw(0,0,19.686,2.184,.98,.313,lost)
breakTop(passage.sub(0,-.114),2.118,1.238,19.64,5,.618)
breakTop(tower.sub(4.754,.396,90),2.558,.936,19.916,5,.671)
passage.draw(0,-1.346,16.329,1.398,2.161,.297,stone)
passage.draw(0,-1.306,16.603,1.461,1.98,3.394,lost)
passage.draw(-.02,-1.891,crown,1.051,.655,.364,stone)
passage.draw(-.07,-1.884,crown+.346,1.036,.648,.095,oak)
drum(passage.at(-.079,-1.817),crown+.442,.144,.017,{...pitch,phase:'past'})
ironBars(passage.sub(0,.246),.941,14.122,1.984,7)

// Opposite return with a small square void. Avoid implying a staircase
// or identifying what used to be housed at this end.
td(-4.661,.367,5.239,1.11,2.834,11.541,stone)
td(-3.153,.422,13.816,.952,2.789,2.618)
td(-3.743,1.421,13.741,2.916,.886,2.804)
td(-3.624,1.846,15.974,2.216,.416,.221,dressed)
td(-3.703,1.082,16.417,2.938,1.571,.684,remnant)
breakTop(tower.sub(-3.743,.848),2.871,1.901,16.966,5,.294)
td(-3.841,.447,16.407,2.511,3.057,top-16.387,lost)

// A restrained trial room above a solid lower mass. An open return gives
// a clear line into the daylight at the crest. No hall or named apartment.
const rear=tower.sub(-.013,1.073)
wall(rear,5.359,.789,crown-.299,top,[[.115,1.563,crown,16.306,.502],[1.891,.571,15.153,16.454,.236]],lost)
rear.draw(.106,.211,crown-.209,1.871,1.362,.212,dressed)
for(const s of [-1,1]) {
  rear.draw(.119+s*.849,.411,crown,.177,.157,2.227,edge)
  rear.draw(.119+s*.849,.411,crown,.298,.23,.254,edge)
}
rear.draw(-.76,1.064,crown+.007,.13,1.438,2.119,oak)
for(const z of [14.371,15.811])rear.draw(-.844,1.067,z,.053,1.406,.124,iron)
rear.draw(-.776,1.787,14.871,.179,.08,.45,iron)
for(const s of [-1,1]){
  rear.draw(s*2.478,-1.133,crown, .112,2.776,3.182,lime)
  rear.draw(s*2.457,-.228,crown,.127,.163,3.273,beam)
  rear.draw(s*2.437,-2.245,crown,.133,.137,3.27,beam)
}
for(const [x,y,w] of [[0,-3.903,4.775],[0,-2.723,7.355],[0,-1.546,8.481],[0,-.367,9.307],[0,.816,9.318]])
  td(x,y,top-.376,w,1.223,.379,roof)
for(let i=0;i<5;i++) {
  const y=-2.311+i*.706
  const span=i===0?3.402:i===1?4.472:5.349
  td(0,y,17.201,span,.168,.209,beam)
  td(0,y,17.405,span+.327,.726,.145,board)
}
for(const s of [-1,1]){
  td(s*2.131,-1.543,16.953,1.306,.149,.162,oak,'box',90)
  slope(tower.at(s*2.43,-.927),tower.at(s*1.53,-.927),16.572,17.221,.167,.133,beam)
}
// Plug between the lintel over the light and the near span of ceiling.
td(0,-2.526,17.41,3.722,.617,.132,board)
for(const y of [-.527,-.253,.02,.294,.551])rear.draw(-.687,y+1.038,14.175,.044,.036,2.027,board)
for(const z of [14.368,15.725]) {
  rear.draw(-.681,1.055,z,.078,1.409,.112,iron)
  for(const y of [.513,1.118,1.638])rear.draw(-.637,y,z+.033,.032,.043,.042,iron)
}
td(.018,1.01,top-.631,10.271,1.011,.646,lost)
td(.016,1.111,top-.053,9.81,.825,.917,lost)
for(let j=-2;j<=2;j++)td(j*1.911,1.14,top+.859,.781,.813,.682,lost)
for(let j=-1;j<=1;j++)td(-3.604,2.113+j*.378,13.011,2.412,.437,1.076,masonry)
const boardEnd=tower.sub(-1.731,-.947,90)
table(boardEnd,crown,1.862,.826)
plate(boardEnd.at(-.369,.093),crown+.88,.168)
jug(boardEnd.at(.756,-.181),crown+.88,.958,110)
const stool=tower.sub(-1.119,-.412,16)
stool.draw(0,0,crown+.433,.417,.461,.086,board)
for(const s of [-1,1])stool.draw(.159*s,0,crown,.073,.406,.439,beam)
chest(tower.sub(1.993,-.341,90),crown,1.114)
cask(tower.at(1.631,-1.592),crown,.296)


// The northern fragment has a curved outer face, short internal returns
// and a well within it. The masonry tapers into a long straight curtain.
const wd=well.draw
drum(well.center,2.332,2.935,9.441,deep,undefined,22)
drum(wellShaft,10.712,2.88,3.314,stone,2.094,22)
const profile=[3.702,3.633,3.742,3.982,3.761,3.624,3.444,3.697,3.858,3.991,3.894]
for(let i=-5;i<=5;i++) {
  const a=180+i*180/11
  const f=frame(polar(well.center,a,2.177),90+a)
  const h=profile[i+5]+crown
  f.draw(0,0,4.171,.854,1.317,h-4.17,masonry)
  f.draw(0,-.069,h-.017,.846,1.197,19.183-h,lost)
  f.draw(0,-.302,19.117,.864,.769,.919,lost)
  if(i%2===0)f.draw(0,-.299,20.019,.711,.744,.511,lost)
  breakTop(f,.823,1.139,h-.04,2,.366)
  if(i===0||i===3||i===-3)
    slope(f.at(0,-.913),f.at(0,-.622),10.394,13.743,.894,.176,masonry)
}
wd(.591,-2.242,7.395,2.262,1.146,10.312)
wd(.634,-2.244,17.689,2.373,1.153,1.762,lost)
wd(.627,2.213,6.814,2.111,1.216,11.343)
wd(.636,2.217,18.126,2.134,1.212,1.215,lost)
const courtWell=well.sub(2.062,0,90)
// Leave the room open to the crest today. A broad head in the trial
// shelter leaves room beside the shaft for the person turning the handle.
wall(courtWell,5.446,.861,10.136,19.286,[[.012,3.035,14.023,16.155,.745]],lost)
for(const s of [-1,1]){
  courtWell.draw(s*2.202,0,8.891,1.075,.844,8.139,remnant)
  breakTop(courtWell.sub(s*2.202,0),1.039,.842,17.017,2,.477)
  courtWell.draw(s*1.562,-.444,14.036,.132,.208,2.157,edge)
}
courtWell.draw(.021,-.034,12.648,3.569,1.943,1.412,dressed)
courtWell.draw(.049,-1.361,12.488,3.462,.788,1.518,stone)
const northStart=well.at(-1.223,1.961),northTip=[-3.352,12.974]
const spine=line(northStart,northTip)
const spineTops=[18.116,18.212,18.144,18.076,18.447,18.381,18.533,18.618,18.369,18.726]
const run=spine.length/spineTops.length
for(let i=0;i<spineTops.length;i++){
  const h=spineTops[i],x=run*(i+.5)-spine.length/2
  const f=spine.sub(x,.011*sin(i*87))
  f.draw(0,0,2.116,run+.041,2.167,h-2.093,i%4===1?masonry:stone)
  f.draw(0,.051,h-.005,run+.048,2.071,19.276-h,lost)
  if(i<5)f.draw(0,1.039,14.037,.737,.184,.348,ash)
  breakTop(f,run,2.125,h,2,.361)
  if(i%3===2)f.draw(.023,-.991,h-.357,.55,.29,.226,crush(i))
}
spine.draw(0,.758,19.217,spine.length+.076,.592,.946,lost)
spine.draw(0,.765,20.149,spine.length+.12,.686,.117,edge)
for(let j=-2;j<=2;j++)spine.draw(j*1.647,.757,20.237,.739,.612,.671,lost)
// A frayed cross-section at the uphill end. Individual stones catch
// the sidelight and the remaining core does not read as a second drum.
const torn=spine.sub(spine.length/2,.054,90)
for(let j=0;j<17;j++) {
  const u=.76*(random()-.5), w=.491+.397*random()
  fragment(torn.at(u,.069),12.163+.382*j,w,.273+.145*random(),.245+.169*random(),torn.a+6*random()-4,crush(j))
}
// Opening, one course of curb and a modest depth to the visible shaft.
drum(wellShaft,10.975,.946,3.066,deep,.168,20)
drum(wellShaft,11.992,.756,.122,pitch,undefined,18)
drum(wellShaft,13.976,.891,.271,dressed,.224,18)
drum(wellShaft,14.239,.866,.424,lost,.212,18)
drum(wellShaft,14.646,.94,.123,edge,.275,18)
for(let i=-3;i<=3;i++){
  const l=.731*Math.sqrt(1-(i*.186/.731)**2)
  wd(.183+i*.186,.042,14.263,.043,2*l+.112,.032,rail)
}
for(const s of [-1,1])wd(.184,.041+s*.414,14.258,1.243,.061,.044,rail)
for(const s of [-1,1]){
  wd(.183,s*1.012+.042,14.049,.173,.182,2.203,beam)
  wd(.189,s*1.014+.041,16.079,.271,.244,.104,board)
  slope(well.at(-.621,s*1.012+.042),well.at(.184,s*1.012+.042),14.037,14.896,.094,.077,oak)
}
wd(.181,.041,15.82,.131,2.381,.118,oak)
const rope={material:'plaster',colour:'#977143',phase:'past'}
for(let j=-4;j<=4;j++)wd(.181,.083*j,15.785,.187,.068,.198,rope,'box',0)
const handleStart=parts.length
wd(.187,-1.143,15.583,.067,.078,.358,iron)
wd(.185,-1.267,15.569,.065,.316,.074,oak)
wd(.252,.113,15.249,.027,.026,.575,rope)
for(const s of [-1,1])slope(well.at(.253,.111+s*.187),well.at(.253,.111),15.007,15.26,.022,.022,iron)
drum(well.at(.253,.111),14.739,.18,.036,oak,undefined,14)
drum(well.at(.253,.111),14.736,.191,.319,oak,.038,14)
for(const z of [14.781,14.987])drum(well.at(.253,.111),z,.204,.041,iron,.026,14)


// Possible passage between the damaged shoulders. Cadw identifies a
// two-tower gate but the surviving returns do not establish a complete
// symmetrical arrangement. Give one low working opening to the gap.
const ga=gate.at, gd=gate.draw
const threshold=14.046
const shoulder=frame([-4.347,-3.76])
drum(shoulder.center,9.212,1.343,4.968,stone,undefined,15)
drum(shoulder.center,14.177,1.338,2.471,lost,undefined,15)
drum(shoulder.center,16.635,1.384,1.258,lost,undefined,15)
drum(shoulder.center,17.887,1.486,.242,edge,undefined,15)
drum(shoulder.center,18.118,1.347,.757,lost,.478,15)
for(const a of [-224,-154,-63,34,111]){
  make('box',polar(shoulder.center,a,.932),14.11,.512,.638,.281,a,crush(a))
}
gd(0,.363,12.488,3.76,2.114,threshold-12.482,stone)
gd(0,1.596,13.763,2.675,1.168,.236,masonry,'floor')
wall(gate,4.272,1.359,threshold,18.036,[[0,2.24,threshold,16.138,.694]],lost)
gd(0,-.402,17.981,4.311,.817,.782,lost)
gd(0,-.391,18.746,4.396,.891,.173,edge)
for(const s of [-1,1]){
  gd(s*1.141,-.721,threshold,.177,.245,2.161,edge)
  gd(s*1.192,-.756,threshold,.282,.313,.24,edge)
  gd(s*1.138,.337,threshold,.202,.186,2.211,beam)
  gd(s*1.039,.881,threshold+.032,.131,1.145,2.085,oak)
  for(const z of [14.342,15.713])gd(s*.963,.884,z,.046,1.081,.086,iron)
  gd(s*.957,1.352,15.007,.068,.097,.216,iron)
  gd(s*1.005,-.613,16.121,.352,.444,.139,edge)
}
gd(0,.478,16.734,2.521,.313,.243,beam)
gd(-1.918,.407,12.622,.878,1.312,5.366,lost)
gd(0,.262,18.042,4.49,1.218,.13,roof)
const landing=ga(0,-1.396)
gd(0,-1.231,10.919,2.436,1.499,3.132,deep)
gd(0,-5.873,10.541,1.997,1.547,1.099,lost)
for(let i=0;i<12;i++)gd(0,-2.119-i*.264,11.073,1.869,.268,2.792-.199*i,lost)
for(const s of [-1,1]){
  slope(ga(s*.942,-2.119),ga(s*.942,-5.023),14.738,12.578,.095,.082,oak)
  for(const i of [0,4,8,11])gd(s*.942,-2.119-i*.264,13.735-i*.199,.091,.09,1.018,beam)
}
// Enclosing footings, reused as tentative support for a low wall. The
// summit could also have been under cover. No second hall is assumed.
const trace=[[4.796,-5.28],[5.931,-1.775],[6.249,1.519],[5.476,4.506],[3.833,6.756],[1.859,7.652]]
for(let i=0;i<trace.length-1;i++){
  const f=line(trace[i],trace[i+1]),l=f.length
  const z=14-.231*Math.max(0,i-1)
  f.draw(0,0,3.117,l+.191,1.275,z-3.117,stone)
  for(let j=0;j<3;j++){
    const x=(j-1)*l/3
    fragment(f.at(x,.038),z-.181,l/3+.041,1.136,.134+.291*random(),f.a+random()*5,crush(i+j))
  }
  const h=17.69-(i>2?(i-2)*.413:0)
  if(i===1)wall(f,l+.231,1.277,z,h,[[.173,.53,15.181,16.242,.298]],lost)
  else f.draw(0,0,z-.036,l+.241,1.283,h-z+.041,lost)
  f.draw(0,-.371,h-.051,l+.12,.701,.794,lost)
  f.draw(0,-.382,h+.732,l+.12,.768,.124,edge)
  for(const u of [-.283,.273])f.draw(l*u,-.368,h+.845,.719,.701,.586,lost)
}
const brow=line([-1.47,7.781],[-5.744,8.434])
brow.draw(0,0,8.425,brow.length+.041,1.186,4.244,stone)
brow.draw(0,0,12.643,brow.length+.041,1.188,4.273,lost)
brow.draw(0,.197,16.903,brow.length+.031,.757,.858,lost)
for(const s of [-1,1]){
  const x=(s>0?2.092:1.67)*s
  origin.draw(x,7.68,9.13,.688,1.747,7.227,lost)
  origin.draw(x,7.696,16.289,.791,1.864,.266,edge)
  origin.draw(x,7.684,16.555,.611,1.668,1.187,lost)
}


// Steps and turf. The final run up towards the broken tower follows the
// direction shown in the current photograph. Profile and count are trials.
for(let j=0;j<risers;j++) {
  const y=startY+stepRun*(j+.5)
  const top=crown-stepRise*j
  const x=.071*sin(9*j)-.067
  const width=2.036+.043*cos(j*6)
  origin.draw(x,y,top-.887,width,stepRun+.011,.881,{...remnant,material:'path',colour:'#9a9281'})
  origin.draw(x,y+.181,top-.232,width+.068,.08,.227,{...remnant,material:'timber',colour:'#766453'})
  origin.draw(-.016,y,top-.881,1.954,stepRun+.023,.878,j%4===0?beam:oak)
}
origin.draw(-.056,5.478,13.571,2.235,1.138,.485,dirt,'floor')
origin.draw(-.026,endY+.442,4.935,2.088,1.236,.484,dirt,'floor')
for(let j=0;j<=42;j+=6){
  const y=startY+stepRun*(j+.5)
  origin.draw(-1.044,y,crown-j*stepRise-.519,.159,.157,1.407,beam)
  if(j<42)slope([-1.044,y],[-1.044,y+6*stepRun],crown-j*stepRise+.871,crown-(j+6)*stepRise+.871,.108,.121,oak)
}
slope([0,endY+.797],[0,27.926],5.331,4.341,3.095,.092,worn)
origin.draw(0,32.214,4.262,3.121,9.616,.132,worn,'floor')


// Two light buildings in a banked enclosure. The relatively low bank
// is retained in both eras. No evidence fixes the plan or purpose of
// individual structures here.
const shelter=frame([11.336,32.836],79)
const field=shelter.draw
field(0,0,3.927,10.245,5.316,.565,straw,'floor')
field(0,-2.305,4.277,10.359,.29,2.811,oak)
for(const s of [-1,1])field(s*3.695,2.313,4.292,2.547,.231,.683,beam)
for(let i=-2;i<=2;i++) {
  const x=2.477*i
  for(const s of [-1,1]){
    field(x,s*2.272,4.208,.173,.23,2.895,beam)
    slope(shelter.at(x,s*2.347),shelter.at(x,0),6.932,8.765,.181,.217,oak)
  }
  field(x,0,6.787,.186,4.891,.237,beam)
  if(i<2)slope(shelter.at(x,2.287),shelter.at(x+.781,2.287),6.106,6.959,.118,.125,oak)
}
for(const s of [-1,1]){
  field(s*5.018,0,4.293,.197,4.547,2.791,board)
  field(5.018*s,0,6.904,.231,4.587,1.914,board,'roof')
  field(0,s*2.285,6.969,10.534,.224,.201,beam)
  slope(shelter.at(0,s*2.995),shelter.at(0,0),6.685,8.731,11.081,.382,straw)
}
field(0,0,8.791,11.201,.554,.371,{...straw,colour:'#9a7646'})
for(const x of [-3.963,-2.846,3.939])cask(shelter.at(x,1.066),4.492,.428)
for(const x of [-1.494,-.184,.979,2.792]){
  field(x,-.716,4.494,1.059,1.527,.989,board)
  field(x,-.721,5.479,1.076,1.558,.107,oak)
}
field(-3.333,-1.051,4.488,2.784,1.464,.617,straw)
const shed=frame([-11.317,34.111],-74)
shed.draw(0,0,3.691,7.664,4.214,3.122,oak)
for(const i of [-1,1]){
  shed.draw(3.708*i,0,6.764,.219,4.296,1.932,board,'roof')
  shed.draw(2.745*i,2.087,5.163,.732,.165,.968,beam)
  slope(shed.at(0,2.62*i),shed.at(0,0),6.566,8.641,8.627,.311,straw)
}
shed.draw(0,0,8.633,8.713,.452,.332,straw)
shed.draw(0,2.115,4.269,1.426,.144,2.275,beam)
for(const x of [-3.64,-1.981,-.829,.811,1.966,3.644])shed.draw(x,2.114,4.321,.172,.227,2.655,board)
for(const q of [1,2.2])shed.draw(0,2.212,3.946+q,7.642,.113,.136,board)
// An open stock enclosure near the bank, leaving a clear lane up the
// middle. Exact fencing and use are illustrative.
const fence=[[-12,39.021],[-10.416,44.397],[-4.212,46.818],[2.469,47.312],[5.591,45.821]]
for(let i=1;i<fence.length;i++){
  const f=line(fence[i-1],fence[i])
  const z0=ground(world(fence[i-1])),z1=ground(world(fence[i]))
  for(const d of [.354,.783])slope(fence[i-1],fence[i],z0+d,z1+d,.089,.119,board)
  for(let j=0;j<4;j++){
    const p=f.at((j/4-.5)*f.length,0)
    make('box',p,ground(world(p))-.247,.112,.139,1.293,f.a,beam)
  }
}
origin.draw(5.591,45.821,ground(world(fence.at(-1)))-.242,.122,.143,1.289,beam)

for(let j=0;j<13;j++){
  const f=arc(j-6),z=15.218+(j%5)*.358
  if(Math.abs(j-6)<2)continue
  fragment(f.at(.151,-.024),z,.444,.161,.173,f.a,crush(j))
  if(j%2===0)fragment(f.at(-.143,-.03),z+.181,.331,.167,.126,f.a,crush(j+3))
}
// Suggested western and south-western bank, partly lost to parking. Kept
// clear of the possible northern approach and of the river to the east.
const bank=[[-11,-28],[-18,-23],[-24,-17],[-29,-9],[-31,1],[-31,8]]
for(let i=1;i<bank.length;i++){
  const f=line(local(bank[i-1]),local(bank[i]))
  const middle=ground(world(f.center))
  for(const s of [-1,1]){
    const surf={material:'grass',colour:s<0?'#7e8448':'#858b50',phase:'past'}
    slope(f.at(0,s*3.192),f.at(0,0),middle-.486,middle+1.181,f.length+.427,.371,surf)
  }
}
const yard=frame(local([-22.85,32.617]),23-turn)
const gravel={material:'earth',colour:'#7e817b',phase:'present'}
yard.draw(0,0,-.318,39.482,19.496,.831,gravel,'floor')
for(let j=0;j<5;j++){
  yard.draw(-13.889+j*3.073,.051,.513,.079,5.061,.021,{...gravel,colour:'#c4beb2'})
}
yard.draw(-7.707,-2.456,.513,12.446,.118,.022,{...gravel,colour:'#c4beb2'})
// Building groups on either side of the road towards the market. Scale
// and alignment only, without current plots, names or a parcel count.
const limeWash={material:'plaster',colour:'#b9ad94',pastColour:'#d3be99'}
const ridge={material:'slate',colour:'#676769',pastColour:'#947345'}
const frameWood={material:'timber',colour:'#77685a',pastColour:'#77583d'}
const glass={material:'glass',colour:'#36434a',phase:'present'}
const aged={material:'coursed',colour:'#857562',phase:'present'}
const street=[[-131,58,20,11,8],[-119,66,21,12,9],[-103,71,24,10,9],[-89,77,26,13,10],
 [-71,84,22,16,8],[-54,92,28,12,9],[-39,99,23,11,9],[-25,103,19,10,8],[-12.97,109,19,9,8],
 [7.343,114,18,10,9],[20,117,13,11,7],[34,117,11,9,8],[49,117,0,12,8],[64,118,4,12,9],
 [53,143,171,10,8],[30,144,169,12,10],[12,143,164,13,7],[-3,139,200,10,8],
 [-27,128,201,14,9],[-43,120,207,12,8],[-62,111,205,15,8],[-81,102,206,12,8],[-108,93,208,13,8]]
for(let i=0;i<street.length;i++){
  const [x,y,a,w,d]=street[i]
  const f=frame(local([x,y]),a+180-turn)
  const groundZ=ground([x,y])
  const z=groundZ+3.027+random()*2.193
  const finish=i%5===3?{...limeWash,colour:'#a67d5e'}:limeWash
  f.draw(0,0,z-11.49,w,d,11.51,finish)
  f.draw(0,0,z,w+.698,d+.926,2.867+.566*sin(87*i),ridge,'roof')
  for(const t of [-1,1])f.draw(t*w*.241,-d*.5,z-2.881,1.149,.169,1.682,frameWood)
  f.draw(-w*.346,-d*.155,z+1.336,1.066,1.042,3.312,aged)
  if(i<14){
    f.draw(w*.204,d*.5,z-2.4,1.22,.196,1.415,frameWood)
    f.draw(-w*.192,d*.5,groundZ-.441,1.566,.212,2.819,frameWood)
    f.draw(-w*.192,d*.51,groundZ+2.357,1.916,.346,.241,beam)
    f.draw(0,d*.5,z-.372,w+.04,.214,.211,beam)
    if(i>3) {
      for(const s of [-1,1])f.draw(s*(w*.5-.232),d*.5,z-5.94,.221,.269,5.946,beam)
      f.draw(w*.18,d*.5,.087,w*.371,.335,.523,aged)
    }
  }
  if(i%3!==1){
    f.draw(-.123,-d*.5,groundZ-.557,1.452,.21,2.731,frameWood)
    f.draw(.081,-d*.5-.048,z-.531,w,.276,.294,beam)
    for(const s of [-1,1])f.draw(s*(w/2-.271),-d*.5,groundZ-.951,.241,.291,z-groundZ+.962,beam)
  }
}

// The two sides of Broad Street spread out to form the market. A narrow
// dark runnel represents the Nant Bawddwr, culverted by the modern period.
// No modern parcel boundaries or measured historical frontage lengths.
const road=[[-137,69,7],[-101,83,7.5],[-70,97,8],[-31,113,9],[4,128,13],[34,130,16],[63,129,17]]
const runnel={material:'water',colour:'#604b37',phase:'past'}
const paving={material:'earth',colour:'#8a8982',pastColour:'#ac9064'}
for(let i=1;i<road.length;i++){
  const a=road[i-1],b=road[i],f=line(local(a),local(b))
  const g=ground(a),h=ground(b)
  slope(local(a),local(b),g-.437,h-.437,(a[2]+b[2])/2,.59,paving,.331)
  slope(local(a),local(b),g+.077,h+.077,1.176,.109,runnel,.142)
}
const way=[world(ascent[0]),[-13.2,28],[-9.6,46],[-5.6,58],[-3.22,76],[-1,92],[-1.751,112],[-2,126]]
for(let i=1;i<way.length;i++) {
  const a=way[i-1],b=way[i]
  slope(local(a),local(b),ground(a)-.371,ground(b)-.371,3.147+.238*cos(i*84),.498,paving,.387)
}
// More infill along the townward approach in the modern setting.
for(const [x,y,a,w,d] of [[-16,54,-17,11,8],[-13,69,-6,9,8],[6,69,-6,11,8],[8,84,-4,14,9],
  [-11,85,-6,11,8],[22,83,-15,17,9],[-13,98,-12,9,6],[28,94,6,8,7]]) {
  const f=frame(local([x,y]),a+90-turn)
  const z=ground([x,y])+5+.606*cos(51*y+3*x)
  f.draw(0,0,z-7.722,w,d,7.731,{...aged,material:'plaster',colour:x>0?'#ceb390':'#afa18d'})
  f.draw(0,0,z,w+.67,d+.781,2.901,cover,'roof')
  f.draw(-w*.287,.469,z+1.017,.994,1.115,2.862,aged)
  const front=Math.sign(x)*d*.5
  for(const s of [-1,1]){
    f.draw(s*w*.251,front,z-2.213,1.04,.202,1.481,glass)
    f.draw(s*w*.251,front,z-4.653,1.271,.202,1.447,glass)
  }
  f.draw(0,front,z-6.556,1.313,.304,3.882,{...aged,material:'timber',colour:'#554437'})
  f.draw(-w*.5,0,z-2.434,.157,1.512,1.603,glass)
  f.draw(-w*.5,.89,z-5.981,.241,1.566,3,glass)
}

// A change of direction at the foot of the scarp and a path up the
// shoulder. It forks above the lower turn. Surface and exact gradients
// are speculative. The sheltered approach only appears in the earlier view.
function track(path,width,mat) {
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j]
    const ht=Math.max(.396,.35+Math.abs(b[2]-a[2])*.085)
    slope(a,b,a[2]-ht+.076,b[2]-ht+.076,width,ht,mat,.416)
  }
}
track(ascent,2.503,worn)
track(ridgeway.slice(6),2.309,worn)
track(ridgeway.slice(0,7),1.528,{...worn,phase:'past'})


// The same eye and target in each pair, including where the early floor
// is missing. The borough lies north of the crown, the bailey east.
const compass=(e,n,z)=>[...local([e,n]),z]
const views=[
 ['valley',compass(-43,-61,55),compass(4.761,5.922,7.061)],
 ['yard',compass(-35.4,51.198,12.35),[-4.427,.57,9.105]],
 ['bailey',[-.146,65.58,17.5],[.448,17.118,10.224]],
 ['rise',[-.234,9.887,14.775],[-1.157,-1.341,15.456]],
 ['wall',[-6.623,24.283,14.113],[-3.511,10.225,16.397]],
 ['well',[-1.396,3.23,15.932],[-5.38,3.671,15.167]],
 ['gap',[2.91,-.539,15.796],[-4.75,-1.093,15.286]],
 ['batter',[-7.25,-25.43,5.847],[.13,-10.32,13.07]],
 ['splay',here(tower,-.063,.023,15.671),here(tower,.031,-3.266,15.315)],
 ['turn',here(tower,3.544,4.251,15.928),here(tower,3.658,.418,15.269)],
 ['room',here(tower,1.172,-1.842,15.722),here(tower,-.117,-.264,15.359)],
 ['market',compass(28.611,61,41.411),compass(-2,114,5.63)]
].map(([key,eye,look])=>({key,eye:pos(eye,eye[2]),look:pos(look,look[2])}))
const scene={finish:'castle',terrain:true,ground:'#819555',parts,views,groves}
function includes(p,[x,y,z]) {
  const [cx,cy,cz]=p.at,[w,d,h]=p.size
  if(Math.abs(x-cx)>w+d+h||Math.abs(y-cy)>w+d+h||!p.pitch&&(z<cz||z>cz+h))return false
  const [u,v]=shift([0,0],x-cx,y-cy,-p.rotate)
  const [X,Z]=shift([0,0],u,z-cz,-(p.pitch||0))
  if(Z<.0001||Z>h-.0001||Math.abs(v)>d/2||Math.abs(X)>w/2)return false
  if(p.type==='arch') {
    const edge=Math.min(w*.1,h*.24)
    return (X/(w/2-edge))**2+(Z/(h-edge))**2>1
  }
  if(p.type==='column'||p.type==='ring'||p.type==='cone') {
    const r=Math.hypot(2*X/w,2*v/d)
    if(p.type==='cone')return r<1-Z/h
    return r<1&&r>1-2*(p.thickness||w)/w
  }
  if(p.type==='roof')return Z<h*(1-2*Math.abs(v)/d)
  return true
}
// Pre-index the footprint conservatively in 4 m cells. A pitched beam
// rotates about its base, so allow its full height in the local x extent.
function footprintIndex(parts) {
  const cols=new Map()
  for(const p of parts) {
    const [x,y]=p.at,[w,d,h]=p.size
    const a=Math.abs(cos(p.rotate)), b=Math.abs(sin(p.rotate))
    const halfW=w/2+(p.pitch?Math.abs(sin(p.pitch))*h:0)
    const l=a*halfW+b*d/2+.01, m=b*halfW+a*d/2+.01
    for(let i=Math.floor((x-l)/4);i<=Math.floor((x+l)/4);i++)
      for(let j=Math.floor((y-m)/4);j<=Math.floor((y+m)/4);j++) {
        const k=i*1000+j
        if(!cols.has(k))cols.set(k,[])
        cols.get(k).push(p)
      }
  }
  return cols
}
function obstacles(cols,p) {
  if(p[2]<base+ground(p))return 'ground'
  const nearby=cols.get(Math.floor(p[0]/4)*1000+Math.floor(p[1]/4))
  if(nearby)for(const part of nearby)if(includes(part,p))return part
}
// Project into the smaller, near-square frame at 48° vertical field of view.
function screen(view,point,factor=1) {
  const e=view.eye.map((x,i)=>mix(view.look[i],x,factor))
  const unit=v=>v.map(x=>x/Math.hypot(...v))
  const dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0)
  const f=unit(view.look.map((x,i)=>x-e[i]))
  const h=unit([f[1],-f[0],0])
  const up=[-h[1]*f[2],h[0]*f[2],-h[0]*f[1]+h[1]*f[0]]
  const d=point.map((x,i)=>x-e[i])
  const l=dot(d,f)*Math.tan(24*rad)
  assert(l>0)
  return {x:dot(d,h)/l,y:dot(d,up)/l,e}
}


const checks=[
 ['valley',tower.center,21.591],['valley',[0,35],5.119],['valley',local([28.3,-17.9]),.21],
 ['yard',[-9.17,3.44],16.73],['yard',[-5.62,-6.74],16.441],['yard',[-8.169,-1.21],13.561],
 ['bailey',[0,22.461],5.611],['bailey',[0,7.901],15.241],
 ['bailey',shelter.at(4.864,2.535),7.531],['bailey',shed.at(-3.772,2.839),6.61],
 ['rise',tower.at(-.022,1.985),15.761],['rise',passage.at(0,.751),15.276],
 ['rise',courtWell.at(-1.668,-.232),16.233,'present'],['rise',[.001,6.672],14.101],
 ['wall',torn.at(.114,-.836),17.76],['wall',torn.at(.166,-.851),13.537],
 ['well',well.at(.826,.058),14.806,'past'],['well',well.at(.201,-.013),14.413,'present'],
 ['well',courtWell.at(.633,-.572),15.971],['well',well.at(.49,.029),15.852,'past'],
 ['gap',ga(.484,.306),15.153],['gap',ga(1.292,1.474),15.338],
 ['batter',nose.at(-.288,-1.282),15.48],['batter',nose.at(-.036,-2.121),10.247],
 ['batter',tower.at(-4.316,-3.315),16.838],
 ['splay',nose.at(.003,1.081),15.407],['splay',nose.at(.512,1.169),15.581],
 ['splay',nose.at(.042,-1.101),15.632,'past'],
 ['turn',passage.at(.068,.701),15.535],['turn',passage.at(-.398,.802),14.42],
 ['room',rear.at(-.155,-.514),15.771],['room',boardEnd.at(.756,-.181),15.284,'past'],
 ['turn',passage.at(-.079,-1.817),14.602,'past'],['well',well.at(.446,.113),14.961,'past'],['room',rear.at(.035,.41),15.179,'past'],['market',local([-2,124]),1.821],['market',local([-25,103]),9.117]
]
const routes=[
 ['summit',[-.04,6.143],[0,-1.437],14.061],
 ['court',[0,-1.437],tower.at(0,1.813),14.114],
 ['west room',tower.at(.05,1.814),tower.at(.05,-1.965),crown,'past'],
 ['passage',tower.at(3.717,3.137),tower.at(3.717,-1.146),crown,'past'],
 ['gate',ga(0,-1.885),ga(0,4.997),threshold],
 ['well',well.at(1.331,.083),well.at(5.881,.083),14.062],
 ['windlass',well.at(3.328,-1.187),well.at(.753,-1.187),14.05,'past'],
 ['well to steps',[-.116,3.55],[-.042,5.576],14.061]
]
// Test the same camera and its wider portrait offsets against the built
// envelopes in both eras. Vegetation and rendered dressing still need
// a visual inspection. These tests approximate arches and rough edges.
for(const era of ['past','present']) {
  const active=footprintIndex(parts.filter(p=>!p.phase||p.phase===era))
  const clear=(p,label)=>{
    const hit=obstacles(active,p)
    assert(!hit,era+' '+label+' at '+p+' blocked by '+JSON.stringify(hit))
  }
  const solid=(p,z)=>!!obstacles(active,pos(p,z))
  for(const [key,p,q,z,phase] of routes) {
    if(phase&&phase!==era)continue
    const f=line(p,q)
    for(const side of [-.268,0,.268])for(let i=0;i<=80;i++) {
      const c=f.at(f.length*(i/80-.5),side)
      for(const h of [.121,1.091,1.783])clear(pos(c,z+h),key)
      assert(solid(c,z-.29),key+' unsupported')
    }
  }
  for(const view of views) {
    const {key,eye,look}=view
    for(const factor of [1,1.13,1.25]) {
      const start=eye.map((x,i)=>mix(look[i],x,factor))
      const ray=(point,steps,label)=>{
        for(let i=0;i<=steps;i++)clear(start.map((x,j)=>mix(x,point[j],i/132)),key+' '+label)
      }
      ray(look,87,'axis')
      for(const [name,p,z,phase] of checks) {
        if(name!==key||phase&&phase!==era)continue
        const point=pos(p,z),{x,y}=screen(view,point,factor)
        assert(Math.abs(x)<.83&&Math.abs(y)<.764,key+' outside frame '+[x,y])
        ray(point,128,'detail')
      }
    }
  }
  for(let j=0;j<risers;j++)for(const x of [-.79,0,.79]) {
    const p=[x,startY+stepRun*(j+.5)],z=crown-j*stepRise
    assert(ground(world(p))<z-.065&&solid(p,z-.041),'Step in grass or missing '+j)
    for(const h of [.133,1.244,1.86])clear(pos(p,z+h),'steps')
  }
  if(era==='past')for(let j=0;j<12;j++)for(const x of [-.744,0,.744]){
    const p=ga(x,-2.119-.264*j),z=13.865-j*.199
    assert(ground(world(p))<z-.109&&solid(p,z-.062),'side steps')
    clear(pos(p,z+1.768),'side steps')
  }
  if(era==='past'){
    assert(Math.abs(13.865-11*.199-11.64)<.055)
    for(const s of [-.673,0,.673]){
      const p=ga(s,-5.653)
      assert(solid(p,11.533))
      clear(pos(p,11.776),'turning platform')
    }
    for(const path of [ridgeway,ascent]) for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i],f=line(a,b)
      for(let j=0;j<=24;j++)for(const s of [-.431,0,.431]){
        const p=f.at(f.length*(j/24-.5),s),z=mix(a[2],b[2],j/24)
        assert(ground(world(p))>z-.408&&ground(world(p))<z+.064,'route contour '+i)
        assert(solid(p,z-.113),'route surface')
        for(const h of [.271,1.13,1.783])clear(pos(p,z+h),'lane')
      }
    }
    // Operator's reach and the full turn of the winch, clear of the posts.
    assert(line(well.at(.753,-1.187),well.at(.185,-1.267)).length<.61)
    const fixed=footprintIndex(parts.filter((p,i)=>p.phase!=='present'&&i!==handleStart&&i!==handleStart+1))
    for(let a=0;a<360;a+=6)for(const y of [-1.167,-1.274,-1.416]){
      const p=well.at(.181+.274*cos(a),y)
      assert(!obstacles(fixed,pos(p,15.879+.274*sin(a))),'winch')
    }
  }
  for(let j=0;j<way.length-1;j++){
    const f=line(local(way[j]),local(way[j+1]))
    for(let i=0;i<=32;i++)for(const t of [-.821,0,.821]){
      const p=f.at(f.length*(i/32-.5),t)
      clear(pos(p,ground(world(p))+1.433),'town route')
    }
  }
  assert.equal(solid(passage.at(0,.246),15.431),era==='present','side grille')
  assert.equal(solid(nose.at(0,.819),15.431),era==='present','western grille')
  assert.equal(solid(ga(0,.063),17.407),era==='past','gate')
  assert.equal(solid(tower.at(.05,-.045),17.491),era==='past','board ceiling')
  assert.equal(solid(well.at(.181,.041),15.886),era==='past','axle')
  for(let i=0;i<55;i++)clear(pos(arc(7).at(.138,1.74-i*.035),15.44),'return aperture')
  if(era==='past')for(let i=0;i<=70;i++)
    clear(pos(tower.at(0,-i*.086),15.52),'axial light')
}
assert(spine.length>8&&spine.length<11&&Math.abs(2*r-10.5)<.12)
assert(line(nose.center,wellShaft).length>15&&line(nose.center,wellShaft).length<17)
assert(ground([0,0])>13.63&&ground([0,0])<14.2)
assert(Math.abs(ground(world([0,29]))-4.5)<.373)
assert(gapNorth-gapSouth>3&&gapNorth-gapSouth<4)
assert(line(tower.center,local([7,128])).length>130)
for(let t=-154;t<=154;t+=3) {
  const u=35.42+.00161*t*t+5.74*sin(3.852*t+11)+2.6*sin(1.671*t-28)
  const section=s=>ground([(t+s)*Math.SQRT1_2,(t-s)*Math.SQRT1_2])
  assert(section(u)<-1.231&&section(u-13)>-1.231&&section(u+13)>-1.231,'river banks')
}
terrain.heights.forEach((h,i)=>{
  const x=i%size-128,y=128-Math.floor(i/size)
  // The sheet has no visible edge in the entire grid.
  if(h<base-1.231){
    assert(Math.abs((x-y)*step*Math.SQRT1_2-43.1335*Math.SQRT2)<44)
    assert(Math.abs((x+y)*step*Math.SQRT1_2)<168)
  }
})
assert(parts.length<=1450)
const chapters=parseGuide(readFileSync(path('guide.md'),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
assert(chapters.every(c=>c.sources.length>=2))
checkTerrain(terrain)
checkScene(scene,chapters)
for(const [name,object] of [['scene.json',scene],['terrain.json',terrain]]) {
  const json=JSON.stringify(object)+'\n'
  if(process.argv.includes('--check'))
    assert.equal(readFileSync(path(name),'utf8').replaceAll('\r\n','\n')===json,true,name+' requires regeneration')
  else writeFileSync(path(name),json)
}
siteRecord(fileURLToPath(path('site.json')).replace(/[/\\]site\.json$/,''))
console.log('Llandovery ·',parts.length,'parts,',views.length,'pairs,',checks.length,'details,',routes.length,'routes and phase checks')
