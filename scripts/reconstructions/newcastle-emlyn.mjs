// Newcastle Emlyn Castle, c.1532. All dimensions and judgements in sites/newcastle-emlyn/README.md.
// Run from the project root with Node 24. Uses only the local guide and authoring checks.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide,siteRecord} from '../community/content.mjs'
import {fileURLToPath} from 'node:url'
import {checkScene, checkTerrain} from '../heritage/model.mjs'

const glazing=[]
const file = name=>new URL('../../sites/newcastle-emlyn/'+name,import.meta.url)
const parts=[], views=[]
const bearing=0, court=24
const rad=Math.PI/180, round=n=>Math.round(n*1000)/1000
const {sin,cos,min,max,abs,hypot,exp}=Math
const shift=([x,y],u,v,a=0)=>[x+u*cos(a*rad)-v*sin(a*rad),y+u*sin(a*rad)+v*cos(a*rad)]
const place=([x,y,z])=>[...shift([0,0],x,y,bearing),court+z].map(round)
const distance=(a,b)=>hypot(...a.map((v,i)=>v-b[i]))
const middle=(a,b)=>a.map((v,i)=>(v+b[i])*.5)
function span(a,b) {
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])/rad
  const length=distance(a,b)
  return {angle,length,pt:(u,v=0)=>shift(a,u,v,angle)}
}
const clamp=t=>max(0,min(t,1))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const bump=t=>exp(-t*t)
let state=12714
const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const vary=(a,b)=>a+random()*(b-a)
const change=(a,b,t)=>a+(b-a)*t
const wall={material:'stone',colour:'#8f8d83',pastColour:'#b9aa97'}
const pale={material:'stone',colour:'#bab3a4',pastColour:'#d8c5a7'}
const ruin={material:'stone',colour:wall.colour,phase:'present'}
const lost={material:'stone',colour:wall.pastColour,phase:'past'}
const dress={material:'stone',colour:pale.pastColour,phase:'past'}
const oak={material:'timber',colour:'#916040',phase:'past'}
const dark={...oak,colour:'#61422e'}
const iron={material:'metal',colour:'#4c4540',phase:'past'}
const straw={material:'earth',colour:'#ac8b55',phase:'past'}
const slate={material:'slate',colour:'#69737d',phase:'past'}
const lime={material:'plaster',colour:'#e6d7b2',phase:'past'}
const track={material:'path',colour:'#a78960',phase:'past'}
function put(type,p,z,w,d,h,a=0,surface=wall) {
  assert(min(w,d,h)>.001, 'Bad size at '+p)
  parts.push({type,at:place([...p,z]),size:[w,d,h].map(round),rotate:round(a+bearing),...surface})
}
const box=(...args)=>put('box',...args)
function bar(a,b,z,d,h,surface=wall,extra=0) {
  const {length,angle}=span(a,b)
  box(middle(a,b),z,length+extra,d,h,angle,surface)
}
function drum(p,z,r,h,surface=wall,thickness=0) {
  put(thickness?'ring':'column',p,z,r*2,r*2,h,0,thickness?{...surface,thickness}:surface)
}
// Ends are the centre line of a pitched length. Offset the base to compensate
// for the depth of the timber, so a rake can land inside both supports.
function rake(a,b,w,h,surface=oak) {
  const {length,angle}=span(a.slice(0,2),b.slice(0,2))
  const pitch=Math.atan2(b[2]-a[2],length)
  box(shift(middle(a,b),sin(pitch)*h/2,0,angle),.5*(a[2]+b[2]-h*cos(pitch)),
    distance(a,b),w,h,angle,{...surface,pitch:round(pitch/rad)})
}

const ash={material:'stone',colour:'#a29782',pastColour:'#d3bc92'}
const rust={material:'metal',colour:'#53554e',phase:'present'}
const lead={material:'metal',colour:'#736e68',phase:'past'}
const cloth={material:'plaster',colour:'#a24c45',phase:'past'}
const paving={material:'stone',colour:'#aa9c86',pastColour:'#ceb998'}
const covered=surface=>({material:surface.material,colour:surface.pastColour||surface.colour,phase:'past'})
const pastAsh=covered(ash)
// A local frame at each range lets measurements refer to faces and floors.
function frame(o,a) {
  const f=(x,y,z)=>z===undefined?shift(o,x,y,a):[...shift(o,x,y,a),z]
  f.a=a
  f.box=(x,y,b,w,d,h,m=wall,angle=0)=>box(f(x,y),b,w,d,h,a+angle,m)
  f.stretch=(x1,x2,y,b,d,h,m=wall)=>f.box((x1+x2)/2,y,b,x2-x1,d,h,m)
  f.arch=(x,y,b,w,d,h,m=pale,angle=0)=>put('arch',f(x,y),b,w,d,h,a+angle,m)
  f.cross=(x,y,angle=90)=>frame(f(x,y),a+angle)
  f.roof=(x,y,z,w,d,h,m=slate)=>put('roof',f(x,y),z,w,d,h,a,m)
  return f
}
// x, width, sill, spring, arch rise, dressing. Each hole goes clear through
// the wall. Square lights and arched lights share the same sill treatment.
function face(f,y,l,r,low,high,d,lights=[],m=wall) {
  const stacked=lights.length>1 && lights.every(a=>a[0]===lights[0][0])
  if(stacked){
    const w=max(...lights.map(a=>a[1])),u=lights[0][0]
    f.stretch(l,u-w/2,y,low,d,high-low,m)
    f.stretch(u+w/2,r,y,low,d,high-low,m)
    let z=low
    for(const a of lights){
      const [,width,b,s,h=0,mat=pale]=a
      if(b>z+.005)f.box(u,y,z,w,d,b-z,m)
      if(w-width>.005)for(const sign of [-1,1])
        f.box(u+sign*(width+w)/4,y,b,(w-width)/2,d,s+h-b,m)
      if(h)f.arch(u,y,s,width,d+.006,h,mat)
      z=s+h
    }
    if(high>z+.005)f.box(u,y,z,w,d,high-z,m)
    return
  }
  let x=l
  function block(l,r,b,h){if(h>b+.005 && r>l+.005)f.stretch(l,r,y,b,d,h-b,m)}
  for(const [u,w,b,s,h=0,dress=pale] of lights){
    const L=u-w/2,R=u+w/2
    assert(L>=x-.002&&R<=r+.002&&s+h<=high+.002&&b>=low-.002,'Light overlaps in '+[f.a,y,l,r,u,x,b,s,h,high])
    block(x,L,low,high)
    block(L,R,low,b)
    if(h)f.arch(u,y,s,w,d+.006,h,dress)
    block(L,R,s+h,high)
    x=R
  }
  block(x,r,low,high)
}
function jambs(f,x,y,z,w,h,t,d,m=pale){
  for(const s of [-1,1])f.box(x+s*(w-t)/2,y,z,t,d,h,m)
}
function chest(f,x,y,z,w=1.24) {
  f.box(x,y,z,w,.61,.571,oak)
  f.box(x,y,z+.56,w+.051,.655,.072,dark)
  for(const i of [-1,1])f.box(x+i*w*.323,y,z+.398,.055,.671,.24,iron)
}
function cask(p,z,r=.37) {
  drum(p,z,r,2.32*r,oak)
  for(const t of [.35,1.91])drum(p,z+r*t,r+.015,.064,iron)
}

const A=frame([0,0],0), G=frame([-23,0],-90)
const newGrass={material:'grass',colour:'#929f5e',phase:'present'}
const path={material:'path',colour:'#aa956d',pastColour:'#b0976d'}
const grey={material:'stone',colour:'#aaa79c',phase:'present'}
const umber={material:'earth',colour:'#984f31',phase:'past'}
const copper={material:'timber',colour:'#b4823f',phase:'past'}
const ice={material:'glass',colour:'#a8bdae',phase:'past'}
const cream={material:'plaster',colour:'#d5be90',phase:'past'}
const reed={material:'earth',colour:'#a99163',phase:'past'}


// Irregular sub-parallel reaches of one river, with a long narrow neck.
// Use the distance to the nearest part of the meander, not a rectangular pool.
function bank(x,y){
  const u=max(-131,min(99,x)), turn=smooth((x-81)/48)
  const a=x-129+sin(y*.105)*3
  const far=max(-x-131,0)
  const n=y-63-.00113*u*u+5*sin(u*.017)+1.73*sin(.079*u)
  const s=y+67+3*sin(u*.061)+6*cos(u*.033)+.0011*u*u
  const z=far*.28+30*sin(far*.024)*smooth(far/87)
  const arms=change(min(abs(n-z),abs(s+z*.73)),abs(abs(y)-65),turn)
  const head=hypot(max(0,a)*.91,y+1.3*sin(y*.054))-65
  const d=change(arms,abs(head+3*cos(y*.087)),smooth((x-129)/48))
  return d-17.7-.8*sin(x*.23+y*.12)-.51*cos(y*.31)+2.1*cos(x*.091)
}
function landscape(x,y) {
  const b=bank(x,y)
  const far=smooth((hypot(x,y)-99)/147)
  const wave=(.5*sin(x*.24+y*.18)+.27*sin(y*.52-x*.28)+.31*cos(x*.49))*(1-.91*far)
  const fold=12*sin(x*.023+y*.0063)+8*cos(y*.045+x*.021)+5*sin(.038*x-.052*y)
  const rising=smooth((abs(y)+.14*x+fold-93)/158)
  const dale=14*sin(.028*x-.011*y)+8*cos(.062*x+.019*y)+1.73*wave
  const upland=4+smooth((x-167)/124)*16+smooth((-x-155)/112)*9+rising*(29+fold*.44+dale*.21)
    +smooth((hypot(x,y)-207)/141)*(18+9*sin(.031*x+.023*y)+13*cos(.013*x-.0091*y)+12*sin(.023*x))
  const bluff=abs(y)+wave*.85+.106*x+1.21*sin(x*.053)*smooth((19-x)/37)+.45*sin(x*.146)
  const crown=1-smooth((bluff-18.81)/12.67)
  const point=1-smooth((x-34+wave)/24)
  const ripple=wave*.073
  const shoal=-8.57+wave*.16+(.22+.74*sin(.08*x+.044*y))*smooth((x-9)/43)
  let h=change(shoal,-.17+ripple,crown*point)
  const short=smooth((x+170)/44)*(1-smooth((x-90)/25))
  const channel=sin(.25*y+x*.19)*.1
  // The high flanks run round an open line of approach.
  const off=abs(y)-2*sin(.21*x)
  const neck=smooth((off-2)/7)
  const outer=bump((x+69+.13*y)/3)
  const ditch=bump((x+39-.23*abs(y))/3.13)
  const rise=bump((x+33-.26*abs(y))/3.57)
  h+=neck*(1-smooth((abs(y)-17)/5))*(-outer*1.72+1.15*bump((x+65+.13*y)/2.75)-ditch*1.015+rise*.23)
  h+=smooth((abs(y)-12)/6)*.73*bump((abs(y)-17.35)/3.8)*bump((x+41)/22)
  const inside=smooth((70-y)/22)*smooth((y+70)/22)*(1-smooth((x-142)/28))
  const field=change(upland*.05+wave*.71+dale*.33, upland,far)-3.02
  const west=smooth((-x-422)/56)
  const low=change(field,h,inside*short)
  const undulation=channel+sin(x*.116-y*.093)*.32
  const creek=change(-10.15+min(b,0)*.28,-8.6+undulation,smooth((b+.5)/5))
  const bankTop=change(low,min(low,-2+.29*max(b-19,0)),far)
  const margin=change(creek,bankTop,smooth((b-1)/17))
  const cellar=max(abs(x+17.23)*.811,abs(y-5.08)*.995)
  return change(margin,max(margin,-7+dale*.072),west)-4.99*(1-smooth((cellar-2.99)/1.388))
}
const grid={
  crs:'EPSG:27700',east:231149,north:240720,datum:10,
  size:257,step:2,
  source:'Original illustrative landform. Relative levels after Murphy 2021 p. 2, Cadw CM085 and Wiles 2008. No imported map or measured terrain.',
  licence:'CC BY-SA 4.0',heights:[]
}
const half=(grid.size-1)/2
for(let row=0;row<grid.size;row++) for(let col=0;col<grid.size;col++) {
  const x=(col-half)*grid.step,y=(half-row)*grid.step
  grid.heights.push(round(court+landscape(x,y)))
}
// Continue the two reaches into a wider, gently folded landscape.
// The modelled stream and valley fade out beyond the tour, in that order.
grid.rings=[]
for(const radius of [260,265,271,278,286,295,305,316,328,341,355,370,386,403,421,440,460,482,507,536,577,623,683,764,872]){
  const heights=[]
  const k=1-smooth((radius-520)/352)
  for(const side of [0,1,2,3])for(let i=0;i<2*half;i++){
    const [x,y]=shift([0,0],radius*(i/half-1),radius,-90*side)
    heights.push(round(k*(court+landscape(x,y))))
  }
  grid.rings.push({radius,heights})
}
// Match the diagonal and vertex ordering of the viewer's PlaneGeometry.
function level(x,y) {
  const [u,v]=shift([0,0],x,y,bearing)
  const col=half+u/grid.step, row=half-v/grid.step
  const j=Math.floor(row),i=Math.floor(col),p=col-i,q=row-j
  const h=(a,b)=>grid.heights[(j+b)*grid.size+i+a]-court
  return p+q<1 ? h(0,0)*(1-p-q)+p*h(1,0)+q*h(0,1)
    : h(1,1)*(p+q-1)+(1-q)*h(1,0)+(1-p)*h(0,1)
}


box([-114,0],-10.32,772,526,.32,0,{material:'water',colour:'#415f5d'})
const groves=[
  [-83,29,13,10],[-38,23,7,5],[-24,23,7,6],[-1,36,11,6],[13,30,11,8],[49,22,9,8],
  [62,36,11,9],[79,26,13,11],[99,19,14,11],[117,22,16,13],[137,1,19,11],
  [130,-25,16,13],[105,-36,16,8],[83,-23,15,9],[69,-43,10,6],[32,-36,11,8],
  [2,-29,9,7],[-23,-24,7,6],[-47,-28,14,9],[-63,-28,8,7],[-89,-31,17,10],
  [-119,23,20,13],[-131,-23,13,9],[-151,35,15,13],[-166,-17,16,12],
  [-136,-121,28,14],[-83,-112,31,14],[-33,-107,24,13],[13,-113,22,11],
  [49,-101,19,12],[97,-97,24,13],[142,-91,16,8],[174,-78,21,10],[207,-47,21,8],
  [-157,128,25,13],[-97,112,27,14],[-61,102,19,13],[-32,93,15,9],[7,100,25,11],
  [38,91,22,11],[87,101,18,10],[133,102,27,13],[155,84,18,10],[197,66,16,8],
  [-151,-154,33,13],[4,-148,36,14],[112,157,39,14],[-46,143,25,11]
]
function fragment(f,l,r,y,d,z,h,m=ruin){
  const count=Math.ceil((r-l)/1.343)
  const w=(r-l)/count
  for(let i=0;i<count;i++){
    const x=l+(i+.5)*w
    const top=vary(.11,h)
    const depth=d*vary(.79,.99), angle=vary(-3,3)
    const cap=top>.219 && random()>.51
    // Keep a solid bed under every loose fragment. Cut into exposed
    // upper courses of the gatehouse where there is no separate cap.
    f.box(x,y,z-.042,w+.042,depth,top,!cap && z>1.8 ? {...m,broken:true} : m,angle)
    if(cap)f.box(x+vary(-.131,.131),y+d*.093,z-.081+top,w*.751,d*.631,vary(.088,.182),random()<.5?m:grey,vary(-9,8))
  }
}
function opening(f,x,y,w,b,h,outside=-1,rise=0,spring=b+h) {
  glazing.push(pane(place(f(x,y-outside*.033,b)),bearing+f.a+(outside<0?180:0),w,spring-b,rise))
  const m=dress
  f.box(x,y,b-.075,w+.198,.238,.15,m)
  jambs(f,x,y,b,w,h,.097,.22,m)
  f.box(x,y,b+h-.067,w+.031,.248,.14,m)
  f.box(x,y,b,.104,.201,h,m)
  f.box(x,y,b+h*.65,w-.101,.191,.079,m)
}
function table(f,x,y,z,w,d){
  f.box(x,y,z+.712,w,d,.1,oak)
  for(const t of [-1,1]){
    f.box(x+t*w*.328,y,z,.149,d*.743,.717,dark)
    f.box(x+t*w*.328,y,z,.212,d*.94,.11,oak)
  }
  f.box(x,y,z+.218,w*.768,.115,.112,dark)
}
function cup(f,x,y,z,r=.111,m=umber){
  drum(f(x,y),z,r*.66,.044,m)
  drum(f(x,y),z+.04,r,.134,m,.018)
  drum(f(x,y),z+.16,r+.013,.027,m,.018)
}
function hearth(f,x,y,z){
  f.box(x,y,z,2.163,1.048,.127,pastAsh)
  f.box(x,y+.318,z+.12,1.64,.137,1.473,{...lost,colour:'#554637'})
  for(const t of [-1,1])f.box(x+t*.861,y+.06,z+.126,.325,.861,1.552,dress)
  f.arch(x,y+.06,z+1.491,1.637,.878,.486,dress)
  f.box(x,y+.061,z+1.945,2.282,1.001,.233,pastAsh)
  f.box(x,y+.117,z+2.145,1.871,.815,.538,lost)
  for(let j=0;j<3;j++)f.box(x+.12*j-.16,y-.067,z+.118+j*.108,.853,.172,.13,dark,12*j-19)
}

// Western approach. The older outer court is a low earthwork. Add a later
// angular mass in front of it for the Civil War earthwork, only in the ruin.
bar([-119,.2],[-23,0],-.661,3.311,.593,path,1)

for(const s of [-1,1]) {
  const p=frame([-32,s*10],s*32)
  // Earth thrown up over the older, broad depressions. The overlapping
  // shoulders taper all the way into the depression, even at the low end.
  for(const [x,y,w,d,h,a] of [
    [-4.2,-.06,14.39,13.377,1.006,-9],[-2.73,.136,15.744,13.713,1.203,0],
    [-1.501,.037,14.88,14.443,1.371,12],[.043,.153,16.418,15.696,1.431,-6],
    [1.537,.221,17.038,14.149,1.381,11],[3.083,.144,15.831,13.368,1.216,7],
    [4.828,-.012,13.441,13.546,1.112,-13],[6.888,-.134,13.874,14.473,.914,-9]
  ])put('cone',p(x,y*s),-1.73,w,d,h+1.73,p.a+s*a,{...newGrass,sides:23})
  for(const x of [-27,-24,-20,-17])
    put('cone',[x,s*(16.68+.16*sin(x))], -1.284,26.3,12.579,1.635+.071*cos(x),-s*4,{...newGrass,sides:26})
  for(let j=0;j<5;j++)drum([-41-j*5.53,3.23*s],-.928,.118,1.799,oak)
  for(const z of [.353,.763])bar([-63.1,3.23*s],[-41,3.23*s],z,.094,.115,oak,.213)
}
// A modest entrance in a bank is an inference. The open space in front
// of the present ravelin can be compared with the two ends of this lane.
for(const s of [-1,1]){
  // Turn the two fences slightly and carry the boards into each gatepost.
  const f=frame([-65.31,s*9],90+s*2)
  for(let i=-3;i<=3;i++)f.box(i*1.91,0,-1.31,.183,.211,4.09,oak)
  for(const z of [.92,2.385])f.box(-s*.457,0,z,12.478,.155,.147,dark)
  f.box(-s*.514,.123,-.45,12.338,.123,2.976,{...oak,colour:'#906d4f'})
  A.box(-65.16,s*2.45,-1.7,.449,.448,5.496,dark)
  A.box(-62.853,2.438*s,-.531,4.485,.151,3.337,oak)
}
A.box(-65.16,0,3.49,.56,5.588,.342,dark)
A.roof(-65.17,0,3.811,2.274,5.51,1.112)
const step=4.16
// Deep foundations also mask the hollow beneath the north tower. A real
// floor opening and sealed hatch communicate with the proposed cellar.
G.box(0,5.591,-6.35,3.181,11.823,6.411)
G.box(-5.043,.051,-4.938,7.681,.994,4.923,wall)
G.box(-5.162,6.197,-6.34,7.256,12.71,2.963)
G.box(-4.973,6.022,-3.391,6.972,10.914,.26)
G.box(-8.019,5.877,-3.187,1.656,11.946,3.256)
G.box(-2.016,5.872,-3.186,1.326,11.551,3.256)
G.box(-5.014,2.025,-3.18,6.034,3.748,3.269)
G.box(-4.981,11.682,-3.19,6.91,2.785,3.185)
G.arch(-5.032,4.849,-2.325,5.971,2.758,2.121)
G.arch(-5.032,8.863,-2.325,5.971,3.228,2.121)
G.box(-4.431,6.747,-.761,3.19,1.181,.49)
rake(G(-6.081,6.824,-.362),G(-3.313,6.824,-3.146),.869,.182,wall)
G.box(-6.852,6.747,-.826,.351,1.186,.548)
G.box(-4.968,3.977,-.281,6.816,4.728,.338)
G.box(-4.968,9.366,-.281,6.816,3.964,.338)
G.box(-3.653,6.843,-.281,4.303,1.063,.338)
G.box(-7.78,6.843,-.281,1.14,1.063,.338)
G.box(-4.592,12.77,-5.621,7.607,3.742,5.519)
G.box(-5.283,14.621,-4.811,6.432,1.124,4.629)
G.box(-9.803,5.341,-5.727,3.131,10.62,5.621)
G.box(-9.103,11.083,-5.28,2.481,4.811,5.197)
G.box(-6.511,6.889,.055,1.646,1.169,.089,rust)
G.box(-6.468,6.916,.142,.368,.161,.031,grey)
G.box(-6.503,6.873,.054,1.634,1.12,.093,dark)
for(const j of [-1,1])G.box(-6.513+j*.383,6.884,.143,.064,.813,.027,iron)
G.box(5.038,5.842,-5.114,6.981,11.338,5.18)
G.box(0,12.783,-4.015,5.163,3.052,3.996)
// Shallow, nearly flat springing visible in the photograph. Both piers
// step forward again on the two chamfered wings.
G.arch(0,2.328,3.178,3.921,1.731,.605,wall)
G.box(0,2.328,3.778,3.673,1.719,1.271)
fragment(G,-1.82,1.82,2.328,1.663,5.046,.351)
G.arch(0,10.914,3.161,4.121,1.276,.638,dress)
G.box(0,10.917,3.789,3.712,1.265,3.776,lost)
G.box(0,6.652,3.915,3.821,8.735,.245,oak)
for(const y of [3.273,5.203,7.173,9.053])G.box(0,y,3.652,3.182,.192,.265,dark)
G.box(0,2.232,3.898,3.27,1.781,.272,oak)
face(G,2.342,-1.72,1.72,5.048,7.59,1.706,[[0,1.246,5.246,6.945]],lost)
opening(G,0,1.46,1.249,5.246,1.69)
G.box(0,6.304,7.471,4.541,10.534,.369,dark)
G.roof(0,6.333,7.831,4.713,10.841,1.681)
for(const s of [-1,1]){
  const n=s<0, u=s*4.984, h=n?7.432:7.113
  const lo=u-1.575, hi=u+1.575, hole=n?1.046:1.307
  // Two layers allow the larger internal openings and shallow rear arches.
  face(G,.431,lo,hi,-.673,3.944,.883,[[u,.471,.991,2.506]])
  face(G,1.186,lo-.31,hi+.31,-.62,3.934,.676,[[u,1.123,.815,2.46,.29,wall]])
  face(G,.439,lo,hi,3.918,h,.882,[[u,hole,4.538,6.391,n?.143:0,wall]],n?wall:lost)
  if(!n){
    face(G,.439,lo,hi,3.918,h,.882,[[u,hole,4.538,h]],ruin)
  }
  face(G,1.198,lo-.229,hi+.229,3.917,h,.683,[[u,1.622,4.372,6.38,.451,n?wall:lost]],n?wall:lost)
  if(!n)face(G,1.198,lo-.229,hi+.229,3.917,h,.683,[[u,1.622,4.372,h]],ruin)
  if(n)fragment(G,lo,hi,.641,1.161,h,.317)
  else for(const j of [-1,1])fragment(G,u+j*1.14-.444,u+j*1.14+.444,.641,1.161,h,.337)
  G.box(u,.789,h,3.37,1.527,8.163-h,lost)
  G.box(u,n?5.977:5.45,8.162,6.838,n?11.792:10.92,.156,slate)
  opening(G,u,.006,hole,4.545,1.835,-1,n?.143:0)
  G.box(u,.806,.864,.042,1.532,1.67,iron)
  G.box(u,.905,.871,1.191,1.472,.151,pale)
  // Flanking returns are own wall panels. The small side slits are real.
  for(const hand of [-1,1]){
    const edge=u+hand*1.365
    const a=G(edge,.438),b=G(u+hand*2.82,2.102)
    const {angle,length}=span(a,b)
    const bay=frame(a,angle), intact=hand===-1
    const top=intact?h-.18:h-1.729
    face(bay,0,-.293,length+.491,-.861,top,1.364,hand===-s?[[1.243,.213,.934,1.81]]:[])
    bay.stretch(-.293,length+.491,0,top,1.364,8.177-top,lost)
    fragment(bay,-.224,length+.369,0,1.29,top,.534)
  }
  for(const side of [1,-1]){
    const inner=side===-1
    const f=G.cross(u+side*s*2.847,0)
    const depth=inner?1.208:1.164
    // An incomplete return at each passage door. The rest is lost.
    const top=inner?(n?3.862:4.414):(n?4.917:3.987)
    f.stretch(1.855,3.355,0,-.704,depth,top+.704)
    f.stretch(1.855,3.355,0,top,depth,8.176-top,lost)
    fragment(f,1.906,3.321,0,depth,top,.383)
    const opens=inner?[[5.572,1.226,.058,2.072,.467,dress]]:n?[[6.157,.469,1.285,2.572]]:[[4.611,.339,.861,2.116]]
    face(f,0,3.355,n?11.579:11.017,.051,step,depth,opens,lost)
    const breach=inner?5:5.981
    f.stretch(3.355,breach,0,-.298,depth,(inner?.977:1.909)+.298,ruin)
    fragment(f,3.364,breach,0,depth,inner?.977:1.909,.651)
    f.stretch(breach+.995,11.536,0,.052,depth,.438,ruin)
    fragment(f,breach+1,11.536,0,depth,.489,.59)
    face(f,0,3.355,n?11.579:11.017,step,8.173,depth,inner?[[7.439,1.162,step,6.16,.483,dress]]:[[5.346,1.139,5.071,6.897]],lost)
    if(!inner){
      opening(f,5.346,-side*s*.531,1.124,5.071,1.833,-side*s)
      f.box(9.27,-side*s*.631,-.428,1.512,1.529,8.323,lost)
      f.box(9.289,-side*s*1.382,.413,.562,.04,1.166,{...lost,colour:'#454036'})
    }
  }
  face(G,n?10.973:10.287,u-2.854,u+2.854,.051,step,1.056,[[u,.622,1.144,2.577]],lost)
  face(G,n?10.977:10.287,u-2.865,u+2.865,step,8.169,1.057,n?[[-7.028,1.205,step,6.191,.411,dress],[-4.094,1.18,4.92,6.703]]:[[4.42,1.272,4.92,6.78]],lost)
  G.box(u,10.977,.051,5.692,1.086,.489,ruin)
  fragment(G,u-2.8,u+2.8,10.977,1.057,.53,.494)
  G.box(u,6.022,step-.247,5.583,10.392,.247,oak)
  G.box(u,n?5.692:5.405,8.027,6.912,n?11.898:11.342,.31,dark)
  // Shorten the south wing under the intersecting hall gable.
  G.roof(u,n?6.082:5.35,8.316,7.319,n?12.638:11.25,2.622,slate)
  for(const y of [2.827,6.41,9.687])G.box(u,y,7.759,5.478,.278,.337,dark)
  // A gate leaf folds parallel to each wall, leaving a continuous path.
  for(const y of [4.125,9.08]){
    G.box(s*1.442,y,.112,.139,1.712,2.948,oak)
    for(const z of [.439,1.586,2.669])G.box(s*1.352,y,z,.043,1.668,.078,iron)
    G.box(s*1.326,y-.59,1.341,.071,.12,.393,iron)
  }
}
table(G,-4.112,3.036,.059,1.974,.767)
cup(G,-3.761,3.062,.868)
G.box(-4.441,3.099,.879,.683,.421,.024,lime,7)
G.box(-6.631,2.869,.059,.879,1.195,.634,dark)
chest(G,5.432,2.423,.063)
G.box(5.331,5.889,.068,.621,1.818,.44,oak)
G.box(5.331,5.889,.505,.65,1.806,.134,cloth)
G.box(-4.267,5.061,step,1.361,3.628,.671,oak)
G.box(-4.282,5.061,step+.669,1.498,3.704,.136,cloth)
G.box(-4.282,3.896,step+.801,1.323,.61,.189,lime)
chest(G,-6.599,7.228,step)
for(const s of [-1,1])G.box(-4.912+s*1.1,1.881,step,.62,1.374,.414,oak)
hearth(G,5.527,9.948,step)
G.box(5.517,10.119,step+2.68,1.216,.981,5.166,lost)
G.box(5.527,10.11,11.937,1.442,1.129,.264,dress)
// External stone flight parallel to the north tower's court face.
for(let i=0;i<19;i++)G.box(-1.439-.261*i,12.341,-.283,.27,1.838,.283+step*(i+1)/19,lost)
G.box(-7.172,12.346,-.391,1.746,1.842,step+.391,lost)
rake(G(-1.549,13.191,1.203),G(-6.25,13.191,5.127),.123,.142,oak)
for(let i=0;i<5;i++)G.box(-1.549-i*1.175,13.19,.154+i*.983,.093,.096,1.105,dark)
G.box(-2.542,12.356,-.188,2.443,1.752,.556,ruin)
fragment(G,-3.73,-1.45,12.336,1.739,.362,.381)

// Northern length of wall. A small turret at the western end, a long
// narrowing space against the hall and the head of a shorter east range.
function curtain(a,b,d,h,top,grass=.65){
  const {length:w,angle}=span(a,b)
  const f=frame(a,angle)
  f.box(w*.5,0,-2.214,w+.062,d,h+2.214)
  f.box(w*.5,0,h-.007,w+.058,d,top-h+.011,lost)
  f.box(w*.5,0,top,w+.064,d+.04,.184,dress)
  f.box(w*.5,d*.5-.214,top+.163,w+.031,.464,.992,lost)
  const n=Math.ceil(w/3.415)
  for(let j=0;j<n;j++){
    const x=w*(j+.5)/n
    const m=vary(.088,grass)
    f.box(x,0,h-.031,w/n+.032,d*.944,m,ruin)
    f.box(x,0,h+m-.047,w/n+.045,d*.921,.153,j%3?newGrass:grey)
    if(j%2)f.box(x-.221,.04,h+m+.069,w/n*.56,d*.801,.22,ruin)
  }
  return f
}
const walk=4.802, wallD=1.533
const N=curtain([-13.74,10.928],[26.47,5.083],wallD,.966,walk,.674)
A.box(-14.887,10.516,-1.993,4.888,4.24,2.495)
A.box(-14.599,11.659,.499,4.711,1.29,1.529)
A.box(-16.728,10.206,.499,.67,3.192,1.023)
fragment(A,-16.97,-12.275,11.683,1.183,2.018,.587)
const flush=frame([-15.866,12.611],0)
for(const t of [-1,1])flush.box(t*.449,.085,-.821,.359,1.828,2.814)
flush.box(0,.109,1.976,1.242,1.884,.352)
flush.box(0,.091,2.311,1.251,1.849,5.701,lost)
A.box(-14.577,11.733,2.019,4.755,1.298,6.21,lost)
const turret=frame([-14.774,10.018],0)
for(const s of [-1,1]) {
  const side=turret.cross(1.678*s,0)
  face(side,0,-2.03,2.226,.496,8.191,.95,s>0?[[.455,1.186,4.956,6.891,.405,dress]]:[],lost)
}
face(turret,-1.645,-2.106,2.149,.49,8.213,.821,[[-.781,1.032,.507,2.279,.382,dress]],lost)
drum(turret(0,0),.493,.242,5.623,dress)
const twist=j=>12+(j-22)*26
const last=walk+.184
for(let j=0;j<23;j++){
  const a=twist(j)
  turret.box(.614*cos(rad*a),.614*sin(rad*a),.49+(last-.49)*j/23-.013,1.031,.49,(last-.49)/23+.013,pastAsh,a)
}
turret.box(1.423,.418,last-.184,.891,.667,.184,pastAsh)
turret.box(2.049,.436,last-.182,.524,.639,.182,pastAsh)
turret.box(-.018,0,7.939,3.583,3.415,.237,dark)
turret.roof(0,0,8.171,4.78,4.978,1.36)
bar([-17.084,9.075],[-18.661,7.68],-.421,1.17,1.959,wall,.412)
bar([-17.084,9.075],[-18.661,7.68],1.531,1.17,4.714,lost,.42)
// The two southern masses as separate masonry splinters. One follows a
// diagonal corner. Thin ledges and flaking edges break the vertical profile.
const W=frame([-14.686,-12.326],0)
function spine(f,x,y,size,d,h){
  const n=6
  let prev=-.433
  for(let j=1;j<=n;j++) {
    const top=h*j/n, width=size*(1.09-j*.037)
    f.box(x+vary(-.087,.076),y+vary(-.086,.067),prev-.023,width,d*(1.11-j*.047),top-prev+.024,ruin,vary(-6,7))
    for(let k=0;k<3;k++)f.box(x+vary(-.116,.104),y+vary(-.101,.063),prev+.156+k*.317,
      width+.132,d*(1.103-j*.049),vary(.061,.115),random()<.39?grey:ruin,vary(-16,13))
    prev=top
  }
  fragment(f,x-size*.392,x+size*.392,y,d*.75,h,.291)
}
spine(W,-2.368,1.078,1.463,2.217,5.367)
spine(W.cross(-1.455,-1.678,39),0,0,2.712,1.778,7.163)
W.box(.641,-2.095,-.891,2.67,1.227,3.764,ruin)
fragment(W,-.6,1.964,-2.094,1.205,2.846,.598)
W.box(2.33,-.153,-1.827,1.025,5.311,4.721)
fragment(W,-2.716,2.247,.312,1.011,.133,.451)
W.box(0,.216,-1.443,5.296,5.592,1.604)
W.box(-2.554,.974,.143,1.051,3.827,7.371,lost)
W.box(-1.711,-1.467,.145,2.729,1.029,7.38,lost,45)
face(W,-2.182,-1.22,2.589,.141,7.518,1.139,[[.636,.454,1.415,2.548],[.636,1.081,4.361,6.18]],lost)
face(W.cross(2.33,0),0,-2.883,2.648,2.891,7.54,1.025,[[.481,1.141,3.034,5.132,.431,dress]],lost)
W.box(0,2.205,.136,5.487,1.074,7.392,lost)
W.box(.524,.118,2.801,4.151,4.287,.255,dark)
W.roof(-.344,.145,7.473,6.257,6.477,1.913)
opening(W,.647,-2.709,1.066,4.376,1.758)
// An inferred apartment between the south tower, hall and gate.
W.box(.868,5.116,-1.617,3.366,5.933,1.779)
W.box(.88,5.117,3.834,3.415,5.936,.332,oak)
W.box(.804,5.129,7.223,3.589,6.31,.208,oak)
W.cross(.651,5.262).roof(0,0,7.397,7.61,3.973,1.817)
W.box(1.423,8.025,.159,3.303,.867,7.124,lost)
W.box(2.038,6.184,.142,1.073,4.176,7.297,lost)
W.box(-.703,4.333,.142,.663,5.388,7.092,lost)

// Hall and adjoining stair. The room is set out on its FINISHED interior.
// The extra depth of the room below is won by thinner inner faces.
const H=frame([-4.816,-9.571],3.7)
const long=45*.3048, wide=23*.3048, lower=27*.3048
const run=long/2, b=lower/2, upper=wide/2
const gallery=3.008, high=8.68
const X=H.cross(-7.426,0), Y=H.cross(7.233,0)
H.box(-.043,-.1,-1.346,15.537,9.608,1.482)
H.stretch(-7.446,7.498,-4.739,.099,1.249,1.187)
fragment(H,-7.273,7.381,-4.739,1.229,1.286,.642)
face(H,-4.74,-7.45,7.517,1.286,gallery,1.247,[[-4.109,.433,1.348,2.133],[3.526,.462,1.351,2.162]],lost)
for(const s of [-1,1]) {
  const y=s*(upper+.649)
  const lights=s>0?[-5.129,-1.411,2.127,5.148]:[-4.321,4.031]
  face(H,y,-7.479,7.615,gallery,high,1.299,lights.map(x=>[x,1.64,4.137,6.835,.426,dress]),lost)
  for(const x of lights){
    opening(H,x,s*(upper+1.214),1.632,4.143,2.617,s,.426,6.835)
    H.box(x,s*3.589,4.033,1.783,.461,.122,dress)
    H.box(x,s*3.516,4.121,.103,.151,2.874,oak)
  }
  H.box(.083,5.037*s,8.556,15.696,.374,.261,lead)
  for(const x of [-5.42,-1.841,1.816,5.367]){
    H.box(x,s*3.391,6.219,.266,.294,2.111,dark)
    H.box(x,s*3.267,6.078,.385,.441,.22,pastAsh)
    rake(H(x,s*3.316,6.63),H(x,s*1.817,8.011),.173,.191,oak)
  }
}
for(const x of [-5.42,-1.841,1.816,5.367]) {
  H.box(x,.012,7.936,.317,7.612,.352,dark)
  H.box(x,.012,2.479,.261,8.637,.307,dark)
}
H.box(0,0,2.756,14.866,8.64,.252,oak)
face(X,0,-4.947,4.825,.124,gallery,1.132,[],lost)
face(X,0,-4.947,4.825,gallery,high,1.132,[[-1.724,1.139,3.034,4.951,.443,dress]],lost)
X.stretch(-4.1,1.621,0,.124,1.126,.793,ruin)
X.stretch(2.768,4.813,0,.124,1.126,1.038,ruin)
fragment(X,-4.087,1.619,0,1.12,.916,.477)
face(Y,0,-4.913,4.837,.12,gallery,.75,[[-1.311,1.12,.139,2.091,.341,dress]],lost)
face(Y,0,-4.913,4.837,gallery,high,.75,[[.711,1.104,gallery,5.069,.421,dress],[2.744,1.567,gallery,5.326,.456,dress]],lost)
face(H,4.572,-7.48,7.644,.123,gallery,.913,[[-4.349,1.686,.134,2.231,.394,dress],[.716,.769,1.134,2.337],[4.299,.69,1.177,2.361]],lost)
for(const s of [-1,1]){
  const x=-4.344+s*.88
  H.box(x,4.101,.136,.124,.17,2.092,pastAsh)
  H.box(x,4.008,1.063,.161,.191,.181,iron)
}
H.box(-3.201,3.493,.156,1.151,.141,2.065,oak,-64)
H.box(.716,4.152,1.149,.063,.18,1.188,dark)
H.box(4.299,4.141,1.176,.074,.21,1.157,dark)
H.box(-1.351,4.575,.112,3.416,.89,.344,ruin)
fragment(H,-3.021,.421,4.571,.854,.436,.469)
H.box(5.483,4.571,.116,3.771,.892,.424,ruin)
fragment(H,3.614,7.33,4.561,.851,.539,.417)
H.roof(.018,-.075,8.606,15.678,10.513,3.237)
H.box(-5.488,.12,gallery,2.723,6.979,.152,oak)
const head=H.cross(-5.08,.229)
table(head,0,0,gallery+.149,4.587,.856)
head.box(0,.983,gallery+.149,2.583,.447,.524,dark)
head.box(0,1.118,gallery+.611,2.543,.176,.803,oak)
head.box(0,1.014,gallery+.626,2.056,.073,.599,cloth)
for(const j of [-1,0,1]){
  cup(head,j*1.173+.241,.034,3.974,.092,copper)
  drum(head(j*1.173-.144,.092),3.965,.184,.048,dark)
}
for(const s of [-1,1]){
  table(H,.828,s*1.994,gallery,7.486,.767)
  H.box(.871,s*1.223,gallery+.425,7.378,.377,.114,dark)
  for(const j of [-1,0,1]) {
    H.box(.828+j*3.133,s*1.223,gallery,.213,.311,.448,oak)
    drum(H(.151+j*2.428,s*1.887),gallery+.814,.191,.056,dark)
    drum(H(.151+j*2.428,s*1.887),gallery+.87,.158,.081,straw)
    cup(H,.747+j*2.463,s*2.114,gallery+.815,.094)
  }
}
const south=H.cross(0,0,180)
hearth(south,0,3.197,gallery)
south.box(0,3.338,gallery+2.636,1.711,.757,6.961,lost)
south.box(0,3.336,12.508,1.923,.976,.213,dress)
// Low stores, bins for vessels, and a working table.
for(const [x,y,r] of [[-5.573,-2.32,.432],[-5.759,-1.229,.486],[-4.527,-2.784,.468],[4.529,-2.662,.516],[5.566,-2.328,.425],[4.921,-1.49,.444],[3.577,-2.679,.365]])cask(H(x,y),.136,r)
table(H,.234,-1.832,.137,3.459,.853)
for(const x of [-.528,.069,.924])cup(H,x,-1.762,.949,.145)
chest(H,4.902,1.472,.137)
for(const y of [-2.32,-1.229])drum(H(-5.636,y),1.14,.121,.054,dark)
// The service block, kitchen and chapel. Stairs east to west behind a
// stone partition. A landing with separate doors serves kitchen and hall.
const width=26*.3048, depth=21*.3048
const K=H.cross(7.608,0,0)
K.box(width/2,.517,-1.649,width,8.498,1.791)
const back=K.cross(width-.47,.195)
face(back,0,-3.236,4.526,.122,5.92,1.02,[[1.331,1.214,.152,2.125,.362,dress]],lost)
face(back,0,-3.236,4.528,5.911,8.796,1.021,[[2.326,1.393,6.563,8.192]],lost)
face(K,4.296,-.109,width,.119,5.814,.951,[[2.911,.733,3.218,4.788],[5.917,1.58,.142,2.165,.394,dress]],lost)
face(K,4.296,-.109,width,5.814,8.871,.951,[[2.13,1.264,6.677,8.256],[5.324,1.284,6.667,8.198]],lost)
for(const x of [2.13,5.324])opening(K,x,4.75,1.235,6.658,1.521,1)
face(K,1.513,-.036,width,.126,5.794,.46,[[.69,1.083,gallery,4.989,.417,dress]],lost)
face(K,-3.117,-.363,width,.142,6.017,1.236,[[1.06,.534,1.244,2.023],[3.731,1.373,3.746,5.31]],lost)
K.box(width/2,-3.117,-.549,width,1.221,1.839,ruin)
fragment(K,-.017,width,-3.116,1.217,1.28,.604)
K.arch(width/2,-.565,.988,4.786,7.945,1.877,lost,90)
K.box(width/2,-.664,2.813,width,4.596,.195,oak)
K.box(width/2,.664,5.753,width,7.443,.252,oak)
K.box(width/2,-2.494,6.003,width,2.154,2.727,lost)
K.roof(width*.5,.631,8.692,width+.757,8.931,2.413)
K.box(.562,2.77,gallery-.243,1.203,2.111,.243,oak)
const climb=13
const rise=(gallery-.149)/climb
for(let j=0;j<climb;j++) {
  const x=5.129-j*.321
  K.box(x,2.738,.142,.324,1.863,.007+rise*(j+1),pastAsh)
  K.box(x+.114,2.738,.078+rise*(j+1),.152,1.871,.074,{...pastAsh,material:'coursed'})
}
rake(K(5.126,1.888,1.284),K(1.273,1.888,3.931),.093,.116,dark)
for(let i=0;i<5;i++)K.box(5.129-i*.963,1.889,.241+i*3*rise,.081,.096,1.035,oak)
table(K,3.911,.41,gallery,2.919,.729)
K.box(3.733,.439,gallery+.813,1.01,.516,.083,dark)
cup(K,4.849,.46,gallery+.815,.177)
hearth(K.cross(6.517,-.057,-90),0,.042,gallery)
K.box(6.657,-.019,5.62,1.117,1.571,6.042,lost)
K.box(6.644,-.02,11.623,1.281,1.744,.314,dress)
K.box(6.135,2.581,5.989,1.135,1.841,1.042,dress)
K.box(6.136,2.581,6.956,1.261,1.963,.107,lime)
for(const x of [1.365,2.886,4.397])K.box(x,2.453,5.934,.44,1.884,.464,dark)
K.box(5.921,4.723,.094,1.732,1.251,.127,dress)
K.box(.97,.398,.135,1.617,.874,.568,oak)
K.box(6.136,-1.286,.142,1.307,.77,.971,dark)

// Broken line of the southern wall past the kitchen. The prospect turret
// gives a change in height before the taller stack of private rooms.
bar(H(6.907,-4.718),K(.214,-3.142),-.826,1.263,7.223,lost,.819)
bar(H(6.907,-4.716),K(.212,-3.142),-.827,1.241,2.177,ruin,.815)
const S=curtain([26.26,-5.247],[10.816,-11.698],1.551,.62,4.471,.558)
const lookout=frame([13.587,-9.57],22.68)
lookout.box(0,0,-1.13,4.658,4.675,1.247,lost)
for(const s of [-1,1]){
  const side=lookout.cross(s*1.918,.061)
  face(side,0,-2.31,2.31,.117,8.153,.871,[[.768,1.128,5.273,7.286]],lost)
  face(lookout,s*1.881,-2.363,2.36,.117,8.153,.956,[[0,1.374,s===1?.123:5.425,s===1?2.114:7.29,.365,dress]],lost)
}
lookout.box(0,.221,4.268,3.637,3.119,.235,oak)
lookout.roof(.015,0,8.111,5.12,5.316,1.931)
const E=frame([21.769,-.042],0), eastW=35*.3048,eastD=30*.3048
E.box(0,0,-1.347,eastW,eastD,1.491,lost)
const westFace=E.cross(-eastW/2+.543,0), eastFace=E.cross(eastW/2-.54,0)
for(const s of [-1,1]){
  const f=s>0?eastFace:westFace
  face(f,0,-eastD/2,eastD/2,.138,3.347,1.087,s>0?[[-2.163,.524,1.014,2.125],[2.248,.469,1.12,2.114]]:[[-2.02,1.18,.156,2.139,.387,dress],[1.758,.971,1.21,2.21]],lost)
  face(f,0,-eastD/2,eastD/2,3.347,6.61,1.087,[[-2.082,1.413,4.182,5.871],[2.022,1.324,4.186,5.914]],lost)
  face(f,0,-eastD/2,eastD/2,6.61,9.752,1.087,[[.113,1.161,7.442,8.936]],lost)
  for(const x of [-2.082,2.022])opening(f,x,-s*.539,1.31,4.19,1.687,-s)
  face(E,s*(eastD/2-.46),-4.331,4.32,.141,9.749,.931,[[-2.313,1.119,4.319,5.876],[1.672,1.211,4.317,5.895]],lost)
  E.box(0,s*4.893,9.568,eastW+.192,.164,.168,lead)
}
for(const z of [3.343,6.604])E.box(.009,0,z-.25,8.696,7.611,.25,dark)
E.roof(0,0,9.641,11.149,9.831,2.69)
face(E,0,-4.411,4.421,.139,3.195,.25,[[-2.092,1.066,.147,2.261]],oak)
face(E,0,-4.411,4.423,3.344,6.47,.246,[[-.622,1.126,3.344,5.331]],oak)
table(E,-1.171,-2.045,.145,2.577,.876)
table(E,.732,2.32,3.343,3.146,.86)
chest(E,-2.318,-2.175,6.606)
chest(E,.629,-2.175,6.606)
E.box(2.687,-1.91,3.343,1.325,2.419,.569,oak)
E.box(2.682,-1.915,3.898,1.417,2.52,.147,cloth)
bar([27.015,5.662],[26.797,-5.808],-.52,1.118,1.21,ruin,.32)
fragment(E.cross(5.165,0),-5.317,5.521,0,1.172,.673,.601)
for(const s of [-1,1]) {
  // Turf over a low, irregular bank instead of intact wall faces.
  for(const [x,y,w,d,h,a] of [[15.114,6.752,14.337,10.419,.499,-7],[17.28,6.46,16.074,10.479,.742,-11],
    [19.136,6.01,17.745,11.142,.876,-8],[21.15,5.75,18.378,11.146,.915,-4],
    [23.127,5.552,15.467,10.42,.933,-7],[25.671,5.496,13.541,9.748,.678,6]])
    put('cone',[x,y*s],-.839,w*1.27,d*1.13,.56*h+.839,a*s,{...newGrass,sides:27})
}
for(const [a,b,w] of [
  [[-11.66,0],[-4.787,-.521],2.861],[[-4.88,-.527],[8.973,-1.417],2.14],[[8.761,-1.402],[17.227,-2.151],2.026],
  [[-7.74,-.231],H(-4.331,4.865),2.735],[[8.363,-1.222],K(5.88,4.51),2.141]
])bar(a,b,-.719,w,.746,track,.569)

// Full-length waterside loft. Substantial sills and the deep, dark
// timber between the windows distinguish this long gallery from the hall.
const B=frame([-50,41.635],-5.2)
const stable=120*.3048, ground=-8.038, loft=-5.139
// A shallow earthen incline allows for the change of grade at the door.
rake(B(-stable/2-3.986,0,ground-.831),B(-stable/2+.081,0,ground-.097),2.356,.161,{...straw,colour:'#927452'})
B.box(-stable/2-1.156,.004,-9.145,2.397,2.247,.623,straw)
B.box(0,0,-11.216,stable,6.642,3.178,covered(paving))
B.box(0,0,loft-.219,stable,6.675,.219,oak)
B.box(0,0,-2.593,stable,6.601,.165,oak)
B.roof(0,0,-2.466,stable+.682,7.187,2.349)
const lights=Array.from({length:10},(_,i)=>[stable*(i-4.5)/10,1.985,loft+.693,-2.971])
face(B,3.055,-stable/2,stable/2,loft,-2.471,.467,lights,cream)
for(const [u,w,b,h] of lights){
  B.box(u,3.264,b,w+.023,.032,h-b,ice)
  B.box(u,3.302,b,.103,.124,h-b,dark)
  B.box(u,3.319,b+.864,w,.149,.091,oak)
  B.box(u,3.311,b-.091,w+.171,.321,.132,oak)
}
for(const s of [-1,1]){
  B.box(0,3.112*s,ground,stable,.352,.497,dress)
  B.box(0,3.118*s,loft-.274,stable+.053,.478,.356,dark)
  B.box(0,3.18*s,-2.616,stable+.051,.417,.211,dark)
  const end=B.cross(s*(stable*.5-.204),0)
  face(end,0,-3.273,3.273,ground,loft,.498,s===-1?[[.026,2.002,ground,-5.737]]:[],oak)
  face(end,0,-3.273,3.273,loft,-2.467,.492,s===1?[[.04,1.158,loft,-3.052]]:[],cream)
  for(let j=-5;j<=5;j++){
    const x=stable*j/10
    B.box(x,3.164*s,ground,.214,.285,5.601,dark)
    if(j!==0)B.box((j+Math.sign(j)*-.5)*3.324,s*2.258,ground,.101,1.738,1.275,oak)
  }
}
B.box(0,-3.033,loft,stable,.411,2.583,cream)
for(const x of [-12.837,0,12.837])B.box(x,3.024,ground+.498,8.349,.339,1.917,oak)
for(let j=1;j<5;j++)B.box(stable/2+3.93+.269*j,.014,-10.912,.274,1.322,2.874-.174*(j-1),oak)
for(let j=0;j<14;j++)B.box(stable/2+3.93-.269*j,.014,-10.918,.274,1.322,2.88+.2071*(j+1),oak)
B.box(stable/2+.164,0,-10.84,.529,1.462,5.701,oak)
rake(B(stable/2+.115,.611,loft+1.032),B(stable/2+3.996,.611,ground+1.062),.113,.116,dark)
for(const [x,z] of [[.131,loft],[3.834,ground]])B.box(stable/2+x,.611,z,.095,.118,1.133,oak)
const bake=frame([-16.616,38.158],-3.8)
bake.box(0,0,-10.651,12.802,6.401,2.551,dress)
face(bake,2.928,-6.399,6.399,-8.109,-3.662,.578,[[-4.343,.673,-7.179,-6.254],[-.447,1.372,-8.096,-6.241,.433,dress],[3.881,.714,-7.185,-6.123]],lost)
bake.box(0,0,-5.942,12.326,6.169,.214,oak)
bake.box(0,-2.879,-8.11,12.801,.611,4.433,lost)
for(const t of [-1,1]) {
  bake.box(t*6.064,.016,-8.11,.686,6.19,4.438,lost)
  bake.box(t*3.151,-.028,-3.771,6.5,6.642,.157,oak)
  bake.roof(t*3.325,-.026,-3.742,6.745,7.113,t===-1?2.2:2.024,reed)
  bake.box(t*4.486,3.29,-4.94,.934,.131,.898,dark)
}
bake.box(-.447,3.392,-9.264,1.587,.581,.988,dress)
bake.box(4.507,-1.876,-8.113,1.235,1.214,6.682,lost)
bake.box(4.51,-1.871,-1.448,1.525,1.474,.206,dress)
table(bake,-2.583,-1.481,-8.1,2.229,.975)
drum(bake(-2.542,-1.344),-7.288,.33,.172,umber,.043)
drum(bake(-2.542,-1.344),-7.126,.362,.046,umber,.042)
cask(bake(-3.565,-1.261),-7.289,.251)
cask(bake(5.213,3.817),-8.329,.347)
cask(bake(4.319,3.911),-8.372,.381)
for(const [x,y,w,d,a] of [[-93,-11,12,6,3],[-105,-13,8,7,-4],[-119,-9,9,6,-12],[-104,10,12,6,3],[-91,12,9,6,8],[-125,9,16,7,5]]){
  const f=frame([x,y],a)
  const h=vary(2.839,4.212)
  f.box(0,0,-2.136,w,d,h+2.136,{material:'plaster',colour:'#d9d3bb',pastColour:'#cdbb92'})
  f.roof(0,0,h-.051,w+.477,d+.597,2.212,{material:'slate',colour:'#747578',pastColour:'#9d805c'})
  f.box(w*.261,-.106,h-.091,.851,.791,2.899,ash)
  f.box(0,-Math.sign(y)*(d*.5),.016,1.021,.182,2.173,{material:'timber',colour:'#594533'})
}

for(const [key,eye,look] of [
  ['river',[102,93,110],[1,5,2]],
  ['neck',[-74.121,1.048,1.573],[-65.199,.384,2.219]],
  ['face',[-51.3,-2.983,2.091],[-28.388,-2.787,4.512]],
  ['water',G(-.437,-4.431,1.677),G(-.112,2.33,2.387)],
  ['porter',G(-4.729,9.751,1.967),G(-4.845,9.072,1.768)],
  ['stair',[2.716,2.816,1.843],[-8.173,5.124,3.384]],
  ['stone',[-31.916,-20.784,2.229],[-23.351,-16.658,3.511]],
  ['roof',[-2.714,-47.784,-1.562],[-2.113,-12.761,4.132]],
  ['store',H(5.783,2.717,1.708),H(3.878,2.031,1.557)],
  ['thirteen',K(6.734,2.741,1.285),K(6.479,2.741,1.297)],
  ['board',H(5.826,-.422,4.655),H(4.008,-.293,4.743)],
  ['point',N(17.431,-.142,6.553),[10.583,2.142,6.193]],
  ['thatch',[-9.343,53.822,-7.296],[-18.427,37.867,-5.296]],
  ['glass',B(-15.964,51.338,.425),B(2.14,.037,-4.06)]
])views.push({key,eye:place(eye),look:place(look)})
// A conservative camera test, including the viewer's automatic portrait
// offset. Keep the eye clear of solid bounds in either phase.
function contact(point,part,pad) {
  const [x,y,z]=point.map((v,i)=>v-part.at[i]), [w,d,h]=part.size
  const [t,v]=shift([0,0],x,y,-part.rotate)
  const [u,k]=shift([0,0],t,z,-(part.pitch||0))
  if(abs(u)>w*.5+pad || abs(v)>d*.5+pad || k< -pad || k>h+pad) return false
  if(part.type==='arch') {
    const edge=min(w*.1,h*.24)
    if ((u/(w*.5-edge))**2+(k/(h-edge))**2<1) return false
  }
  if(part.type==='roof' && k>(1-abs(v)/(.5*d))*h+pad) return false
  if(part.type==='ring' && hypot(u,v)<w/2-part.thickness-pad) return false
  if(part.type==='cone' && hypot(u,v)>w/2*(1-k/h)+pad) return false
  if((part.type==='column'||part.type==='ring') && (u/(.5*w+pad))**2+(v/(.5*d+pad))**2>1) return false
  return true
}
function camera(key,bias) {
  const {eye,look}=views.find(v=>v.key===key)
  return eye.map((v,i)=>v+(bias-1)*(v-look[i]))
}
function unplace([x,y,z]) {
  return [...shift([0,0],x,y,-bearing),z-court]
}
for (const {key} of views) for(const bias of [1,1.1,1.25,1.35]) {
  const eye=camera(key,bias),[x,y,z]=unplace(eye)
  assert(level(x,y)<z-.37,'Camera under turf '+key+' '+bias)
  const hit=parts.find(part=>contact(eye,part,.07))
  if(hit)assert(false,'Camera in building '+key+' '+bias+' '+unplace(hit.at))
}

function clearRay(key,phase,target,bias) {
  segment(key,phase,camera(key,bias),place(target))
}
function segment(key,phase,a,b) {
  const nearby=parts.filter(p=>{
    if(p.phase && p.phase!==phase)return false
    const w=p.size[0], d=p.size[1], h=p.size[2]
    const radius=.5*hypot(w,d)+(p.pitch?h:0)
    for(let i=0;i<2;i++){
      if(p.at[i]<min(a[i],b[i])-radius||p.at[i]>max(a[i],b[i])+radius)return false
    }
    const height=p.pitch?w*.5:0
    return p.at[2]-height<=max(a[2],b[2]) && p.at[2]+h+height>=min(a[2],b[2])
  })
  const n=Math.ceil(distance(a,b)/.085)
  for(let k=0;k<=n;k++) {
    const hit=a.map((v,j)=>change(v,b[j],k/n))
    const [x,y,z]=unplace(hit)
    assert(level(x,y)<z,'Terrain blocks '+key)
    for(const p of nearby) {
      if(contact(hit,p,0)){
        assert(false,'Hidden view '+key+' '+phase+' at '+unplace(p.at)+' to '+unplace(b))
        return
      }
    }
  }
}

// Project the main features at 48 degrees, then test against geometry from
// each side of the portrait offset. Tall views also include two wide shots.
function visible(key,object,bias){
  const eye=camera(key,bias),look=views.find(v=>v.key===key).look
  const dir=look.map((x,i)=>x-eye[i])
  const [x,y,z]=place(object).map((x,i)=>x-eye[i])
  const a=Math.atan2(dir[1],dir[0])/rad
  const pitch=Math.atan2(dir[2],hypot(dir[0],dir[1]))/rad
  const [r,left]=shift([0,0],x,y,-a)
  const [depth,up]=shift([0,0],r,z,-pitch)
  const span=depth*Math.tan(24*rad)
  const px=.5-.5*left*bias/span,py=.5-.5*up/span
  assert(depth>0 && px>.05 && px<.95 && py>.056 && py<.865,'Check '+key+' frame')
}
const focus={
  river:[G(0,0,6.3),B(1,0,-3),[21,0,10],[7,45,-10],[5,-56,-10]],
  neck:[[-65.51,-2.168,3.24],[-65.48,2.156,3.25],[-66.412,.004,.426]],
  face:[G(-6.227,-.259,7.53),G(0,-.33,2.853),G(5.127,-.159,4.982),G(6.714,-.193,2.38)],
  water:[G(.08,1.281,3.258),G(.984,2.487,2.861),G(0,5.812,.948)],
  porter:[G(-6.069,6.813,.351),G(-5.821,6.838,.31),G(-4.014,3.281,1.214),G(-4.795,1.871,2.391)],
  stair:[G(-6.815,13.482,4.226),G(-1.136,13.711,.754),G(-6.989,11.668,5.613),G(-4.411,11.688,6.311)],
  stone:[W(-3.6,-1.617,5.261),W(-3.821,-.26,2.713),W(-4.018,1.511,4.247),W(-4.003,-1.151,.758)],
  roof:[H(-7,-5.91,2.718),H(.811,-5.776,2.13),H(4.991,-5.77,5.136),H(1.312,-5.742,8.336)],
  store:[H(.197,-1.256,1.233),H(-4.653,-2.29,1.441),H(-5.119,-.92,.957),H(-2.611,2.147,1.516)],
  thirteen:[K(1.783,2.673,2.853),K(3.463,2.732,1.979),K(4.116,2.651,1.366)],
  board:[H(-4.473,.412,4.015),H(-4.605,-1.151,4.184),H(-4.604,1.214,4.221),H(-.761,-1.032,6.117)],
  point:[E(-5.811,2,5.273),E(-5.907,-1.327,4.723),lookout(0,3.098,7.338)],
  thatch:[bake(4.063,3.761,-5.531),bake(-2.673,3.631,-6.96),bake(-1.366,3.743,-3.241)],
  glass:[B(-16.403,3.909,-3.66),B(16.322,3.908,-3.611),B(.431,3.91,-6.151),B(-2.31,4.308,-7.765)]
}
for(const [key,targets] of Object.entries(focus)) {
  for(const bias of [1,426/390])for(const target of targets){
    visible(key,target,bias)
    if(key!=='river')for(const phase of ['present','past'])clearRay(key,phase,target,bias)
  }
}

// Primary published dimensions. The west towers, the clipped eastern
// wall and the two different clear widths of the hall use separate controls.
const near=(a,b,tolerance=.006)=>abs(a-b)<=tolerance
assert(near(distance(H(-run,0),H(run,0)),13.716),'Hall length')
assert(near(distance(H(-run,upper),H(-run,-upper)),7.01),'Upper hall width')
assert(near(distance(H(0,b),H(0,-b)),8.23),'Cellar width')
assert(near(distance(G(-8.413,1),G(8.413,1)),16.8,.04),'Gate span')
assert(near(distance(B(-stable*.5,0),B(stable*.5,0)),36.58),'Stable')
assert(lights.length===10 && climb===13 && near(rise*climb+.149,gallery),'Windows and stair')
assert(near(distance(G(0,0),E(eastW*.5,.042)),50.292,.28),'Total length')
assert(near(wallD-.464,3.5*.3048,.012),'Wall walk')
assert(near(level(0,0)+10,10,.371),'River relief')
assert(level(...G(-5,6.872)) < -3.23,'Cellar within hillside')
for(const s of [-1,1]) {
  for(let x=-119;x<=129;x+=2){
    const n=Array.from({length:60},(_,j)=>level(x,(j+37)*s))
    assert(n.filter(z=>z< -10.21).length>=18,'River dries up '+x+' '+s)
    assert(level(x,s*132)>-9.69,'Water edge above field')
  }
}
for(let y=-67;y<=67;y++){
  assert(level(236,y)>-9.97,'River beyond bank')
  assert(Array.from({length:78},(_,i)=>level(i+129,y)).some(v=>v< -10.44),'Bend missing '+y)
}
// The river remains continuous through the west edge of the inner mesh.
// West banks must cover the sheet before the distant terrain tapers.
for(const sign of [-1,1])for(let x=-255;x<-119;x++){
  const section=Array.from({length:175},(_,i)=>level(x,sign*(40+i)))
  assert(section.filter(z=>z< -10.004).length>=23,'West bank '+x)
}
for(const ring of grid.rings) {
  const {radius:r,heights:h}=ring
  h.forEach((z,i)=>{
    if(r>536 || z>=court-10)return
    const [x,y]=shift([0,0],r*((i%256)/half-1),r,-90*Math.floor(i/256))
    assert(x> -479 && x<250 && abs(y)<241,'Water plane edge')
  })
  if(r<=440)for(const start of [768,896])
    assert(h.slice(start,start+128).some(z=>z<court-10.04),'Open west reach '+r)
}
// Camera and opening tests use the actual terrain interpolant and parts.
for(const phase of ['past','present']){
  for(const x of [-.854,0,.854])segment('Gate road',phase,place(G(x,-7.334,1.696)),place(G(x,15.047,1.696)))
  if(phase==='present')segment('Missing light head',phase,place(G(4.984,-1,6.815)),place(G(4.984,2.174,6.815)))
  for(const j of [-1,1]){
    segment('Lower light',phase,place(G(j*4.876,-1.548,1.766)),place(G(j*4.876,2.171,1.766)))
    segment('Upper light',phase,place(G(j*5.242,-1.667,5.259)),place(G(j*5.242,2.47,5.259)))
    segment('Room door',phase,place(G(j*.154,5.648,1.56)),place(G(j*3.504,5.648,1.56)))
  }
}
for(const [name,a,b] of [
 ['Hall to south tower',H(-5.606,-1.792,4.344),H(-9.178,-1.792,4.344)],
 ['Hall under roof',H(-6.818,-3.178,7.564),H(-6.818,3.178,7.564)],
 ['Outer gate',[-69,0,1.523],[-60,0,1.523]],
 ['Chamber',G(-7.026,12.31,5.897),G(-7.026,9.843,5.897)],
 ['East hall door',K(1.159,2.745,4.598),K(-1.428,2.745,4.598)],
 ['Store',H(-4.421,6.835,1.768),H(-4.421,1.77,1.768)],
 ['Stair lobby',K(6.095,5.641,1.751),K(6.095,2.852,1.751)],
 ['Kitchen',K(.625,2.432,4.673),K(.625,-1.27,4.673)],
 ['Larder',H(5.312,-1.331,1.771),K(1.112,-1.331,1.771)],
 ['Bridge between chambers',G(-3.234,7.411,5.943),G(3.241,7.411,5.943)],
 ['Gate cellar',G(-4.218,4.131,-1.581),G(-4.218,9.817,-1.581)],
 ['Private entry',E(-7,-1.914,1.769),E(-3.089,-1.914,1.769)],
 ['Stable',B(-19,0,ground+1.789),B(17.42,0,ground+1.789)]
])segment(name,'past',place(a),place(b))
function tread(name,f,a,b,z){
  assert(parts.some(p=>p.phase!=='present' && contact(place(f(a,b,z-.018)),p,0)),name+' unsupported')
  segment(name,'past',place(f(a,b,z+.078)),place(f(a,b,z+1.973)))
}
for(let j=0;j<19;j++)tread('Outer stair',G,-1.439-.261*j,12.341,step*(j+1)/19)
for(let j=0;j<climb;j++)tread('Thirteen',K,5.129-j*.321,2.738,.149+rise*(j+1))
for(let j=1;j<5;j++)tread('Gallery foot',B,stable/2+3.93+.269*j,.014,ground-.174*(j-1))
assert(abs(level(...B(stable/2+5.006,.014))-(ground-.522))<.249,'Gallery approach')
assert(abs(level(...bake(-.447,3.702))+8.276)<.211,'Bakehouse entrance')
assert(abs(level(...B(-stable/2-3.987,0))-(ground-.751))<.239,'Stable approach')
for(let j=0;j<14;j++)tread('Gallery stair',B,stable/2+3.93-.269*j,.014,ground+.2071*(j+1))
for(const x of [-23.16,-22.987,-22.615])for(let y=1.96;y<8;y+=.22) {
  assert(level(x,y)>-.437 || parts.some(p=>!p.phase && contact(place([x,y,-.081]),p,0)),'Gap by north tower')
}
for(let j=0;j<23;j++) {
  const a=twist(j)*rad
  tread('Turret '+j,turret,.738*cos(a),.738*sin(a),.49+(last-.49)*(j+1)/23)
}
for(const z of [last+.064,last+1.821])segment('Turret to walk','past',place(turret(1.075,.304,z)),place(turret(2.578,.393,z)))
for(let j=0;j<13;j++){
  const x=1.065+j*.127
  const y=.299+j*.011
  assert(parts.some(p=>p.phase!=='present' && contact(place(turret(x,y,last-.054)),p,0)),'Turret landing '+j)
}
for(const [u] of lights){
  for(const bias of [1,426/390]){
    const target=B(u,3.616,-3.805)
    clearRay('glass','past',target,bias)
    visible('glass',target,bias)
  }
}
assert(parts.length<=1500 && views.length===14,'Budget or view count')
const chapters=parseGuide(readFileSync(file('guide.md'),'utf8'))
const record=siteRecord(fileURLToPath(file('')).replace(/[\\/]$/,''))
assert(record.chapters.every(c=>c.sources.length>=3),'Chapter sources')
assert.deepEqual(views.map(v=>v.key),chapters.map(c=>c.key))
const scene={finish:'castle',terrain:true,ground:'#889b5c',parts,glazing,views,groves}
checkScene(scene,chapters)
checkTerrain(grid)
for(const [name,data] of [['terrain.json',grid],['scene.json',scene]]) {
  const text=JSON.stringify(data)+'\n'
  if(process.argv.includes('--check')) {
    assert.equal(text===readFileSync(file(name),'utf8').replaceAll('\r\n','\n'),true,'Regenerate '+name)
  } else writeFileSync(file(name),text)
}
console.log('Newcastle Emlyn Castle',parts.length,'parts,',views.length,'views,',grid.heights.length+1024*grid.rings.length,'terrain samples')
