// Castell Weble, about 1500. Evidence and caveats in sites/weobley/README.md.
// Original dimensions and trial levels. The main frame faces a little north of east.
// The origin for height is the west entrance. Site grid centred within the court.
import { pane } from './glazing.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide, siteRecord } from '../community/content.mjs'

const glazing=[]
const dir = new URL('../../sites/weobley/',import.meta.url)
const path = name => new URL(name,dir)
const parts = []
const base=49, turn=7, rad=Math.PI/180
const cos=a=>Math.cos(a*rad), sin=a=>Math.sin(a*rad)
const rnd=x=>Math.round(x*1000)/1000
const world=([x,y])=>shift([0,0],x-10,y,turn)
const local=([x,y])=>shift([10,0],x,y,-turn)
const pos=(p,z)=>[...world(p),base+z].map(rnd)
const shift=([x,y],u,v,a=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a)]
const polar=(p,a,r)=>shift(p,r,0,a)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(t,1))
const smooth=t=>t*t*(3-2*t)
const ramp=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
let seed=1500
const random=()=>((seed=Math.imul(1103515245,seed)+12345)>>>0)/4294967296
const stone={material:'coursed',colour:'#88857c',pastColour:'#b9ad94'}
const dressed={material:'coursed',colour:'#baa98b',pastColour:'#ddca9f'}
const deeper={material:'stone',colour:'#7b786e',pastColour:'#928377'}
const lost={material:'coursed',colour:'#b6a894',phase:'past'}
const cap={material:'coursed',colour:'#c9b59a',phase:'past'}
const remnant={colour:'#888877',phase:'present'}
const lichen={colour:'#787963',phase:'present'}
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

const slate={material:'slate',colour:'#917d63',pastColour:'#756b5f'}
const freestone={material:'coursed',colour:'#aa8468',pastColour:'#bd9072'}
const pitch={colour:'#554540',material:'stone'}
const cloth={material:'plaster',colour:'#9c3b34',phase:'past'}
const linen={material:'plaster',colour:'#e4decb',phase:'past'}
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
function bottle(p,z,scale=1,handleAngle) {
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
function cornice(f,w,z,n,add=true) {
  f.draw(0,0,z,w,.37,.155)
  for(let i=0;i<n;i++) {
    const x=w*((i+.5)/n-.5)
    f.draw(x,.074,z-.229,.238,.389,.241,i%4===0?freestone:stone)
  }
  if(add) {
    f.draw(0,.212,z+.149,w,.704,.924,lost)
    const count=Math.ceil(n/2.7)
    for(let i=0;i<count;i++)f.draw(w*((i+.5)/count-.5),.212,z+1.073,w/count*.573,.705,.917,lost)
  }
}
function cracked(f,w,d,z,n,height=.51) {
  n=Math.max(3,Math.ceil(n*.61))
  const size=w/n
  for(let j=0;j<n;j++) {
    const p=f.at(size*(j+.5-n/2),.014*random())
    fragment(p,z-size*.067,size+.052,d*(.86+.15*random()),height*(.48+random())+size*.067,
      f.a+random()*3-1.5,j%4===2?lichen:remnant)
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

// The fall below the scarp is steep. At the marsh the gradients become
// very slight. Separate creeks meet a broad tidal reach to the north.
// Small coastal features and the physical distances are illustrative.
const hall=frame([9.38,11.83],-11), solar=hall.sub(-9.984,-5.263)
const gate=frame([0,0],4), porch=hall.sub(2.37,-7.221)
const guest=frame([21.54,.507],-3), chapel=frame([14.66,-13.1],0)
const sw=frame([4.91,-11.92],0)
const sy=2.52, fy=4.138, kitchen=-.48, cellar=-1.384
function relief(e,n) {
  const [x,y]=local([e,n])
  const radius=Math.hypot(e,n)
  const foam=.7*sin(6*e+11*n)+.483*cos(19*e-8*n)+.25*cos(e*23+n*21)
  const coast=153+14*sin(e*2.6)+9*cos(e*6)+foam*3.13
  const waterline=ramp(coast-19,coast+5,n)
  const centre=9+9*sin(3.65*n)+3*cos(10*n)
  let tidal=1.12+.22*foam+.321*sin(7*e-5*n)
  const notch=(width,x)=>ramp(width+2,width*.26,Math.abs(x))
  tidal-=2.36*notch(6.3+(n-95)*.093,e-centre)
  tidal-=2.49*notch(4.55,e+.914*(n-92)-26+8*cos(n*6))
  tidal-=1.91*notch(3.75,n-113+e*.397+8*sin(5*e))
  tidal-=2.15*notch(5.33,e-57-8*sin(8*n)+3*cos(4*n))
  tidal-=1.83*notch(4.16,n-151-e*.194+7*cos(6.4*e))
  tidal-=2.1*notch(4.5,e-108-9*sin(6.46*n))
  tidal-=1.8*notch(5.5,e+121+12*cos(5.54*n)+3*foam)
  const marsh=mix(tidal,-1.91,waterline)
  const rise=ramp(19,126,radius)
  const surface=base-.062+rise*(2.19*foam+7.13*cos(e+1.09*n)+6.13*sin(2.36*e-.83*n))
  const toe=81+8*cos(1.24*e-17)+5.1*sin(e*4.34+n*2.25)
  const brow=20+1.213*sin(4.91*e)+ramp(16,43,Math.abs(e))*(7*sin(4*e)-9)
  const eroded=n+(.727*foam+3.14*sin(2*e+9*n))*ramp(17,46,n)
  const slope=ramp(brow,toe,eroded)
  let z=mix(surface,marsh,slope)
  z-=3.6*ramp(16,25,e)*ramp(-22,0,n)*(1-ramp(27,47,e))*(1-ramp(16,65,n))
  // Retain a shallow western hollow and the narrow entrance causeway.
  const ditch=ramp(14,8,-x)*ramp(3,6,-x)*ramp(19,9,Math.abs(y))
  z-=1.87*ditch*(1-ramp(3.21,1.04,Math.abs(y-.07*x)))
  const [u,v]=shift([0,0],x-hall.center[0],y-hall.center[1],11)
  // Align changes in level with actual wall thickness. Where a cellar
  // meets the hillside, substantial built floors retain the deep edge.
  const cut=(x,x1,x2)=>ramp(x1-1.4,x1,x)*(1-ramp(x2,x2+1.4,x))
  z=mix(z,base-.866,cut(u,-7.03,7.06)*cut(v,-4.55,4.6))
  z=mix(z,base-1.89,cut(u,-13.82,-6.271)*cut(v,-10.52,-.014))
  z=mix(z,base-.263,cut(u,-1.05,13.95)*cut(v,-9.21,-4.667))
  // Leave the kiln against the bank, not raised on an exposed pedestal.
  z=mix(z,base-.16+.13*foam,1-ramp(2.23,5.15,Math.hypot(x-27.363,y+6.125)))
  z+=.08*foam*ramp(16,40,-n)
  return z
}
const step=1.81,size=257
const terrain={size,step,crs:'EPSG:27700',east:247820,north:192730,datum:0,
  source:'Original study at the public listing 11534. Relative levels, compressed salt marsh and conjectural tidal creeks. No surveyed elevations.',
  licence:'Beyond the Ruins · CC BY-SA 4.0',heights:[]}
for(let v=128;v>=-128;v--)for(let u=-128;u<=128;u++)
  terrain.heights.push(rnd(relief(u*step,v*step)*ramp(128,112,Math.max(Math.abs(u),Math.abs(v)))))
function ground([x,y]) {
  const X=x/step,Y=y/step,u=Math.floor(X),v=Math.floor(Y)
  const h=(a,b)=>terrain.heights[257*(128-b)+128+a]-base
  return mix(mix(h(u,v),h(u+1,v),X-u),mix(h(u,v+1),h(u+1,v+1),X-u),Y-v)
}
make('floor',local([0,935]),-base-.39,2410,1731,.764,-turn,tide)
const groves=[[-94,6,26,6],[-72,21,24,5],[-32,17,12,5],[-25,26,13,4],
  [-12,28,11,5],[18,23,9,6],[29,12,10,6],[33,25,17,7],[47,4,13,6],
  [48,-12,15,7],[78,-7,25,7],[78,26,32,7],[112,13,37,6],[-126,22,31,5],
  [-144,4,36,6],[136,-64,38,7],[-48,-33,17,5],[-32,-51,18,7],[42,-42,17,6],
  [56,-61,12,5],[-12,-78,15,6],[68,-76,18,6],[-97,-53,19,6],[167,8,32,6],
  [-36,-17,13,5],[-43,-16,8,4],[-24,-31,8,3],[10,-33,8,4],[20,-27,8,4],
  [-24,-13,6,3],[-31,-24,8,5],[9,-47,9,5],[-18,-25,5,3],[-178,31,42,7],[195,8,36,7],[142,-117,32,7],[-163,-91,37,6]]
// The modern drainage bank is an impression of a later change to the flats.
for(let i=-5;i<=5;i++) {
  const x=i*24
  make('column',local([x,115+6*sin(2*x)]),.19-base,30.92,3.87,1.72,11*cos(2*x)-turn,
    {colour:'#808653',material:'grass',phase:'present',sides:15})
}

// West passage beneath a heated room. Compare the modest lancets, the
// corbels, the missing connecting wall and the surviving exterior slot.
const g=gate.draw
g(-4.65,0,-1.643,8.393,2.42,1.695,deeper)
g(-6.368,0,.047,10.339,2.956,.027,track,'floor')
g(0,0,-.446,5.859,5.652,.501,deeper,'floor')
g(4.087,0,-.17,3.823,2.49,.188,track,'floor')
for(const s of [-1,1]) {
  const f=gate.sub(s*2.39,-1.64,s*90)
  const dx=1.64*s
  wall(f,9.56,1.049,-1.94,4.038,[[dx,2.188,.054,2.26,1.778]])
  const lights=[[dx,.46,5.26,6.26,.381],[-s*1.01,.44,4.935,5.866,0]]
  lights.sort((a,b)=>a[0]-b[0])
  if(s<0) wall(f,9.56,1.049,4.038,8.84,lights)
  else {
    wall(f.sub(0,-.347),9.56,.355,4.038,8.84,lights)
    wall(f.sub(0,.177),9.56,.694,4.038,8.84,[lights[0],[dx,1.476,4.179,6.263,.725]])
    for(const side of [-1,1]) {
      f.draw(dx+side*.552,.162,fy,.362,.736,.447,dressed)
      f.draw(dx+side*.108,-.239,5.242,.028,.047,1.063,{material:'metal',colour:'#473c32'})
    }
  }
  const over=f.sub(dx,0)
  over.draw(0,-.527,5.146,.73,.313,.129,dressed)
  surround(over.sub(0,-.527),.464,5.25,6.279,.091)
  surround(over.sub(0,-.517),2.19,.047,2.29,.149,s<0?dressed:stone)
  pointed(over.sub(0,-.568),2.29,2.24,1.582,.164,s<0?dressed:stone)
  cornice(f.sub(0,-.547),9.59,8.699,12)
  cracked(f,9.56,1.049,8.828,8,.76)
  for(let i=0;i<4;i++)f.draw(-3.66+2.18*i,.622,3.64,.276,.32,.268,dressed)
}
g(.001,-1.64,fy-.164,3.86,9.58,.164,board,'floor')
for(let i=0;i<4;i++) {
  g(0,-5.28+2.18*i,fy-.374,3.94,.236,.228,beam)
  g(0,-5.28+2.18*i,8.217,3.94,.246,.239,beam)
}
g(.01,-1.64,8.43,4.65,9.56,.307,roof,'floor')
g(0,-6.023,-1.161,4.118,.948,3.117)
g(0,-6.023,1.956,4.118,.948,7.82,lost)
cracked(gate.sub(0,-6.023),4.118,.948,1.945,4)
g(0,2.568,-2.29,5.06,1.26,4.822)
wall(gate.sub(0,2.568),5.06,1.26,2.532,9.45,[[-.572,.999,3.81,5.543,.647]])
hearth(gate.sub(.983,1.979,180),fy,.844,1.301)
chimney(gate.sub(1.071,2.35),8.45,11.467,.941,.786,lost)
stair(gate.sub(-.57,5.279,180),.999,6,2.151,sy,fy,{...oak})
g(-.572,2.51,3.763,1.017,1.367,.374,oak)
g(1.663,-.61,fy,.55,.369,.447,dressed)
chest(gate.sub(-1.53,-2.21,90),fy)
for(const s of [-1,1]) {
  g(-.979,s*.985,.054,1.895,.148,2.445,oak,'door')
  for(const z of [.422,2.091])g(-1.103,.901*s,z,1.524,.059,.094,iron)
  g(-1.94,s*.985,.058,.131,.14,2.41,iron)
  // Slatted visitor gate folded back.
  for(let i=0;i<4;i++)g(-1.734+.242*i,s*1.093,.063,.174,.091,2.72,visitor)
  for(const z of [.29,2.277])g(-1.257,s*1.041,z,1.108,.091,.094,visitor)
}
g(0,-1.825,.05,3.841,.956,4.083)
// The high gable of the cistern survives above its battered west foot.
const cistern=frame([-1.66,-9.965])
const cf=cistern.sub(-1.233,0,-90)
wall(cf,5.431,.852,-1.992,8.261,[[0,.343,5.04,5.869,.401]])
cf.draw(0,0,8.234,5.431,.852,1.802,stone,'roof')
for(let i=0;i<4;i++)cf.draw(0,-.44-i*.081,1.14-i*.445,5.461,.26,.452)
for(const s of [-1,1]) {
  cistern.draw(0,s*2.31,-.712,3.73,.852,1.936)
  cistern.draw(0,s*2.31,1.224,3.73,.852,7.056,lost)
  cracked(cistern.sub(0,s*2.31),3.67,.85,1.204,3)
  slope(cistern.at(0,s*2.711),cistern.at(0,0),8.203,9.904,3.77,.186,roof)
}
cistern.draw(0,0,.071,2.65,4.116,.121,{...tide,phase:'past'})
cistern.draw(0,0,4.68,2.998,4.62,.17,board)
bar(gate.at(-2.38,-6.31),cf.at(-2.31,0),-.73,.951,2.726)
bar(gate.at(-2.38,-6.31),cf.at(-2.31,0),1.996,.951,6.53,lost)

// In the solar a plain branching head. In the hall a taller pair of
// lobed heads. The two rooms face the same marsh at the same floor level.
function crossLight(f,z,w,h,bay=false,simple=false) {
  const {draw,at}=f
  const transom=z+h*.427
  const lip=bay?.551:.69
  const spring=z+h-lip
  if(simple)glazing.push(pane(pos(at(0,.051),z+.04),turn+f.a+180,w,spring-z-.04,lip))
  surround(f,w,z,spring,.141)
  draw(0,0,z-.09,w+.493,.578,.147,dressed)
  draw(0,0,z,.127,.213,h-(bay?.091:.455),dressed)
  draw(0,0,transom,w,.21,.118,dressed)
  for(const s of [-1,1]) {
    const x=s*w/4
    if(!simple){draw(x,.023,z+.055,w*.411,.041,transom-z-.069,{material:'glass',colour:'#8e9996',phase:'past'})
    draw(x,.023,transom+.111,w*.414,.041,spring-transom-.13,{material:'glass',colour:'#99a9a6',phase:'past'})
    draw(x,.011,z+.049,.029,.069,spring-z-.05,iron)}
    if(bay) {
      for(const t of [-1,1]) {
        slope(at(x+t*w*.213,0),at(x+t*w*.216,0),spring-.023,spring+.132,.187,.075,dressed)
        slope(at(x+t*w*.215,0),at(x+t*w*.135,0),spring+.109,spring+.179,.19,.064,dressed)
        slope(at(x+t*w*.14,0),at(x+t*w*.126,0),spring+.177,spring+.316,.191,.072,dressed)
        slope(at(x+t*w*.136,0),at(x,0),spring+.304,spring+.414,.191,.085,dressed)
      }
    } else {
      slope(at(s*.035,0),at(x,0),spring-.191,spring+.168,.211,.106,dressed)
      slope(at(s*w*.459,0),at(x,0),spring-.135,spring+.168,.213,.104,dressed)
    }
    if(!simple) for(const j of [.24,.66])draw(x,.043,z+j*h,w*.47,.066,.031,iron)
  }
  if(!bay)pointed(f,w,spring,.581,.126)
}
const sd=solar.draw
const outside=solar.sub(-3.065,0,-90)
wall(outside,10.52,1.394,-3.4,8.66,[[.83,.414,-.392,.178,0],[2.217,.526,3.301,4.548,.43]])
cornice(outside.sub(0,-.766),10.52,8.517,14,false)
outside.draw(0,-.48,8.648,10.541,.828,.809)
cracked(outside,10.48,1.395,9.294,7,.397)
const store=solar.sub(3.103,-2.536,90)
wall(store,5.464,1.341,-2.83,2.524,[[-.979,1.423,-1.397,.838,.714],[1.394,1.092,-1.397,.916,.571]])
for (const [x,w,spring] of [[-.979,1.423,.838],[1.394,1.092,.916]])
  surround(store.sub(x,-.69),w,-1.391,spring,.127)
wall(store,5.464,1.341,sy,8.752,[[-.873,1.19,3.12,4.834,.744]])
crossLight(store.sub(-.873,-.665),3.12,1.19,2.439,false,true)
cornice(store.sub(0,-.683),5.48,8.61,7,false)
cracked(store,5.477,1.341,8.729,5,.418)
const se=solar.sub(0,-4.661)
wall(se,7.52,1.257,-2.53,8.721,[[1.59,1.651,2.448,5.618,.581]])
const sn=solar.sub(0,4.693,180)
wall(sn,7.52,1.19,-3.123,8.619,[[0,1.088,3.226,4.829,.746]])
crossLight(sn.sub(0,-.617),3.226,1.088,2.45,false,true)
sd(0,-4.624,8.708,7.513,1.184,1.98,stone,'roof')
sd(0,4.68,8.602,7.513,1.184,2.109,stone,'roof')
sd(0,0,-2.45,6.992,10.436,cellar+2.45,deeper,'floor')
sd(0,0,sy-.282,6.841,10.385,.282,stone,'floor')
sd(-.012,0,-1.42,6.52,.511,3.74)
for(const s of [-1,1]) {
  sd(0,2.222*s,1.297,4.815,5.624,.983,stone,'arch',90)
  // Thin sloping coverings leave the underside visible.
  slope(solar.at(s*3.691,0),solar.at(0,0),8.54,10.693,10.49,.184,slate)
  slope(solar.at(s*3.617,-5.23),solar.at(0,-5.23),8.599,10.756,.143,.121,dressed)
  sd(0,s*2.51,8.125,5.48,.217,.256,{material:'timber',colour:'#81614a'})
  for(const y of [-2.44,0,2.44]) {
    sd(s*2.46,y,7.716,.535,.337,.436,dressed)
    slope(solar.at(s*2.86,y),solar.at(0,y),8.344,10.299,.148,.184,beam)
  }
  // Ground falls to the storerooms. The walls hold the cut at either edge.
  stair(solar.sub(3.307,s>0?-1.109:-3.504,-90),1.098,8,1.579,cellar,.021,stone)
}
sd(0,0,8.139,5.439,.23,.251,{material:'timber',colour:'#906653'})
sd(0,0,10.707,.214,10.592,.161,slate)
hearth(solar.sub(-2.346,1.07,-90),sy,1.379,1.394)
sd(-2.212,1.1,4.053,2.199,.819,2.084,lime,'roof',90)
chest(solar.sub(-.632,-3.493),sy,1.399)
for(const s of [-1,1])sd(s*.766,3.996,sy,.354,.919,.454,dressed)
cask(solar.at(-1.84,-3.121),cellar)
cask(solar.at(-1.501,2.951),cellar)
const privy=solar.sub(-3.08,-4.971)
privy.draw(0,0,-2.961,2.003,1.668,12.398)
privy.draw(0,0,9.433,2.156,1.811,1.06)
privy.draw(-.979,0,4.81,.072,.211,.636,pitch)
// High hall, three low kitchen windows with deep external throats and
// widened inner bays, a doorway in the west wall to the restored solar.
const hd=hall.draw, hAt=hall.at
hd(0,0,-2.063,13.91,9.409,kitchen+2.063,deeper,'floor')
const lower=[-4.135,-.192,3.814]
wall(hall.sub(0,4.384),14,.763,-3.85,sy,lower.map(x=>[x,.651,.569,1.194,.226]))
wall(hall.sub(0,3.605),14,.815,-3.85,sy,lower.map(x=>[x,1.758,.052,1.294,.674]))
for(const x of lower) {
  hd(x,3.94,-.207,1.784,1.201,.274,dressed)
  hd(x,4.293,.492,.897,1.142,.094,dressed)
  for(const s of [-1,1]) {
    hd(x+s*.122,4.507,.571,.039,.044,.699,iron)
    hd(x+s*.738,3.347,.051,.277,.677,.371,deeper)
  }
}
hearth(hall.sub(-2.17,3.172,180),kitchen,1.003,1.528,stone)
hearth(hall.sub(5.74,.966,90),kitchen,1.339,1.783,stone)
hd(0,3.966,sy,14.034,1.602,.44)
wall(hall.sub(0,3.966),14.036,1.602,2.96,8.775,[[.911,1.197,3.295,5.13,.689]])
crossLight(hall.sub(.911,4.757,180),3.295,1.197,2.536,false,true)
hearth(hall.sub(-3.433,3.157,180),sy,1.626,1.739)
hd(-3.433,2.898,4.455,2.612,1.135,2.267,lime,'roof')
chimney(hall.sub(-3.443,4.044),8.73,11.562,1.273,.864,lost)
const westHall=hall.sub(-6.369,0,-90)
wall(westHall,9.51,1.31,-2.027,8.88,[[2.73,1.071,sy,4.296,.614]])
// A shallow rectangle at the high end of the hall.
hd(-5.601,.486,sy, .262,4.82,.131,dressed)
hd(-5.604,.486,4.868,.269,4.821,.152,dressed)
for(const s of [-1,1])hd(-5.61,.486+s*2.34,sy,.241,.178,2.349,dressed)
hd(-5.584,.47,2.68,.057,4.62,2.196,cloth)
for(let i=-2;i<=2;i++)hd(-5.542,.47+i*.864,2.699,.05,.061,2.167,linen)
hd(-5.536,.461,4.593,.058,4.56,.069,linen)
// The eastern wall carries the best preserved hall light. Deep rear arch.
// At the northern end a separate doorway leads towards the round stair.
const eastHall=hall.sub(6.373,0,90)
wall(eastHall,9.51,1.313,-2.164,sy,[[-1.87,1.034,-.49,1.229,.637]])
wall(eastHall.sub(0,-.401),9.51,.532,sy,8.821,[
  [-1.91,1.141,sy,4.084,.581],[.46,1.418,3.121,5.657,.728],[2.791,1.078,sy,4.192,.682]
])
wall(eastHall.sub(0,.264),9.51,.824,sy,8.821,[
  [-1.91,1.141,sy,4.084,.581],[.46,2.138,3.081,5.61,1.033],[2.791,1.078,sy,4.192,.682]
])
crossLight(eastHall.sub(.46,-.376),3.121,1.418,3.103,true)
// Continue the glass of the east pair into the cusped head.
glazing.push(pane(pos(eastHall.at(.46,-.353),5.59),turn+eastHall.a+180,1.418,5.657-5.59,.728))
for(const s of [-1,1]) {
  hd(5.983,.46+s*.892,3.063,.711,.326,.436,dressed)
  hd(5.992,.46+s*.81,3.527,.568,.086,2.128,oak)
}
hd(5.713,2.79,4.84,.353,1.467,.133,dressed)
surround(hall.sub(5.694,2.791,90),1.079,sy,4.197)
// South window above the yard, old kitchen door, new hall entrance.
wall(hall.sub(0,-4.091),13.991,1.392,-2.134,8.714,[
  [-3.342,1.275,3.146,5.14,.842],[.1,1.115,kitchen,1.106,.667],[4.083,1.323,sy,4.23,.694]
])
hd(.1,-4.138,kitchen,1.12,.679,2.027,stone)
hd(3.38,-3.378,3.506,.168,.099,.154,pitch)
hd(4.444,-4.436,3.494,1.413,.087,.116,beam)
crossLight(hall.sub(-3.342,-4.76),3.146,1.275,2.749,false,true)
cornice(hall.sub(0,4.769,180),13.991,8.672,19)
cornice(hall.sub(-3.951,-4.776),5.99,8.628,8)
cracked(hall.sub(0,3.931),14,1.553,8.766,11,.629)
cracked(hall.sub(-3.373,-4.087),7.316,1.354,8.706,6,.929)
for(const s of [-1,1]) {
  hd(s*6.661,1.973,8.709,.754,5.501,1.357,lost)
  cracked(hall.sub(s*6.396,.278,s*90),8.93,1.309,8.78,6,.772)
}
const truss=[-2.87,0,2.87]
for(const x of truss) {
  hd(x,0,7.84,.293,7.253,.287,beam)
  hd(x,0,8.077,.153,.165,2.054,oak)
  for(const s of [-1,1]) {
    hd(x,s*3.287,7.389,.31,.689,.479,dressed)
    slope(hAt(x,s*3.358),hAt(x,0),8.082,10.158,.229,.222,oak)
    slope(hAt(x,s*2.267),hAt(x,s*1.196),8.061,9.224,.156,.152,beam)
  }
}
hd(0,0,10.089,12.512,.235,.236,beam)
for(const s of [-1,1]) {
  slope(hAt(0,s*3.472),hAt(0,0),8.211,10.329,13.116,.131,board)
  slope(hAt(0,s*3.49),hAt(0,0),8.349,10.468,13.172,.198,roof)
  hd(s*6.167,0,8.153,6.855,.61,2.263,lost,'roof',90)
  hd(0,3.741*s,8.44,13.352,1.261,.321,roof)
}
hd(0,0,sy-.184,12.113,7.779,.184,board,'floor')
for(let i=-4;i<=4;i++) {
  hd(1.29*i,0,2.112,.209,7.043,.241,beam)
  for(const s of [-1,1])hd(1.29*i,s>0?3.223:-3.376,2.082,.228,.177,.247,pitch)
}
// Drains and small kitchen fittings. The raised board and textile in
// the upper room are suggestions, not an identification of possessions.
hd(.014,.022,kitchen-.087,1.337,6.47,.097,deeper)
hd(-.344,.396,kitchen+.005,.057,5.759,.021,pitch)
table(hall.sub(1.643,-.566,90),kitchen,2.676,.776)
bottle(hAt(1.643,-1.347),kitchen+.88,1.14,hall.a+63)
const trencher=hall.sub(1.658,-.526,47)
const woodTone={...linen,colour:'#c18b55'}, spoonTone={...linen,colour:'#895232'}
drum(trencher.center,kitchen+.88,.232,.024,woodTone)
drum(trencher.center,kitchen+.9,.232,.017,{...woodTone,colour:'#d3a26a'},.018)
trencher.draw(.034,0,kitchen+.904,.237,.019,.016,spoonTone)
trencher.draw(-.116,0,kitchen+.904,.108,.069,.021,spoonTone,'column')
trencher.draw(-.121,0,kitchen+.924,.085,.053,.004,{...spoonTone,colour:'#643d22'},'column')
cask(hAt(4.991,-1.832),kitchen)
hd(-4.369,.326,sy,2.624,5.035,.172,oak)
table(hall.sub(-3.783,.381,90),sy+.17,4.299,.83)
hd(-3.783,.381,3.569,.865,4.058,.043,linen)
hd(-3.363,.381,3.178,.038,4.051,.418,linen)
hd(-4.848,.351,3.123,.492,3.77,.096,board)
for(const s of [-1,1])hd(-4.848,.351+s*1.592,2.674,.448,.187,.456,beam)
for(const y of [-.949,.188,1.443]) {
  plate(hAt(-3.822,y),3.612)
  drum(hAt(-3.921,y+.354),3.612,.081,.154,oak,.025,11)
}
bottle(hAt(-3.598,1.879),3.612,1.225)
for(const s of [-1,1]) {
  const b=hall.sub(.333,-1.656*s)
  table(b,sy,4.862,.733)
  b.draw(.062,-s*.866,sy+.397,4.805,.346,.108,board)
  for(const t of [-1,1])b.draw(t*2.081,-s*.866,sy,.149,.267,.417,beam)
  for(const x of [-1.396,1.316])plate(b.at(x,0),sy+.88)
}
// Present access across the west wall, occupying the void left by the floor.
const stairs=hall.sub(-4.776,1.847,180)
for(let i=0;i<14;i++)stairs.draw(0,i*.25,kitchen+.12+i*.2143,1.071,.266,.089,visitor)
for(const s of [-1,1]) {
  slope(stairs.at(s*.473,-.126),stairs.at(s*.473,3.42),kitchen-.022,sy-.09,.118,.157,visitor)
  slope(stairs.at(s*.473,-.126),stairs.at(s*.473,3.42),kitchen+.937,sy+.878,.074,.082,visitor)
  for(let j=0;j<=4;j++)stairs.draw(.471*s,-.066+j*.84,kitchen+.715*j,.084,.087,.999,visitor)
  hd(-4.79,-2.31+s*.697,kitchen,.115,.119,sy-kitchen+.882,visitor)
}
hd(-4.92,-2.392,sy-.154,1.558,1.604,.155,visitor)
hd(-4.273,-2.428,sy+.857,.087,1.621,.089,visitor)

// The NE lookout belongs to the hall. The guest privy farther east is
// angular and smaller. Keep their silhouettes and functions distinct.
const lookout=hall.sub(7.172,3.717)
drum(lookout.center,-3.273,2.021,sy+3.273)
for(let i=0;i<14;i++) {
  const a=i*360/14
  const f=frame(polar(lookout.center,a,1.652),a+90)
  const foot=i>=7&&i<=10?4.849:sy
  if(i===1||i===4)wall(f,.909,.701,foot,8.851,[[0,.197,i===1?3.15:6.78,i===1?4.33:7.81,.189]])
  else f.draw(0,0,foot,.923,.703,8.851-foot)
}
drum(lookout.center,sy-.03,.244,6.33,stone)
for(let i=0;i<22;i++) {
  const a=-76+21.4*i
  make('box',polar(lookout.center,a,.748),sy+i*.276-.153,1.258,.451,.176,a,dressed)
}
drum(lookout.center,8.728,1.684,.184,dressed)
drum(lookout.center,8.878,1.438,4.152,stone,.554)
drum(lookout.center,13.02,1.451,.921,lost,.569)
drum(lookout.center,13.861,1.486,.098,cap)
for(let i=0;i<7;i++) {
  const a=360*i/7
  make('box',polar(lookout.center,a,1.157),13.938,.587,.679,.693,a,lost)
  fragment(polar(lookout.center,a,1.129),12.955,.575,.926,.181+random()*.36,a)
}
for(const a of [14,122,267])make('box',polar(lookout.center,a,1.433),10.484,.086,.216,1.328,a,pitch)

// Porch facing the yard. Two shallow bends to the head, a tall adjacent
// window blocked in the modern view and small square upper openings.
const pd=porch.draw, pAt=porch.at
pd(0,0,-1.96,6.638,5.512,2.045,deeper,'floor')
const portal=porch.sub(0,-2.263)
wall(portal,6.66,1.112,-1.116,5.229,[
  [-.653,2.051,.084,2.293,1.054],[1.89,.892,1.091,3.064,.54]
])
pointed(portal.sub(-.653,-.588),2.021,2.294,.792,.121)
surround(portal.sub(-.653,-.562),2.055,.085,2.319,.147)
pd(1.89,-2.198,1.04,.897,.481,2.394,remnant)
pd(1.89,-2.801,.995,1.113,.252,.137,dressed)
pd(1.89,-2.46,1.075,.066,.061,2.182,oak)
pd(1.89,-2.413,1.07,.861,.073,2.011,{material:'glass',colour:'#867f65',phase:'past'})
wall(portal,6.66,1.112,5.229,8.97,[[-1.319,.612,6.196,7.236,0],[1.054,1.163,6.154,7.241,0]])
pd(1.055,-2.674,6.15,.114,.263,1.097,dressed)
for(const s of [-1,1]) {
  pd(s*2.834,-.102,-.741,1.011,5.072,9.714)
  pd(s*2.834,-.102,8.944,5.735,1.013,1.995,stone,'roof',90)
  pd(s*1.204,-2.791,7.213,s<0?.886:1.467,.279,.147,dressed)
  pd(s*1.204,-2.791,6.064,s<0?.876:1.467,.286,.116,dressed)
  slope(pAt(0,s*2.912),pAt(0,0),8.814,10.883,6.811,.194,slate)
  slope(pAt(3.343,s*2.903),pAt(3.343,0),8.882,10.952,.153,.166,dressed)
}
pd(0,0,10.932,6.91,.207,.199,slate)
pd(0,0,5.075,6.192,5.15,.154,board)
pd(0,0,3.844,4.953,5.023,1.272,stone,'arch')
const stairDrum=pAt(-3.042,-.743)
drum(stairDrum,-.899,1.364,9.945,stone,.713)
drum(stairDrum,9.012,1.376,.22,dressed,.724)
for(const a of [-95,-184])make('box',polar(stairDrum,a+porch.a,1.33),6.824,.164,.167,.897,a+porch.a,pitch)
// Indicate the level change. The exact stair run is unknown.
stair(porch.sub(-.469,-1.379),1.49,12,2.609,.086,sy,stone)
pd(.744,1.779,.078,3.071,1.189,sy-.077,stone)
pd(.166,.581,sy+.742,.076,1.863,.093,beam)
pd(.166,1.326,sy,.088,.092,.815,beam)
pd(.166,-.296,1.069,.087,.092,2.254,beam)
// Later house adaptation. Leave the doorway into the hall unobstructed.
chimney(porch.sub(2.951,1.319),7.983,11.467,1.136,1.012,remnant)

// Service link. A narrow route runs east from the kitchen to the rear
// of the chambers. A broader upper connection leads out from the hall.
const link=hall.sub(9.201,-2.362)
const ld=link.draw
ld(0,0,-1.85,4.873,5.061,1.927,deeper,'floor')
ld(.538,1.214,-1.557,5.628,.94,9.77)
ld(1.524,-.113,-.482,1.487,2.591,8.372,stone)
ld(-.094,-1.033,sy-.212,4.664,4.456,.217,stone,'floor')
stair(link.sub(-2.021,.403,-90),1.18,3,.978,kitchen,.08,stone)
ld(-.107,-.792,7.619,4.974,4.773,.391,roof,'floor')
const corridor=hall.sub(7.193,-6.224)
const cd=corridor.draw
wall(corridor.sub(0,-2.082),4.289,1.281,-1.45,7.723,[
  [-.967,.638,3.184,4.799,.409],[.661,1.186,-.028,1.879,.613,3.043,4.683,0]
])
cd(.667,-2.591,3.053,.127,.289,1.634,dressed)
cd(-.972,-2.641,3.121,.871,.423,.114,dressed)
cd(2.047,-.151,-1.296,1.038,4.695,9.028)
cd(0,.226,-1.564,4.47,4.771,1.562,deeper,'floor')
cd(0,.246,1.866,3.519,4.42,.659,stone,'arch')
cd(0,.246,sy-.122,4.451,4.681,.139,stone,'floor')
cd(0,.087,7.453,4.451,4.932,.311,roof,'floor')
cornice(corridor.sub(0,-2.728),4.329,7.611,6)
cracked(corridor.sub(0,-2.082),4.272,1.253,7.707,4)

// Heated guest chambers open to a privy turret in the north-east. The
// southern half of the east wing is left unfinished in both periods.
const ed=guest.draw, eAt=guest.at
const east=guest.sub(2.95,0,90), west=guest.sub(-2.945,0,-90)
const guestFloor=3.083, loft=6.617
ed(0,0,-2.02,6.784,8.517,2.097,deeper,'floor')
wall(west,8.233,1.212,-1.83,8.657,[
  [-2.956,1.104,.047,1.823,.713],[.136,.533,3.905,5.25,.445],[2.126,1.106,3.841,5.367,0]
])
ed(-3.441,-2.126,3.817,.246,.128,1.552,dressed)
wall(east,8.307,1.173,-3.27,9.03,[
  [-2.277,.474,.93,1.742,.274,3.714,5.214,.363],
  [1.579,.496,3.745,5.248,.401],[2.489,.496,3.745,5.248,.401]
])
for(const x of [-2.277,1.579,2.489]) {
  east.draw(x,.545,3.66,.688,.494,.127,dressed)
  surround(east.sub(x,.512),.49,3.729,5.239,.072)
  for(const s of [-1,1])slope(east.at(x+s*.187,.497),east.at(x,.497),5.127,5.382,.19,.072,dressed)
}
wall(guest.sub(0,-3.681),7.058,1.16,-1.512,8.784,[
  [-1.597,1.069,.063,1.763,.61],[.625,1.32,3.824,5.049,.623]
])
wall(guest.sub(0,3.672),7.057,1.178,-2.166,9.318,[
  [-1.853,1.047,.064,1.749,.73,2.991,4.884,.656],[1.939,.887,3.026,4.794,.589]
])
hearth(guest.sub(0,3.073,180),.062,1.52,1.738)
hearth(guest.sub(.195,3.047,180),guestFloor,1.593,1.789)
hearth(guest.sub(2.381,-.303,90),guestFloor,1.245,1.651)
ed(.173,2.829,5.086,2.357,1.032,1.256,lime,'roof')
ed(2.066,-.294,4.942,2.33,.875,1.361,lime,'roof',90)
chimney(guest.sub(.263,3.712),9.28,11.712,1.21,.931)
chimney(guest.sub(2.818,-.308),8.85,10.817,1.189,1.371,lost)
for(const z of [guestFloor,loft,9.034]) {
  ed(0,0,z-.159,6.018,7.252,.161,z===9.034?roof:board,'floor')
  for(const y of [-2.2,-.01,2.238]) {
    ed(0,y,z-.328,5.031,.161,.182,beam)
    if(z===guestFloor)for(const s of [-1,1])ed(s*2.349,y,z-.325,.228,.187,.171,pitch)
  }
}
for(const [f,w,d,z] of [[east,8.3,1.164,9.02],[west,8.23,1.188,8.65],
  [guest.sub(0,-3.681),7.03,1.156,8.761],[guest.sub(0,3.676,180),7.04,1.16,9.3]]) {
  if(f===east||f===west)cornice(f.sub(0,-d*.5),w,z-.124,9)
  else f.draw(0,0,z-.03,w,d,10.28-z,lost)
  cracked(f,w,d,z,6,.743)
}
chest(guest.sub(-1.677,-2.713,8),guestFloor)
table(guest.sub(-1.521,-.564,90),guestFloor,1.86,.754)
bottle(eAt(-1.436,-.956),guestFloor+.881)
plate(eAt(-1.466,-.219),guestFloor+.88)
const angular=guest.sub(2.977,5.145)
drum(angular.center,-3.26,1.966,6.313,stone,undefined,8,guest.a+22.5)
for(let j=0;j<8;j++) {
  const a=j*45+guest.a
  make('box',polar(angular.center,a,1.496),j===5?5.177:3.05,1.008,1.556,j===5?4.617:6.744,a,stone)
  make('box',polar(angular.center,a,1.523),9.792,.784,1.011,.828,a,lost)
}
drum(angular.center,9.519,1.913,.344,roof,undefined,8,guest.a+22.5)
bar(link.at(1.947,1.144),angular.at(-.317,1.119),-1.802,1.152,9.613)
bar(link.at(1.1,-.39),angular.at(-.778,-.627),-.779,2.384,3.886)
bar(link.at(1.14,-.29),angular.at(-.832,-.477),7.584,2.393,.227,roof)
bar(corridor.at(2.234,1.261),west.at(-.829,-.026),-1.312,.923,8.961)
bar(corridor.at(2.076,-2.398),west.at(-.139,-.031),-1.913,.98,9.527)
const late=frame([17.985,-7.543],90)
wall(late,8.419,1.072,-1.047,7.212,[[.537,1.24,.057,1.697,.791]])
cracked(late,8.279,1.064,7.19,6,.583)
cornice(late.sub(0,-.531),8.364,7.062,9)
late.draw(1.288,.44,1.183,.21,.297,.171,pitch)
const build=frame([24.487,-7.467],90)
wall(build,7.487,1.828,-2.278,1.931,[[-2.923,.485,-.048,.663,.297],[-1.711,.51,-.048,.66,.301],[-.516,.49,-.048,.664,.289]])
cracked(build,7.456,1.817,1.9,6,.698)
drum([26.323,-10.633],-2.37,3.027,4.245,stone,undefined,8,22.5)
for(let j=0;j<8;j++)fragment(polar([26.323,-10.633],45*j,2.29),1.733,.825,1.532,.374+random()*.511,45*j)
bar([24.494,-11.462],[18.176,-11.518],-1.376,1.451,2.763)
bar([19.721,-3.812],[19.721,-9.213],-.38,1.256,.886)
bar([20.626,-5.883],[24.829,-5.923],-.833,.662,1.168)
bar([22.774,-6.224],[22.81,-10.987],-.836,.754,1.251)
const kiln=[27.363,-6.125]
drum(kiln,-2.011,2.137,2.144,deeper,.813,24)
drum(kiln,-1.31,1.364,1.086,{material:'earth',colour:'#564132'})
for(let j=0;j<14;j++) {
  const a=360*j/14
  const r=1.741+.103*sin(2*a+14)
  const h=.265+.126*sin(a-77)+.13*random()
  make('box',polar(kiln,a,r),.077,.645+.248*random(),.852,h,a+random()*8-4,
    {colour:j%3?'#827862':'#93856e',material:'stone',pitch:rnd(random()*15-8)})
}

// The southwest tower is unlike the low foundations across the yard.
// Give it height, but no claim that this particular roof is recoverable.
const south=sw.draw
const walls=[
  [sw.sub(0,-3.391),10.328,[[-1.417,.41,5.121,6.529,.301],[2.195,.66,8.97,9.937,.543]]],
  [sw.sub(0,3.39,180),10.332,[[-2.128,1.163,3.11,4.885,.722],[1.176,.676,5.14,6.49,.326]]],
  [sw.sub(4.162,0,90),8.878,[[1.931,.411,7.661,9.219,.247]]],
  [sw.sub(-4.162,0,-90),8.877,[[1.76,.447,6.897,8.161,.232]]]
]
for(const [i,[f,w,openings]] of walls.entries()) {
  const foot=[1.921,1.371,1.439,1.778][i]
  wall(f,w,2.033,-1.32,foot,i===3?[[.621,.879,.029,1.118,.461]]:[])
  wall(f,w,2.033,foot,10.864,openings,lost)
  f.draw(0,-.547,10.841,w,1.026,.844,lost)
  f.draw(0,-.663,11.627,w,.851,.161,cap)
  for(let i=0;i<5;i++)f.draw((i-2)*(w-.941)/4,-.716,11.758,1.041,.717,.883,lost)
  cracked(f,w,2.03,foot-.022,8,.635)
}
for(const z of [3.117,6.685,10.715]) {
  south(0,0,z-.186,7.678,6.441,.191,z<9?board:roof,'floor')
  for(const x of [-1.724,1.724])south(x,0,z-.432,.216,5.329,.252,beam)
}
stair(sw.sub(2.123,8.244,180),1.311,13,3.918,.007,3.119,oak)
south(2.123,3.856,3.003,1.342,.988,.115,board)
for(const s of [-1,1]) {
  slope(sw.at(2.123+s*.586,8.269),sw.at(2.123+s*.586,4.201),.794,3.994,.102,.098,oak)
  for(const t of [0,.49,1])south(2.123+s*.586,8.169-3.932*t,3.124*t,.088,.09,.942,beam)
}
south(0,0,.047,7.931,6.136,.05,deeper,'floor')

// Two doors below an inferred upper chapel. The masonry is the evidence
// for the lower room. Allow light above without specifying a dedication.
const ch=chapel.draw, cAt=chapel.at
const chapelN=chapel.sub(0,2.329), chapelS=chapel.sub(0,-2.329)
ch(0,0,-.678,9.503,5.779,.747,deeper,'floor')
wall(chapelN,9.492,1.064,-.44,2.381,[[-3.278,1.205,.062,1.609,.572],[1.266,1.167,.062,1.544,.618]])
wall(chapelS,9.492,1.171,-.612,1.814,[[-1.591,1.094,.057,1.233,.508]])
ch(4.166,0,-.882,1.13,5.769,2.865)
ch(-4.601,0,-.63,.686,5.694,2.421)
ch(2.731,1.777,.581,1.206,.078,.655,pitch)
ch(2.731,1.643,.516,1.287,.429,.124,dressed)
gap(ch,2.731,1.662,1.171,1.196,.343,.515)
cracked(chapelN,9.433,1.051,2.351,11,.317)
cracked(chapelS,9.426,1.172,1.773,9,.314)
cracked(chapel.sub(4.166,0,90),5.767,1.091,1.966,5,.356)
wall(chapelN,9.492,1.064,2.381,7.369,[
  [-.417,1.037,2.978,4.861,.722],[2.196,.612,4.197,5.54,.593]
],lost)
wall(chapelS,9.492,1.171,1.814,7.381,[
  [-2.274,.641,4.232,5.68,.551],[1.362,.649,4.23,5.682,.554]
],lost)
wall(chapel.sub(4.166,0,90),5.793,1.127,1.98,7.362,[[-.728,.467,4.158,5.717,.466],[.343,.49,4.167,5.723,.464]],lost)
ch(4.158,0,7.361,5.766,1.118,1.754,lost,'roof',90)
ch(0,0,2.821,8.959,4.892,.17,board,'floor')
for(const s of [-1,1]) {
  slope(cAt(0,2.963*s),cAt(0,0),7.182,9.071,9.622,.187,roof)
  ch(0,s*2.767,7.092,9.561,.368,.166,cap)
}
for(const x of [-3.423,-1.125,1.138,3.187]) {
  ch(x,0,2.571,.219,4.171,.262,beam)
  ch(x,0,6.971,.231,4.478,.227,beam)
  for(const s of [-1,1])slope(cAt(x,s*2.344),cAt(x,0),7.131,8.922,.142,.167,oak)
}
ch(2.791,0,2.991,.683,1.68,.802,oak)
ch(2.79,0,3.778,.748,1.729,.07,linen)
for(const x of [-1.891,.801]) {
  ch(x,0,3.376,.337,2.466,.096,oak)
  for(const s of [-1,1])ch(x,s*.991,2.99,.31,.151,.39,beam)
}
stair(chapel.sub(-.422,7.366,180),1.078,12,3.61,.012,2.991,oak)
ch(-.421,3.386,2.861,1.112,1.076,.13,board)
for(const s of [-1,1]) {
  ch(-.421+s*.461,3.519,.014,.138,.144,2.917,beam)
  ch(-.421+s*.454,7.168,.042,.09,.1,.932,beam)
  slope(cAt(-.421+s*.454,7.268),cAt(-.421+s*.454,3.759),.931,3.876,.079,.084,oak)
}
cask(cAt(3.053,-1.097),.069)
chest(chapel.sub(-3.784,-1.141),.069)

// The positions are identical across dates. Upper floors lost in the
// present remain virtual viewpoints, rather than public visiting routes.
const views=[
  ['marsh',[-19.946,-35.724,60.914],[12.9,9.2,2.93]],
  ['gate',[...gate.at(-16.853,-1.39),2.271],[...gate.at(-2.376,-.123),4.236]],
  ['rain',[-17.229,-16.718,3.418],[-1.334,-11.038,4.873]],
  ['watch',[...gate.at(-1.278,-1.875),5.693],[...gate.at(1.47,.457),5.379]],
  ['stores',[8.57,-.683,1.849],[...store.at(-.024,-.67),2.69]],
  ['porch',[3.831,-7.113,3.291],[5.347,-4.501,3.555]],
  ['kitchen',[...hAt(3.475,-2.268),1.226],[...hAt(-2.365,3.167),.975]],
  ['dais',[...hAt(4.341,-1.538),4.31],[...hAt(-4.351,.637),4.63]],
  ['leaves',[...hAt(1.333,.176),4.079],[...hAt(5.988,1.143),4.722]],
  ['guest',[...eAt(1.187,-2.463),4.257],[...eAt(.529,2.799),2.887]],
  ['kiln',[39.427,-14.894,12.681],[24.786,-6.491,1.627]],
  ['chapel',[...cAt(.736,-1.119),1.426],[...cAt(1.737,2.431),1.235]],
  ['tide',[...hAt(.665,-5.311),16.872],[...hAt(6.632,5.304),10.912]]
].map(([key,eye,look])=>({key,eye:pos(eye,eye[2]),look:pos(look,look[2])}))
const scene={finish:'castle',terrain:true,ground:'#8b955f',parts,glazing,views,groves}

// Interrogate the authored construction in scene coordinates. The arch
// equation follows the clear underside, excluding small raised facing stones.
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
  if(p[2]<base+ground(p))return 'ground'
  return parts.find(q=>includes(q,p))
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
// Visible stops on either side of the optical axis, including the lower
// guest fireplace, which only becomes visible after the floor is gone.
const details=[
 ['marsh',local([30,96]),.4-base],['marsh',local([16,105]),.4-base],
 ['watch',gate.at(2.71,.069),5.86],['watch',gate.at(1.63,-.593),4.6],['watch',gate.at(.983,1.77),4.85],
 ['stores',store.at(-.62,-.86),4.55],['stores',store.at(-1.17,-.86),4.55],
 ['stores',store.at(-.873,-.818),5.387],['stores',store.at(-.975,-.793),.4],['stores',store.at(1.391,-.79),.41],['stores',store.at(1.796,-.777),.68],
 ['porch',pAt(-1.32,-2.97),7.35],['porch',pAt(1.059,-3.03),7.35],['porch',pAt(-.653,-2.95),.51],['porch',pAt(-4.14,-1.73),5.81],
 ['kitchen',hAt(-.19,3.16),1.04],['kitchen',hAt(-2.17,2.9),.64],['kitchen',hAt(-4.265,1.042),.98,'present'],
 ['guest',eAt(.19,2.831),3.87],['guest',eAt(1.94,3.861),4.03],['guest',eAt(0,2.861),1.127,'present'],
 ['kiln',kiln,.78],['kiln',[26.3,-10.63],2.26],['kiln',[25.93,-5.73],1.232],
 ['chapel',cAt(1.27,3.34),1.27],['chapel',cAt(1.46,4.19),.236],['chapel',cAt(2.71,1.59),1]
]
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
  for(const [key,p,z,phase] of details) {
    if(phase&&phase!==era)continue
    const target=pos(p,z), view=views.find(v=>v.key===key)
    for(const factor of [1,1.13]) {
      const {x,y,e}=screen(view,target,factor)
      assert(Math.abs(x)<.875&&Math.abs(y)<.855,key+' outside frame at '+[x,y])
      const ticks=key==='marsh'?320:110
      for(let i=0;i<ticks;i++)
        clear(e.map((u,k)=>mix(u,target[k],i/ticks)),key+' detail '+p+' z='+z)
    }
  }
  assert(!!obstacles(active,pos(hAt(1,0),sy-.061))===(era==='past'),'hall floor phase')
  assert(!!obstacles(active,pos(eAt(-.12,-.15),guestFloor-.031))===(era==='past'),'guest chamber phase')
  for(const t of [-.38,0,.38]) {
    for(let i=-6;i<=5;i+=.094)clear(pos(gate.at(i,t),1.616),'west gate')
    for(let i=-4.26;i<=-.809;i+=.068)clear(pos(pAt(-.633+t,i),1.542),'porch')
    for(let i=-5.951;i<=-2.769;i+=.055)clear(pos(hAt(4.083+t,i),sy+1.356),'hall door')
    for(let i=-1.39;i<=3.681;i+=.047)clear(pos(cAt(1.261+t,i),1.24),'chapel undercroft')
    for(let i=-3.291;i<=-1.68;i+=.041)clear(pos(cAt(-1.591+t,i),1.071),'south doorway')
  }
  for(let x=5.15;x<=7.44;x+=.051) {
    const hit=obstacles(active,pos(hAt(x,.197),4.88))
    assert(!hit||hit.material==='glass','hall light blocked by '+JSON.stringify(hit))
    clear(pos(hAt(x,2.786),sy+1.156),'hall stair')
  }
  for(let x=-8.022;x<=-4.912;x+=.063)
    clear(pos(hAt(x,-2.73),sy+1.18),'solar link')
  for(let x=4.818;x<=8.669;x+=.063)
    for(const z of [1.291,sy+1.388])clear(pos(hAt(x,-1.89),z),'east links')
  for(let y=2.234;y<4.296;y+=.059)
    clear(pos(eAt(1.943,y),guestFloor+1.323),'privy')
  for(let y=-1.571;y<1.721;y+=.065)clear(pos(late.at(.531,y),1.314),'postern')
  for(const x of lower)for(let y=2.89;y<=5.16;y+=.061)
    clear(pos(hAt(x,y),.949),'kitchen light')
  for(const y of [-3.51,-1.141])for(let x=1.44;x<=4.773;x+=.069)
    clear(pos(solar.at(x,y),1.021),'store door')
}
assert(Math.abs(line(hAt(-7,0),hAt(7,0)).length-14)<.02)
assert(Math.abs(line(sw.at(-5.164,0),sw.at(5.164,0)).length-10.2)<.2)
assert(fy>sy+1.47&&sy-kitchen>2.76&&cellar<kitchen-.853)
assert(ground(world(gate.center))>-.47)
assert(ground(world(hall.center))<kitchen&&ground(world(solar.center))<cellar)
assert(ground([18,132]) < -43 && ground([0,211]) < -49)
assert(parts.length<=1500)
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
console.log('Weobley ·',parts.length,'parts,',chapters.length,
  'paired views, doors, floor changes, openings and levels checked')
