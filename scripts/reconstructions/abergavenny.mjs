// Abergavenny Castle, about 1420. A first interpretation, not measured fabric.
// Use Node 24 in the repository root. Sources in sites/abergavenny/README.md.
// Local axes follow the hall from its high end to the town entrance.
// The origin is the junction of the rear curtain and the hall's western end.
import { pane } from './glazing.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { routes as tours } from '../heritage/tour/routes.mjs'
import { parseGuide, siteRecord } from '../community/content.mjs'

const glazing=[]
const dir = new URL('../../sites/abergavenny/',import.meta.url)
const path = name => new URL(name,dir)
const parts = []
const base=21, turn=36, rad=Math.PI/180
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
let seed=1420
const random=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296
// Cadw 2376, Exterior. Rough rubble through most of the circuit, finer
// courses on the angular tower and buff cut work around the openings.
const stone={material:'stone',colour:'#787579',pastColour:'#917e78'}
const ashlar={material:'coursed',colour:'#827978',pastColour:'#9e8274'}
const dressed={material:'coursed',colour:'#a49480',pastColour:'#c0a087'}
const deep={material:'stone',colour:'#6e5651',pastColour:'#845e50'}
const rock={material:'rock',colour:'#675d54'}
const lost={material:'stone',colour:stone.pastColour,phase:'past'}
const edge={material:'stone',colour:'#b5967a',phase:'past'}
const remnant={material:'stone',colour:'#797372',phase:'present'}
const crown={...remnant,broken:true}
const lichen={material:'stone',colour:'#747254',phase:'present'}
const salvaged={material:'stone',colour:'#807876',phase:'present'}
const roof={material:'slate',colour:'#676669',phase:'past'}
const cover={material:'slate',colour:'#52575d',phase:'present'}
const lime={material:'plaster',colour:'#dfceb3',phase:'past'}
const oak={material:'timber',colour:'#996d48',phase:'past'}
const board={material:'timber',colour:'#b98957',phase:'past'}
const beam={material:'timber',colour:'#69432c',phase:'past'}
const iron={material:'metal',colour:'#4d4038',phase:'past'}
const rail={material:'metal',colour:'#464540',phase:'present'}
const worn={material:'path',colour:'#ac916a'}
const slate={material:'slate',colour:'#817971',pastColour:'#96795d'}
const pitch={material:'stone',colour:'#44332b'}
const linen={material:'plaster',colour:'#ebe1c7',phase:'past'}
const cloth={material:'plaster',colour:'#763d39',phase:'past'}
const floor={material:'stone',colour:'#766b5e',pastColour:'#a39178'}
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
function fragment(center,z,w,d,h,turn=0,style=remnant,broken=false) {
  // Keep the same random sequence on the next wall in either treatment.
  const pitch=rnd(9*random()-4)
  make('box',center,z,w,d,h,turn,broken?{...style,broken:true}:{...style,pitch})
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
function cracked(f,w,d,z,n,height=.51,brokenEnds=0) {
  n=Math.max(3,Math.round(n*.51))
  const size=w/n
  for(let j=0;j<n;j++) {
    const p=f.at(size*(j+.5-n/2),.014*random())
    fragment(p,z-size*.067,size+.052,d*(.86+.15*random()),height*(.48+random())+size*.067,
      f.a+random()*3-1.5,j%4===2?lichen:remnant,j>=n-brokenEnds)
  }
}
function surround(f,w,z,spring,t=.13,style=dressed) {
  for(const s of [-1,1])f.draw(s*(w+t)/2,0,z,t,.24,spring-z,style)
}
function pointed(f,w,spring,rise,t=.12,style=dressed) {
  for(const s of [-1,1]) {
    slope(f.at(w*s/2,0),f.at(w*.324*s,0),spring,spring+rise*.59,.223,t,style)
    slope(f.at(w*.324*s,0),f.at(0,0),spring+rise*.59,spring+rise,.224,t,style)
  }
}
function chimney(f,z,h,w,d,style=stone) {
  f.draw(0,0,z,w,d,h-z,style)
  for(const k of [0,.243])f.draw(0,0,h+k,w+.25-k*.55,d+.25-k*.55,.137,style)
  f.draw(0,0,h+.125,w-.025,d-.025,.136,style)
}
function hearth(f,z,w,h,style=dressed) {
  f.draw(0,0,z,w,.123,h,pitch)
  f.draw(0,.21,z,w+.79,.947,.13,style)
  for(const s of [-1,1])f.draw(s*(w+.214)/2,.182,z,.252,.632,h,style)
  f.draw(0,.236,z+h-.035,w+.79,.83,.251,style)
  for(const a of [-24,27])f.draw(0,.386,z+(a<0?.126:.234),w*.732,.139,.118,beam,'box',a)
}
function stair(f,w,steps,run,z0,z1,style) {
  for(let i=1;i<=steps;i++)f.draw(0,run*(i-.5)/steps,z0,w,run/steps+.007,(z1-z0)*i/steps,style)
}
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


function merlons(f,w,z,n,d=.78) {
  f.draw(0,0,z,w,d,.712,lost)
  f.draw(0,0,z+.699,w+.052,d+.095,.107,edge)
  for(let i=0;i<n;i++)f.draw((i+.5-n/2)*w/n,0,z+.793,w/n*.551,d,.756,lost)
}
function walk(p,q,z) {
  const f=line(p,q)
  f.draw(0,0,-5.322,f.length+.23,1.58,z+5.322,lost)
  merlons(f,f.length,z,Math.max(1,Math.round(f.length/4.38)))
}
function truss(f,w,z,rise,span) {
  const {draw,at}=f
  draw(0,0,z,w,.264,.281,beam)
  draw(0,0,z+.269,.187,.24,rise-.241,oak)
  for(const s of [-1,1]) {
    slope(at(s*w*.488,0),at(0,0),z+.247,z+rise,.264,.207,oak)
    slope(at(s*w*.367,0),at(s*w*.192,0),z+.248,z+rise*.594,.178,.162,beam)
    if(span)slope(at(s*w*.516,0),at(0,0),z+.462,z+rise+.238,span,.176,roof)
  }
}
function reveal(f,w,z,spring) {
  surround(f,w,z,spring,.156)
  for(const s of [-1,1]) {
    const b=f.sub(s*(w/2+.083),0)
    b.draw(0,0,z,.281,.327,.241,dressed)
    b.draw(0,0,z+.238,.275,.286,.22,dressed,'cone',45)
  }
}
function localPoint(f,x,y,z) {return [...f.at(x,y),z]}
function near([x,y],f){return shift([0,0],x-f.center[0],y-f.center[1],-f.a)}
const origin=frame([0,0])
const gate=frame([34.23,-2.03],-16), gAt=gate.at
const lodge=frame([-13.72,-52.41],16), lAt=lodge.at
const cellar=frame([25,-52.11],31)
const roundTower=[-14.79,-3.48]
const lift=3.524
const route=[[0,-8.1],[1.56,-20.71],[1.928,-23.64],[3.42,-38.07],lAt(19.38,3.048)]
const edgeLine=[[0,0],[28,0],[34,-1.8],[45,-3.46],[59,-10.7],[64,-21.7],[61,-31],
  [59,-41.5],[35,-59.88],[31,-64.85],[22,-67],[9,-62],[-9,-65],[-21,-56],[-20,-40],
  [-18.9,-22],[-19.57,-7],[-18.7,1.64],[-10.36,3.49],[-8.461,7.882],[-2.553,7.882]]
function distance([x,y]) {
  let inside=false,r=1e9
  for(let i=0;i<edgeLine.length;i++) {
    const [a,b]=edgeLine[i], [c,d]=edgeLine[(i+1)%edgeLine.length]
    const u=c-a,v=d-b
    const k=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v))
    r=Math.min(r,(x-a-k*u)**2+(y-b-k*v)**2)
    if((b>y)!==(d>y)&&x<a+(y-b)*u/v)inside=!inside
  }
  return Math.sqrt(r)*(inside?-1:1)
}
// Locally shaped ridge with lower river meadows. All topography is illustrative.
// h is relative to the western end of the upper bailey. The trench is dry.
function relief(e,n) {
  const p=local([e,n]),[x,y]=p,d=distance(p)
  const [m,k]=near(p,lodge),r=Math.hypot(m,k)
  const [u,v]=near(p,gate),[a,b]=near(p,cellar)
  const wave=(1-.623*ramp(57,123,Math.hypot(e,n)))*(sin(e*8+n*4.6)+.4*sin(e*17-n*13)+.18*cos(21*e+19*n))
  const valley=1-ramp(20,72,Math.min(n+32,e+46))
  const spur=1-ramp(1,47,d+wave*1.7)
  let z=-.088-(1-spur)*(3+valley*13.9)+(1-spur)*(1.85*wave+2*sin(n*5-e*3))
  z-=ramp(-1.3,4.2,d)*(1-ramp(9,16,d))*(2.15+.35*wave)
  z-=1.37*ramp(0,2.4,y)*(1-ramp(9,14,y))*(1-ramp(25,31,x))
  // A lowered summit and a deep cut for the lodge wing. The earlier,
  // higher crown is a separate addition under the conjectural tower.
  z+=6.42*(1-ramp(7.9,16.19,r+.31*wave))
  z-=.49*ramp(14,16,r)*(1-ramp(16.5,19.5,r))
  const band=(w,x)=>1-ramp(w,w+1.85,Math.abs(x))
  z=mix(z,6.33,band(4.152,k)*(1-ramp(-8.16,-10.684,m))*(1-ramp(4.1,6.1,m)))
  z=mix(z,-.161,band(4.12,k)*ramp(5.12,6.34,m)*(1-ramp(19.33,22.41,m)))
  z=mix(z,-.17,band(2.521,u)*ramp(-6,-.5,v)*(1-ramp(10.61,12.42,v)))
  z=mix(z,-3.41,band(2.68,u)*ramp(11.48,14.17,v)*(1-ramp(18.239,20.97,v)))
  // Continue the ridge towards the town. Keep the ditch open beneath the
  // earlier timber span. Only the modern approach fills the centre of it.
  const verge=Math.abs(u)+.23*wave
  const shoulder=.032-.056*Math.max(0,verge-1.65)-.088*Math.max(0,verge-3.8)**2
  z=mix(z,shoulder,(1-ramp(5.1,8.2,verge))*ramp(18.9,21.325,v)*(1-ramp(33,43,v)))
  // Let the outer edge of the modern turf run into solid ground at
  // both sides of the cut, allowing for the coarse terrain triangles.
  const side=Math.abs(u)
  z=mix(z,Math.max(z,-.205-.018*Math.max(0,side-4.3)),
    ramp(2.42,3.31,side)*(1-ramp(6.7,9.2,side))*ramp(7.5,9.8,v)*(1-ramp(23,25,v)))
  // A gently sloping stair cut and the floor below the present lawn.
  // Recessed apron beside the round tower and projecting latrines.
  // Carry the swale under both outlet sills. Leave a two-cell skirt
  // around the axis, to avoid the diagonals cutting through the drains.
  const apron=ramp(-14.28,-16.613,x)*(1-ramp(-21.884,-29.516,x))*ramp(-1.822,-5.418,y)*(1-ramp(-12.81,-19.31,y))
  z=mix(z,Math.min(z,-3.513+.126*wave+.116*(x+18)),apron)
  // Broaden the crest around the lodge door. A gently turning approach
  // slopes north-east from the porch to the inner court.
  const up=ramp(-18.522,-12.107,m)*band(5.426,k)*(1-ramp(-8.16,-4.4,m))
  z=mix(z,6.33,up)
  const pathCentre=-10.572+.341*Math.max(0,k-5)
  const grade=6.33-6.57*ramp(4.74,23.8,k)
  z=mix(z,Math.max(z,grade),band(2.082,m-pathCentre)*ramp(-4.03,-1.28,k)*(1-ramp(23.8,25.665,k)))
  z=mix(z,-3.691+3.391*ramp(6.31,12.238,b),band(3.346,a)*band(9.61,b-1.96))
  const hillside=1.88*sin(e*1.71+n*1.19)+2.228*cos(2.29*n-1.8*e)+.982*wave
  z+=ramp(96,169,Math.hypot(e,n))*(10.54+hillside
    +14*Math.exp(-((e+47)**2/3809+(n-158)**2/3606))
    +18*Math.exp(-((e+117)**2/5725+(n+141)**2/2064)))
  const channel=Math.abs(n+97+.34*e+8.2*sin(3.08*e)-2.71*sin(7.24*e))
  const water=channel-8.7-1.42*wave
  z=mix(-21.82+wave*.19,z,ramp(-2.32,5.6,water))
  return Math.max(-2,base+z)
}
const size=257,step=1.48
const terrain={size,step,east:329944,north:213962,datum:0,crs:'EPSG:27700',
  source:'Original indicative ground at listing 2376. Estimated levels, earthworks and river. No surveyed elevations.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',heights:[]}
for(let j=128;j>=-128;j--)for(let i=-128;i<=128;i++)
  terrain.heights.push(rnd(relief(i*step,j*step)*(1-ramp(119,128,Math.max(Math.abs(i),Math.abs(j))))))
function ground([x,y]) {
  const a=128+x/step,b=128-y/step,i=Math.floor(a),j=Math.floor(b)
  const p=a-i,q=b-j,H=terrain.heights,l=j*size+i
  return (p+q<=1?H[l]*(1-p-q)+H[l+1]*p+H[l+size]*q:
    H[l+size+1]*(p+q-1)+H[l+size]*(1-p)+H[l+1]*(1-q))-base
}
make('floor',local([0,-97]),-base-.35,364,55,.611,-turn-18.8,{material:'water',colour:'#466e6c'})
const groves=[[-45,-3,19,8],[-26,3,7,5],[18,43,16,6],[49,12,17,8],[-27,36,18,8],
 [-63,38,31,8],[-69,77,26,7],[-76,-28,27,8],[-112,-27,29,8],[-137,-5,31,7],
 [-32,-61,18,6],[8,-70,9,5],[6,-84,8,4],[22,-77,8,6],[46,-91,12,4],[61,-75,15,6],
 [75,-16,14,6],[82,14,17,8],[91,-39,21,7],[119,-79,23,6],[153,-86,23,7],
 [35,72,16,6],[5,54,12,5],[8,96,16,7],[105,87,41,6],[112,51,19,7],
 [143,12,26,9],[-83,123,31,9],[41,142,30,7],[-57,-128,32,7],[22,-141,43,8],
 [-137,-99,26,9],[-142,92,24,8],[-85,-86,17,7],[123,-169,33,8],[10,-67,8,5],[34,-61,9,4],[36,-50,9,4],[-12,43,8,6],[124,73,28,7],[71,72,36,8],[54,118,41,8],
 [33,43,7,11],[34,14,4,10],[11,35,8,8],[33,6,2,14],[29,36,4,7]]

// A plain passage in the old line. The later gate sits beyond it at an angle.
// The stepped plinth follows the ditch below the timber crossing.
const gd=gate.draw
// A fixed trestle takes most of the dry ditch. Only the short inner leaf
// swings up into the rebate. The pivot is at its inboard top edge.
const hinge=11.819, leafWidth=3.34, leafLength=3.918, boardDepth=.234
const sillTop=.057, lipBottom=4.263, outside=21.105
const tip=hinge+leafLength, start=tip+.034, trestle=tip+.204
const hoist=tip-.197
const moving=new Set()
function movePanel(){moving.add(parts.at(-1))}
gd(0,5.139,-2.68,8.077,13.272,2.739,floor,'floor')
gd(0,-3.668,-.199,3.92,5.66,.221,worn,'floor')
gd(0,hinge-.036,-.412,3.562,.481,.235,beam)
gd(0,(tip+hinge)/2,sillTop-boardDepth,leafWidth,leafLength,boardDepth,board)
movePanel()
gd(0,tip-.084,sillTop,leafWidth-.018,.134,.021,iron)
movePanel()
gd(0,(outside+start)/2,sillTop-boardDepth,3.642,outside-start,boardDepth,oak)
gd(0,tip+.047,-.436,3.769,.466,.259,beam)
for(const s of [-1,1]){
  const x=1.493*s
  gd(x,(outside+start)/2,-.497,.298,outside-start,.321,beam)
  gd(x,trestle,-3.87,.287,.286,3.506,beam)
  slope(gAt(x,trestle),gAt(x,trestle+1.84),-1.724,-.496,.176,.187,oak)
  gd(x,hinge+.395,sillTop,.161,.79,.023,iron)
  movePanel()
  gd(x,hoist-.308,sillTop,.163,.948,.024,iron)
  movePanel()
}
// The present path has narrow kerbs and grass on either side. Model the
// fill separately so a change of era reveals the trestle and the dry cut.
const turf={material:'grass',colour:'#717e52',phase:'present'}
const springer={material:'coursed',colour:dressed.colour,phase:'present'}
const pathTop=.056
gd(0,21.45,-3.62,3.048,20.11,3.62+pathTop,{material:'earth',colour:'#78797b',phase:'present'},'floor')
for(const s of [-1,1]) {
  gd(s*1.573,21.45,-.215,.136,20.11,.285,remnant)
  // Pitch rotates around the base. Offset the bank so the upper edge
  // nestles beneath the kerb instead of pulling away from it.
  const bankHeight=3.61, tilt=5.4
  gd(s*(3.22-bankHeight*sin(tilt)),16.255,-3.719,3.58,11.49,bankHeight,{...turf,pitch:-s*tilt})
}
gd(0,26.19,-.526,4.069,10.192,.581,{...worn,phase:'past'},'floor')
for(const s of [-1,1]) {
  const f=gate.sub(3.145*s,5.696,90)
  f.draw(0,0,-4.193,11.992,1.749,7.743)
  for(let i=0;i<3;i++)f.draw(0,-s*(.806+i*.131),1.368-(i+1)*.587,11.987,.337,.598)
  for(const y of [.024,10.184]) {
    const b=gate.sub(s*4.223,y)
    b.draw(0,0,-3.682,1.325,1.38,6.112)
    b.draw(-.12*s,0,2.425,.991,1.27,3.152)
    const top=y<1 ? 7.49 : s>0 ? 5.97 : 6.86
    b.draw(-.28*s,0,5.573,.712,1.148,top-5.573)
    b.draw(-.28*s,0,top-.02,.711,1.148,.426,crown)
    if(y>1)b.draw(-.28*s,0,top,.712,1.148,7.5-top,lost)
  }
  // The facing stones at the shoulder of upper side windows start below
  // the head. The lower part of one light has lost its outer dressing.
  wall(f.sub(-1.11,0),9.772,1.749,3.546,7.719,[[-1.408,1.451,4.357,6.318,.82],[3.401,1.598,4.36,6.284,.848]])
  const breakAt=s>0?5.96:6.92
  f.draw(4.883,0,3.546,2.226,1.749,breakAt-3.546)
  f.draw(4.883,0,breakAt-.017,2.226,1.73,.599,crown)
  f.draw(4.883,0,breakAt,2.226,1.749,7.719-breakAt,lost)
  for(const [x,w,b,t,h] of [[-2.518,1.451,4.357,6.318,.82],[2.291,1.598,4.36,6.284,.848]]) {
    glazing.push(pane(pos(f.at(x,-.58*s),b),turn+f.a+(s>0?180:0),w,t-b,h))
    f.draw(x,.37*s,4.193,1.668,1.544,.168,dressed)
    f.draw(x,-.58*s,4.34,.128,.178,2.326,edge)
    f.draw(x+.654,-.574*s,4.364,.217,.108,1.956,oak)
  }
  cracked(f.sub(-1.11,0),9.774,1.737,7.707,10,.735,2)
  f.draw(0,0,7.716,11.993,1.748,.876,lost)
  merlons(f.sub(0,-.416*s),11.986,8.58,5)
  // Narrow dressed hole beside the rebate on its western side.
  const cheek=gate.sub(2.179*s,11.427)
  cheek.draw(0,0,-3.823,1.241,.677,6.565)
  cheek.draw(.081*s,0,2.738,.844,.668,.781)
  cheek.draw(-.191*s,.421,-.527,.299,.427,4.246,dressed)
  cheek.draw(-.392*s,.262,.013,.204,.194,3.86,deep)
  if(s<0) {
    cheek.draw(-.067,.446,3.497,.467,.429,.953,dressed)
    cheek.draw(-.044,.664,3.62,.144,.12,.474,pitch)
    // A line to the western corner of the deck is an inference.
    slope(gAt(-2.208,12.101),gAt(-1.493,hoist),3.81,.07,.058,.054,iron)
    movePanel()
  }
  gd(1.599*s,9.914,.067,.126,1.623,2.788,board)
  for(const z of [.557,2.274])gd(1.524*s,9.913,z,.054,1.433,.121,iron)
  gd(s*1.706,10.69,.024,.148,.204,2.942,beam)
  // Broken segmental arch (MM056). Leave the middle open to the sky.
  // These surviving ends sit behind the plane of the raised drawbridge.
  const spring=[[1.55,2.698],[1.34,3.053],[1.02,3.279],[s>0?.643:.517,3.423]]
  for(let i=1;i<spring.length;i++) {
    const [x,z]=spring[i-1], [u,h]=spring[i]
    slope(gAt(s*x,11.257),gAt(s*u,11.257),z,h,.963,.295,springer,.025)
  }
  const inner=s>0?.655:.546
  gd(1.612*s,11.183,3.08,.534,.988,.467,remnant)
  const ledge=s>0?4.59:5.48
  gd((2.675+inner)*s/2,11.235,3.461,2.675-inner,1.024,ledge-3.461,crown)
  // Seat the narrower shoulder on the bed, leaving the fractured lip exposed.
  gd((2.86+inner)*s/2,11.221,ledge-.299,2.45-inner,1.045,breakAt-ledge+.299,salvaged)
  gd((inner+.728)*s,11.229,breakAt-.031,.969,1.016,.397,crown)
  gd((1.934+inner/2)*s,11.238,breakAt-.032,1.157,1.014,.799,crown)
}
for(const y of [11.072,-.198]) {
  // The complete earlier ring replaces the two broken ends. Bring its
  // outer face up to the same rebate without entering the leaf's sweep.
  wall(gate.sub(0,y),5.719,y>0?1.282:.981,.047,lift,[ [0,3.27,.059,2.719,.799] ],lost)
  wall(gate.sub(0,y),5.68,1.038,lift,8.592,
    y<0?[[-1.438,1.241,lift,5.49,.489],[1.105,1.183,4.405,6.11,.763]]:[[0,1.424,4.41,6.23,.628]],lost)
  merlons(gate.sub(0,y),6.34,8.589,3)
}
// Silled upper lights on either side of the heated gate chamber.
glazing.push(pane(pos(gate.at(0,11.34),4.41),turn+gate.a,1.424,6.23-4.41,.628),
  pane(pos(gate.at(1.105,-.47),4.405),turn+gate.a+180,1.183,6.11-4.405,.763))
gd(0,11.423,3.656,4.133,.48,.173,edge)
gd(0,11.69,lipBottom,4.163,.396,.151,edge)
gd(0,5.614,lift-.234,5.991,12.09,.238,board)
for(const y of [1.385,3.572,5.804,8.036,10.211])gd(0,y,lift-.453,5.085,.245,.226,beam)
gd(0,5.621,8.012,5.876,11.185,.356,roof)
hearth(gate.sub(2.244,5.566,90),lift,1.229,1.586)
gd(1.995,5.571,5.321,2.028,.813,1.696,lime,'roof',90)
chimney(gate.sub(2.953,5.608),8.281,10.503,1.111,1.194,lost)
table(gate.sub(-1.065,7.918,90),lift,2.27,.786)
chest(gate.sub(-1.631,9.936),lift)
jug(gAt(-1.019,8.586),lift+.88,.96)
plate(gAt(-1.068,7.688),lift+.88)
gd(-.229,7.726,lift+.427,.391,1.841,.097,oak)
for(const y of [7.021,8.326])gd(-.229,y,lift,.341,.103,.429,beam)
// Side stair and landing. Avoid a flight blocking the passage.
const landing=gAt(-1.451,-1.652)
gd(-1.449,-1.688,lift-.228,2.459,2.339,.23,oak)
for(const x of [-2.42,-.494])gd(x,-2.541,.01,.152,.16,lift-.12,beam)
const runUp=frame([28.913,-10.918])
stair(runUp,1.891,15,6.88,.034,lift,stone)
for(const x of [27.94,29.891]) {
  slope([x,-10.889],[x,-3.931],.827,lift+.799,.078,.086,beam)
  for(const j of [0,.5,1])make('box',[x,-10.845+6.863*j],j*lift,.098,.093,.843,0,beam)
}
make('box',[29.399,-2.81],-.488,3.109,2.845,lift+.488,0,stone)
bar([29.525,-2.535],landing,lift-.251,1.777,.25,board,.248)
bar([26.62,.019],gAt(-3.11,-.207),-3.317,2.18,10.784)
bar([25.98,.09],gAt(-3.11,-.207),7.464,2.172,2.29,lost)
// The rest of the circuit, simplified at its least secure southern end.
for(let i=2;i<11;i++) {
  const f=line(i===2?gAt(3.352,-.415):edgeLine[i+1],edgeLine[i+2])
  const z=i<6?5.168:4.578
  walk(f.at(-f.length/2,0),f.at(f.length/2,0),z)
  if(i<6) {
    f.draw(0,0,-3.633,f.length+.19,1.271,i===4?5.814:4.051,salvaged)
    cracked(f,f.length,1.251,i===4?2.152:.403,7,.677)
  } else {
    f.draw(0,0,-5.662,f.length+.19,1.361,5.819,remnant)
    for(let j=1;j<f.length/9;j++)f.draw(j*8.432-f.length/2,-.66,-6.81,1.518,1.396,6.626,remnant)
  }
}
bar(edgeLine[12],lAt(0,-5.2),-2.041,1.479,9.861,lost)

// The hall's rear elevation is deliberately austere. A short passage
// winds into the thickness of the wall, ending at a small light.
const rear=frame([13.523,0])
rear.draw(0,0,-5.264,27.28,2.398,lift+5.264)
wall(rear.sub(0,.867),27.28,.722,lift,8.862,[[.433,.333,4.65,5.271,0]])
wall(rear.sub(0,-.721),27.28,.691,lift,8.862,[[-.276,1.173,lift,5.345,.548]])
wall(rear.sub(0,.075),27.28,.941,lift,8.862,[[.091,2.065,lift,5.894,.16]])
rear.draw(.761,.106,lift,.496,.82,.53,stone)
rear.draw(.777,.126,lift+.526,.538,.854,.067,oak)
rear.draw(.765,.124,lift+.592,.307,.293,.021,pitch,'column')
cracked(rear,27.23,2.224,8.851,23,.68,3)
rear.draw(0,0,8.858,27.235,2.297,.907,lost)
merlons(rear.sub(0,.738),27.25,9.76,10)
rear.draw(0,-1.042,lift-.303,27.23,.349,.304)
rear.draw(0,-1.172,lift-.133,27.228,.349,.131,dressed)
for(let i=0;i<10;i++)rear.draw(-12.202+i*2.668,-1.198,lift-.373,.218,.083,.236,pitch)
const front=frame([13.554,-9.861])
front.draw(0,0,-.648,27.337,1.297,.863)
cracked(front,27.284,1.227,.188,13,.227)
wall(front,27.316,1.273,.208,lift,[[-9.55,.413,1.219,2.137,.343],
 [-5.184,.427,1.219,2.137,.343],[3.178,.41,1.219,2.137,.343],[7.21,.974,.223,2.157,.489]],lost)
const bays=[-10.791,-6.262,-1.738,6.87]
wall(front,27.319,1.28,lift,9.203,[...bays.map(x=>[x,1.628,4.249,6.667,.859]),[10.669,1.573,lift,5.715,.688]],lost)
for(const x of bays) {
  glazing.push(pane(pos(front.at(x,-.289),4.249),turn+front.a+180,1.628,6.667-4.249,.859))
  front.draw(x,-.289,4.222,.129,.247,3.027,edge)
  front.draw(x,-.289,5.328,1.632,.229,.134,edge)
  front.draw(x,.568,4.064,1.841,.642,.189,edge)
  for(const s of [-1,1]) {
    front.draw(x+.821*s,.679,4.092,.482,.114,2.508,oak,'box',s*71)
    slope(front.at(x+s*.788,-.271),front.at(x+s*.388,-.271),6.548,6.957,.135,.089,edge)
    slope(front.at(x+s*.383,-.271),front.at(x,-.271),6.954,6.565,.135,.092,edge)
  }
}
front.draw(0,-.478,9.169,27.315,.978,.352,edge)
const frontSteps=front.sub(10.669,-8.961)
stair(frontSteps,1.941,15,7.291,.039,lift,oak)
front.draw(10.669,-1.119,lift-.268,1.956,1.147,.269,board)
for(const s of [-1,1]) {
  slope(front.at(10.669+s*.903,-8.932),front.at(10.669+s*.903,-1.719),.924,4.327,.117,.093,oak)
  for(const j of [0,.5,1])front.draw(10.669+s*.903,-8.871+j*7.13,.024,.123,.116,.935+j*3.36,beam)
}
const high=frame([0,-5.171],90), low=frame([26.581,-5.206],90)
wall(low,10.076,1.284,-1.23,lift,[[-1.31,1.22,.063,2.266,.543]])
wall(low,10.076,1.283,lift,8.922,[[2.344,1.437,lift,5.521,.49]],lost)
surround(low.sub(2.344,.681),1.44,lift,5.533,.137,edge)
low.draw(0,0,8.895,9.478,1.323,3.121,lost,'roof')
cracked(low,10.012,1.279,lift-.054,6,.566)
wall(high,10.618,1.396,-1.763,3.701,[[-2.526,.633,.853,2.134,.531],[.274,1.834,.036,2.317,.602]])
reveal(high.sub(.274,.717),1.834,.04,2.324)
surround(high.sub(-2.526,.734),.635,.852,2.157,.087)
pointed(high.sub(-2.526,.774),.676,2.074,.559,.103)
high.draw(-2.526,.715,.772,.998,.458,.102,dressed)
high.draw(.27,.608,.002,1.91,.858,.093,floor)
wall(high,10.613,1.396,3.686,8.918,[[2.108,1.144,lift+.162,5.577,.542]],lost)
high.draw(0,0,8.913,9.677,1.381,3.11,lost,'roof')
high.draw(1.239,0,3.653,7.29,1.36,.786,salvaged)
high.draw(3.417,0,4.425,2.991,1.349,1.749,salvaged)
cracked(high.sub(1.191,0),6.831,1.33,4.406,7,.921)
// Quarter-round corbels expressed as a succession of projecting faces.
// They remain as a guide to the individual frames in the open ruin.
const rafters=[1.064,5.121,9.245,13.43,17.586,21.719,25.673]
for(const x of rafters) {
  for(let j=0;j<2;j++)
    origin.draw(x,-1.135-.198*j,7.404+.261*j,.497+.028*j,.25+.354*j,.267,dressed)
  truss(frame([x,-5.16],90),8.362,7.929,3.891)
  slope([x,-1.517],[x,-2.58],7.704,7.999,.273,.24,beam)
}
for(const s of [-1,1])slope([13.416,-5.16+4.53*s],[13.416,-5.16],8.549,12.048,27.721,.226,roof)
origin.draw(13.404,-5.16,12.086,27.68,.363,.244,roof)
origin.draw(13.383,-5.093,3.317,26.198,8.774,.212,board,'floor')
origin.draw(13.383,-5.146,-.272,26.181,8.647,.333,floor,'floor')
for(let i=0;i<10;i++)origin.draw(1.328+i*2.663,-5.086,lift-.417,.224,8.47,.222,beam)
hearth(front.sub(2.543,.619),lift,2.346,2.115,edge)
front.draw(2.543,1.083,5.86,3.108,.928,2.273,lime,'roof')
chimney(front.sub(2.543,.14),7.874,12.141,1.643,1.34,lost)
for(const x of [2.594,5.796])cask([x,-2.181],.066)
chest(frame([4.243,-7.132]),.067,1.37)
// The household is a possibility. A high board under a hanging and
// benches along the hall leave a working lane by the central hearth.
origin.draw(2.591,-5.24,lift,3.782,7.623,.167,oak,'floor')
origin.draw(.74,-5.25,4.482,.056,3.548,2.053,cloth)
origin.draw(.758,-5.25,6.477,.104,4.38,.122,oak)
for(const y of [-6.917,-5.25,-3.59])origin.draw(.785,y,4.49,.036,.118,1.976,{...linen,colour:'#cc9c55'})
table(frame([3.433,-5.236],90),lift+.164,5.021,1.055)
origin.draw(3.433,-5.236,lift+1.044,1.236,4.933,.04,linen)
for(const s of [-1,1]) {
  origin.draw(2.26,-5.23+s*1.463,lift+.181,.216,.361,.474,beam)
  const f=frame([11.242,-5.168+s*1.722])
  table(f,lift,9.117,.876)
  f.draw(0,-.877*s,lift+.472,8.918,.379,.095,board)
  for(const j of [-1,1]) {
    f.draw(j*3.986,-.877*s,lift,.152,.345,.491,beam)
    plate(f.at(j*3.213,0),lift+.88)
    drum(f.at(j*3.213+.357,.093*s),lift+.88,.089,.164,oak,.028,13)
  }
}
origin.draw(2.26,-5.231,lift+.653,.486,3.916,.101,board)
for(const y of [-6.8,-5.26,-3.781])plate([3.387,y],lift+1.083,.219)
jug([13.816,-3.485],lift+.88,1.22,-83)
jug([3.414,-4.269],lift+1.083,.916)

// A square inner room opens into chamfered corners at the second stage.
// The cellar's current opening under the main lights is a loss in the model.
const sun=frame([-5.992,3.715]), sd=sun.draw
const face=sun.sub(0,4.087)
const tiers=[lift,6.841,10.243]
const west=sun.sub(-4.226,-1.042,90)
const east=sun.sub(4.226,-1.042,90)
const frontSun=sun.sub(0,-4.217)
const groundDoor=-.687
wall(face,5.946,1.787,-4.413,lift,[[-.461,1.782,-.585,2.426,.81]],ashlar)
face.draw(-.461,0,-.631,1.789,1.793,3.886,lost)
wall(face,5.946,1.787,lift,13.406,[
 [-1.181,1.166,10.861,12.194,.612],[.326,1.694,4.178,6.064,.677,7.335,9.302,.775]
],ashlar)
cracked(face,5.939,1.823,13.367,6,.611,3)
merlons(face,5.974,13.392,3)
for(const [sill,spring,rise] of [[4.178,6.064,.677],[7.335,9.302,.775]])
  glazing.push(pane(pos(face.at(.326,.581),sill),turn+face.a,1.694,spring-sill,rise))
for(const z of tiers.slice(0,2)) {
  const a=face.sub(.326,.581)
  a.draw(0,0,z+.598,.119,.183,2.477,edge)
  a.draw(0,0,z+1.729,1.724,.196,.11,edge)
  for(const t of [-1,1]) {
    a.draw(t*.856,-1.453,z+.471,.481,1.377,.345,dressed)
    a.draw(t*.94,-1.548,z+.828,.097,.932,1.711,board,'box',t*12)
  }
}
wall(east,6.339,1.633,-4.437,13.091,[[-2.072,1.026,lift,5.433,.517]])
wall(west,6.331,1.632,-4.461,13.167,[
  [-1.747,1.23,0,2.181,.494,lift,5.43,.528,6.841,8.864,.541,10.243,12.169,.575]
])
for(const s of [-1,1]) {
  const f=sun.sub(s*3.56,3.14,-s*45)
  // A broad segmental opening on the inside, narrow chamfered light
  // to the outside. Place stone seats on both returns.
  f.draw(0,0,-4.377,3.383,1.795,7.906,ashlar)
  for(const z of tiers.slice(0,2)) {
    const x=f.sub(0,-.464),cap=z===lift?tiers[1]:tiers[2]
    wall(f.sub(0,.429),3.381,.924,z,cap,[[0,.844,z+.766,z+2.382,.392]],ashlar)
    wall(x,3.381,.899,z,cap,[[0,1.973,z+.071,z+2.039,.803]])
    for(const j of [-1,1])x.draw(j*.783,0,z+.058,.422,1.013,.466,dressed)
    f.draw(0,.439,z+.698,1.215,.937,.123,dressed)
    f.draw(0,.371,z+.772,.068,.134,1.754,edge)
    f.draw(0,.366,z+1.773,.838,.123,.093,edge)
    glazing.push(pane(pos(f.at(0,.371),z+.766),turn+f.a,.844,2.382-.766,.392))
  }
  f.draw(0,0,10.231,3.383,1.786,2.847,ashlar)
  cracked(f,3.386,1.819,13.042,3,.47,3)
  merlons(f.sub(0,.454),3.346,13.059,2)
  f.draw(0,.941,-3.797,1.031,.769,4.776,dressed)
  f.draw(0,1.141,.853,.999,.452,.721,dressed)
  slope(f.at(0,.877),f.at(0,1.418),2.116,1.444,1.031,.143,stone)
  const nearWall=s>0?east:west
  cracked(nearWall,6.361,1.627,13.067,5,.721)
  merlons(nearWall.sub(0,-s*.375),6.323,13.137,3)
}
// Original render survives locally. Keep the past and present treatment
// different. The broken internal leaf is much lower on the court side.
for(const x of [-1,1]) {
  sd(3.419*x,-.334,3.394,.064,3.468,6.948,lime)
  sd(3.381*x,.757,4.591,.037,.995,1.151,{...remnant,material:'plaster',colour:'#96846b',pitch:0})
}
wall(frontSun,9.956,1.51,-3.907,.476,[[-.387,1.918,.01,.476,0]])
wall(frontSun,9.962,1.503,.472,13.191,[
 [-.387,1.918,.472,2.163,.643], [2.848,1.091,lift,5.542,.514]
],lost)
for(const s of [-1,1]) {
  frontSun.draw(-.381+s*1.034,-.801,.037,.196,.269,2.156,edge)
  frontSun.draw(-.381+s*1.034,-.801,.037,.271,.324,.278,dressed)
  frontSun.draw(s*4.357,0,.469,1.297,1.509,s>0?4.44:9.517,salvaged)
  cracked(frontSun.sub(s*4.367,0),1.251,1.486,s>0?4.816:9.923,3,.761)
}
merlons(frontSun,9.95,13.172,4)
for(const z of [...tiers,13.196]) {
  sd(0,-.192,z-.189,7.687,7.426,.191,z<13?board:roof)
  for(const j of [-1.684,1.23])sd(0,j,z-.394,7.064,.206,.217,beam)
}
sd(0,-.227,-.247,8.468,8.062,.299,floor)
sd(0,.158,13.128,7.986,6.872,1.981,roof,'roof')
for(const s of [-1,1])sd(s*3.714,.139,13.155,6.858,.52,2.035,lost,'roof',90)
table(sun.sub(-.611,-.272),lift,2.278,.868)
plate(sun.at(-.284,-.233),lift+.88)
jug(sun.at(-1.231,-.18),lift+.88,1.09)
chest(sun.sub(1.922,-1.949,90),lift,1.27)
sd(.74,1.458,lift,1.037,.446,.417,oak)
sd(.738,1.453,lift+.417,1.162,.533,.126,cloth)
sd(-1.574,-.817,6.841,2.47,1.624,.516,oak)
sd(-1.567,-.817,7.343,2.402,1.593,.178,linen)
sd(-1.302,-.817,7.513,1.747,1.605,.048,cloth)
// A dogleg to the hall's high end. Winding steps follow a surviving
// broken return. The flights up to the third floor are abbreviated.
const spiral=frame([-1.632,-2.744])
drum(spiral.center,-1.478,.177,9.791,dressed)
for(let i=0;i<20;i++) {
  const a=i*21.858-72
  make('box',polar(spiral.center,a,.642),.043+lift*(i/20),1.177,.479,.184,a,dressed)
}
wall(spiral.sub(-.98,.073,90),3.486,.713,-.525,5.954,[[-.631,.956,.032,2.076,.423],[.629,1.087,lift,5.497,.434]])
spiral.draw(.098,-1.297,.039,2.418,.52,.783)
spiral.draw(.098,-1.297,.819,2.41,.527,6.583,lost)
spiral.draw(-.973,1.188,lift-.206,2.668,1.316,.208,board)
// The tower's outer angle lights a landing by a small barred slot.
wall(spiral.sub(.709,4.102),2.978,1.271,-3.917,8.386,[[.318,.381,3.856,4.982,0]])
for(const x of [.168,.311])spiral.draw(x,4.612,3.845,.035,.061,1.154,iron)

// The companion tower has a broad batter and an unusually narrow interior.
// Leave the east arc open to short vaulted links in the present view.
const rt=frame(roundTower)
drum(roundTower,-5.87,5.336,4.282,stone,undefined,24)
drum(roundTower,-1.622,4.194,1.762,deep,undefined,24)
const sewer=frame(polar(roundTower,225,4.582),315)
for(let i=0;i<16;i++){
  const f=frame(polar(roundTower,i*22.5,4.604),90+i*22.5)
  wall(f,2.068,1.078,-1.615,.139,i===10?[[0,.874,-1.343,-.952,.257]]:[])
}
sewer.draw(0,-.24,-1.477,1.208,1.819,.146,dressed)
sewer.draw(0,.393,-1.449,.989,.204,.912,{...pitch,colour:'#241b19'})
const towerPanels=16
for(let i=0;i<towerPanels;i++) {
  const a=i*360/towerPanels
  const f=frame(polar(roundTower,a,4.267),a+90)
  const exposed=i>3&&i<15
  if(i===2||i===3)continue
  const width=1.816
  if(exposed) {
    const h=[0,0,0,0,12.38,12.45,12.25,12.877,12.897,12.278,12.602,11.644,9.682,7.014,2.416][i]
    const slit=i===7?[[.17,.329,7.762,8.036,0]]:i===10?[[0,.593,4.52,6.013,.391,8.233,9.423,.419]]:
      i===11?[[-.146,.686,10.816,11.441,.161]]:i===12?[[-.163,.482,1.758,3.318,.506]]:[]
    wall(f,width,1.341,.121,h,slit)
    fragment(f.center,h-.083,1.793,1.246,.277+.29*random(),f.a,remnant,true)
    f.draw(0,0,h-.009,1.812,1.347,13.138-h+.018,lost)
  } else f.draw(0,0,.124,1.812,1.342,13.024,lost)
  if(!(i%2))f.draw(0,-.03,13.751,1.193,.693,.746,lost)
}
drum(roundTower,13.091,4.948,.703,lost,.768,24)
drum(roundTower,12.972,4.713,.148,roof,undefined,24)
make('cone',roundTower,13.082,7.947,7.947,2.165,0,{...roof,sides:24})
for(const j of [5,6,7,8]) {
  const a=j*22.5
  const p=polar(roundTower,a,4.184)
  make('box',p,12.812,1.022,1.712,.218,a,slate)
  for(let i=0;i<3;i++)make('box',polar(roundTower,a,5.331),-3.775+.655*i+.335*(j%2),.157,.419,.579,a,
    {...salvaged,colour:'#a99279'})
}
const flue=frame(polar(roundTower,157.5,3.622),247.5)
hearth(flue.sub(.17,0),tiers[1],.922,1.304)
flue.draw(.17,-.531,8.11,1.126,.791,.436)
for(const z of tiers)drum(roundTower,z-.179,3.961,.179,board,undefined,24)
// Leave the end of the shaft south of the landing, so a person can
// turn west from each passage and enter the usable part of the tower.
rt.draw(1.697,-.593,.111,1.732,4.79,12.79,lost)
rt.draw(2.816,-.231,.183,.579,4.853,12.74,lost)
for(const z of tiers)rt.draw(2.297,-.731,z,.95,.866,.451,oak)
const link=frame([-12.211,.904])
// The first-floor prop belongs to repairs. Two of three passages have
// a small light out into the angle. Keep them open in both views.
wall(link.sub(0,.993),3.315,1.059,-3.19,12.917,[[.071,.331,4.437,5.287,0,7.807,8.641,0]])
const turnIn=link.sub(-.955,-1.128)
wall(link.sub(0,-1.128),3.305,.943,.117,11.105,[
  [-.955,1.226,.126,1.98,.61,lift,5.387,.518,6.841,8.716,.534,tiers[2],11.105,0]
])
for(const z of [lift,tiers[1],tiers[2]]) {
  link.draw(0,0,z-.221,3.378,1.779,.222,stone)
  link.draw(0,0,z+1.881,1.548,3.387,.814,stone,'arch',90)
}
const repair={...remnant,material:'coursed',colour:'#e5cfa7'}
link.draw(.355,.277,lift,.749,.755,2.476,repair)
link.draw(.361,.104,lift+2.124,.971,1.121,.477,repair)
wall(link.sub(0,-1.128),3.305,.943,11.105,12.997,[[-.955,1.226,11.105,12.101,.517]],lost)
link.draw(.241,.002,12.927,3.932,2.816,.435,roof)
// A separate pent-roofed latrine turret on the west curtain.
const lat=frame([-19.427,-10.583],-90)
wall(lat,3.621,1.247,-5.19,8.02,[[.021,.711,-2.327,-1.891,.424],[.714,.239,4.316,5.114,0]])
pointed(lat.sub(0,-.692),.746,-1.87,.398,.089)
for(const s of [-1,1])lat.draw(1.46*s,1.51,-5.21,.773,2.781,13.289)
slope(lat.at(0,-.737),lat.at(0,2.389),7.914,8.719,3.898,.26,slate)
lat.draw(0,.915,-2.485,1.16,.196,1.148,{...pitch,colour:'#241b19'})
lat.draw(0,-.27,-2.491,1.051,2.025,.166,dressed)
lat.draw(0,2.351,-5.258,3.553,.715,5.326,stone)
for(const z of [.069,lift])wall(lat.sub(0,2.414),3.409,.776,z,z+3.479,[[.026,.929,z,2.013+z,.332]])
// Former range beyond a broken first floor window. Partial scarp in the park.
const range=frame([-16.996,-18.118],-88)
range.draw(0,0,-5.084,15.637,1.491,5.064,deep)
wall(range,15.638,1.497,-.02,7.967,[[-4.981,1.461,4.189,5.996,.566],[.295,1.448,4.162,5.967,.651],[5.061,1.42,4.116,5.93,.637]],lost)
range.draw(-6.691,0,-.073,2.277,1.448,8.676,salvaged)
range.draw(-4.798,0,-.049,1.777,1.451,4.183,salvaged)
range.draw(-5.479,.034,6.353,.696,1.302,1.242,salvaged)
cracked(range.sub(-6.566,0),2.364,1.412,8.477,4,.718)
range.draw(0,7.046,-.514,15.435,1.029,.89,stone)
wall(range.sub(0,7.046),15.489,1.028,.371,7.907,[[.825,1.315,.371,2.295,.488],[-3.976,1.189,4.285,5.952,.451]].sort((a,b)=>a[0]-b[0]),lost)
range.draw(7.314,3.626,-.496,1.243,7.754,8.317,lost)
range.draw(-.018,3.692,lift-.17,15.423,6.751,.178,board)
range.draw(0,3.566,7.733,15.599,7.659,2.433,roof,'roof')
range.draw(-7.295,3.626,-.496,.927,7.761,8.284,lost)
for(const x of [-7.484,7.484])range.draw(x,3.566,7.681,7.526,.611,2.477,lost,'roof',90)
bar(range.at(-7.391,.652),rt.at(-1.379,-4.2),-1.911,1.431,9.667,lost)
bar(range.at(-7.357,6.845),rt.at(3.831,-2.111),-1.724,1.233,8.112,lost)
// Trial ascent to the motte. The actual extent of enclosure in the south
// remains open to question. Avoid extending the present park boundary.
const climb=[range.at(7.258,0),[-20,-39.67],[-19.628,-44.178],lAt(-4.163,2.709)]
for(let i=0;i<3;i++) {
  const f=line(climb[i],climb[i+1]),top=[5.712,6.858,8.114][i]
  f.draw(0,0,-2.004,f.length+.5,1.594,top+2.003,lost)
  f.draw(0,0,top-.03,f.length+.512,1.724,.171,edge)
}

// A thin cross-wall narrows to a plausible internal gateway. Its alignment
// approaches the lower wing without treating the park wall as a survey.
for(const i of [0,2,3]) {
  const f=line(route[i],route[i+1]),h=i?1.013:2.873
  f.draw(0,0,-.48,f.length+.21,1.423,h+.48,stone)
  f.draw(0,0,h,f.length+.21,1.425,4.44-h,lost)
  if(i===0)cracked(f,f.length,1.387,h-.02,9,.419)
  else f.draw(0,0,h-.04,f.length+.139,1.573,.167,remnant)
}
const division=line(route[1],route[2])
division.draw(0,0,2.605,division.length,1.443,.791,lost,'arch')
division.draw(0,0,3.396,division.length,1.449,1.067,lost)
for(const s of [-division.length/2,division.length/2])division.draw(s,.419,-.257,.611,2.826,1.905)
drum([2.418,-17.27],-.373,1.324,2.237,stone,.567,15)
drum([2.418,-17.27],1.853,1.312,3.694,lost,.562,15)
make('cone',[2.418,-17.27],5.531,2.986,2.986,1.454,0,roof)
// A buried room with a descending stair, short lobby and shouldered light.
// Leave its later context legible. No complete Mill Street tower assumed.
const cell=cellar.draw,ca=cellar.at
cell(0,.129,-4.793,7.256,13.416,1.473,deep)
for(const s of [-1,1])cell(3.211*s,0,-4.447,1.036,13.42,4.871)
cell(0,-6.104,-4.449,6.883,1.225,4.872)
cell(0,-.793,-1.946,5.466,9.981,1.639,stone,'arch')
cell(0,-.871,-.324,6.951,10.142,.494,stone)
wall(cellar.sub(0,4.16),6.823,.93,-3.415,.494,[
  [-1.193,1.176,-3.319,-1.513,.417],[1.089,.929,-2.415,-1.197,0]
])
for(const s of [-1,1]) {
  cell(1.089+s*.386,4.653,-1.565,.214,.977,.383,dressed)
  cell(1.089+s*.249,4.603,-1.379,.235,.987,.204,dressed)
  cell(1.089+s*.493,4.652,-2.47,.151,.221,1.223,dressed)
}
cell(1.089,4.643,-1.223,1.397,.441,.179,dressed)
cell(1.089,4.603,-2.54,1.259,.468,.174,dressed)
cell(0,5.921,-3.961,6.764,3.021,.892,floor)
cell(0,7.876,-4.328,2.431,5.582,1.127,deep)
stair(cellar.sub(0,6.143),1.89,16,5.679,-3.066,.143,dressed)
for(const s of [-1,1]) {
  cell(1.379*s,10.042,-3.514,.816,4.972,3.734,stone)
  cell(1.112*s,7.749,.209,.063,.076,.927,rail)
  cell(1.112*s,11.477,.209,.061,.061,.894,rail)
  cell(1.112*s,9.613,1.085,.073,3.808,.073,rail)
}
cell(0,11.969,-.382,2.157,.768,.528,dressed)
cell(0,11.974,.145,2.961,.082,1.092,rail)

cell(0,-.579,.059,6.967,12.591,4.453,lost)
cell(0,-.546,4.502,7.04,12.779,2.531,roof,'roof',90)
for(const p of [[8.92,-16.93],[21.39,-15.28],[9.882,-24.565],[12.921,-29.677],[8.118,-34.72]]) {
  const q=frame(p,19)
  q.draw(0,0,-.131,3.5,1.531,.144,worn)
}

// The lodge is a separate listed building. Keep its round corner turrets
// and banding distinct from the angular turrets and slate of the lower wing.
const red={material:'coursed',colour:'#8b6254',phase:'present'}
const pale={...red,colour:'#d2c2a1'}
const panes={material:'glass',colour:'#354853',phase:'present'}
const white={material:'plaster',colour:'#d4ccae',phase:'present'}
const ld=lodge.draw
const sill=6.472
ld(0,0,.016,13.112,7.214,15.428,red)
for(const level of [sill+.31,10.763,14.58])ld(0,0,level,13.23,7.334,.221,pale)
for(const side of [-1,1])for(const end of [-1,1]) {
  const p=lAt(end*6.424,side*3.531)
  drum(p,2.718,.657,13.382,red)
  for(const z of [10.768,14.577,16.064])drum(p,z,.697,.233,pale)
}
for(const i of [-1,1]) {
  for(let j=0;j<6;j++)ld((j-2.5)*1.942,3.322*i,15.414,.976,.566,.609,red)
  for(let j=0;j<3;j++)ld(6.32*i,(j-1)*1.828,15.396,.527,.895,.623,red)
}
function casement(f,z,w=1.42,h=2.092,full=true) {
  const {draw}=f
  draw(0,0,z,w+.24,.155,h+.189,pale)
  draw(0,-.087,z+.124,w,.097,h-.074,panes)
  if(full)draw(0,-.163,z+.098,.098,.091,h-.042,white)
  if(full)draw(0,-.159,z+h*.682,w,.094,.099,white)
}
for(const s of [-1,1]) {
  for(const x of [-4.134,.024,4.11])for(const z of [7.412,11.552])
    casement(lodge.sub(x,s*3.598,s<0?0:180),z,1.42,2.092,s>0)
}
casement(lodge.sub(-6.538,0,-90),11.644)
casement(lodge.sub(6.529,0,90),11.514)
const entry=lodge.sub(-7.491,0,-90)
entry.draw(0,.452,6.33,3.879,1.37,3.505,red)
entry.draw(0,-.243,6.44,1.579,.129,2.473,panes)
for(const s of [-1,1])entry.draw(.987*s,-.451,6.412,.449,.647,2.565,pale)
entry.draw(0,-.454,8.941,2.377,.639,.677,pale,'arch')
entry.draw(0,-.011,9.768,4.046,1.641,.221,pale)
entry.draw(0,-.815,4.04,3.926,1.517,2.41,remnant)
ld(-9.716,1.001,6.017,3.024,5.076,.382,remnant)
ld(-10.341,4.598,5.926,2.146,2.359,.447,{...worn,phase:'present'})
// Twin gable fragments distinguish the earlier projection. The squinch
// bridges the re-entrant angle beside the cross-wall.
const wing=lodge.sub(13.641,0)
const wd=wing.draw
wd(-1.754,0,-1.742,9.657,6.298,9.191,red)
for(const s of [-1,1]) {
  drum(wing.at(3.114,s*3.07),-.379,.558,8.306,red,undefined,8)
  drum(wing.at(3.114,s*3.07),7.881,.601,.222,pale,undefined,8)
  for(const x of [-4.844,-1.799,1.135])for(const z of [.914,4.651])
    casement(wing.sub(x,s*3.152,s===1?180:0),z,1.118,1.691,z<2&&s>0)
  if(s>0)wd(3.057,0,7.361,.733,6.299,2.514,red,'roof')
  wd(4.735,2.439*s,-.397,4.216,.851,s>0?5.991:3.889)
  wd(4.737,2.439*s,s>0?5.594:3.492,4.227,.853,s>0?1.244:3.346,lost)
  wd(3.465,s*.752,5.86,.082,.883,2.66,panes)
  wd(3.495,s*.749,7.887,.987,.165,.829,pale,'arch',90)
}
wd(-1.697,0,7.449,10.276,6.761,2.502,cover,'roof')
wd(3.273,0,-.412,1.485,5.763,7.253,lost)
wd(4.594,0,6.817,3.078,5.957,1.818,roof,'roof')
const squinch=wing.sub(6.309,3.142,-61)
squinch.draw(-.861,0,-.543,.595,.886,3.623,deep)
squinch.draw(.881,0,-.541,.593,.875,3.619,deep)
squinch.draw(0,0,3.034,2.227,.894,1.043,dressed,'arch')
pointed(squinch.sub(0,.459),1.562,3.111,.889,.14)
squinch.draw(0,0,4.061,2.222,.897,1.044,stone)
// Provisional medieval crown. Keep a restrained silhouette against the sky.
for(const [r,z,h] of [[9.026,4.118,2.422],[8.267,6.469,.61],[7.43,7.057,.34]])
  drum(lodge.center,z,r,h,{material:'grass',colour:'#797f57',phase:'past'},undefined,29)
drum(lodge.center,7.32,5.728,10.13,lost,1.531,28)
ld(0,5.685,8.71,1.245,.176,2.026,{...beam,colour:'#493427'})
for(const s of [-1,1])ld(.69*s,5.661,8.705,.188,.277,2.17,edge)
ld(0,5.612,10.688,1.758,.289,.634,edge,'arch')
stair(lodge.sub(0,8.17,180),1.346,7,2.38,6.512,8.74,oak)
drum(lodge.center,17.294,5.783,.226,edge,.876,28)
drum(lodge.center,17.494,5.741,.939,lost,.86,28)
for(let j=0;j<12;j++) {
  const a=j*30
  make('box',polar(lodge.center,a,5.314),18.397,.846,1.434,.69,a,lost)
  if(j%2===0)make('box',polar(lodge.center,a,5.709),13.421,.095,.298,1.434,a,{...pitch,phase:'past'})
}
make('cone',lodge.center,17.439,9.823,9.823,3.669,0,{...roof,sides:28})

// A few roof groups suggest scale and the direction of the borough.
// No plot or individual private building is modelled.
for(const [x,y,a,w,d] of [[-18,58,6,10,7],[19,57,17,11,6],
 [58,19,19,9,6],[69,15,17,11,6],[71,33,19,10,7],[73,43,41,9,6],
 [49,62,46,14,8],[8,68,46,8,5]]) {
  const f=frame(local([x,y]),a-turn)
  const z=ground([x,y]),eaves=z+3.64+w*.13
  f.draw(0,0,z-4.971,w,d,eaves-z+4.971,{material:'plaster',colour:'#c6b4a2',pastColour:'#cfbc93'})
  f.draw(0,0,eaves-.06,w+.61,d+.644,2.939,{material:'slate',colour:'#706b66',pastColour:'#a78459'},'roof')
  for(const t of (x>65?[1]:[-1,1]))f.draw(w*.264*t,-d*.5,eaves-2.156,1.1,.137,1.342,{...pitch,colour:'#514841'})
  f.draw(2.47,0,eaves+.514,.828,.89,3.159,salvaged)
}

// Positions are on both the restored and modern route. In a ruin some
// points hang in the void left by a missing floor. These are virtual views.
const views=[
 ['spur',[-105,-46,68],[9.572,-22,3.56]],
 ['rebate',localPoint(gate,-4.419,25.67,1.866),localPoint(gate,-.372,11.26,3.586)],
 ['chamber',localPoint(gate,-1.664,4.971,5.255),localPoint(gate,2.043,6.395,5.131)],
 ['memory',[12.513,-38.69,2.364],[13.145,-9.541,4.496]],
 ['corbels',[21.514,-7.257,5.114],[11.127,-2.796,6.252]],
 ['stores',[-8.64,-5.962,1.633],[-.64,-5.97,1.782]],
 ['arches',[-5.849,-19.07,3.075],[-5.914,1.381,6.489]],
 ['seat',[-4.112,1.531,5.082],[-8.923,6.311,5.14]],
 ['passage',[-8.422,.602,4.814],[-11.957,1.104,4.793]],
 ['flue',[-29.724,4.712,8.476],[-18.86,-1.724,9.672]],
 ['outlets',[-28.479,-12.161,-.212],[-19.027,-8.737,-1.013]],
 ['angle',[12.619,-40.173,1.771],[4.319,-43.939,3.593]],
 ['steps',localPoint(cellar,.047,9.781,.57),localPoint(cellar,.072,4.969,-2.321)],
 ['lodge',[-53.332,-21.714,14.56],[-11.486,-50.251,8.388]]
].map(([key,eye,look])=>({key,eye:pos(eye,eye[2]),look:pos(look,look[2])}))
const scene={finish:'castle',terrain:true,ground:turf.colour,parts,glazing,views,groves}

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
 ['entrance',gAt(0,11.84),.14],['entrance',gAt(-2.258,12.239),3.961],
 ['entrance',gAt(0,11.86),2.31],
 ['spur',[-16,-4],14.079],['spur',[-7,6.6],15.521],['spur',lAt(0,0),21.211],
 ['rebate',gAt(-2.258,12.239),3.961],['rebate',gAt(.181,12.136),1.754],
 ['rebate',gAt(-1.492,hoist+.074),.133,'past'],
 ['chamber',gAt(1.911,5.573),4.611],['chamber',gAt(2.245,7.987),5.531],
 ['chamber',gAt(4.124,8.371),5.538],
 ['memory',[12,-11.48],5.221],
 ['corbels',[13.454,-1.773],7.672],['corbels',[13.249,-1.321],4.659],
 ['stores',high.at(.274,1.194),1.575],['stores',high.at(-2.526,1.057),1.481],
 ['arches',[-6.422,6.852],1.545,'present'],['arches',[-5.716,6.854],5.462,'present'],['arches',[-7.173,6.862],11.527,'present'],
 ['arches',frontSun.at(-.387,-.872),1.823,'past'],
 ['seat',[-9.028,6.322],5.082],['seat',[-8.764,5.194],4.259],
 ['passage',link.at(.873,.021),4.263],['passage',link.at(.737,.208),5.119],
 ['flue',flue.at(.178,-1.472),7.908],['flue',flue.at(.065,-1.447),12.863],
 ['outlets',sewer.at(0,-.667),-1.122],['outlets',lat.at(.026,-.847),-1.929],
 ['angle',squinch.at(.013,.622),3.537],
 ['steps',ca(-1.174,4.825),-2.195],['steps',ca(1.087,4.811),-1.717],
 ['steps',ca(1.469,5.203),-1.387],['steps',ca(.708,5.203),-1.388],
 ['steps',ca(.106,7.021),-2.43],
 ['lodge',lAt(-7.316,2.71),12.64],['lodge',lAt(.39,3.871),11.731,'present'],
 ['lodge',lAt(-4.434,5.133),15.718,'past']
]
const routes=[
 ['gate',gAt(0,21.01),gAt(0,-5),.058],
 ['court',gAt(0,-5),[26.45,-21.911],0],
 ['inside',[26.45,-21.911],[-5.288,-22.08],0],
 ['inner',[-5.288,-22.08],[-6.375,-3.39],0],
 ['stores',[-6.375,-4.895],[3.17,-4.895],.092],
 ['cellar',[-6.379,-3.512],[-6.379,4.795],.071],
 ['door',[-.61,-3.062],[2.071,-3.062],lift+.174,'past'],
 ['platform',gAt(-1.438,1.333),gAt(-1.438,-2.225),lift+.04,'past'],
 ['low end',[24.96,-2.862],[29.323,-2.862],lift+.047,'past'],
 ['porch',[24.222,-11.175],[24.222,-7.661],lift+.042,'past'],
 ['hall',[3.431,-5.07],[24.611,-5.07],lift+.172,'past'],
 ['solar',[-3.287,-.321],[-3.287,-2.66],lift+.048,'past'],
 ...tiers.flatMap((z,i)=>{
   const path=[[-7.669,.921],turnIn.at(0,1.145),turnIn.at(0,-.964),turnIn.at(-1.953,-.964),[-15.119,-3.432]]
   return path.slice(1).map((p,j)=>['link '+(i+1)+' leg '+(j+1),path[j],p,z+.014,'past'])
 }),
 ['dark',ca(-1.192,5.437),ca(-1.192,2.463),-3.055],
 ['steps',ca(-.71,5.77),ca(.67,5.77),-3.055]
]
// Sample the two wall planes, turning positions and the high and low
// endpoints of the house. Half a metre of lateral spread is included in
// the clearance checks. Only the routes listed here are tested.
for(const era of ['past','present']) {
  const active=footprintIndex(parts.filter(p=>!p.phase||p.phase===era))
  const clear=(p,label)=>{
    const hit=obstacles(active,p)
    assert(!hit,era+' '+label+' at '+p+' blocked by '+JSON.stringify(hit))
  }
  for(const [key,p,q,z,phase] of routes) {
    if(phase&&phase!==era)continue
    const f=line(p,q)
    for(const side of [-.269,0,.269])for(let i=0;i<=80;i++) {
      const c=f.at(f.length*(i/80-.5),side)
      for(const h of [.121,1.091,1.739])clear(pos(c,z+h),key)
      if(key.startsWith('link ')){
        clear(pos(c,z+1.848),key+' headroom')
        assert(obstacles(active,pos(c,z-.073)),key+' unsupported floor')
      }
    }
  }
  const entrance={key:'entrance',...tours.abergavenny.entrance}
  for(const view of [entrance,...views]) {
    const {key,eye,look}=view
    for(const factor of [1,1.06,1.13]) {
      const start=eye.map((x,i)=>mix(look[i],x,factor))
      for(let i=0;i<47;i++)clear(start.map((x,j)=>mix(x,look[j],i/61)),key+' axis')
      for(const [name,p,z,phase] of checks) {
        if(name!==key||phase&&phase!==era)continue
        const point=pos(p,z),{x,y}=screen(view,point,factor)
        assert(Math.abs(x)<.914&&Math.abs(y)<.804,key+' outside frame '+[x,y])
        for(let i=0;i<105;i++)clear(start.map((x,j)=>mix(x,point[j],i/105)),key+' detail')
      }
    }
  }
  const wallAt=(p,z)=>!!obstacles(active,pos(p,z))
  // Look up through the broken centre and out along the passage. Keep
  // the changing approach above solid support and below the visitors.
  assert.equal(wallAt(gAt(0,11.2),4.02),era==='past','missing centre of the gate arch')
  for(const s of [-1,1]) {
    assert(wallAt(gAt(s*1.12,11.22),3.345),'unseated springer')
    assert(wallAt(gAt(s*1.18,11.22),4.02),'missing spandrel')
    assert.equal(wallAt(gAt(s*2.1,15),-.26),era==='present','grass over the ditch')
    for(let y=10.51;y<=22;y+=.05)
      assert(ground(world(gAt(s*5,y)))>-.293,'exposed bank end')
  }
  for(let y=11.6;y<=31;y+=.1)for(const x of [-1.25,0,1.25]) {
    const p=gAt(x,y)
    // The moving leaf needs a narrow seam at both ends.
    const seam=era==='past'&&((y>11.775&&y<hinge)||(y>tip&&y<start))
    assert(seam||wallAt(p,.019),'gap in the approach at '+[era,x,y])
    for(const z of [.16,1.76,2.36])clear(pos(p,z),'approach')
  }
  if(era==='present'){
    const [x,y,z]=entrance.eye
    const standing=z-base-pathTop
    assert(standing>1.5&&standing<1.85&&obstacles(active,[x,y,base+pathTop-.015]),'opening eye height')
  }
  assert.equal(wallAt([6.774,-5.01],lift-.067),era==='past','hall floor')
  assert.equal(wallAt([8.721,-9.851],5.722),era==='past','inner elevation')
  assert.equal(wallAt(link.at(.366,.148),4.273),era==='present','passage repair')
  assert.equal(wallAt(face.at(-.464,.05),1.641),era==='past','cellar breach')
  assert.equal(wallAt(lAt(.38,1.07),11.375),era==='present','lodge on the summit')
}
// Sweep the timber envelope through a quarter turn, omitting only the
// moving leaf, its iron straps and the line. At rest the outer end lands
// on the fixed transom. Check the seam, opposing cheeks and head stop.
assert(hoist<tip&&hoist>hinge&&leafLength+sillTop<lipBottom)
assert(Math.hypot(leafLength,boardDepth)<start-hinge)
assert(hinge>11.766&&hinge+boardDepth<12.061&&leafWidth/2<1.685)
const fixed=footprintIndex(parts.filter(p=>p.phase!=='present'&&!moving.has(p)))
for(let a=0;a<=90;a+=3)for(const x of [-1.67,-1.5,0,1.5,1.67]) {
  for(const depth of [-.024,0,boardDepth])for(let j=0;j<=36;j++) {
    const u=leafLength*j/36
    const p=gAt(x,hinge+u*cos(a)+depth*sin(a))
    const z=sillTop+u*sin(a)-depth*cos(a)
    const found=obstacles(fixed,pos(p,z))
    assert(!found,'Leaf obstruction '+[a,x,depth,j]+' '+JSON.stringify(found))
  }
}
for(const x of [-1.49,0,1.49])
  assert(obstacles(fixed,pos(gAt(x,tip-.066),sillTop-boardDepth-.016)),'Unseated leaf')
const distanceTo=p=>line(gate.at(0,5.667),p).length
assert(distanceTo(lodge.center)>71&&distanceTo(lodge.center)<86)
assert(distanceTo(sun.center)>38&&distanceTo(sun.center)<46)
assert(distanceTo(cellar.center)>52&&distanceTo(cellar.center)<65)
assert(line(sun.center,rt.center).length>9&&line(sun.center,rt.center).length<12)
assert(Math.abs(front.center[1]+1.28/2+1.214+8)<.1&&Math.abs(2*rear.center[0]-28)<1.04)
assert(ground(world(lodge.center))>6.19&&ground(world(wing.center))<-.08)
for(let v=11;v<=21;v+=.139)for(const x of [-1.41,0,1.41])
  assert(ground(world(gAt(x,v)))<-.063,'bridge meets ground')
for(let i=0;i<16;i++)for(const x of [-.731,0,.731]){
  const c=ca(x,6.143+5.679*(i+.5)/16)
  assert(ground(world(c))<mix(-3.066,.143,(i+1)/16)+.001,'stair in turf '+i)
}
for(const p of [lAt(-6.842,-1),lAt(-6.842,1),lAt(-7.977,0)])assert(ground(world(p))<6.452)
// Sample the aprons well beyond the inner faces. A drain must stay
// below the cut masonry without grass rising through its throat.
for(const [drain,invert] of [[sewer,-1.343],[lat,-2.327]])
  for(const x of [-.4,0,.4])for(let v=-2;v<1.02;v+=.14)
    assert(ground(world(drain.at(x,v)))<invert-.31,'Drain blocked')
for(let m=-11;m<=-8.4;m+=.24)for(const k of [-1.3,0,1.3])
  assert(Math.abs(ground(world(lAt(m,k)))-6.33)<.18,'Lodge landing')
for(let k=.1;k<=23.61;k+=.31) {
  const m=-10.572+.341*Math.max(0,k-5)
  const grade=6.33-6.57*ramp(4.74,23.8,k)
  assert(Math.abs(ground(world(lAt(m,k)))-grade)<.485,'Approach grade '+k)
}
assert(parts.length<=1500)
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
console.log('Abergavenny ·',parts.length,'parts,',views.length,'pairs,',checks.length,'details,',routes.length,'routes and phase checks')
