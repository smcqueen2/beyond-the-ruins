// Castell Llansteffan, about 1300. Evidence and caveats in sites/llansteffan/README.md.
// Local east and north in metres relative to the Great Gate, heights relative to its floor.
import { pane } from './glazing.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide, siteRecord } from '../community/content.mjs'

const glazing=[]
const dir = new URL('../../sites/llansteffan/',import.meta.url)
const path = name => new URL(name,dir)
const parts = []
const base=41, origin=32, rad=Math.PI/180
const cos=a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const rnd=x=>Math.round(x*1000)/1000
const pos=([x,y],z)=>[x,y+origin,base+z].map(rnd)
const shift=([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const polar=(p,a,r)=>shift(p,r,0,a)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>t*t*(3-2*t)
const ramp=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
let seed=1300
const random=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296
const stone={colour:'#929080',pastColour:'#b3a389'}
const dressed={colour:'#acaa97',pastColour:'#d6c39d'}
const deeper={colour:'#827e71',pastColour:'#9d8d79'}
const lost={colour:'#baaa90',phase:'past'}
const cap={colour:'#d0bd9a',phase:'past'}
const remnant={colour:'#888877',phase:'present'}
const growth={colour:'#787963',phase:'present'}
const lime={material:'plaster',colour:'#ded4ba',phase:'past'}
const roof={material:'slate',colour:'#6c7174',phase:'past'}
const oak={material:'timber',colour:'#a06b43',phase:'past'}
const board={material:'timber',colour:'#b98a58',phase:'past'}
const beam={material:'timber',colour:'#795437',phase:'past'}
const iron={material:'metal',colour:'#4b4841',phase:'past'}
const rail={material:'metal',colour:'#574f45',phase:'present'}
const visitor={material:'timber',colour:'#857460',phase:'present'}
const earth={material:'earth',colour:'#9d865d'}
const track={material:'path',colour:'#a28c65'}
const tide={material:'water',colour:'#426e72'}

function make(type,center,z,w,d,h,rotate=0,style=stone) {
  assert(Math.min(w,d,h)>.001,'Invalid part at '+center+' '+[z,w,d,h])
  parts.push({type,at:pos(center,z),size:[w,d,h].map(rnd),rotate:rnd(rotate),...style})
}
function frame(center,a=0) {
  const at=(x,y)=>shift(center,x,y,a)
  const draw=(x,y,z,w,d,h,style=stone,type='box',turn=0)=>make(type,at(x,y),z,w,d,h,a+turn,style)
  return {draw,at,a,center}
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
function bottle(p,z,scale=1) {
  const pottery={material:'earth',colour:'#a15b37',phase:'past'}
  drum(p,z,.121*scale,.208*scale,pottery)
  drum(p,z+.204*scale,.081*scale,.109*scale,pottery,.028*scale)
  drum(p,z+.307*scale,.095*scale,.028*scale,pottery,.036*scale)
}
function cask(p,z,r=.36) {
  drum(p,z,r,.92,oak,undefined,14)
  for(const s of [.13,.752])drum(p,z+s,r+.016,.05,iron,.025,14)
}
function fragment(center,z,w,d,h,turn=0,style=remnant) {
  make('box',center,z,w,d,h,turn,{...style,pitch:rnd(9*random()-4)})
}

// The estuary is an impression. Broad tidal channel east, bay south,
// wooded slope beneath the scarp, gentler spurs inland. No terrain import.
const ridge=[[-48,-42],[-39,-19],[-25,1],[-5,9],[17,1],[45,-15],
  [53,-45],[46,-55],[12,-64],[-31,-77],[-43,-64]]
function signed(p,poly) {
  const [x,y]=p
  let inside=false,best=1e6
  for(let i=0;i<poly.length;i++) {
    const [a,b]=poly[i], [c,d]=poly[(i+1)%poly.length]
    const u=c-a,v=d-b
    const t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v))
    best=Math.min(best,Math.hypot(x-a-u*t,y-b-v*t))
    if((b>y)!==(d>y)&&x<a+u*(y-b)/v)inside=!inside
  }
  return inside?-best:best
}
function relief(x,y) {
  const rough=sin(4*x+5*y)*.32+.28*cos(12*x-4*y)+.24*sin(16*x+19*y)
  const d=signed([x,y],ridge)
  const west=ramp(-5,-13,x)*ramp(-7.18,-9.123,x)
  const upper=ramp(-14,-49,y)*ramp(14,-27,x)
  const court=3.18*west+3.66*upper-.46*ramp(12,27,x)-.057
  // Slight depression east of the inner gate. Guilbert recorded abutments
  // here. There is no basis for assuming an exposed bridge in either view.
  const dip=ramp(7,2,Math.abs(x+19))*ramp(4,0,Math.abs(y+34))
  const threshold=ramp(8.6,3.8,Math.hypot(x+29.36,y+31.79))
  const shelf=ramp(13.5,5.2,Math.hypot(x+10.94,y+45.94))
  const graded=mix(court+rough*.24*ramp(7,18,-y)-.92*dip,5.061,threshold)
  const crest=base+mix(graded,6.145,shelf)
  const exposed=Math.max(ramp(-47,-69,y),ramp(3,37,x))*(1-ramp(0,33,y))
  const scarp=ramp(3,56+9*sin(.9*y+1.1*x),d+rough*3.8)
  const inlet=9*cos(2*x-45)-5*sin(x*6)
  const inland=(1-ramp(17,120,d))*(.76+.14*cos(x+y))
  const hollow=ramp(11,92,y)*(1-ramp(88,150,y))
  const roll=17+6*cos(x+1.7*y)+8*sin(2.3*x-1.6*y)+4*rough
  const meadows=mix(crest,roll+inland*10,ramp(0,96,d))-9*hollow
  const openSea=Math.min(ramp(89,41,x+rough*3+4*cos(4*y)),ramp(-148,-86,y+inlet))
  let local=mix(meadows,mix(crest,-3,scarp),exposed)
  // Mixed earthworks. Keep separate from the southern inter-ward dip.
  const neck=ramp(2,12,d)*(1-ramp(47,78,x))*(1-ramp(-54,-90,y))
  const spacing=d+sin(6*x+3*y)*.67
  for(const [where,amount] of [[10,2.65],[21,1.94],[32,1.19],[101,.85]]) {
    const fade=where>50?ramp(-89,-113,x):1
    local+=neck*amount*fade*(ramp(4.8,0,Math.abs(spacing-where))-
      .94*ramp(5.31,0,Math.abs(spacing-where-5)))
  }
  const hill=mix(-2.4,local,openSea)
  const opposite=ramp(174,227,x+11*sin(1.23*y-.16*x))*ramp(-168,-45,y)
  return Math.max(hill,-2+opposite*(32+15*sin(1.24*y)+8*cos(3*x+2*y)+rough))
}
const step=1.96,size=257
const terrain={size,step,crs:'EPSG:27700',east:235130,north:210140,datum:0,
  source:'Original illustrative relief at the nominal centre of Coflein NPRN 95725. Relative levels only. Shore and tidal channels are conjectural.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',heights:[]}
for(let v=128;v>=-128;v--)for(let u=-128;u<=128;u++)
  terrain.heights.push(rnd(relief(u*step,v*step-origin)*ramp(128,110,Math.max(Math.abs(u),Math.abs(v)))))
function ground([x,y]) {
  const X=x/step,Y=(y+origin)/step
  const u=Math.floor(X),v=Math.floor(Y)
  const h=(a,b)=>terrain.heights[257*(128-b)+128+a]-base
  return mix(mix(h(u,v),h(u+1,v),X-u),mix(h(u,v+1),h(u+1,v+1),X-u),Y-v)
}
// Only the seaward half of the landscape opens out beyond the grid.
// The landward edge runs under the ridge between the Tywi and the bay.
make('floor',polar([0,0],-45,960),-base-.27,2120,2920,.65,-45,tide)
// Broken spits of wet sand. Thin irregular overlapping fans run with the tide.
for(const [x,y,w,d,a] of [[102,52,157,28,77],[102,-46,114,17,106],
  [115,-81,63,13,127],[99,-143,116,22,36],[-45,-130,127,25,-18],
  [154,53,119,18,61],[164,-60,91,15,79],[23,-175,88,9,29]]) {
  for(const [i,k] of [1,.87,.58].entries())
    make('column',shift([x,y],i*w*.034,-i*d*.061,a),-base-.12,w*k,d*k,.56+i*.103+random()*.047,a,
      {material:'earth',colour:['#93816c','#ad996f','#c2ac7c'][i],sides:19})
}
const woods=[[-185,-45,38,8],[-121,-20,20,5],[-172,34,39,8],[-85,131,39,10],
  [-139,105,39,9],[-52,69,25,6],[-82,8,13,5],[-55,-7,12,4],[-115,-83,42,7],
  [-74,-75,21,5],[-38,-88,13,6],[-16,-84,11,5],[4,-79,12,5],[24,-77,12,5],
  [45,-68,14,7],[66,-57,13,6],[61,-33,11,7],[59,-10,12,8],[33,4,9,5],
  [30,28,17,8],[46,67,17,9],[1,61,15,8],[9,105,37,7],[194,4,22,8],
  [207,54,17,7],[207,-78,25,6],[201,99,22,8],[-200,-80,25,9]]
const groves=woods.map(([x,y,w,h])=>[x,y+origin,w,h])

// A D-shaped front, built in facets to let light through the wall. Positive
// local y looks out of the tower. A narrow slot and an upper light can share
// one facet. Neighbouring sides overlap inside the reveals.
function curved(p,a,r,depth,foot,top,holes,count=7) {
  const step=180/count
  const w=2*r*sin(step/2)+.018
  for(let j=0;j<count;j++) {
    const i=j-(count-1)/2
    const turn=a+step*i, direction=turn+90
    const face=polar(p,direction,r*cos(step/2)-depth/2)
    const draw=frame(face,turn).draw
    const head=typeof top==='function'?top(i):top
    let z=foot
    for(const [sill,height,width,hood] of holes(i)) {
      assert(width<w && sill>z,'Opening conflict at '+p)
      draw(0,0,z,w,depth,sill-z)
      for(const side of [-1,1])draw(side*(w+width)/4,0,sill,(w-width)/2,depth,height)
      if(hood) {
        gap(draw,0,0,sill+height,width,depth,hood)
        draw(0,depth*.5,sill-.094,width+.28,.346,.127,dressed)
      }
      z=sill+height+(hood||0)
    }
    draw(0,0,z,w,depth,head-z)
  }
}

// Worn foundation, kerb, and cut-out paired rows of five murder holes.
// The vault below them has short returns to keep the sightlines open.
const gate=frame([0,0],-9)
const g=gate.draw, gAt=gate.at
const first=4.66, upper=8.31, eaves=12.47
const opening=3.16
g(0,0,-.21,3.37,11.58,.26,{material:'stone',colour:'#968e7a',pastColour:'#a99773'},'floor')
const slotEnds=[-1.72,2.53], rows=[-1.045,1.86]
const holes=[]
for(const [n,mid] of rows.entries()) {
  // Follow the rise of the vault across the passage. The spacing and
  // size of individual throats are estimates. Compare the first-floor photo.
  const throat=.174
  const bed=x=>4.215-.231*x*x
  let left=-opening/2
  for(let i=0;i<5;i++) {
    const x=(i-2)*.529
    const dy=(i%2?1:-1)*.064*(n?1:-1)
    holes.push([x,mid+dy])
    const rib=(left+x-throat)/2
    g(rib,mid,bed(rib),x-throat-left,.52,first-bed(rib))
    for(const side of [-1,1]) {
      const span=.26-.152-side*dy
      g(x,mid+side*(.26-span/2),bed(x),2*throat,span,first-bed(x),dressed)
    }
    left=x+throat
  }
  const last=(left+opening/2)/2
  g(last,mid,bed(last),opening/2-left,.52,first-bed(last))
}
for(const [start,end] of [[-3.78,-1.83],[-1.61,-1.305],[-.785,1.6],[2.12,2.42],[2.64,3.48]]) {
  gap(g,0,(start+end)/2,2.67,3.91,end-start,1.99)
}
for(const y of slotEnds) {
  // Raise the grilles so the upper room shares space with the mechanism.
  for(const s of [-1,1]) {
    g(s*1.594,y,2.68,.118,.17,first-2.68,deeper)
    g(s*1.607,y,first,.114,.27,2.72,oak)
  }
  for(let i=-4;i<=4;i++)g(.351*i,y,3.14,.104,.119,3.96,beam)
  for(let i=0;i<6;i++)g(0,y,3.49+.691*i,3.06,.124,.099,oak)
  g(0,y,7.18,3.39,.23,.23,beam)
  for(const s of [-1,1]) {
    g(s*1.59,y,first-.05,.115,.32,.13,rail)
    g(.79*s,y,6.97,.039,.043,.445,iron)
    g(s*1.573,y,3,.1,.17,1.62,dressed)
  }
}
// Embedded side piers along the clear passage, split for the guardrooms.
for(const s of [-1,1]) {
  for(const [start,end] of [[-4.16,-1.32],[-.18,2.44]]) {
    g(2.331*s,(start+end)/2,-.77,1.5,end-start,first+.77)
  }
  g(2.331*s,-.75,2.46,1.5,1.15,first-2.46)
  g(2.331*s,-.75,1.76,1.15,1.5,.7,dressed,'arch',90)
  g(s*5.18,-1.03,-.19,4.22,5.61,.25,deeper,'floor')
  gap(g,s*5.18,-1.08,2.37,5.23,5.74,first-2.37)
  drum(gAt(s*5.18,1.44),first-.48,2.63,.48,deeper)
  g(s*5.18,-1.08,first-.19,4.47,5.73,.19)
  drum(gAt(s*5.18,1.45),-.26,2.49,.32,deeper)
}
// Hearth in the eastern guardroom and a few pieces of household equipment.
for(const s of [-1,1])g(7.28,-1.52+s*.695,.055,.55,.21,1.52,dressed)
g(7.23,-1.52,1.575,.69,1.71,.23,dressed)
g(7.139,-1.52,.067,.68,1.25,.072,iron)
cask(gAt(4.56,-2.98),.07)
cask(gAt(-4.6,-2.89),.07)
g(-6.125,-1.42,.59,.56,2.67,.12,board)
for(const y of [-.3,-2.58])g(-6.125,y,.06,.49,.15,.54,oak)

// Each main gate tower has a curved front and straight outer return.
// Keep the pair joined across both upper rooms.
for(const s of [-1,1]) {
  const center=gAt(s*5.18,1.74)
  curved(center,gate.a,3.56,1.39,-1.02,i=>11.74+.35*cos(i*89+s*23),
    i=>i===0?[[1.08,1.44,.196],[9.03,1.74,.74,.91]]:
      i===s?[[5.33,1.63,.263]]:i===-s?[[1.07,1.4,.19]]:[],7)
  for(let i=-3;i<=3;i++) {
    const a=gate.a+i*180/7, p=polar(center,a+90,3.03)
    const f=frame(p,a).draw, z=11.74+.35*cos(i*89+s*23)
    f(0,-.26,z,1.595,1.42,eaves+.57-z,lost)
    f(0,.095,eaves+.57,.986,.749,.91,lost)
    if(i%2===0)f(0,.125,z-.048,.771,.63,.29+random()*.479,remnant)
  }
  // Front slits are cut in stone, with lighter sills and cross arms.
  const fd=frame(polar(center,gate.a+90,3.49),gate.a).draw
  fd(0,-.018,1.05,.42,.24,.136,dressed)
  for(const side of [-1,1])fd(side*.273,-.019,1.89,.34,.105,.119,{colour:'#4a4a40'})
  const x=s*7.91
  g(x,-1.14,-1.39,1.663,5.84,first+1.39)
  // W doorway reaches the high bank, E has a narrower passage to the wall.
  for(const [a,b] of [[-4.057,-2.84],[-1.65,1.78]])g(x,(a+b)/2,first,1.663,b-a,12.04-first)
  g(x,-2.245,6.995,1.663,1.215,5.045)
  g(x,-2.245,6.22,1.19,1.663,.795,dressed,'arch',90)
  g(x,-1.14,12.04,1.663,5.84,1,lost)
  for(let i=0;i<3;i++)g(s*8.27,-3.16+1.91*i,13.04,.83,1.08,.91,lost)
  g(s*5.23,-4.355,-1.61,7.32,1.36,first+1.61)
  for(const [z,top,w] of [[first,upper,1.32],[upper,eaves,1.55]]) {
    const lo=z+.62,head=z+(z===first?2.22:2.91)
    // Deep arched lights face the court on either side of the fire.
    g(s*3.91,-4.36,z,7.82,1.36,lo-z)
    const rise=z===first?.71:.905
    g(s*3.91,-4.36,head+rise,7.82,1.36,top-head-rise)
    for(const [a,b] of [[0,3.84-w/2],[3.84+w/2,7.82]])
      g(s*(a+b)/2,-4.36,lo,b-a,1.36,head+rise-lo)
    gap(g,s*3.84,-4.36,head,w,1.36,rise)
    g(s*3.84,-4.41,lo-.1,w+.29,1.813,.14,dressed)
    g(s*3.84,-4.85,lo,.102,.184,head-lo+.22,cap)
    g(s*3.84,-4.84,head-.34,w,.21,.095,cap)
    // Upper panes above the crossbars of the rooms with fireplaces.
    glazing.push(pane(pos(gAt(s*3.84,-4.84),head-.30),gate.a+180,w,.30,rise))
    if(s===1&&z===upper)g(s*3.84,-4.78,lo,.14,.12,head-lo,remnant)
  }
  // The small rear drums outlast the roofs. Uneven, broken lips in the ruin.
  const turret=gAt(s*7.21,-4.94)
  drum(turret,-1.81,1.69,14.8,stone,.664)
  drum(turret,12.98,1.69,s>0?1.37:.67,stone,.664)
  const breakZ=s>0?14.35:13.65
  drum(turret,breakZ,1.69,14.84-breakZ,lost,.664)
  drum(turret,14.8,1.77,.23,cap)
  for(let i=0;i<7;i++) {
    const a=360*i/7
    make('box',polar(turret,a,1.33),15.03,.74,.78,.78,a,lost)
    if(i%2)fragment(polar(turret,a,1.33),breakZ-.067,.65,.76,.49+random()*.64,a)
  }
  const turretFace=frame(polar(turret,gate.a-90,1.659),gate.a).draw
  for(const z of [5.46,9.72])turretFace(0,0,z,.27,.114,.92,{colour:'#3c3933'})
}
// Entrance surrounds. The eastern side passage replaces the front route.
for(const [y,d] of [[3.63,1.58],[-4.36,1.36]]) {
  gap(g,0,y,2.83,3.83,d,1.83)
  for(const side of [-1,1]) {
    g(side*1.721,y,-.176,.31,d,3.01,dressed)
    g(side*1.712,y,2.65,.42,d+.18,.184,dressed)
  }
}
for(const side of [-1,1]) {
  g(side*1.716,4.414,-.18,.22,.29,2.87)
  g(side*2.18,3.74,-.63,.951,1.37,first+.63)
}
gap(g,0,4.44,2.83,3.879,.33,1.86,dressed)
g(0,3.52,first,5.38,1.71,1.048)
g(0,3.52,first+1.048,1.566,1.71,1.54)
for(const s of [-1,1]) {
  g(s*1.866,3.52,first+1.048,1.648,1.71,1.54)
  for(const side of [-1,1])g(.912*s+.16*side,4.38,first+.991,.084,.254,1.66,dressed)
  drum(gAt(s*5.18,1.53),upper-.14,2.61,.14,board)
  drum(gAt(s*5.18,1.53),eaves-.28,2.61,.27,roof)
}
g(0,3.52,first+2.588,5.38,1.71,eaves-first-2.588)
g(0,4.366,first,5.64,.38,.294,dressed)
g(0,3.319,eaves,5.96,2.34,.628,lost)
for(let j=-1;j<=1;j++)g(j*1.91,4.067,eaves+.628,1.06,.84,.96,lost)
// Brackets under the projecting front. Profile conjectural.
for(let j=-2;j<=2;j++) {
  g(j*.865,4.47,10.13,.39,.65,.6,cap)
  g(j*.865,4.74,10.64,.39,1.03,.66,cap)
  if(j!==2)g(j*.865+.435,4.94,11.05,.54,.54,.26,cap)
}
g(0,4.926,11.3,4.28,.52,1.38,lost)
for(const x of [-1,0,1])g(x*1.59,4.951,12.65,.84,.51,.94,lost)
// Present-day closure across front, wicket at rear. The older arch remains legible.
g(0,3.57,-.38,3.19,.91,4.64,remnant)
for(const side of [-1,1])g(1.034*side,-4.32,-.37,1.086,1.32,2.561,remnant)
gap(g,0,-4.32,1.69,1.01,1.32,.485,remnant)
g(0,-4.32,2.17,3.19,1.32,2.05,remnant)
g(-.893,-4.993,.74,.099,.081,.47,{colour:'#47453c',phase:'present'})
// A high ceiling, beams and furniture in one chamber. The other remains a
// suggestion above the lost floor.
g(0,-.52,upper-.14,15.11,7.32,.14,board,'floor')
g(0,-.58,eaves-.28,15.16,7.32,.27,roof,'floor')
g(0,-4.48,eaves,14.27,.81,.55,lost)
for(let j=-3;j<=3;j++) {
  const x=j*1.98
  g(x,-4.61,eaves+.55,1.19,.78,.94,lost)
  g(x,-.59,upper-.41,.25,7.14,.29,beam)
  g(x,-.59,eaves-.54,.23,7.19,.269,beam)
  const support=Math.abs(j)===3?3.622:Math.abs(j)===2?3.298:2.541
  for(const y of [-3.48,support])g(x,y,upper-.71,.25,.59,.33,dressed)
}
for(const z of [first,upper]) {
  const ledge=z+1.74
  g(0,-3.602,z,2.186,.31,1.81,{colour:'#615345'})
  g(0,-3.269,z,2.413,1.08,.128,dressed)
  for(const side of [-1,1])g(side*1.146,-3.445,z,.269,.65,1.75,dressed)
  g(0,-3.359,ledge,2.95,.89,.24,dressed)
  make('cone',gAt(0,-3.379),ledge+.24,3.39,1.58,1.62,gate.a,{...lime,sides:6})
  for(const j of [-1,0,1])g(j*.183,-3.22,z+.15,.13,.75,.09,oak,'box',j*18+88)
}
g(0,-4.42,12.45,1.38,1.16,2.46,lost)
g(0,-4.42,14.91,1.61,1.36,.23,cap)
for(const x of [-1.33,1.33]) {
  g(x,-3.45,upper+1.25,.36,.69,.49,remnant)
  drum(gAt(x,-3.041),upper+1.41,.194,.33,remnant)
}
g(4.76,-.818,first+.871,1.144,3.4,.11,board)
for(const y of [-2.12,.47]) {
  g(4.76,y,first+.57,.97,.197,.216,oak)
  for(const s of [-1,1])g(4.76+s*.357,y,first,.135,.19,.876,beam,'box',90)
}
for(const v of [-1.94,-.39,.36]) {
  const p=gAt(4.794,v)
  drum(p,first+.984,.213,.032,board)
  drum(p,first+1.016,.213,.046,board,.03)
}
bottle(gAt(4.62,-1.163),first+.984)
g(5.71,-.792,first+.449,.36,3.39,.12,oak)
for(const y of [-2.113,.42])g(5.71,y,first,.31,.17,.45,beam)

// In the court the higher west bank shortens the modern flight to the
// first-floor door. In the earlier view timber and rail details are conjecture.
for(const [material,edge] of [[visitor,rail],[oak,beam]]) {
  g(-9.28,-2.237,4.47,1.58,1.47,.19,material)
  for(let i=0;i<7;i++)g(-10.21-i*.362,-2.237,4.3-.192*i,.38,1.45,.173,material)
  for(const s of [-1,1]) {
    const y=-2.237+s*.668
    slope(gAt(-12.75,y),gAt(-9.88,y),2.84,4.35,.16,.16,material)
    slope(gAt(-12.56,y),gAt(-9.98,y),4.15,5.441,.096,.086,material)
    g(-9.29,y,5.44,1.54,.086,.086,material)
    for(const x of [-10,-8.62])g(x,y,-.91,.121,.119,6.41,material)
    g(-12.57,y,2.76,.116,.132,1.48,edge)
  }
}
// East passage. Wall around 1300, single grooved arch and reduced upper
// storey in the later view. The new gates are represented by plain rails.
const sideGate=frame([11.22,-3.67],-26)
const side=sideGate.draw
side(0,.38,-1.24,7.52,1.92,7.44,lost)
side(0,1,6.2,7.53,.733,.72,lost)
for(let j=-1;j<=1;j++)side(j*2.33,1,6.92,1.31,.733,.938,lost)
for(const s of [-1,1]) {
  side(s*1.863,-.464,-1.17,1.426,4.46,4.114,remnant)
  side(s*1.922,1.824,-1.18,1.308,.22,4.14,remnant)
  side(s*1.863,2.44,-1.2,1.426,1.01,4.15,remnant)
  side(s*1.245,2.86,-.25,.22,.34,3.19,remnant)
  side(s*2.179,-.92,4.46,.794,3.73,s<0?1.38:2.93,remnant)
  side(s*2.179,-2.318,4.46,.795,1.04,s<0?1.96:3.47,remnant)
  for(let i=-1;i<=1;i++)side(s*1.047,1.77+i*.47,.04,.05,.051,1.98,rail)
  for(const z of [.22,1.18,1.91])side(s*1.047,1.77,z,.07,1.09,.058,rail)
}
gap(side,0,.121,2.94,2.75,5.64,1.148,remnant)
gap(side,0,2.941,2.94,2.79,.366,1.15,remnant)
for(const s of [-1,1])side(s*1.882,.12,2.94,1.431,5.64,1.16,remnant)
side(0,.16,4.088,5.333,6.038,.383,remnant)
for(let j=-2;j<=2;j++)side(j*.977,3.038,3.73,.38,.62,.41,remnant)
for(const s of [-1,1])side(s*1.545,1.24,4.47,1.32,1.17,2.4,remnant)
gap(side,0,1.24,5.82,1.77,1.17,1.05,remnant)
for(const z of [4.914,5.283])side(0,-2.721,z,4.97,.046,.05,rail)
for(const x of [-1.67,-.29,1.08])side(x,-2.721,4.47,.064,.061,.829,rail)
side(0,-.12,-.16,2.42,6.744,.187,{...track,phase:'present'},'floor')

// The gate paths suggest how traffic might wear away the turf. Give each outer
// end a slight fall into the ground so it does not finish in a straight kerb.
// The bearing, dirt and widths are illustrative in both eras.
function wornTrail(frame,phase,start,end,width,from,to,angle) {
  const p=frame.at(0,start)
  const direction=frame.a+Math.sign(end)*90+angle
  const length=Math.abs(end-start), depth=.245
  const pitch=Math.atan2(to-from,length)/rad
  // Rotate about the bottom centre of the box. Keep the upper face
  // registered with the start and end of the track.
  const centre=shift(p,length/2+depth*sin(pitch),0,direction)
  make('box',centre,(from+to)/2-depth*cos(pitch),Math.hypot(length,to-from),
    width,depth,direction,{...track,phase,pitch:rnd(pitch)})
  // Use the same triangle diagonal as the viewer. The exposed top edge
  // meets the gate and the outer edge stays below the grass.
  for(let i=-4;i<=4;i++)for(const u of [0,length]) {
    const [x,y]=shift(p,u,i*width/8,direction)
    const col=128+x/step,row=128-(y+origin)/step
    const k=Math.floor(col)+size*Math.floor(row)
    const a=col%1,b=row%1,h=terrain.heights
    const level=a+b<1?h[k]*(1-a-b)+h[k+1]*a+h[k+size]*b:
      h[k+size+1]*(a+b-1)+h[k+1]*(1-b)+h[k+size]*(1-a)
    assert(u===0?level<base+from-.02:level>base+to+.005,'Path end at '+[x,y])
  }
}
wornTrail(gate,'past',4.81,13.35,3.31,.027,-.083,1.8)
wornTrail(gate,'past',-5.525,-19.85,3.54,.034,-.058,-6)
wornTrail(sideGate,'present',2.87,9.45,2.44,.031,-.23,-4.3)
wornTrail(sideGate,'present',-3.31,-13.4,2.61,.03,-.183,4.8)

// A continuous wall follows each change of bearing. Vary the surviving
// crest deliberately. Where ground rises the wall walk steps up too.
function wall(p,q,z1,z2,w=1.76,keep=0,overlap=.43,direction=1) {
  const {draw,length,at,a}=line(p,q)
  const count=Math.max(1,Math.round(length/5.19))
  const span=length/count
  const outside=direction*(w*.5-.36)
  const zBottom=Math.min(z1,z2,ground(p),ground(q),ground(at(0,0)))-3.7
  for(let i=0;i<count;i++) {
    const x=span*(i+.5)-length/2
    const z=mix(z1,z2,(i+.5)/count)
    const surviving=Math.min(z-.25,keep+.74+.38*sin(69*i+48*length))
    const start=Math.min(z-.19,Math.max(zBottom+.31,surviving,ground(at(x,0))+.714))
    const width=span+.02+overlap/count
    const center=x+overlap*((i+.5)/count-.5)
    draw(center,0,zBottom,width,w,start-zBottom)
    draw(center,0,start,width,w,z-start,lost)
    draw(center,outside,z,width,.74,.77,lost)
    const teeth=Math.max(1,Math.round(span/2.28))
    for(let j=0;j<teeth;j++)draw(x+span*((j+.5)/teeth-.5),outside,z+.77,span*.612/teeth,.74,.919,lost)
    fragment(at(x-span*.22,outside),start-.103,span*.45,.72,.33+.27*random(),a)
  }
  return {at,length,draw}
}
const westTower=[-28.26,-6.85], northTower=[36.86,-15.78], bastion=[46.85,-49.74]
const inner=[-29.36,-31.79], roundTower=[-10.94,-45.94]
const northwest=[-13.15,1.51], westJoin=[-40.52,-25.77], southJoin=[-8.31,-62.41]
wall(gAt(-8.71,.36),northwest,8.28,8.87,1.83,7.37,.48,-1)
wall(northwest,[-25.91,-5.16],8.87,9.02,1.83,6.77,.52,-1)
wall([-30.07,-9.77],westJoin,9.17,10.92,1.84,6.92,.52,-1)
wall(sideGate.at(2.41,.32),[32.84,-14.68],5.79,5.51,1.8,3.64)
wall([38.52,-19.55],[46.37,-46.43],5.46,5.57,1.83,3.49)
wall([44.67,-51.51],southJoin,5.57,7.951,1.787,2.31)
// The North Tower is a third D, much larger than the gate's individual
// lobes. Two separate entrances in the rear wall served different levels.
const north=frame(northTower,-46)
const n=north.draw, nAt=north.at
const nf=-.39,n1=3.34,n2=7.13,n3=11.13
curved(nAt(0,.84),north.a,4.28,1.49,-2,i=>9.84+.561*cos(i*87),
  i=>i===0?[[nf+.83,1.31,.212],[n1+.79,1.65,.71,.69],[n2+.78,1.3,.74,.616]]:
    Math.abs(i)===2?[[n1+.81,1.51,.61,.55]]:[],7)
for(let j=-3;j<=3;j++) {
  const a=north.a+j*180/7
  const z=9.84+.561*cos(j*87)
  const {draw}=frame(polar(nAt(0,.84),a+90,3.49),a)
  draw(0,0,z,1.932,1.47,n3+.64-z,lost)
  draw(0,.276,n3+.64,1.24,.744,.95,lost)
  if(j%2)draw(0,.078,z,1.29,1,.33+.36*random(),growth)
}
n(0,-4.439,-1.91,8.54,1.33,nf+1.91)
for(const [x,z,top] of [[-.915,nf,n1],[1.354,n1,n2]]) {
  for(const [a,b] of [[-4.27,x-.639],[x+.639,4.27]])n((a+b)/2,-4.44,z,b-a,1.333,top-z)
  gap(n,x,-4.44,z+1.79,1.28,1.333,.76)
  n(x,-4.44,z+2.55,1.28,1.333,top-z-2.55)
  n(x,-4.44,z-.117,1.49,1.52,.147,dressed)
}
n(.02,-4.43,n2,8.52,1.33,.648)
for(const [a,b] of [[-4.24,-1.81],[-1.189,1.005],[1.348,4.28]])n((a+b)/2,-4.43,n2+.648,b-a,1.33,1.822)
for(const [x,width] of [[-1.5,.623],[1.175,.35]]) {
  gap(n,x,-4.43,n2+1.873,width,1.33,.597,dressed)
  n(x,-5.098,n2+.513,width+.34,.341,.14,dressed)
}
n(.61,-4.57,9.56,1.798,1.066,.46,remnant)
fragment(nAt(.414,-4.65),9.98,1.19,.71,.524,north.a)
n(0,-4.43,9.6,8.52,1.33,n3-9.6+.69,lost)
for(const s of [-1,1]) {
  n(s*3.577,-1.5,-1.66,1.417,4.76,11.3)
  n(s*3.577,-1.5,9.64,1.417,4.76,n3-9.64+.66,lost)
  for(let j=0;j<2;j++)n(s*3.86,.13-j*2.39,n3+.66,.81,1.42,.93,lost)
  for(const z of [n1,n2])n(s*2.54,-2.08,z-.477,.72,.52,.431,dressed)
  for(const j of [.94,2.945])n(s*j,-4.58,n3+.69,1.29,.79,1.03,lost)
  fragment(nAt(s*2.98,-4.36),9.5,2.55,1.33,s===1?1.52:.49,north.a)
  fragment(nAt(s*3.55,-2.21),9.55,1.34,3.72,s===1?.83:1.69,north.a)
}
for(const [z,mat] of [[nf,deeper],[n1,oak],[n2,oak],[n3,roof]]) {
  n(0,-1.18,z-.19,6,5.21,.19,mat,'floor')
  drum(nAt(0,.75),z-.186,2.98,.186,mat)
  if(z!==nf)for(const y of [-3.25,-1.12,.93])n(0,y,z-.459,6.44,.28,.28,beam)
}
for(const z of [n1,n2]) {
  n(-2.806,-1.42,z,.64,1.82,.19,dressed)
  for(const s of [-1,1])n(-2.766,-1.42+s*.76,z,.55,.22,1.63,dressed)
  n(-2.611,-1.42,z+1.62,.874,2.07,.268,dressed)
  n(-2.831,-1.42,z+.19,.112,1.282,1.42,{colour:'#574e44'})
}
// A westward sanitary projection, a polygonal staircase to the east.
n(-4.625,.03,-1.761,2.61,2.57,12.951)
n(-4.501,-1.06,11.19,2.89,.42,.83,lost)
n(-4.65,1.26,4.31,.204,.108,1.2,deeper)
drum(nAt(4.03,.36),-1.84,1.938,13.51,stone,.837,8,north.a)
drum(nAt(4.03,.36),11.67,1.938,1.03,lost,undefined,8,north.a)
for(let j=0;j<8;j++) {
  const a=north.a+22.5+j*45
  make('box',polar(nAt(4.03,.36),a,1.446),12.7,.74,.718,.75,a,lost)
  if(j%3!==0)fragment(polar(nAt(4.03,.36),a,1.446),11.51,.74,1.01,.49+.87*random(),a)
}
n(1.38,-5.834,n1-.227,1.69,1.76,.227,board)
for(const side of [-1,1]) {
  n(1.38+side*.716,-6.55,-1.22,.17,.17,5.392,beam)
  n(1.38+side*.716,-5.79,n1+.811,.13,1.74,.11,oak)
  slope(nAt(1.38+side*.677,-6.51),nAt(1.38+side*.677,-11.93),n1-.32,-.62,.159,.26,beam)
  slope(nAt(1.38+side*.677,-6.51),nAt(1.38+side*.677,-11.93),4.157,.591,.113,.109,oak)
  n(1.38+side*.677,-11.813,-.66,.116,.13,1.372,oak)
  n(1.38+side*.677,-9.324,-.84,.152,.171,3.241,beam)
}
for(let j=0;j<18;j++)n(1.38,-6.858-j*.31,n1-.364-.211*j,1.485,.325,.167,board)

// The West Tower has lost the wall towards the ward. One surviving
// pointed reveal above its vault frames a narrow loop and a short cross.
const west=frame(westTower,54)
const w=west.draw, wAt=west.at
const wf=3.23,w1=6.64,w2=10.36
curved(wAt(0,.17),west.a,3.825,1.32,1.02,i=>9.82-.43*Math.abs(i)+.53*sin(i*98),
  i=>i===0?[[4.17,1.46,.21],[7.04,1.48,.227,.44]]:i===1?[[7.08,1.53,.558,.51]]:[],7)
for(let i=-3;i<=3;i++) {
  const a=west.a+i*180/7
  const {draw}=frame(polar(wAt(0,.17),a+90,3.06),a)
  const z=9.82-.43*Math.abs(i)+.53*sin(i*98)
  draw(0,0,z,1.711,1.376,w2+.65-z,lost)
  draw(0,.241,w2+.65,1.17,.81,.96,lost)
  if(Math.abs(i)<=1)draw(0,0,z-.086,.968,.892,.64+random()*.63,growth)
}
w(0,-1.25,3.06,5.4,4.91,.17,deeper)
gap(w,0,-1.408,5.309,5.72,3.67,1.331)
drum(wAt(0,.17),w1-.46,2.76,.46)
for(const s of [-1,1]) {
  w(3.145*s,-1.52,1.07,1.368,3.5,6.46)
  w(3.145*s,-1.52,7.53,1.368,3.5,w2+.66-7.53,lost)
  w(3.145*s,-1.39,7.53,1.368,2.63,.63+s*.287,remnant)
  w(s*2.069,-3.21,1.16,2.71,1.16,9.78,lost)
  w(s*2.869,-3.21,1.16,1.11,1.16,s>0?5.2:3.41,remnant)
  w(s*.287,3.951,7.84,.349,.132,.127,{colour:'#3e3a33'})
  w(s*.581,1.958,w1,.332,.77,1.55,dressed)
  w(s*2.57,-3.43,10.94,.92,.791,.97,lost)
}
gap(w,0,1.958,8.19,1.422,.784,.54)
gap(w,0,-3.21,5.21,1.43,1.16,.82,cap)
w(0,-3.21,6.03,1.43,1.16,1.24,lost)
for(const s of [-1,1]) {
  w(s*.573,-3.21,7.27,.307,1.16,1.471,lost)
  w(s*.83,-3.791,wf,.198,.319,1.981,cap)
  w(s*.815,-3.791,5.074,.362,.417,.151,cap)
  w(s*.792,-2.161,wf,.116,1.138,1.86,oak,'door',90)
}
gap(w,0,-3.21,8.731,.862,1.16,.519,cap)
w(0,-3.21,9.25,1.43,1.16,1.69,lost)
w(0,-3.798,7.151,1.183,.363,.147,cap)
for(const s of [-1,1])w(.778*s,-2.816,wf,.17,.084,1.88,oak)
w(.409,-3.51,10.931,1.174,.793,.921,lost)
w(0,-1.23,w2-.19,5.22,3.78,.19,roof)
drum(wAt(0,.09),w2-.214,2.82,.209,roof)
for(const y of [-1.98,-.71])w(-2.44,y,w1,.46,.193,1.56,dressed)
w(-2.34,-1.34,w1+1.56,.693,1.78,.22,dressed)

// The East Bastion thickens the corner. No freestanding tower or upper
// room here. The angled returns turn the wall back towards the headland.
const east=frame(bastion,-145)
const e=east.draw
e(0,0,-3.98,6.871,4.64,7.985)
e(0,0,4.005,6.871,4.64,2.27,lost)
e(0,1.952,6.275,6.871,.763,.77,lost)
e(-.919,.13,4.005,5.029,3.71,.495,remnant)
for(const s of [-1,1]) {
  e(3.32*s,-1.273,-4,3.137,3.772,s<0?8.016:7.991,stone,'box',s*-27)
  e(3.32*s,-1.273,s<0?4.016:3.991,3.137,3.772,2.304,lost,'box',s*-27)
  e(s*3.62,-.07,6.268,1.98,.77,1.792,lost,'box',s*-27)
  fragment(east.at(s*2.15,.79),3.83,1.95,1.11,1.02,east.a)
}
for(let i=-1;i<=1;i++)e(i*2.32,2.028,7.045,1.369,.75,.96,lost)
// The later barn has two gables, one damaged side and an open middle.
// Small dark sockets on the north gable follow the facing seen in the
// collection photograph. Their locations below are indicative.
const barn=line([39.04,-20.79],[46.122,-45.887])
const b=barn.draw, bAt=barn.at
const later={colour:'#989380',phase:'present'}
for(const s of [-1,1]) {
  const x=s*12.08
  b(x,-4.72,-1.54,.97,8.025,4.077,later)
  for(const j of [-1,1])b(x,-4.72+j*2.338,2.537,.97,3.37,1.92,later)
  for(const t of [-1,1]) {
    slope(bAt(x,-4.72+t*4.18),bAt(x,-4.72),4.238,8.099+s*.226,.971,.287,remnant)
    fragment(bAt(x,-4.72+t*3.916),4.232,.957,.753,.444,barn.a)
  }
  gap(frame(bAt(x,-4.72),barn.a+90).draw,0,0,3.91,1.32,.97,.562,remnant)
  for(let i=0;i<8;i++) {
    const h=.483+.03*s
    b(x,-4.72,4.456+i*h,.971,7.557-i*.932,h+.03,later)
  }
  b(x,-4.72,4.449,.97,7.91,.154,later)
}
for(const x of [-3,-1.5,0,1.5,3])for(const j of [0,1,2,3]) {
  if(x===0&&j>1)continue
  b(-11.589,x-4.72,.046+j*.961,.065,.183,.169,{colour:'#534e3f',phase:'present'})
}
b(-12.08,-4.72,4.48,.98,7.633,.227,later)
for(const [x,length,h] of [[-10.28,3.59,1.31],[6.86,2.197,1.55],[10.57,3.146,2.48]]) {
  b(x,-8.48,-1.39,length,.94,h+1.39,later)
  fragment(bAt(x+.196,-8.414),h-.096,length*.77,.84,.32,barn.a)
}
// A possible timber hall beside the earlier curtain. A smaller footprint
// avoids treating the later gables as the ends of a known medieval roof.
b(.94,-4.736,-.841,20.737,7.756,.518,{...earth,phase:'past'},'floor')
const daub={material:'plaster',colour:'#d2bd96',phase:'past'}
for(const x of [-9.08,10.94]) {
  b(x,-4.773,-.355,.44,7.58,3.95,daub)
  for(let j=0;j<5;j++)b(x,-4.773,3.595+j*.5,.407,6.77-j*1.554,.522,daub)
}
for(const s of [-1,1])
  slope(bAt(.94,-4.78),bAt(.94,-4.78+s*4.41),6.15,3.29,21.44,.18,roof)
b(.94,-4.78,6.155,21.54,.31,.225,roof)
b(.94,-8.47,3.28,20.722,.42,.378,beam)
for(const [from,to] of [[-9.17,-7.26],[-5.21,11.02]])b((from+to)/2,-8.445,-.365,to-from,.31,1.69,daub)
for(let i=0;i<6;i++) {
  const x=-9.08+4*i
  b(x,-8.477,-.385,.43,.447,3.949,oak)
  b(x,-4.79,3.154,.29,7.87,.268,beam)
  b(x,-4.78,3.393,.204,.21,2.739,oak)
  if(i<5) {
    b(x+3.334,-8.47,1.31,1.083,.318,2.047,daub)
    if(i>0)b(x+2.065,-8.427,1.33,.13,.29,1.96,oak)
    slope(bAt(x+.11,-8.679),bAt(x+1.33,-8.679),1.991,3.296,.19,.227,oak)
  }
}
for(const y of [-3.2,-2.31]) {
  const z=y===-3.2?.49:.076
  const width=y===-3.2?.88:.38
  b(.86,y,z,13.8,width,.116,board)
  for(const x of [-4.68,.45,5.84])b(x,y,-.332,.32,width-.071,z+.345,oak)
}
cask(bAt(-7.8,-2.38),-.323)
cask(bAt(-7.97,-3.24),-.323)
bottle(bAt(3.61,-3.17),.607)

// The older Inner Gate sits behind the crest of the inner enclosure.
// Both openings have pitched stone heads, approached through a wider
// recess. A groove immediately inside the outer arch carries the grille.
const square=frame(inner,-17)
const q=square.draw, qAt=square.at
const sill=5.182, spring=sill+1.99, ifloor=8.955, ifloor2=12.277, itop=15.348
q(0,0,4.876,3.83,7.93,sill-4.876,deeper,'floor')
for(const s of [-1,1]) {
  const y=s*2.706
  for(const side of [-1,1]) {
    q(side*2.198,y,3.535,2.198,1.197,spring-3.535)
    q(side*1.21,y+s*.53,sill,.197,.36,spring-sill,dressed)
    q(side*1.222,y+s*.592,spring-.125,.347,.426,.178,dressed)
    // Blocks behind the two halves of the pointed head.
    for(let j=0;j<5;j++) {
      const open=1.096-j*.221
      q(side*(3.297+open)/2,y,spring+j*.269,3.297-open,1.2,.271)
    }
    slope(qAt(side*1.239,y),qAt(side*.025,y),spring-.086,spring+1.371,1.486,.307,dressed)
    if(s>0) {
      q(side*1.286,2.051,sill,.808,.25,3.77,dressed)
      q(side*1.286,1.579,sill,.808,.298,3.77,dressed)
      q(side*1.273,1.811,sill,.343,.219,3.77,deeper)
    }
  }
  q(0,y,spring+1.345,6.594,1.195,ifloor-spring-1.345)
  q(s*2.421,0,3.57,1.743,4.275,ifloor-3.57)
  q(s*1.476,-1.13,sill,.129,1.71,1.974,board,'door')
  for(const z of [sill+.281,sill+1.557])q(s*1.395,-1.12,z,.047,1.58,.089,iron)
  q(s*1.531,-.122,sill+1.11,.056,.325,.247,{colour:'#393930'})
}
for(let j=-3;j<=3;j++)q(j*.278,1.815,2.625+sill,.091,.134,3.36,beam)
for(let j=0;j<5;j++)q(0,1.815,2.959+sill+j*.633,1.983,.135,.101,oak)
q(0,.022,8.715,3.28,3.397,.24,dressed)
q(0,1.994,8.715,3.28,.159,.24,dressed)
// Door off the lost wall walk at first-floor level and narrow stair lights.
for(const s of [-1,1]) {
  for(const [from,to] of [[-3.289,.331],[1.54,3.289]])q(s*2.565,(from+to)/2,ifloor,1.46,to-from,5.279)
  if(s<0)q(s*2.565,.936,10.594,1.218,1.46,.819,dressed,'arch',90)
  else {
    q(s*2.565,.936,ifloor,1.46,1.214,.943)
    for(const t of [-1,1])q(s*2.565,.936+t*.361,9.895,1.46,.527,1.536)
  }
  q(s*2.565,.936,11.412,1.46,1.214,2.822)
  q(s*2.565,0,14.234,1.46,6.578,itop-14.234+.64,lost)
  fragment(qAt(s*2.51,-1.23),14.159,1.43,3.84,.423+.21*s,square.a)
  for(const z of [ifloor,ifloor2]) {
    q(0,2.592*s,z,3.692,1.394,.794)
    for(const side of [-1,1])q(side*1.029,2.592*s,z+.794,1.643,1.395,1.4)
    if(z===ifloor)q(0,s*2.592,z+2.194,3.692,1.395,ifloor2-z-2.194)
    else {
      q(0,s*2.592,z+2.194,3.692,1.395,itop-z-2.194+.64,lost)
      fragment(qAt(s*.97,s*2.561),z+1.994,1.741,1.361,.444,square.a)
    }
  }
  for(let i=0;i<3;i++)q(s*2.886,i*2.427-2.427,itop+.64,.806,1.26,.91,lost)
  for(const x of [-1.19,1.19])q(x,2.91*s,itop+.64,1.29,.766,.931,lost)
}
q(0,0,ifloor2-.197,3.91,4.22,.197,board)
q(0,0,itop-.131,4.19,4.33,.253,roof)
for(const y of [-1.51,.13,1.672])q(0,y,ifloor2-.41,4.15,.231,.214,beam)
// The western curtain still stands in part on the ward side. Its arches
// bear on the slope. Keep the underside open in both phases.
wall(qAt(-3.01,2.51),westJoin,9.819,10.88,1.31,6.37,.55,-1)
const arcStart=[-46.26,-39.564], arcEnd=[-45.83,-49.13]
wall(westJoin,arcStart,10.88,12.24,1.32,8.78,.694,-1)
const arc=line(arcStart,arcEnd)
const vault=arc.draw
vault(0,0,4.33,arc.length+.56,1.13,7.779)
for(let i=0;i<4;i++)vault(arc.length*(i/3-.5),1.51,4.78,.681,2.22,5.899)
for(let i=0;i<3;i++) {
  const x=(i-1)*arc.length/3
  gap(vault,x,1.51,8.764,2.544,2.22,1.915)
  vault(x,1.472,10.677,3.21,2.415,.65)
  fragment(arc.at(x,1.59),11.222,2.641,1.699,.34+random()*.37,arc.a)
}
vault(0,.22,12.109,arc.length,1.57,.683,lost)
vault(0,1.498,11.321,arc.length,2.33,.79,lost)
for(let j=0;j<4;j++)vault(j*2.52-3.79,-.164,12.781,1.455,.776,.973,lost)
wall(arcEnd,[-35.59,-68.26],12.23,12.06,1.29,6.02,.623,-1)
wall([-35.59,-68.26],southJoin,12.06,8.72,1.27,5.01,.569,-1)
// The two courts had ceased to be fully separated. Leave the central
// stretch absent in both periods, retain the short stubs by the inner gate.
bar(qAt(3.24,2.38),[-21.91,-30.56],3.32,1.28,2.37)
bar(qAt(3.24,2.38),[-21.91,-30.56],5.69,1.28,1.85,lost)
bar(qAt(2.55,-3.23),[-27.823,-41.427],4.07,1.11,2.77)
bar([-15.62,-41.23],roundTower,2.66,1.18,4.188)
wall([-10.48,-49.06],southJoin,10.72,8.72,1.12,4.76,.59)

// The low ring survives. Height, occupation and roof remain conjectures.
// Keep the drum open internally and face the lower, northern approach.
drum(roundTower,3.02,3.418,3.738,stone,1.817,24)
drum(roundTower,6.758,3.418,6.032,lost,1.566,24)
drum(roundTower,9.23,2.04,.227,oak)
drum(roundTower,12.563,2.17,.22,roof)
drum(roundTower,12.78,3.453,.62,lost,.78,24)
for(let i=0;i<12;i++) {
  const a=30*i+15
  const r=frame(polar(roundTower,a,3.018),a-90)
  r.draw(0,0,13.399,.962,.768,.88,lost)
  if(i%2===0)r.draw(0,.368,10.31,.145,.084,1.298,{colour:'#3d3930',phase:'past'})
  if(i%3!==1)fragment(polar(roundTower,a,2.734),6.65,.998,.693,.197+random()*.199,a-90)
}
q(-3.92,1.428,8.628,1.418,2.699,.336,oak)
for(const x of [-4.314,-3.649])q(x,1.591,4.27,.223,.229,4.36,beam)

// A short range near the round tower, over low footings. The far wall
// steps down to the SE. No room names are assigned to these remains.
const home=frame([-15.35,-54.769],9)
const h=home.draw
const plat=6.357
h(0,0,5.229,10.668,6.79,1.128,{...earth,phase:'past'},'floor')
for(const s of [-1,1]) {
  h(s*5.13,0,3.85,.727,7.24,3.258)
  h(s*5.13,0,7.108,.731,7.24,2.128,lost)
  for(let j=0;j<4;j++)h(s*5.13,0,9.236+j*.463,.728,6.41-1.67*j,.489,lost)
  slope(home.at(0,0),home.at(0,s*3.937),11.221,9.131,11.472,.165,roof)
  for(let j=0;j<3;j++)fragment(home.at(s*5.13,1.9*j-2.09),7.03,.711,1.32,.26+random()*.28,home.a)
}
h(0,-3.24,4.53,9.84,.722,2.529)
h(0,-3.24,7.059,9.84,.721,2.227,lost)
for(const [x,width] of [[-4.41,1.29],[1.213,7.61]]) {
  h(x,3.24,4.72,width,.71,2.246)
  h(x,3.24,6.966,width,.71,2.319,lost)
}
gap(h,-3.187,3.24,8.082,1.276,.706,.831,lost)
h(-3.187,3.24,8.903,1.276,.706,.407,lost)
h(-3.893,2.682,plat,.088,1.336,1.97,oak,'door')
h(0,0,11.214,11.54,.241,.163,roof)
for(const x of [.27,3.21]) {
  h(x,3.569,7.438,1.017,.147,1.241,{colour:'#534c40',phase:'past'},'window')
  h(x-1.037,3.635,plat,.178,.19,2.822,beam)
}
cask(home.at(.92,4.149),ground(home.at(.92,4.149))-.011)
cask(home.at(1.81,4.192),ground(home.at(1.81,4.192))-.011)
const annex=frame([-6.9,-51.1],13)
for(const x of [-1.42,2.47])annex.draw(x,0,3.73,.718,5.164,2.721)
annex.draw(.65,-2.32,3.53,3.41,.617,2.81)
bar([-12.667,-42.697],[-11.113,-39.18],3.019,.629,3.319)
bar([-11.113,-39.18],[-8.802,-40.41],3.104,.716,2.682)
bar([-16.09,-43.02],[-14.391,-39.512],4.025,.74,2.817)

// A low stone ring on the upper green. The raising gear is offered as
// one working arrangement. The bucket and water are omitted in the present-day view.
const wellCenter=[-31.826,-57.139], well=frame(wellCenter,-24)
const rim=ground(wellCenter)+.44
drum(wellCenter,rim-1.41,1.169,1.41,stone,.421,17,well.a)
drum(wellCenter,rim-.052,1.202,.119,dressed,.471,17,well.a)
for(let i=0;i<15;i++) {
  const a=24*i+7
  make('box',polar(wellCenter,a,.962),rim+.067,.441,.404,.158+random()*.045,a,dressed)
}
drum(wellCenter,rim-.269,.759,.052,{colour:'#333733',material:'water',phase:'past'})
for(const s of [-1,1]) {
  well.draw(s*1.319,0,rim-.752,.156,.221,2.948,oak)
  slope(well.at(s*1.369,.793),well.at(s*1.369,.045),rim-.46,rim+.649,.129,.145,beam)
}
well.draw(0,0,rim+1.466,3.131,.137,.142,beam)
well.draw(1.571,0,rim+1.377,.096,.138,.59,oak)
well.draw(1.717,0,rim+1.866,.301,.102,.093,oak)
well.draw(0,0,rim+.152,.027,.027,1.38,board)
drum(wellCenter,rim-.065,.196,.34,oak,.024)
for(const z of [-.032,.194])drum(wellCenter,rim+z,.207,.039,iron,.014)
const patch=ground(wellCenter)
drum(wellCenter,patch-.104,2.247,.112,{...earth,phase:'past'},.973)

// Broken masonry at the high points and the surviving upper window.
// These edges vary with exposure and are absent on the working roofs.
for(const s of [-1,1]) {
  for(const j of [-1,0,1])fragment(gAt(s*(1.09+j*1.067+3.324),-4.326),eaves-.112,1.03,1.12,.256+random()*.296,gate.a)
  for(const j of [-1,1]) {
    slope(gAt(s*3.84+j*.667,-4.631),gAt(s*3.84,-4.631),11.046,11.884,.143,.128,cap)
    if(s===1)slope(gAt(3.84+j*.667,-4.688),gAt(3.84,-4.688),11.046,11.864,.144,.121,remnant)
  }
  g(1.171*s,-.051,7.214,.214,5.94,.202,beam)
  for(const y of slotEnds) {
    g(1.217*s,y,7.452,.493,.327,.166,oak)
    g(1.217*s,y,6.994,.067,.344,.539,iron)
  }
  for(const y of [-1.395,.717]) {
    g(6.863*s,y,first,.147,.143,3.37,beam)
    slope(gAt(s*6.863,y),gAt(s*5.82,y),6.81,7.872,.146,.154,beam)
  }
}
g(3.84,-4.68,10.688,1.563,.154,.131,remnant)
// Two short door leaves folded against the jambs inside the outer gate.
for(const s of [-1,1]) {
  g(s*1.469,1.482,.05,1.538,.138,2.494,oak,'door',90)
  for(const z of [.342,1.85])g(s*1.38,1.491,z,.05,1.471,.138,iron)
  g(1.375*s,2.117,.13,.116,.11,2.34,iron)
}

// Fixed views use the same local positions for both dates.
const views=[
  ['estuary',[-93.18,71.22,90.41],[5.65,-36.93,4.151]],
  ['banks',[-105,-15,34],[-37,-25,4.63]],
  ['two-ways',[...gAt(3.4,30.44),4.39],[...gAt(5.7,2.37),5.78]],
  ['ten-holes',[...gAt(0,-.643),.909],[...gAt(0,-1.053),4.267]],
  ['lifting-room',[...gAt(-5.87,-1.164),6.192],[...gAt(-.201,.25),5.789]],
  ['wicket',[-8,-31.42,5.1],[4.155,-5.4,5.38]],
  ['chambers',[14.33,-27.96,1.602],[35.3,-17.41,4.63]],
  ['gables',[...bAt(3.94,-36.71),6.981],[...bAt(-.98,-4.031),3.158]],
  ['broken-vault',[...wAt(0,-15.983),6.531],[...wAt(.02,-2.934),6.688]],
  ['crossing',[-12.763,-6.65,21.318],[-22.69,-34.614,7.533]],
  ['inner-gate',[...qAt(-1.134,13.538),6.159],[...qAt(.116,1.381),7.57]],
  ['vaults',[-33.319,-37.773,8.106],[-45,-44.138,10.096]],
  ['well',[-24.88,-43.2,17.9],[-31.9,-58.38,7.68]]
].map(([key,eye,look])=>({key,eye:pos(eye,eye[2]),look:pos(look,look[2])}))
const scene={finish:'castle',terrain:true,ground:'#8b965b',parts,glazing,views,groves}

// Interrogate the authored construction in scene coordinates. The arch
// equation follows the clear underside, not the raised facing stones.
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
  return true
}
function obstacles(parts,p) {
  if(p[2]<base+ground([p[0],p[1]-origin]))return 'ground'
  return parts.find(q=>includes(q,p))
}
const sea=parts.find(p=>p.material==='water')
for(const point of [[104,186],[-212,-134],[870,74],[-118,-960],[811,-885]])
  assert(includes(sea,pos(point,-base)),'Tidal reach missing at '+point)
for(const point of [[-269,-36],[30,273],[-510,578]])
  assert(!includes(sea,pos(point,-base)),'Tidal reach extends inland at '+point)
for(const era of ['past','present']) {
  const active=parts.filter(p=>!p.phase||p.phase===era)
  const clear=(point,name)=>{
    const obstacle=obstacles(active,point)
    assert(!obstacle,era+' '+name+' at '+point+' blocked by '+JSON.stringify(obstacle))
  }
  for(const {key,eye,look} of views)for(const factor of [1,1.08,1.13]) {
    const start=eye.map((x,i)=>mix(look[i],x,factor))
    for(let j=0;j<=15;j++)
      clear(start.map((x,i)=>mix(x,look[i],j/20)),key+' ray '+factor+' × '+j)
  }
  // Distinguish a through-route from an old aperture partly filled.
  for(const dx of [-.436,0,.436]) {
    for(let y=-4.88;y<=4.88;y+=.104)
      clear(pos(qAt(dx,y),sill+1.629),'inner gate')
    if(era==='past') {
      for(let y=-6;y<6;y+=.1)clear(pos(gAt(dx,y),1.677),'great gate')
      assert(obstacles(active,pos(sideGate.at(dx,.38),1.53)),'later opening in 1300')
    } else {
      for(let y=-3.66;y<=3.66;y+=.095)clear(pos(sideGate.at(dx,y),1.544),'side gate')
      assert(obstacles(active,pos(gAt(dx,3.57),1.53)),'great gate missing infill')
    }
  }
  for(let y=-5.28;y<=2.84;y+=.09)clear(pos(gAt(0,y),1.42),'inner passage')
  for(const [x,y] of holes)for(let z=2.57;z<first+.22;z+=.067)
    clear(pos(gAt(x,y),z),'murder hole')
  // A vertical probe alone cannot ensure the throats are visible. Check
  // a small bundle of sightlines from the chapter camera into the room.
  const {eye,look}=views.find(v=>v.key==='ten-holes')
  for(const [x,y] of holes.slice(0,5))for(const factor of [1,1.13]) {
    const start=eye.map((p,i)=>mix(look[i],p,factor))
    for(const dx of [-.032,.032])for(const dy of [-.054,.054]) {
      const target=pos(gAt(x+dx,y+dy),4.254)
      for(let z=3.35;z<first+.38;z+=.042)
        clear(start.map((p,i)=>mix(p,target[i],(base+z-start[2])/(target[2]-start[2]))),'overhead view')
    }
  }
  for(const y of slotEnds)for(let z=3.94;z<first;z+=.062)
    clear(pos(gAt(.17,y+.088),z),'portcullis slot')
  for(const s of [-1,1])for(let x=1;x<6;x+=.083)
    clear(pos(gAt(x*s,-.75),1.606),'guardroom')
  for(const [x,z] of [[-.915,nf],[1.354,n1]])for(let y=-3.53;y>=-5.42;y-=.076)
    clear(pos(nAt(x,y),z+1.53),'North Tower entry')
}
assert.equal(holes.length,10)
assert(ground(westTower)-ground(northTower)>3.1)
assert(ground(wellCenter)-ground([0,0])>6)
assert(Math.abs(line(inner,roundTower).length-23.22)<1)
assert(Math.abs(line(gate.center,northTower).length-40)<1)
assert(ground([100,0])<1-base)
const chapters=parseGuide(readFileSync(path('guide.md'),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
assert(chapters.every(c=>c.sources.length>=2))
checkTerrain(terrain)
checkScene(scene,chapters)
for(const [file,object] of [['scene.json',scene],['terrain.json',terrain]]) {
  const json=JSON.stringify(object)+'\n'
  if(process.argv.includes('--check'))
    assert.equal(readFileSync(path(file),'utf8').replaceAll('\r\n','\n')===json,true,file+' needs regeneration')
  else writeFileSync(path(file),json)
}
siteRecord(fileURLToPath(path('site.json')).replace(/[/\\]site\.json$/,''))
console.log('Llansteffan ·',parts.length,'parts,',chapters.length,
  'paired views, both routes, guardrooms, grille slots and ten vault apertures checked')
