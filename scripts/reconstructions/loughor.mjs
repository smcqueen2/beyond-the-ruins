import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide } from '../community/content.mjs'

const both='both', past='past', now='present'
const sides=[-1,1], parts=[]
const grade=22, rad=Math.PI/180
const round=n=>Math.round(1000*n)/1000
const clamp=n=>Math.min(1,Math.max(0,n))

const stone=['coursed','#78735e','#bea888']
const buff=['coursed','#aca087','#d3b58b']
const core=['stone','#877f6c','#a4957d'], flake=['stone','#a09680']
const trim=['stone','#b4a485','#dcc294'], ledge=['coursed','#b9ac99']
const pitch=['stone','#453a2d'], pale=['plaster','#eadabd'],soot=['stone','#362d28']
const earth=['earth','#ac905e'], green=['grass','#708a46'], sand=['path','#a78b61']
const oak=['timber','#ab7344'], wood=['timber','#744427'], dark=['timber','#523320']
const iron=['metal','#493f36'], lead=['metal','#918b83'], metal=['metal','#a69269']
const tile=['slate','#5c625e'], straw=['timber','#a78856'], water=['water','#6c9395']
let seed=417
function vary(l,r) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return l+(r-l)*seed/4294967296
}
// A local facade grows along +u. Its observer stands at negative v.
function frame(x,y,a=0) {
  const c=Math.cos(a*rad), s=Math.sin(a*rad)
  const xy=(u,v)=>[x+u*c-v*s,y+u*s+v*c]
  const sub=(u,v,b=0)=>frame(...xy(u,v),a+b)
  function add(type,u,v,z,w,d,h,finish=stone,phase=both,yaw=0) {
    const [material,colour,fresh]=finish
    const p={type,at:[...xy(u,v),grade+z].map(round),size:[w,d,h].map(round),material,colour}
    if(phase===both && fresh) p.pastColour=fresh
    if(phase!==both) p.phase=phase
    if(a+yaw) p.rotate=round(a+yaw)
    assert(p.size.every(n=>n>0),JSON.stringify(p))
    parts.push(p)
    return p
  }
  const box=(...args)=>add('box',...args)
  const arch=(...args)=>add('arch',...args)
  const drum=(u,v,z,r,h,m,p)=>add('column',u,v,z,r*2,r*2,h,m,p)
  const ring=(u,v,z,r,h,t,m,p)=>add('ring',u,v,z,r*2,r*2,h,m,p).thickness=t
  // Endpoints are on the centre line of the lower face.
  function rake([u,v,z],[l,q,t],d,h,m=wood,p=past) {
    const yaw=Math.atan2(q-v,l-u)/rad
    box((u+l)/2,(v+q)/2,(z+t)/2,Math.hypot(l-u,q-v,t-z),d,h,m,p,yaw)
      .pitch=round(Math.atan2(t-z,Math.hypot(l-u,q-v))/rad)
  }
  // A wall course with through-openings. Each cut gives centre, span,
  // threshold, springing and optionally the height of its head.
  function wall(lo,hi,v,d,z,top,cuts=[],mat=stone,p=both) {
    const slab=(l,r,b,h)=>{ if(r>l+.001 && h>b+.001) box((l+r)/2,v,b,r-l,d,h-b,mat,p) }
    let edge=lo
    for(const [u,w,s,t,h=0,stonework=trim] of cuts) {
      const l=u-w/2,r=u+w/2
      assert(l>=edge-.001 && r<=hi+.001 && s>=z-.001 && t+h<=top+.001, 'Opening outside wall '+[x,y,u,l,edge,r,hi,s,z,t+h,top])
      slab(edge,l,z,top)
      slab(l,r,z,s)
      slab(l,r,t+h,top)
      if(h) arch(u,v,t,w,d,h,stonework,p)
      edge=r
    }
    slab(edge,hi,z,top)
  }
  function jambs(u,v,s,w,t,h,mat=trim,p=both) {
    for (const j of sides) box(u+j*(w/2-.073),v,s,.16,.28,t-s,mat,p)
    if(h) arch(u,v,t,w+.16,.32,h+.13,mat,p)
    else box(u,v,t,w+.29,.3,.18,mat,p)
  }
  return {x,y,a,xy,sub,add,box,drum,ring,rake,arch,wall,jambs}
}

// All building positions originate at the tower centre. Local x points
// out to the court and local y to the fireplace. A rough bearing only.
const angle=13, grid=frame(0,0,angle), inv=frame(0,0,-angle)
const {box,drum,ring,rake,wall,arch,jambs}=grid
const pt=(x,y,z)=>[...grid.xy(x,y),grade+z].map(round)
const from=(f,u,v,h)=>[...f.xy(u,v),h+grade].map(round)
function line([x,y],[u,v]) {
  return {...grid.sub(x,y,Math.atan2(v-y,u-x)/rad),length:Math.hypot(u-x,v-y)}
}
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t, soft=(n,a,b)=>smooth((n-a)/(b-a))
const tide=-18.22, size=257,step=1.25
// The shared surface represents the settled mound and lower ground.
// The estuary is an impression at low water. Narrow ridges emerge as
// sandbanks. The creeks turn away behind the banks before the grid ends.
function terrainAt(x,y) {
  const [u,v]=inv.xy(x,y)
  const a=Math.sin(.096*u-.033*v)+.74*Math.sin(.18*v+.15*u)
  const b=.47*Math.sin(.31*u-.24*v)+.22*Math.sin(.54*u+.49*v)
  const n=.56*Math.sin(.07*x-.041*y)+.3*Math.sin(.11*y+.05*x)
  const broad=Math.cos(.029*x-.026*y)+Math.sin(.034*x+.022*y)
  const dx=u-11.76,dy=v-3.62
  const radial=Math.hypot((dx*.928+dy*.373)/13.73,(dy*.928-dx*.373)/10.74)
  const r=radial+.014*b+.018*a
  const drop=soft(-v,2,24), north=soft(v,10,33)
  const west=soft(-u,7,52)
  const terrace=-2.62-2.88*soft(u,18,32)+a*.39+b*.24+n
  let z=terrace-6.91*drop-(7.31-3.86*drop)*west
  z+=north*(4.31+broad*2.46)+soft(u,35,86)*(5.92+3*broad)
  z+=soft(y,43,131)*(5.1+4.97*broad+1.04*a)+soft(x,53,103)*(3*broad+1.2*a)
  z+=soft(-x,94,151)*(8.46+6.2*broad+2*a)
  z=mix(z,-16.72+.37*n+.12*b+.54*soft(x,5,32),soft(-v,21,58))
  const shore=-58.9-7.62*Math.sin(.028*y)+18.94*soft(y,32,110)
  const bank=-143.3+22*Math.sin(.027*y+.64)+19.5*soft(y,42,114)
  const edge=Math.max(x-shore,bank-x)+1.48*n+.41*b
  const river=1-soft(edge,-5.2,13.72)
  const cut=Math.abs(y+74.8-9*Math.sin(.054*x)-5*Math.cos(.095*x))
  const tidal=(1-soft(cut,2.4,15.61))*soft(x,-114,-52)*(1-soft(x,107,145))
  const island=Math.hypot((x+97.5+5.37*Math.cos(.073*y)+n)/9.41,(y+3.8)/36.4)
  const spit=Math.hypot((x+68+2*Math.sin(.13*y))/6.15,(y+43)/14.3)
  const shoals=2.34*(1-soft(island,.48,1.4))+2.12*(1-soft(spit,.5,1.51))
  // Blend the two cuts without a sharp confluence. The farther bank
  // and its folds rise again before the limits of the terrain.
  const sea=(river+tidal-river*tidal)*(1-soft(Math.abs(y),112,138))
  z=mix(z,-19.86+shoals+.17*a+.17*b+.26*n,sea)
  const folds=1.89*Math.sin(.036*x+.014*y)+1.67*Math.sin(.031*y-.016*x)+1.15*n
  const coast=soft(-x+3.8*n,110,151)
  const headland=soft(-y+4.7*n,89,137)
  const ridge=coast+headland-coast*headland
  z=mix(z,-13.34+folds+1.15*broad+.16*a+1.13*coast,ridge)
  // The bank at the bridge used to turn sharply into a cliff. Spread
  // the rise over the far side of the river, continuing well past the
  // fine grid. Distant folds rather than a sea-edge supply the skyline.
  z=mix(z,-12.35+folds+.47*broad,soft(-x,112,157))
  const trimEdge=soft(Math.max(Math.abs(x),Math.abs(y)),137,144)
  z=mix(z,Math.max(z,-16.87+.28*n),trimEdge)
  // Flatten the final working surface. Leave a worn lip, building up
  // the western access below the gate without burying the cellar.
  const hollow=soft(r,1.09,1.76)
  const mound=-.123+.019*b+.012*a+.382*(1-soft(Math.abs(r-.964),.037,.183))
  z=mix(mound,z,hollow)
  const toe=Math.hypot((u+.41)/7,(v+.42)/6.74)
  z=mix(-.59-.62*soft(-u,0,4)+.12*b,z,soft(toe,.58,1.17))
  const entrance=Math.max((Math.abs(v+4.87)-1.68)/1.63,(-u-1.1)/9.47,(u-6.71)/4.3)
  z=mix(-.14+.025*b-.67*soft(-u,0,5),z,smooth(entrance))
  const yard=Math.max((Math.abs(v+.11)-3.86)/1.65,(2.91-u)/2.91,(u-7.21)/1.81)
  z=mix(-.13+.021*b,z,smooth(yard))
  // Let the route on the two banks meet the idealised modern crossing.
  const corridor=(1-soft(Math.abs(y+36),5.42,21.27))*soft(x,-200,-167)*(1-soft(x,-32,-21))
  const abut=Math.max(1-soft(x,-146,-135),soft(x,-61,-44))
  z=mix(z,-11.76,corridor*abut)
  z=mix(z,Math.min(z,-11.76),corridor)
  const track=-36+clamp((x+32)/17)*3.8+clamp((x+15)/13)*1.6
  const apron=soft(x,-41,-32)*(1-soft(x,-2,10))*(1-soft(Math.abs(y-track),4.3,12))
  z=mix(z,-11.76+clamp((x+32)/30)*.79,apron)
  return round(grade+z)
}
const terrain={crs:'LOCAL:1',east:0,north:0,datum:0,size,step,
  source:'Original local relief around Loughor. See sites/loughor/README.md for scale controls and limits.',
  licence:'Original terrain, CC BY-SA 4.0',
  heights:Array.from({length:size*size},(_,i)=>terrainAt((i%size-128)*step,(128-Math.floor(i/size))*step))}
// Coarser continuations beyond the detailed landscape. Different
// hill families to north and west, opening out low to the south.
// The final ring gently returns to the surrounding datum.
terrain.rings=[]
for(const radius of [164,169,176,185,196,210,227,247,270,298,330,366,409,459,518,586,661,746,849,966,1097]) {
  const heights=[]
  for(let j=0;j<1024;j++) {
    const side=j>>8, k=(j%256)/128-1
    const x=radius*[k,1,-k,-1][side],y=radius*[1,-k,-1,k][side]
    const base=terrainAt(x,y)
    const upland=soft(y-.055*x,-280,86)
    const west=soft(-x+.44*y,120,410)
    const folds=Math.sin(.019*x+.009*y)+.42*Math.sin(.011*x-.035*y)
    const near=13.7+12.6*folds+7.66*Math.sin(.025*y-.024*x)
    const long=soft(-x+.41*y+61*Math.cos(.012*y),293,713)
    const far=(35+23*west)*long+19*upland+
      11*Math.sin(.0129*y+.006*x)+9.5*Math.cos(.0079*y-.009*x)
    const relief=grade-10.46+(near+far)*(.29+.71*upland)
    const hill=mix(base,Math.max(7.75,relief),soft(radius,163,313))
    heights.push(round(hill*(1-soft(radius,846,1097))))
  }
  terrain.rings.push({radius,heights})
}
function level(x,y) {
  if(Math.max(Math.abs(x),Math.abs(y))>=160)return -grade
  const u=128+x/step, v=128-y/step, a=Math.floor(u), b=Math.floor(v)
  const i=b*size+a,p=u-a,q=v-b,H=terrain.heights
  return (p+q<=1?H[i]*(1-p-q)+H[i+1]*p+H[i+size]*q:
    H[i+size+1]*(p+q-1)+H[i+size]*(1-p)+H[i+1]*(1-q))-grade
}


const ground=(x,y)=>level(...grid.xy(x,y))
frame(0,0).box(0,0,-grade,290,290,grade+tide,water)
const groves=[
 [-14,9,4,7],[-13,14,4,9],[-19,8,4,8],[-23,16,6,7],[-29,28,6,7],
 [-13,30,7,8],[-4,19,3,6],[3,23,4,7],[21,19,3,6],[33,7,4,7],
 [24,-11,5,6],[31,-7,4,4],[38,-15,7,6],[49,-22,6,5],[-24,-10,6,5],
 [-34,-3,5,7],[-41,-15,6,6],[-46,11,8,6],[-31,35,6,7],[56,12,6,7],
 [44,21,7,6],[38,39,9,7],[52,57,9,8],[66,28,7,6],[4,58,8,8],
 [14,81,11,7],[-8,-12,4,6],[-21,71,8,6],[3,-19,5,6],[17,-15,3,5],
 [49,125,17,7],[-37,-25,4,6],[89,29,15,8],[-12,-32,8,8],[6,-39,6,6],
 [77,-24,6,6],[62,-31,7,5],[90,-31,5,5],[117,-43,6,4],[-14,105,10,7]
].map(([x,y,d,h])=>[...grid.xy(x,y).map(round),d,h])
groves.push([-143,24,10,7],[-136,63,6,5],[-153,-28,7,8],[-154,-44,9,8],
  [-141,-55,11,7],[-115,-93,15,8],[-91,-111,16,8],[-142,-15,11,8])

// Modern context, schematic. A length of road across the water supplies
// a contrast with the historical crossing. No particular pier count implied.
const road=frame(-90,-36)
const concrete=['rock','#b2afa0'], tarmac=['rock','#686968']
road.box(0,0,-12.36,116,7.47,.85,concrete,now)
road.box(0,0,-11.52,116,6.53,.08,tarmac,now)
for(const s of sides) {
  road.box(0,3.54*s,-11.56,116,.41,.41,concrete,now)
  road.box(0,3.54*s,-10.61,116,.13,.14,lead,now)
  for(let i=-7;i<=7;i++) road.box(i*8.15,3.54*s,-11.18,.12,.14,.61,lead,now)
}
for(const s of sides) {
  if(s<0) {
    road.rake([-57.76,0,-11.912],[-64.68,0,-12.024],6.53,.425,tarmac,now)
    road.rake([-64.49,0,-11.99],[-69.21,-.03,-12.419],6.43,.392,tarmac,now)
  }
  else {
    road.rake([57.49,0,-12.01],[75.42,3.88,-11.668],6.54,.48,tarmac,now)
    road.rake([74.48,3.72,-11.69],[88.32,5.44,-11.277],6.48,.484,tarmac,now)
    road.rake([87.69,5.36,-11.29],[92.59,5.57,-11.711],6.46,.47,tarmac,now)
  }
}
for(let j=-4;j<=4;j++) {
  road.box(j*14.24,0,-21.56,1.36,5.83,8.51,concrete,now)
  road.box(j*14.24,0,-13.21,2.27,7.11,.92,concrete,now)
}
for(const [x,y,yaw] of [[-7,42,-7],[3,43,-8],[19,37,22],[28,41,25],[37,45,21],
  [58,13,-4],[68,12,-6],[-31,21,13],[-38,19,11],[-36,56,13],[76,34,41]]) {
  const f=grid.sub(x,y,yaw), z=ground(x,y)
  f.box(0,0,z-4.1,8.42,5.9,9.13,pale,now)
  f.add('roof',0,0,z+5,8.99,6.48,2.42,tile,now)
  f.box(3.37,.3,z+6.41,.62,.93,1.68,core,now)
  for(const s of sides) f.box(2.31*s,-2.95,z+2.61,1.13,.13,1.82,['glass','#69706d'],now)
}
for(const [x,y,a] of [[-6,32,14],[26,33,16],[43,26,-22],[-27,26,-17]]) {
  const f=grid.sub(x,y,a), z=ground(x,y)
  f.box(0,0,z-3.91,8.71,4.57,6.43,earth,past)
  f.add('roof',0,0,z+2.44,9.56,5.83,3.53,straw,past)
  for(const u of [-3.9,.41,3.9]) f.box(u,-2.31,z-1.71,.23,.16,4.29,wood,past)
  f.add('door',-.31,-2.34,z-.84,1.19,.14,2.79,oak,past)
}

// Walk at the lower chamber level. Curved in plan, with the tower at
// the lower western end. A slight earth rim suffices in the park today.
const one=2.56,two=5.18,eaves=7.78
const run=[[3.01,-6.24],[5.86,-6.68],[8.54,-6.83],[12.22,-6.51],
  [16.37,-5.17],[20.33,-3.19],[23.17,-.71],[24.72,2.46],[25.19,5.42],
  [24.71,8.74],[23.11,11.89],[20.38,14.01],[16.68,15.41],[13.21,15.65],
  [9.68,14.89],[6.83,13.21],[4.81,10.9],[3.49,8.61],[2.89,6.33],[2.78,3.37]]
const lip=run.slice(1).map((v,i)=>line(run[i],v))
for(const [i,f] of lip.entries()) {
  const w=f.length
  f.box(w/2,0,-5.8,w+.41,1.6,one+5.8,stone,past)
  f.box(w/2,.13,one-.11,w+.39,1.27,.11,buff,past)
  f.box(w/2,-.49,one-.08,w+.27,.63,.87,stone,past)
  f.box(w/2,-.49,one+.76,w+.27,.7,.12,buff,past)
  if(i%3!==1) {
    const u=w*.52
    f.box(u,-.48,one+.87,1.17,.63,.67,stone,past)
    f.box(u,-.48,one+1.53,1.21,.69,.13,buff,past)
  }
  if([1,5,8,12,16].includes(i)) {
    for(const t of [-1,0,1]) {
      const u=w*.51+.451*t,v=vary(-.19,.14)
      const p=f.xy(u,v)
      f.box(u,v,level(...p)-.21,vary(.28,.68),vary(.29,.53),vary(.227,.34),core,now,vary(-29,29)).pitch=round(vary(-12,12))
    }
  }
}
// A single proposed opening, running on from the south side of the tower.
const gate=grid.sub(3.04,-4.87,-90)
gate.wall(-1.41,1.62,0,1.6,-3.52,one,[[0,2.19,.03,1.78,.76,stone]],stone,past)
gate.box(0,0,one-.05,3.04,1.64,.09,buff,past)
gate.box(.862,-.46,one,1.32,.71,.93,stone,past)
gate.box(.862,-.46,one+.88,1.35,.76,.11,buff,past)
gate.jambs(0,-.81,.04,2.34,1.78,.76,ledge,past)
gate.box(0,-.03,-.22,2.13,2.27,.27,buff,past)
for(const s of sides) {
  const leaf=gate.sub(.976*s,.06,s*90)
  leaf.add('door',.52*s,0,.063,1.04,.102,1.94,oak,past)
  for(const z of [.37,1.55]) {
    leaf.box(.43*s,.067,z,.86,.076,.12,iron,past)
    leaf.box(.44*s,-.061,z,.87,.073,.104,dark,past)
  }
}
// Timber and stone on the court floor. The inferred lane is narrow and
// patchy. Do not mark the buried first-phase kitchen or a fire horizon.
for(let j=0;j<14;j++) {
  for(let i=-1;i<=1;i++) {
    const x=4.39+.504*j+.12*i,y=-4.89+.142*j+i*.51
    const z=ground(x,y)
    box(x,y,z-.167,.5,vary(.39,.54),vary(.169,.208),j%2?core:buff,past,15+vary(-6,6)).pitch=round(vary(-3,3))
  }
}
const sheds=[grid.sub(13.41,1.09,13),grid.sub(16.34,9.02,28)]
for(const [i,f] of sheds.entries()) {
  const length=i?5.31:7.83,width=i?3.79:4.48
  const a=length/2,b=width/2, base=i?.07:.05, beam=2.58
  f.box(0,0,-1.93,length,width,1.93+base,core,past)
  f.box(0,0,base-.04,length-.52,width-.52,.051,['stone','#81654b'],past)
  f.wall(-a,a,-b+.24,.51,base,beam,[[-.53,1.38,base,1.93],[a-1.06,.71,.98,1.67]],stone,past)
  f.wall(-a,a,b-.24,.51,base,beam,[[.67,1.05,1.19,1.92]],stone,past)
  f.box(-.54,-b+.21,1.91,1.93,.57,.21,oak,past)
  for(const j of sides) {
    const q=f.sub(j*(a-.25),0,j*90)
    q.wall(-b+.43,b-.43,0,.5,base,beam,[[0,.94,.93,1.82]],core,past)
    f.box(j*a,0,2.47,.23,width,.22,wood,past)
    f.box(0,j*(b-.23),2.41,length,.28,.22,wood,past)
    f.box(a-1.05+j*.34,-b+.11,.97,.13,.47,.71,oak,past)
  }
  const ridge=beam+2.42
  f.add('roof',0,0,beam-.05,length+.93,width+.92,2.54,straw,past)
  f.box(0,0,ridge-.09,length+1.05,.27,.22,wood,past)
  for(const u of [-a-.47,0,a+.47]) {
    for(const j of sides) f.rake([u,j*(b+.49),beam-.09],[u,0,ridge],.16,.17,oak)
    f.box(u*.89,0,2.38,.15,width-.41,.18,oak,past)
  }
  f.add('door',-1.14,-b+.91,base,1.27,.11,1.88,wood,past,90)
}

// A small working table and an illustrative later pitcher. Three feet,
// a slashed strap, bands and a dark patch recall the earlier museum find.
function trestle(f,z,w,d,b) {
  f.box(0,0,z+b-.065,w,d,.065,oak,past)
  for(const s of sides) {
    f.box(s*w*.356,0,z,.13,d*.8,.083,dark,past)
    f.box(s*w*.356,0,z+.076,.11,.12,b-.18,wood,past)
    f.box(s*w*.356,0,z+b-.14,.11,d*.82,.078,wood,past)
  }
  f.box(0,0,z+.23,w*.74,.078,.065,wood,past)
}
const stand=sheds[0].sub(1.59,-.74,-9)
trestle(stand,.061,1.61,.78,.81)
const pot=stand.sub(-.11,-.06,-24)
const glaze=['plaster','#728044'], olive=['plaster','#9d8a43'], lipTone=['plaster','#5d5329']
for(let k=0;k<3;k++) {
  const foot=pot.sub(0,0,k*120-4)
  foot.drum(0,-.085,.871,k?.026:.021,.051,k?glaze:lipTone,past)
  foot.drum(0,-.085,.901,.035,.034,lipTone,past)
}
// A turned profile with a void down to the shoulder. The grey plug
// recalls the earlier repaired pitcher rather than a find in this room.
const shape=[[.917,.099],[.928,.111],[.941,.121],[.953,.129],[.968,.137],
  [.982,.143],[.998,.146],[1.045,.145],[1.066,.139],[1.079,.131],
  [1.091,.119],[1.099,.103],[1.109,.091],[1.118,.079],[1.131,.071],
  [1.164,.074],[1.178,.084],[1.19,.087],[1.202,.081]]
for(let i=0;i<shape.length-1;i++) {
  const [z,r]=shape[i],h=shape[i+1][0]-z+.001
  const m=i<2||i>15||i===10?olive:glaze
  if(i<7) pot.drum(0,0,z,r,h,m,past)
  else {
    // Keep the shoulder sealed below the open mouth. Laps must
    // exceed the step in radius even at the steepest change.
    const skin=Math.max(.011,Math.abs(r-shape[i+1][1])+.004,Math.abs(r-shape[i-1][1])+.004)
    pot.ring(0,0,z,r,h,skin,m,past)
  }
}
pot.drum(0,0,1.046,.129,.002,soot,past)
// A dark inner wall under the lip, still open to the shoulder.
pot.ring(0,0,1.128,.066,.07,.009,['plaster','#413a1b'],past)
pot.ring(0,0,1.175,.076,.025,.012,lipTone,past)
for(const [z,r] of [[.991,.146],[1.049,.148],[1.065,.144],[1.166,.077]]) {
  pot.ring(0,0,z,r,.005,.008,lipTone,past)
}
pot.box(0,-.084,1.183,.055,.038,.018,olive,past)
pot.box(.124,-.041,.956,.018,.032,.025,lead,past,-18)
pot.box(.132,-.043,.962,.012,.025,.019,['metal','#c6c6bc'],past,-18)
pot.rake([0,.108,1.085],[0,.211,1.101],.038,.023,glaze)
pot.rake([0,.211,1.101],[0,.197,1.16],.038,.018,glaze)
pot.rake([0,.197,1.16],[0,.069,1.153],.038,.022,olive)
for(let i=0;i<4;i++) pot.box(0,.112+i*.02,1.178,.031,.004,.002,wood,past,21)
for(const x of [-.48,.48]) {
  stand.drum(x,.064,.871,.089,.026,wood,past)
  stand.ring(x,.064,.897,.101,.092,.018,oak,past)
  stand.ring(x,.064,.949,.103,.012,.013,iron,past)
}
stand.box(.13,.231,.878,.43,.044,.021,oak,past,8)
stand.drum(.35,.262,.877,.055,.026,oak,past)
const tubs=[]
for(const s of sides) {
  const tub=sheds[0].sub(-2.66,s*.48)
  // Sink the lower ends a centimetre into the flags. A heavier basal
  // hoop emphasises the contact with the floor of this unlit corner.
  const cask=tub.drum(0,0,.049,.31,.731,wood,past)
  cask.sides=12
  tubs.push({tub,cask})
  tub.ring(0,0,.074,.321,.052,.024,dark,past)
  for(const z of [.19,.63])tub.ring(0,0,z,.334,.046,.042,iron,past)
  tub.drum(0,0,.776,.31,.038,oak,past)
}

// 8 m by 7.2 m overall. The western light faces the estuary.
// Casing survives in small courses above a robbed, rough lower core.
const W=grid.sub(-4,0,-90),N=grid.sub(0,3.6,180)
const E=grid.sub(4,0,90),S=grid.sub(0,-3.6)
const tw=1.76,thin=1.31
const westInside=-4+tw,eastInside=4-thin,northInside=3.6-tw
const fronts=[[W,-3.326,3.326],[N,-3.717,4],[S,-3.717,1.53]]
for(const [f,a,b] of fronts) {
  f.box((a+b)/2,(tw+.28)/2,-4.61,b-a,tw-.28,one+4.61,core)
  f.box((a+b)/2,.13,-3.96,b-a+(f===W?.564:0),.322,one+3.96,stone,past)
  f.box((a+b)/2,.016,-2.71,b-a,.54,1.36,stone,past)
  f.box((a+b)/2,.035,-1.36,b-a,.36,.21,buff,past)
  const count=Math.ceil((b-a)/.947)
  for(let i=0;i<count;i++) {
    const w=(b-a)/count,u=a+(i+.5)*w
    const scar=Math.min(one-.01,.81+.96*(.5+.5*Math.sin(.86*u+(f===W?2.8:.8)))+vary(-.19,.12))
    f.box(u,.14,scar,w+.012,.317,one-scar+.025,core,now)
    // Offset each lower scar independently to keep a broken arris.
    for(let k=0;k<4;k++) {
      const len=vary(.59,1.02)*w, c=u+vary(-.13,.13)
      const h=vary(.128,.217)
      const z=scar+.05-k*.154
      f.box(c,.228+k*.026,z-h,len,.399,h+.07,k%2?core:['rock','#817760'],now,vary(-8,8)).pitch=round(vary(-8,9))
    }
    for(let k=0;k<3;k++) {
      const v=vary(.242,.337),z=vary(-1.02,.52)
      f.box(u+vary(-.17,.17),v,z,w*vary(.59,1.12),.361,vary(.26,.51),k===1?core:['rock','#867f67'],now,vary(-11,12)).pitch=round(vary(-7,8))
    }
  }
}
box(.07,.01,-2.81,5.55,3.91,2.81,['stone','#95856c'])
box(2.67,-1.78,-2.86,2.7,2.68,2.86,core)
box(2.73,-3.24,-3.14,2.55,.73,3.14,core)
box(3.41,.54,-2.91,1.38,2.57,2.91,core)
box(2.94,-.14,-.054,1.77,.59,.063,core)
for(const [v,d,w] of [[.15,.3,.203],[.805,1.01,.566]]) {
  E.wall(-.56,1.858,v,d,-.01,one,
    [[-.159,w,.87,1.74],[.973,1.136,.002,1.83,.41]],stone)
}
for(const s of sides) E.box(-.159+s*.223,.806,.868,.067,1.019,.878,buff,both,-s*9.8)
E.jambs(.973,-.018,.01,1.136,1.83,.41,buff)
E.box(-.16,-.02,1.76,.47,.19,.12,ledge)
E.box(-.16,-.02,.8,.43,.21,.11,ledge)
E.add('door',1.418,.69,.016,1.12,.079,1.82,wood,past,90)
for(const z of [.38,1.45]) E.box(1.352,.72,z,.089,1.05,.078,iron,past)

// A through light with separate outside skin and inner arch. The aperture
// grows in the thickness of the wall. A fan of small voussoirs marks the
// outer arc. Bars are hypothetical where the detailed west drawing is silent.
function light(f,a,b,z,u,d,phase,fire=false,shut=true) {
  const sill=z+.55,t=z+1.588, top=z+(z===one?two-one:eaves-two)
  const firecut=fire?[[ -1.282,1.43,z,z+1.27,.33,core]]:[]
  const extraAt=(j)=>j===0?[]:firecut
  const weathered=phase===both?['coursed','#807863','#d3b58b']:buff
  const builds=[[0,.28,.301,sill,t,.186],[.28,d,1.21,z+.29,z+1.81,.46]]
  for(const [j,[back,front,w,l,h,q]] of builds.entries()){
    f.wall(a,b,(back+front)/2,front-back,z,top,[...extraAt(j),[u,w,l,h,q,buff]],stone,phase)
  }
  f.box(u,.31,sill-.144,1.21,.112,.157,trim,phase)
  f.box(u,d-.32,z+.22,1.37,.83,.096,ledge,phase)
  for(const s of sides) {
    f.box(u+s*.217,.051,sill,.136,.151,t-sill,weathered,phase)
    f.box(u+s*.63,d-.021,z+.32,.119,.16,1.51,buff,phase)
    if(shut) {
      const panel=f.sub(u+s*.503,.853,s*4)
      panel.box(0,0,sill-.032,.047,1.057,1.37,oak,past)
      for(const y of [.18,1.09]) panel.box(-.032*s,0,sill+y,.032,.963,.065,iron,past)
    }
  }
  // Short skewbacks approximate the deep reveal.
  for(const s of sides) f.box(u+.592*s,.59,z+.31,.067,.65,1.49,buff,phase,-s*5)
  f.box(u,.027,sill-.106,.618,.156,.109,weathered,phase)
  for(let j=-3;j<=3;j++) {
    const q=j*24*rad
    f.box(u+.263*Math.sin(q),.049,t+.257*Math.cos(q)-.089,.12,.163,.176,
      j%2&&phase===past?ledge:weathered,phase).pitch=-j*24
  }
  f.box(u,.139,sill,.022,.026,1.206,iron,past)
  for(let j=0;j<5;j++) f.box(u,.139,sill+.165+j*.188,.337,.022,.018,iron,past)
}
light(W,-1.857,1.857,one,.114,tw,both)
light(N,-4,4,one,.848,tw,both,true)
light(E,-.51,1.858,one,.61,thin,both,false,false)
light(W,-1.857,1.857,two,.036,tw,past)
light(N,-4,4,two,.756,tw,past,true)
light(E,-.51,1.858,two,.614,thin,past,false,false)

// The northern recess is not a painted silhouette. The outer leaf
// remains behind it. The short flues above the recess are conjectural.
const hearthX=-1.282
for(const [z,phase] of [[one,both],[two,past]]) {
  const f=N.sub(hearthX,0)
  f.box(0,.308,z,1.438,.065,1.26,pitch,phase)
  f.box(0,.71,z+1.022,.96,.82,.175,soot,past)
  f.box(0,1.27,z-.02,1.64,1.92,.089,buff,phase)
  f.jambs(0,1.763,z+.055,1.56,z+1.267,.352,buff,phase)
  f.box(0,1.791,z+1.694,1.96,.36,.133,ledge,phase)
  for(const j of sides) {
    f.box(.25*j,1.21,z+.083,.714,.213,.14,dark,past,j*18)
    f.box(.42*j,1.24,z+.089,.041,.669,.204,iron,past)
    f.box(.42*j,1.576,z+.088,.061,.067,.339,iron,past)
  }
  f.box(0,1.08,z+.225,.81,.147,.121,wood,past,7)
}
// South wall, seat and return. The passage bends towards the west.
// A second entrance next to the stair leads towards the walk.
const walk=1.17, route=.74
for(const [z,phase] of [[one,both],[two,past]]) {
  const top=z===one?two:eaves
  S.wall(-4,.59,.178,.356,z,top,[[-2.093,.143,z+.83,z+1.28]],stone,phase)
  S.wall(-4,.59,1.503,.533,z,top,[[-1.202,.859,z+.002,z+1.677,.382]],stone,phase)
  S.box(-3.681,.8,z,.668,.92,top-z,stone,phase)
  S.box(-.067,.802,z,1.33,.91,top-z,stone,phase)
  S.box(-2.014,.808,z+1.94,2.76,.961,top-z-1.94,stone,phase)
  S.box(-2.027,.811,z-.15,2.79,.93,.155,buff,phase)
  S.box(-1.142,1.296,z-.15,.91,.95,.157,ledge,phase)
  S.jambs(-1.202,1.757,z+.018,.911,z+1.679,.31,trim,phase)
  S.box(-3.123,.786,z+.01,.437,.91,.415,core,phase)
  S.box(-2.879,.786,z+.028,.163,.91,.397,pitch,past)
  for(const j of sides) {
    S.box(-3.028+j*.212,.797,z+.403,.144,.83,.087,oak,past)
    S.box(-3.026,.797+j*.32,z+.402,.328,.19,.091,oak,past)
  }
  S.box(-3.009,.795,z+.412,.33,.341,.018,soot,past)
  S.box(-2.122,.397,z+.706,.51,.56,.138,buff,phase)
  S.box(-2.122,.246,z+1.281,.48,.51,.128,ledge,phase)
  S.box(.688,.883,z,.218,1.778,top-z,stone,phase)
  if(z===one) {
    S.wall(.795,1.558,.878,tw,z,top,[[walk,route,z,z+1.741,.287]],stone,past)
    S.box(walk,.888,z-.177,.806,1.87,.177,ledge,past)
    S.jambs(walk,-.065,z,.91,z+1.734,.313,buff,past)
    S.box(1.762,.307,z,.459,1.125,top-z,stone,past)
    S.box(1.24,-.764,z-.13,2.73,1.61,.159,buff,past)
    S.box(1.21,-1.424,z,.52,2.64,.709,stone,past,90)
    S.box(1.21,-1.424,z+.683,.59,2.68,.116,ledge,past,90)
    // Carry the proposed wall-walk return on the jamb and corbels,
    // clear of the western approach to the gateway.
    S.box(1.24,-.143,-3.96,2.17,.293,z+3.85,stone,past)
    for(const u of [.376,1.21,2.037]) {
      S.box(u,-.31,z-.518,.276,.72,.397,buff,past)
      S.box(u,-.626,z-.313,.33,1.28,.199,buff,past)
    }
  } else {
    S.box(1.13,.816,z,.721,1.71,top-z,stone,past)
  }
}
// Full-height protected corner. Split at the east entrance to the stair.
S.box(2.772,.317,0,2.456,.644,eaves,stone,past)
S.box(1.149,.877,0,.812,1.774,one,stone)
S.box(1.454,1.438,0,.201,.819,one,stone)
E.wall(-3.07,-.497,.121,.244,0,one,[[-2.373,1.107,.004,1.823,.29]],stone,past)
E.box(-1.937,.118,one,2.894,.259,eaves-one,stone,past)
E.jambs(-2.373,.034,.022,1.091,1.81,.3,buff,past)
E.box(-.539,.652,.001,.117,1.303,2.043,stone)
// The solid cheeks clear the centre of the stair. The first few courses
// survive at the entry and the top part is now lying on the grass.
S.box(2.69,.314,-.19,2.634,.636,.457,core,now)
E.box(-1.56,.145,-.14,.53,.315,.74,core,now)
E.box(-.67,.824,one,.39,1.029,two-one,core,now)
const spindle=[2.634,-1.629]
const stair=grid.sub(...spindle)
stair.drum(0,0,-.06,.154,two+.18,trim,past)
const steps=[]
for(let j=0;j<29;j++) {
  const h=j<16?(j+1)*one/16:one+(j-15)*(two-one)/13
  // Bring the first flight onto the room side. Turn more steeply
  // below the first landing, then climb to the broader upper one.
  const a=j<=10?-103-j*27.3:j<=15?-539.5+(15-j)*32.7:-539.5-(j-15)*25.224
  const f=stair.sub(0,0,a)
  steps.push({h,a,f})
  f.box(.588,0,h-.114,.903,.433,.114,buff,past)
  f.box(.785,.212,h-.075,.517,.052,.067,ledge,past)
}
for(const z of [one,two]) {
  // Leave the well open above all the treads.
  box(-.342,.013,z-.149,3.934,3.763,.15,oak,past)
  box(2.158,.72,z-.149,1.194,2.519,.15,oak,past)
  for(let j=0;j<5;j++) {
    box(-1.956+.784*j,0,z-.306,.157,3.911,.161,wood,past)
    for(const s of sides) {
      box(-1.956+.784*j,s*1.833,z-.29,.153,.034,.137,pitch,now)
    }
  }
  if(z===one) box(1.698,-1.599,z-.098,.458,.641,.099,buff,past)
  else box(1.89,-1.612,z-.098,.783,.751,.099,buff,past)
  box(2.19,.691,z-.301,.151,2.41,.18,wood,past)
}
box(1.461,-2.453,one-.18,.296,1.137,.18,buff,past)
box(1.817,-.625,two-.19,.82,.39,.194,buff,past)
// A simple barring arrangement, low roof and chimney. No evidence for a
// spiral continuing to roof level. Avoid a supposed patrol route up here.
box(.094,0,eaves-.228,5.09,3.92,.227,oak,past)
box(3,-1.497,eaves-.203,2.293,3.069,.21,oak,past)
for(const u of [-1.87,-.34,1.22]) {
  box(u,.013,eaves-.412,.211,3.98,.224,wood,past)
  for(const s of sides) rake([u,1.771*s,eaves-.791],[u,1.078*s,eaves-.404],.161,.144,wood)
}
grid.add('roof',0,0,eaves-.053,7.258,6.31,1.23,tile,past)
box(0,0,eaves+1.102,7.688,.208,.147,lead,past)
for(const [f,w] of [[W,6.71],[E,6.71],[N,8],[S,8]]) {
  f.box(0,.282,eaves-.146,w,.583,1.074,stone,past)
  f.box(0,.282,eaves+.876,w+.074,.671,.154,buff,past)
  f.box(0,.017,eaves-.176,w+.081,.182,.151,buff,past)
  for(let j=0;j<4;j++) {
    const u=(j-1.5)*w/4
    f.box(u,.301,eaves+1.012,.969,.597,.566,stone,past)
    f.box(u,.301,eaves+1.535,1.027,.66,.139,buff,past)
  }
}
N.box(hearthX,.803,eaves-.12,1.23,1.14,2.47,stone,past)
N.box(hearthX,.803,eaves+2.216,1.36,1.28,.212,ledge,past)
N.box(hearthX,.803,eaves+2.423,.63,.46,.017,soot,past)

// Contemporary skyline. Upper courses trail away from a tall remnant
// around the chimney. The west and north corner remains well defined.
function breakTop(f,start,end,h0,h1,v,d,z,n) {
  const step=(end-start)/n
  for(let i=0;i<n;i++) {
    const u=start+(i+.5)*step
    const top=z+mix(h0,h1,(i+.5)/n)+vary(-.14,.16)
    f.box(u,v,z-.141,step+.023,d,top-z+.141,stone,now)
    // Break only the exposed bed above the solid wall. Leave the
    // rubble embedded and mask the long square outer edges of its core.
    const depth=d*vary(.72,.96), h=vary(.257,.423)
    f.box(u,v-(d-depth)*.53,top-.155,step+.037,depth,h,core,now,vary(-6,6)).broken=true
    if(i%2===1) {
      f.box(u+.02,v-vary(-.17,.18),top-.063,.47,.51,.349,core,now,vary(-14,15)).broken=true
    }
    if(z===two&&f!==S) {
      f.box(u-.06,.094,top-.191,step*.83,.327,.263,stone,now,vary(-9,9)).broken=true
    }
  }
}
breakTop(N,-4,-2.29,.45,1.49,.88,1.74,two,3)
breakTop(N,-2.29,-.43,2.01,1.33,.88,1.74,two,4)
breakTop(N,-.43,4,.82,.27,.88,1.74,two,6)
breakTop(W,-1.85,1.85,.36,.19,.88,1.74,two,6)
breakTop(S,-4,-1.11,.54,.18,.89,1.72,two,5)
breakTop(S,-1.11,.771,.17,.25,.89,1.72,two,3)
breakTop(E,-.51,1.85,.21,.52,.68,1.31,two,4)
// A handful of courses survive on the low return at the tower.
breakTop(grid.sub(1.181,-4.714),-.83,.912,.027,.51,.23,.69,.008,4)
for(const [f,u,v] of [[E,-.525,.7],[S,.771,.84]]) {
  for(let j=0;j<14;j++) {
    f.box(u+vary(-.11,.11),v+vary(-.138,.139),.92+.289*j,
      vary(.23,.46),vary(.69,1.11),vary(.18,.35),j%2?flake:core,now,vary(-12,12)).pitch=round(vary(-11,11))
  }
}

// A separate fallen angle. Course ends stand nearly vertical and break
// away at the tips. The scalloped bite and step ends refer to the lost
// stair. Neither the internal fracture nor the fall angle is surveyed.
const fall=grid.sub(5.975,-2.817,-13)
fall.box(-.463,.038,-.59,.961,3.611,1.66,core,now)
for(const s of sides) {
  if(s<0) {
    // A thinner wedge breaks away towards the gate. Keep all the
    // courses bedded into the heel of the fallen stone.
    fall.box(.225,-1.316,-.56,.784,.988,1.009,core,now,-7)
    fall.box(.197,-1.295,.284,.779,.914,.369,core,now,-7).broken=true
    fall.box(.145,-1.572,.454,.584,.457,.385,core,now,7).broken=true
    fall.box(.254,-.922,.378,.644,.355,.506,core,now,-18).broken=true
    for(const i of [-1,0,1]) {
      fall.box(.684-.059*i,-1.254+.327*i,-.268,.461,.396,.605-.146*i,core,now,-12+23*i).broken=true
    }
  } else {
    fall.box(.336,1.351,-.56,.876,.903,1.612,core,now)
    fall.box(.289,1.351,.949,.923,.989,.451,core,now).broken=true
    for(let j=-2;j<=2;j++) {
      const h=1.315+.157*Math.sin(2.55*j+.63)
      fall.box(.857-j*.028,1.34+.184*j,h/2-.164,h,.204,.238,j%2?core:stone,now,-j*2).pitch=round(82+j*4)
    }
  }
  const q=fall.sub(-.104,1.26*s,s*90)
  for(let i=-3;i<=3;i++){
    const u=i*.229,t=vary(.87,1.66)*(s<0?.67:1)
    q.box(u,-.488,-.188,.221,.272,t,stone,now,vary(-5,5))
    q.box(u,-.471,t-.294,.212,.281,.31,core,now,vary(-8,8)).broken=true
  }
}
for(let j=-8;j<=8;j++) {
  const v=j*.197, z=1.49+.31*Math.sin(v*2.2)+vary(-.16,.19)
  fall.box(-.717,v,z/2-.094,z,.205,.287,j%3?stone:ledge,now).pitch=87
  fall.box(-.318,v,z-.41,vary(.369,.66),.201,.36,j%3?core:stone,now,vary(-9,9)).pitch=round(vary(-13,15))
  fall.box(-.335,v,-.19,.593,.223,z-.113,core,now)
}
for(let j=-3;j<=3;j++) {
  // A few torn ends crossing the hollow. They no longer form an
  // intact flight standing in the open air.
  const p=fall.sub(.053,.07+j*.246,7*j)
  const z=.452+.164*j+.051*Math.cos(j*2.41)
  const w=.751+.12*Math.cos(j*1.52)
  p.box(.123,0,z,w,.323,.276,j%2?core:stone,now).pitch=round(14*j-7)
  const x=.377-.04*j
  p.box(x,0,-.353,.376,.361,Math.max(.28,z+.463+.067*j),core,now,6*j).broken=true
}
for(let j=0;j<16;j++){
  const u=vary(-.69,1.02), v=vary(-2.35,-1.72)
  const [x,y]=fall.xy(u,v)
  fall.box(u,v,level(x,y)-.081,vary(.19,.48),.219,vary(.14,.29),j%2?core:flake,now,vary(-34,34)).pitch=round(vary(-18,13))
}

// Furnishings illustrate scale. Keep routes to windows, stair, seat,
// chamber hearth and wall-walk clear.
const bed=grid.sub(-1.512,.045,90)
bed.box(0,0,two+.391,2.02,1.079,.148,oak,past)
bed.box(0,0,two+.529,1.994,1.018,.151,pale,past)
bed.box(-.218,0,two+.669,1.501,1.013,.056,['plaster','#8a4630'],past)
bed.box(.694,0,two+.668,.447,.772,.116,pale,past)
for(const s of sides){
  for(const j of sides) bed.box(s*.978,.511*j,two,.111,.111,.841,wood,past)
  bed.box(s*.977,0,two+.42,.098,1.098,s>0?.66:.39,wood,past)
  bed.box(-.214,.511*s,two+.451,1.523,.041,.26,['plaster','#8a4630'],past)
}
// Keep the box by the north light clear of the hearth apron and
// the head of the bed. This is an illustrative choice of furnishing.
const chest=grid.sub(-.296,1.442)
chest.box(0,0,two,1.022,.568,.481,wood,past)
chest.box(0,0,two+.477,1.064,.587,.067,oak,past)
for(const s of sides)chest.box(.338*s,0,two,.066,.616,.558,iron,past)
chest.box(0,-.3,two+.27,.103,.051,.219,metal,past)
const bench=grid.sub(-1.684,1.313,12)
bench.box(0,0,one+.409,.966,.379,.082,oak,past)
for(const s of sides)bench.box(s*.318,0,one,.088,.291,.419,wood,past)
const bin=grid.sub(-1.426,.887)
for(const j of [-1,0,1]) {
  const f=bin.sub(.086*j,j*.902,j*31)
  f.drum(0,0,.01,.346,.826,wood,past).sides=12
  for(const z of [.131,.58,.796]) f.ring(0,0,z,.354,.049,.027,iron,past)
  f.drum(0,0,.825,.327,.063,oak,past)
}
box(.139,1.38,.016,1.877,.827,.461,oak,past)
box(.14,1.38,.47,1.9,.867,.091,wood,past)
for(const s of sides)box(.14+.624*s,1.38,.033,.083,.88,.54,iron,past)

const view=(key,eye,look,f=grid)=>({key,eye:from(f,...eye),look:from(f,...look)})
const views=[
  view('tide',[42.91,16.81,31.23],[4.82,-.44,-2.36]),
  view('rim',[24.22,16.86,8.73],[8.22,8.03,1.81]),
  view('gate',[-4.74,-6.08,1.96],[2.93,-4.92,1.29]),
  view('yard',[22.71,3.42,21.08],[10.51,3.164,.21]),
  view('pitcher',[.827,-.409,1.443],[.061,-.126,1.143],stand),
  view('store',[-.488,-.293,1.412],[1.127,-.039,1.335]),
  view('turn',[12.11,-4.93,3.26],[8.04,-3.569,2.092]),
  view('hearth',[.129,-1.194,4.008],[.19,.103,3.896]),
  view('west',[.092,-.326,3.852],[-2.38,-.107,3.793]),
  view('privy',[-1.26,-2.746,3.792],[-2.39,-2.813,3.183]),
  view('upper',[2.036,-.644,6.659],[1.016,-.132,6.427]),
  view('fall',[-11.47,10.99,1.553],[-3.81,3.757,2.494])
]

function contains([x,y,z],p) {
  x-=p.at[0]
  y-=p.at[1]
  z-=p.at[2]
  const a=(p.rotate||0)*Math.PI/180
  const b=(p.pitch||0)*Math.PI/180
  const [w,d,h]=p.size
  const u=x*Math.cos(a)+y*Math.sin(a),v=y*Math.cos(a)-x*Math.sin(a)
  const l=u*Math.cos(b)+z*Math.sin(b),t=z*Math.cos(b)-u*Math.sin(b)
  if(Math.abs(l)>w/2||Math.abs(v)>d/2||t<0||t>h)return false
  if (p.type==='ring'||p.type==='column'){
    if ((l*l*4/(w*w)+v*v*4/(d*d))>1) return false
    if (p.thickness && (l*l/((w/2-p.thickness)**2)+v*v/((d/2-p.thickness)**2))<1) return false
  }
  if(p.type==='arch'){
    const edge=Math.min(w*.1,h*.24)
    if ((l/(w/2-edge))**2+(t/(h-edge))**2 <1) return false
  }
  if(p.type==='roof' && t>h*(1-2*Math.abs(v)/d)) return false
  return true
}


// Round-trip checks on the printed orders of magnitude.
assert(E.y>W.y && N.x<S.x)
assert(Math.abs(Math.hypot(W.x-E.x,W.y-E.y)-8)<.001)
assert(Math.abs(Math.hypot(S.x-N.x,S.y-N.y)-7.2)<.001)
assert(Math.abs(northInside*2-3.68)<.001 && Math.abs(eastInside-westInside-4.93)<.001)
assert(one===2.56 && two>one && eaves>two)
assert(ground(7,2)<.029 && ground(7,2)>-.25)
assert(ground(14,-27)<-7.5 && level(-112,11)<tide)
assert(Math.abs(Math.hypot(fall.x,fall.y)-6.61)<.1)
const issues=[]
function issue(test,msg) { if(!test && issues.length<28 && !issues.includes(msg)) issues.push(msg) }
function clear(point,label,phase=both,checkFloor=true) {
  if(checkFloor) issue(point[2]-grade>level(...point),label+' under terrain')
  const hit=parts.find(p=>(!p.phase||p.phase===phase||phase===both)&&contains(point,p))
  if(hit){
    const lx=inv.xy(hit.at[0],hit.at[1]).map(round)
    issue(false,label+' in '+[...lx,round(hit.at[2]-grade)]+' '+hit.size+' '+hit.phase)
  }
}
for(const {key,eye,look} of views) {
  for(let i=-7;i<14;i++) clear(eye.map((x,j)=>x+(look[j]-x)*i/20),key)
}
function visible(key,mark,phase=past) {
  const {eye,look}=views.find(v=>v.key===key)
  const [x,y,z]=mark.map((p,i)=>p-eye[i])
  const [a,b,c]=look.map((p,i)=>p-eye[i])
  issue(Math.abs(Math.atan2(y*a-x*b,x*a+y*b))<17*rad,key+' horizontal framing')
  issue(Math.abs(Math.atan2(z,Math.hypot(x,y))-Math.atan2(c,Math.hypot(a,b)))<18*rad,key+' vertical framing')
  const visible=parts.filter(p=>!p.phase||p.phase===phase)
  for(let j=1;j<60;j++) {
    const pos=eye.map((p,k)=>p+(mark[k]-p)*j/60)
    const hit=visible.find(p=>contains(pos,p))
    issue(pos[2]>level(...pos)+grade && !hit,key+' hidden '+(hit?[...inv.xy(...hit.at),hit.at[2]-grade].map(round):'by terrain'))
  }
}


visible('gate',from(gate,0,.37,1.19))
visible('pitcher',from(pot,.139,-.049,.976))
visible('pitcher',from(pot,0,0,1.193))
for(let j=0;j<=14;j++) clear(from(pot,0,0,1.056+.01*j),'open neck',past)
for(const {tub,cask} of tubs) {
  for(let i=0;i<12;i++) {
    const p=from(tub,.287*Math.cos(i*Math.PI/6),.287*Math.sin(i*Math.PI/6),.055)
    issue(contains(p,cask)&&parts.some(c=>c.phase===past&&c.type==='box'&&contains(p,c)),'barrel over floor')
  }
}
visible('store',from(E,-.159,-.04,1.25))
visible('turn',from(E,-2.373,.06,1.096))
visible('hearth',from(N,-1.282,1.283,one+.729))
visible('west',from(W,.114,.247,one+1.21))
visible('privy',from(S,-2.76,.793,one+.46))
visible('upper',from(bed,.067,0,two+.768))
visible('upper',from(chest,0,-.326,two+.347))
visible('fall',from(W,.114,-.06,one+1.129),now)
visible('fall',from(N,.848,-.061,one+1.13),now)

// Check actual occupied volumes across the stair flights, through both
// doorways, into the privy and across the gate. Heights are human-scale
// controls for this proposal, not claims about access to the ruin.
const routeTest=(f,u,v,z,k,ph=past)=>{
  for(const h of [.081,.53,1.31,1.698]) clear(from(f,u,v,z+h),k,ph)
}
for(let j=0;j<20;j++) {
  routeTest(grid,.809,.12+j*.068,two+.071,'hearth side of chest')
}
for(let i=0;i<steps.length;i++) {
  const {h,f}=steps[i]
  for(const r of [.48,.61,.76]) {
    for(const dz of [.071,.57,1.34,1.7,1.793]) {
      clear(from(f,r,0,h+dz),'stair '+i+' '+r+' '+dz,past)
    }
  }
}
for(let k=0;k<=18;k++){
  for(const s of [-.23,0,.23]) {
    routeTest(gate,s,-1.41+k*.173,.055,'gate')
    routeTest(E,.957+s,-.31+k*.115,.016,'store')
    routeTest(E,-2.414+s,-.26+k*.082,.009,'stair entry')
    routeTest(S,-1.208+s,.72+k*.091,one+.009,'seat entry')
    routeTest(S,walk+s,-.88+k*.173,one+.01,'walk')
  }
}
for(let j=0;j<=24;j++) {
  for(const s of [-.22,0,.22]) {
    const q=j/24
    routeTest(grid,walk+2.217*q,-4.372+s,one+.04,'walk return')
    routeTest(grid,3.386+s,-4.372-q*1.43,one+.04,'above gateway')
    routeTest(grid,-1.17-q*1.409,-2.789+s,one+.02,'privy turn')
    routeTest(grid,8-q*12.24,-4.876+s,.095,'approach')
    // Each landing must touch both the tread and the deck.
    for(const z of [one,two]) {
      const x=z===one?mix(1.939,1.19,q):mix(2.027,1.355,q)
      const y=(z===one?mix(-1.685,-1.471,q):mix(-1.91,-1.383,q))+s*.823
      const p=pt(x,y,z-.062)
      issue(parts.some(p0=>p0.phase!==now&&contains(p,p0)),'landing '+[z,q,s])
      routeTest(grid,x,y,z,'landing route')
    }
    routeTest(grid,-1.209+s,-1.426-1.392*q,two+.01,'upper privy')
  }
}
// The south lane between the bed foot and the privy must stay usable.
// Check a strip across the chamber, including under each knee brace.
for(let j=0;j<=42;j++) {
  for(const y of [-1.585,-1.35,-1.105]) {
    const x=-1.563+j*.068
    routeTest(grid,x,y,two+.01,'past bed')
    clear(pt(x,y,two+1.8),'under roof brace',past)
  }
}
for(const {h,f} of steps) {
  issue(parts.some(p=>p.phase===past&&contains(from(f,.682,0,h-.066),p)),'missing tread')
}
for(const s of sides) {
  for(let k=-68;k<58;k++) {
    issue(level(...road.xy(k,s*3.04))< -11.49,'road surface '+k)
  }
}
for(let j=0;j<=30;j++) {
  const y=-36+clamp(j/17)*3.8+clamp((j-17)/13)*1.6
  for(const off of [-2.82,0,2.82]) {
    const t=level(-32+j,y+off)
    issue(t< -11.55+j*.025 && t> -12.0+j*.021,'road approach '+j)
  }
}
for(const s of sides) {
  for(let i=-145;i<=145;i++) {
    issue(level(i,145*s)>tide+.12,'north or south water edge '+i)
    issue(level(145*s,i)>tide+.12,'east or west water edge '+i)
  }
}
console.log('Checked',parts.length,'parts')
assert(!issues.length,issues.join('\n'))
assert(views.length===12 && parts.length<=1500)
const dir = new URL('../../sites/loughor/',import.meta.url)
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(ch=>ch.key),views.map(v=>v.key))
const data={finish:'castle',ground:'#799354',terrain:true,parts,views,groves}
checkTerrain(terrain)
checkScene(data,chapters)
for (const [name,record] of [['terrain.json',terrain],['scene.json',data]]) {
  const json=JSON.stringify(record).replaceAll('},{','},\n{')+'\n'
  const file=new URL(name,dir)
  if (process.argv.includes('--check')) {
    assert(readFileSync(file,'utf8').replaceAll('\r\n','\n')===json,name+' needs regenerating')
  } else writeFileSync(file,json)
}
console.log('Loughor', parts.length, 'parts,', views.length, 'views')
