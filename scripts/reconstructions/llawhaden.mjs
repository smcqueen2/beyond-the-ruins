// Llawhaden Castle, c.1405. All dimensions and judgements in sites/llawhaden/README.md.
// Run from the project root with Node 24. Uses only the local guide and authoring checks.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide,siteRecord} from '../community/content.mjs'
import {fileURLToPath} from 'node:url'
import {checkScene, checkTerrain} from '../heritage/model.mjs'

const glazing=[]
const file = name=>new URL('../../sites/llawhaden/'+name,import.meta.url)
const parts=[], views=[]
const bearing=0, court=38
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
const wall={material:'stone',colour:'#948b78',pastColour:'#bba886'}
const pale={material:'stone',colour:'#c8b297',pastColour:'#e5cb9f'}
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


const ash={material:'coursed',colour:'#a29782',pastColour:'#d3bc92'}
const purple={material:'coursed',colour:'#61565b',pastColour:'#635563'}
const warm={material:'stone',colour:'#a0736b',pastColour:'#b67565'}
const soot={material:'stone',colour:'#524b42',pastColour:'#42352e'}
const rust={material:'metal',colour:'#53554e',phase:'present'}
const bronze={material:'metal',colour:'#be914b',phase:'past'}
const lead={material:'metal',colour:'#736e68',phase:'past'}
const cloth={material:'plaster',colour:'#a24c45',phase:'past'}
const paving={material:'stone',colour:'#aa9c86',pastColour:'#ceb998'}
const honey={material:'earth',colour:'#ce9246',phase:'past'}
const covered=surface=>({material:surface.material,colour:surface.pastColour||surface.colour,phase:'past'})
const pastAsh=covered(ash)
const west=[-26,.6], bastion=[-6,27.6], well=[-10,1]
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
const G=frame([-23.12,-20.4],-35), H=frame([12,15.5],-51)
const D=frame([-6.5,-17.2],-18), C=frame([7.8,-18.8],14)
const O=C.cross(17.336,-7.628,0), P=C.cross(5.16,6.82,0), Q=D.cross(8.01,-7,0)
const drop=7
// An old oval bank, a dry rock cutting and a much longer fall eastwards.
// Trial grades are relative to the court. Only the first part of the
// wooded descent is within this scene.
function landscape(x,y) {
  const wave=sin(x*.3+y*.27)+.48*sin(x*1.4-y*.5)+.45*cos(x*.26-y*.7)
  const r=hypot((x+1.05)/1.035,y-.85)+.15*wave
  const cut=smooth((r-27)/8)*(1-smooth((r-38.5)/9.2))
  const fold=9*sin(y*.048)+5*sin(.032*(x+y))+.15*y
  const east=smooth((x-45+fold)/135)
  const far=smooth((r-47)/112)
  const delta=far*(2.25*sin(.021*x-.043*y)+5.4*cos(.041*y)+2.4*sin(.085*x+.03*y))
  const lawns= -.08+.04*wave-.03*cos(y*.22)
  const wellCut=2.94*(1-smooth((hypot(x-well[0],y-well[1])-1.45)/1.43))
  const cell=3.6*(1-smooth((hypot(x-O(0,0)[0],y-O(0,0)[1])-2.9)/2.2))
  const [u,v]=shift([0,0],x+23.12,y+20.4,35)
  const abutment=smooth((-v-17.2)/3.1)*smooth((25.2+v)/4.6)*smooth((4.3-abs(u))/2.3)
  return lawns-cut*(drop-.16*wave)+delta-35*east+(.145*wave-1.04)*smooth((r-41)/14)-wellCut-cell+.988*abutment
}
const grid={
  crs:'EPSG:27700',east:207292,north:217452,datum:52,
  size:257,step:1.6,
  source:'Original conjectural terrain, after Cadw PE024 and 6065, Murphy 2021 pp. 1–3. No imported terrain or elevation survey.',
  licence:'CC BY-SA 4.0',heights:[]
}
const half=(grid.size-1)/2
for(let row=0;row<grid.size;row++) for(let col=0;col<grid.size;col++) {
  const x=(col-half)*grid.step,y=(half-row)*grid.step
  const edge=smooth((half*grid.step-max(abs(x),abs(y)))/27)
  grid.heights.push(round(edge*(court+landscape(x,y))))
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

const groves=[
  [-43,24,10,9],[-39,37,10,11],[-29,47,9,10],[-10,53,12,9],[4,52,10,11],
  [20,49,9,7],[37,41,9,11],[45,30,10,8],[48,15,7,10],[54,2,13,9],
  [45,-16,9,8],[40,-30,7,10],[34,-40,11,8],[19,-47,8,9],[4,-54,15,9],
  [-14,-52,13,8],[-51,-12,8,6],[-52,8,13,8],[62,46,22,12],[70,27,23,11],
  [73,5,19,10],[64,-25,22,10],[61,-48,21,12],[74,-70,23,12],[48,-69,21,10],
  [94,38,23,11],[92,-8,23,10],[99,-56,29,13],[65,79,22,9],[19,110,24,11],
  [-30,77,21,10],[-76,72,21,9],[-82,48,18,10],[-63,-33,14,9],[-46,-63,16,8],
  [-78,-62,18,10],[-112,-38,23,9],[-102,-4,18,8],[-99,26,21,11],[-111,85,28,10],
  [-49,118,24,12],[-92,-107,28,9],[-42,-102,17,11],[18,-87,24,9],
  [-3,-123,23,11],[115,74,25,12],[134,12,25,11],[123,-76,27,12]
]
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
function cusps(f,x,y,z,w,m=pale) {
  f.arch(x,y,z,w*.58,.16,w*.28,m)
  for(const s of [-1,1])f.arch(x+s*w*.313,y,z-w*.18,w*.378,.16,w*.197,m)
}
function glaze(f,x,y,w,sill,spring,rise=0) {
  glazing.push(pane(place(f(x,y,sill)),bearing+f.a+(y<0?180:0),w,spring-sill,rise))
}
function window(f,x,y,sill,w,top,mat=pale) {
  f.box(x,y,sill-.079,w+.16,.25,.158,mat)
  jambs(f,x,y,sill,w,top-sill,.116,.174,mat)
  f.box(x,y,sill,.106,.191,top-sill,mat)
  for(const sign of [-1,1])cusps(f,x+sign*w*.24,y,top-.155,w*.463,mat)
}
function broken(f,y,l,r,z,d,h) {
  const n=Math.ceil((r-l)/3.1)
  for(let j=0;j<n;j++){
    const w=(r-l)/n
    f.box(l+(j+.5)*w,y,z-.021,w+.019,d*vary(.79,1),vary(.12,h),ruin)
  }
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

// The gate. The shoulders of two D-shaped guard towers pinch a single
// passage. Keep the pointed spurs separate from the dark horizontal bands.
const spanGate=3.16,front=-.34
G.box(0,3.91,-8,16.671,9.32,8.074,ash)
for(const sign of [-1,1]) {
  const r=sign<0?3.63:3.44,x=sign*(spanGate/2+r-.013),y=.81
  const w=2*r*Math.tan(Math.PI/14)+.087
  drum(G(x,y),-8.12,r+.07,8.184,ash)
  for(let i=-3;i<=3;i++){
    const a=i*180/7,F=G.cross(x,y,a),band=4.98
    const h=i===0?12.95:12.75
    const outward=i*sign
    const finish=outward===3?7.53:outward===2?10.77:h
    const wide=w+.022
    const u=.57-r
    if(outward!==-3) {
      const slot=(i===-sign||outward===2||i===0&&sign>0)
      face(F,u,-w/2,w/2,-.3,band,1.14,slot?[[0,.266,sign<0?1.23:1.72,sign<0?3.05:3.64]]:[],ash)
    }else F.box(0,u,-.11,wide,1.15,band+.11,ash)
    F.box(0,u,band,wide,1.142,.465,purple)
    F.box(0,u,band+.465,wide,1.143,.841,ash)
    if(i===0){
      face(F,u,-w/2,w/2,6.286,h,1.14,[[0,1.372,7.431,10.726]],ash)
      window(F,0,-r+.034,7.431,1.357,10.475,dress)
      glaze(F,0,-r+.07,1.372,7.431,10.726)
      F.box(0,-r,9.284,1.371,.255,.148,dress)
      F.box(0,-r,10.732,1.64,.232,.178,pale)
      F.box(0,1.334-r,7.27,1.726,.63,.157,ash)
    }else{
      F.box(0,u,6.286,wide,1.146,finish-6.286,ash)
      if(finish<h)F.box(0,u,finish,wide,1.146,h-finish,pastAsh)
    }
    if(outward<2){
      F.box(0,-r+.027,h-.391,.323,.56,.399,pale)
      F.box(0,-r+.15,h-.04,w+.179,.841,.221,pale)
    }
    F.box(0,-r+.213,h+.135,w+.169,.74,.773,pastAsh)
    F.box(0,-r+.213,h+.902,.832,.74,.772,pastAsh)
    if(outward===1||outward===-2||outward===0&&sign<0){
      rake(F(0,-r-1.09,-.47),F(0,-r+.13,4.778),.742,.553,ash)
      F.box(0,-r-.227,-7.92,.811,.826,9.908,ash)
      F.box(0,-r-.723,-7.93,.931,.963,7.937,ash)
    }
  }
  // Real doors between the passage and guardrooms. Behind the thin surviving
  // face only scraps of the upper work reach the height of the new roof.
  const inner=G.cross(sign*2.123,0)
  face(inner,0,.74,7.72,.065,2.64,1.09,[[3.72,1.313,.064,1.934,.562]],wall)
  broken(inner,0,.8,7.68,2.64,1,.82)
  inner.box(4.23,0,2.64,7,1.09,1.74,lost)
  const outer=G.cross(sign*(2*r+.82),0)
  outer.box(4.111,0,-.32,6.856,1.167,1.944,wall)
  broken(outer,0,.8,7.5,1.624,1.14,.948)
  outer.box(4.111,0,1.624,6.856,1.167,10.992,lost)
  G.box(x,7.27,-.23,r*2-.424,1.182,1.491,wall)
  face(G,7.27,x-r+.212,x+r-.212,1.261,12.53,1.182,[[x,1.24,7.684,9.787,.58,dress]],lost)
  G.arch(x,3.755,2.473,5.992,5.981,1.941,lost,90)
  G.box(x,3.22,4.406,6.061,7.49,.392,dress)
  drum(G(x,y),12.58,r+.01,.273,pastAsh)
}
G.arch(0,front,4.05,3.83,1.184,1.628,ash)
G.arch(0,front-.531,4.06,3.6,.31,1.484,pale)
jambs(G,0,front-.476,.079,3.328,4.036,.191,.436,pale)
G.arch(0,4.311,3.297,3.861,6.537,1.733,lost)
G.box(0,4.382,5.01,3.533,6.611,.531,lost)
G.box(0,7.261,5.41,3.443,1.221,7.308,lost)
G.box(0,4.361,12.471,15.473,7.19,.421,lead)
for(const sign of [-1,1]){
  G.box(sign*1.62,.489,.081,.32,.237,4.648,soot)
  G.box(sign*1.671,.699,.068,.36,.203,4.64,ash)
  G.box(sign*1.491,5.718,.123,.164,2.809,3.15,dark)
  for(const s of [.38,1.664,2.84])G.box(sign*1.398,5.718,.123+s,.038,2.761,.101,iron)
}
for(let i=-4;i<=4;i++)G.box(i*.315,.49,2.914,.124,.134,1.488,dark)
for(const z of [3.16,3.64,4.058])G.box(0,.5,z,3.119,.16,.128,iron)
// The opening at the centre sits in a small field of alternating stones.
for(const s of [-1,1])for(let j=0;j<9;j++)
  G.box(1.379*s,front,5.677+.584*j,1.112,1.225,.585,j%2?purple:ash)
for(let j=0;j<3;j++)G.box(0,front,5.677+.481*j,1.656,1.232,.482,j===1?purple:ash)
G.box(0,front,10.618,1.654,1.236,.394,ash)
G.box(0,front,10.924,3.806,1.256,1.909,ash)
window(G,0,-.928,7.12,1.632,10.432,dress)
glaze(G,0,-.928,1.656,7.12,10.618)
G.box(0,-.924,9.191,1.654,.244,.137,dress)
for(let i=-1;i<=1;i++)G.arch(i*.9,-1.38,11.407,.935,.782,.505,dress)
for(const x of [-1.35,-.45,.45,1.35]){
  G.box(x,-1.079,10.682,.338,.515,.419,ash)
  G.box(x,-1.185,11.073,.383,1.073,.334,pale)
}
G.box(0,-1.351,11.908,3.36,.781,1.797,pastAsh)
for(const x of [-1.31,0,1.31])G.box(x,-1.337,13.704,.747,.752,.656,pastAsh)
G.box(0,-.34,12.83,3.314,1.39,.851,pastAsh)
// Four separate shafts in the square block behind the eastern tower.
G.box(5.161,4.901,-5.82,6.321,5.876,5.898,wall)
for(const x of [3.421,5.127,6.833])G.box(x,5.857,.071,.678,3.13,2.123,wall)
for(const y of [4.551,5.868,7.091])G.box(5.117,y,.071,3.783,.58,2.125,wall)
// An inclined stone causeway replaces the timber apron and lifting span.
const stoneRoad={...ruin,colour:'#afa087'}
G.box(0,-10.671,-7.84,3.698,19.762,7.547,ruin)
G.box(0,-.811,-7.94,3.772,1.603,8.007,paving)
rake(G(0,-20.54,-.336),G(0,-.728,-.114),3.691,.377,stoneRoad)
for(const sign of [-1,1]) {
  rake(G(sign*1.68,-20.54,-.134),G(sign*1.68,-.728,.158),.292,.374,ruin)
  G.box(sign*1.296,-10.63,-.468,.321,19.961,.431,dark)
  for(const y of [-18.34,-14.17,-10.02,-5.87]){
    const q=level(...G(sign*1.296,y))
    G.box(sign*1.296,y,q-.38,.32,.36,.354-q,dark)
    G.box(sign*1.353,y,0,.154,.194,1.038,oak)
    rake(G(sign*1.296,y,-1.87),G(sign*1.296,y+1.57,-.376),.271,.241,oak)
  }
  G.box(sign*1.353,-12.467,1.023,.117,14.183,.13,oak)
  rake(G(sign*1.475,-4.92,.164),G(sign*1.445,-.96,3.919),.061,.056,iron)
}
G.box(0,-13.15,-.089,2.994,14.96,.17,oak)
for(let n=0;n<8;n++)G.box(0,-5.365+n*.605,-.093,2.997,.603,.174,oak)

// Hall block. The room dimensions refer to clear masonry spans. Undercrofts
// share a straight front and the two wings project to the ditch. The broken
// stretch of vault and back wall is an estimate from oblique photographs.
const hall=5.24, eaves=11.58, gallery=hall+.22
const greatDoor=-3.58
const hallClear=24, hallWidth=7
H.box(.77,0,-8.03,42.138,10.36,8.098,wall)
// Extend the first course beneath the flags beside the hall door.
H.stretch(-2.514,11.975,-4.033,-.205,1.192,.318,wall)
H.box(-16.458,7.639,-8.03,7.739,5.009,8.098,wall)
H.box(17.129,7.639,-8.03,10.314,5.009,8.098,wall)
// Leave the recess over the kitchen spiral and a broad break over the ditch.
face(H,-4.35,-12,12,.065,5.186,1.7,[[-10.85,1.42,.065,1.77,.641],[-7.96,.65,.904,2.14,.358],
  [greatDoor,2.128,.065,1.852,.854],[1.18,.694,.975,2.154,.441],[8.07,.686,.965,2.134,.474]])
for(const [l,r,h] of [[-12,-7.3,4.19],[-7.3,-4.9,5.54],[-4.9,-2.12,3.25],[-2.12,.98,5.068],[.98,4.26,3.486],[4.26,12,1.381]]) {
  if(h>5.1)H.stretch(l,r,-4.37,5.182,1.671,h-5.182,ruin)
  broken(H,-4.34,l,r,max(h,5.18),1.662,.661)
}
H.stretch(-7.278,-5.802,-4.31,5.114,1.663,4.421,ruin)
H.stretch(-3.924,-1.888,-4.31,5.133,1.663,4.053,ruin)
for(const x of [-7.96,1.18,8.07]) {
  cusps(H,x,-5.15,2.173,.697,x===-7.96?dress:pale)
  H.box(x,-5.188,.933,.825,.203,.107,pale)
}
for(const [l,r] of [[-12,-6.23],[1.67,12]]) {
  H.stretch(l,r,4.35,.063,1.7,5.124)
  broken(H,4.351,l,r,5.187,1.665,.736)
}
H.stretch(-6.23,1.67,4.35,.061,1.7,5.126,lost)
H.stretch(-6.23,1.67,4.35,.063,1.7,.274,ruin)
for(const [l,r,niche] of [[-12,-11.62],[-11.62,-10.094,1],[-10.094,-8.34],[-8.34,-7.586,1],[-7.586,-6.23],[-6.23,-4.68],
  [-4.68,-2.464,1],[-2.464,-.71],[-.71,1.63,1],[1.63,6.52],[6.52,8.51,1],[8.51,12]]){
  const m=l>=-6.23&&l<1.63?lost:wall
  H.arch((l+r)/2,0,niche?2.636:.246,niche?8.18:8.75,r-l,niche?2.555:4.945,m,90)
}
// Portal of three orders. Put stops at different heights and hinge stubs
// at the inner rebate. The light aperture between mouldings stays clear.
for(let i=0;i<3;i++){
  const w=2.52-.266*i,y=-5.413+i*.151
  H.arch(greatDoor,y,1.84,w,.186,1.035-i*.115,pale)
  jambs(H,greatDoor,y,.071,w,1.782,.164,.185,pale)
  for(const s of [-1,1])drum(H(greatDoor+s*(w-.16)*.5,y),.148+i*.074+(s===1?.127:0),.132,.228,pale)
}
for(const s of [-1,1])H.box(greatDoor+s*1.06,-3.492,1.197,.194,.124,.211,soot)
for(const z of [.423,1.707])H.box(greatDoor-.927,-3.446,z,.196,.19,.087,soot)
// Against the reveal, opened wide enough to see the way out to the court.
const leaf=H.cross(-4.51,-3.32,175)
leaf.box(.84,0,.082,1.689,.145,1.762,dark)
for(const z of [.36,1.635])leaf.box(.82,-.084,z,1.646,.045,.098,iron)
for(const [x,y,r] of [[9.85,1.763,.436],[10.11,.689,.468],[8.72,1.688,.43],[-7.23,1.487,.481],[-8.258,1.438,.467]])cask(H(x,y),.072,r)
chest(H,7.58,-1.903,.071)
// Two unequal detached vaults. Only the larger communicates with the
// central cellar. The kitchen side has a separate portal.
for(const s of [-1,1]){
  const kitchen=s<0, clear=kitchen?5:7, u=s*(13.61+clear*.5)
  const inner=H.cross(12.805*s,0)
  const outer=H.cross(s*(14.448+clear),0)
  const x=u-clear/2,r=u+clear/2
  face(inner,0,-5.188,10.131,.062,5.185,1.61,kitchen?[]:[[.24,1.3,.065,1.728,.467]])
  face(inner,0,-5.189,10.131,5.185,11.584,1.61,[[.24,1.536,gallery,7.627,.693,dress]],lost)
  inner.box(4.54,0,5.112,2.189,1.583,3.313,ruin)
  broken(inner,0,3.44,5.57,8.421,1.521,1.721)
  face(outer,0,-5.2,10.136,.058,5.178,1.677,kitchen?[[7,.455,.267,1.027]]:[])
  face(outer,0,-5.19,10.132,5.178,11.661,1.677,kitchen?[[7,.543,5.973,7.075]]:[[2.53,1.168,6.461,8.659,.681,dress]],lost)
  H.stretch(x,r,9.31,.061,1.622,5.134)
  if(kitchen)H.arch(u,2.5,.907,clear*1.25,12.01,4.297,wall)
  else{
    H.arch(u,-2.007,.25,clear*1.25,3.01,4.958,wall)
    H.arch(u,.224,2.308,8.193,1.484,2.901,wall)
    H.arch(u,4.737,.25,clear*1.25,7.554,4.958,wall)
  }
  face(H,-4.35,x,r,.061,5.187,1.696,[[u,1.571,.065,1.811,.831,pale]])
  jambs(H,u,-5.21,.082,1.606,1.818,.142,.213,pale)
  face(H,-4.35,x,r,5.187,11.566,1.698,[[u,1.774,6.41,9.52,.833,dress]],lost)
  H.box(u,-5.154,6.409,.118,.245,3.349,dress)
  face(H,9.313,x,r,5.174,11.723,1.643,kitchen?[[u,.87,6.715,8.711,.431,dress]]:[[u,3.126,6.391,9.406,1.465,dress]],lost)
  if(!kitchen){
    window(H,u,8.49,6.389,3.113,9.497,dress)
    glaze(H,u,8.55,3.126,6.391,9.406,1.465)
    glaze(H,u,-5.105,1.774,6.41,9.52,.833)
    H.box(u,8.488,8.114,3.099,.18,.116,dress)
    for(const j of [-1,1]) {
      H.box(u+j*2.883,7.685,5.117,1.24,1.874,5.969,lost)
      H.box(u+j*1.916,7.37,gallery,1.103,.472,.493,dark)
    }
    H.box(u,7.441,gallery,2.902,.985,.262,oak)
    H.box(u,7.441,gallery+.26,2.823,.981,.08,cloth)
    chest(H,u-2.491,4.643,gallery)
  }else {
    for(const z of [.21,5.92]) {
      outer.box(7,-.93,z-.137,.915,1.1,.147,pastAsh)
      for(const i of [-1,1])outer.box(7+i*.367,-1.029,z,.134,1.012,.234,pastAsh)
    }
    H.box(u,7.916,5.342,2.641,1.215,.264,dress)
    H.box(u,8.196,6.988,2.928,1.269,1.731,pastAsh)
    H.box(u,8.415,8.718,1.162,1.272,6.379,pastAsh)
    H.box(u,8.415,15.05,1.364,1.483,.237,dress)
    H.box(u,2.91,gallery,1.614,3.111,.675,dark)
    H.box(u,2.91,gallery+.666,1.746,3.224,.172,oak)
  }
  H.box(u,2.45,5.164,clear+.35,12.387,.296,oak)
  H.cross(u,2.46).roof(0,0,11.405,15.936,clear+3.339,3.137)
  broken(H,-4.36,x,r,5.181,1.618,.548)
}
// The wall of the upper hall is mostly gone. Timber roof, long tables and
// a raised board by the private chamber are illustrative.
H.box(0,0,5.164,hallClear+.12,hallWidth+.271,.296,oak)
face(H,-4.35,-12,12,5.176,eaves,1.703,[[-9.21,1.68,6.901,9.179,.85,dress],[-5.01,1.791,gallery,7.647,.788,dress],
  [-.18,2.165,6.668,9.472,1.027,dress],[5.276,2.16,6.668,9.472,1.027,dress],[10.018,1.816,6.668,9.472,.88,dress]],lost)
face(H,4.35,-12,12,5.167,eaves,1.707,[-9.174,-3.04,3.04,9.174].map(x=>[x,2.162,6.66,9.487,1.03,dress]),lost)
for(const x of [-9.174,-3.04,3.04,9.174])H.box(x,3.483,6.66,.142,.159,3.633,dress)
for(const x of [-.18,5.276])window(H,x,-3.552,6.671,2.144,9.502,dress)
H.box(10.018,-3.559,6.668,.143,.177,3.492,dress)
for(const x of [-9.174,-3.04,3.04,9.174])glaze(H,x,3.533,2.162,6.66,9.487,1.03)
for(const x of [-.18,5.276])glaze(H,x,-3.59,2.16,6.668,9.472,1.027)
glaze(H,10.018,-3.59,1.816,6.668,9.472,.88)
glaze(H,-9.21,-3.59,1.68,6.901,9.179,.85)
H.roof(0,0,11.455,24.65,10.911,3.592)
for(const x of [-10.834,-6.13,-.01,6.119,11.057]) {
  H.box(x,0,10.949,.263,7.82,.371,dark)
  for(const s of [-1,1]) {
    H.box(x,s*3.33,8.674,.297,.264,2.334,oak)
    H.box(x,s*3.343,8.442,.39,.531,.251,dress)
    rake(H(x,s*3.371,9.161),H(x,s*1.68,11.041),.238,.243,dark)
  }
}
H.box(9.67,0,gallery,4.633,6.946,.242,oak)
for(const j of [-1,1]){
  const y=j*1.93
  H.box(-.02,y,6.212,11.81,.796,.117,oak)
  H.box(-.02,y*1.386,5.891,11.604,.413,.092,oak)
  for(const x of [-5.33,-.16,5.312]) {
    H.box(x,y,gallery,.16,.781,.752,dark)
    H.box(x,y*1.386,gallery,.18,.385,.443,dark)
  }
  for(const x of [-3.51,1.73,4.639])drum(H(x,y),6.329,.223,.062,straw)
}
H.box(9.301,0,6.479,.984,5.431,.158,lime)
H.box(8.822,0,5.929,.091,5.456,.669,cloth)
for(const j of [-1,1]) {
  H.box(9.31,j*2.317,5.701,.942,.165,.815,dark)
  drum(H(9.325,j*1.727),6.633,.169,.357,bronze)
  drum(H(9.325,j*1.727),6.981,.224,.104,bronze)
  drum(H(9.325,j*1.727),7.078,.044,.369,lime)
}
H.box(10.617,-1.079,5.699,.584,1.131,.581,dark)
H.box(10.908,-1.079,6.269,.061,1.195,1.415,oak)
H.box(10.858,-1.079,6.323,.055,.897,1.034,cloth)
// A stone flight running from the kitchen end, with an open space below
// the landing for the lower entrance. Only later bases project in the ruin.
for(let i=0;i<25;i++)H.box(-14.47+i*.339,-6.677,i<7?-.187:.047+(i+1)*.216-.349,.342,1.865,i<7?.234+(i+1)*.216:.349,pastAsh)
rake(H(-12.519,-6.681,1.184),H(-6.049,-6.681,5.328),1.741,.314,pastAsh)
H.box(-4.644,-6.414,5.204,3.739,2.435,.256,oak)
for(const x of [-6.373,-2.976]) {
  H.box(x,-7.459,-.22,.262,.266,8.99,dark)
  rake(H(x,-7.43,4.102),H(x,-6.378,5.316),.19,.19,oak)
}
rake(H(-14.454,-7.561,1.266),H(-6.413,-7.561,6.508),.117,.127,dark)
for(const x of [-14.452,-11.438,-8.434])H.box(x,-7.57,.149+.637*(x+14.45),.121,.124,1.156,dark)
H.box(-4.688,-7.478,6.485,3.485,.133,.136,dark)
rake(H(-4.65,-7.984,8.411),H(-4.65,-5.024,9.325),4.214,.229,slate)
for(const [x,y,w,d,h] of [[-6.048,-7.145,1.634,3.921,.864],[-1.861,-6.675,1.087,3.163,.676],[-13.11,-13.536,.754,16.532,.629],[-18.885,-18.88,.651,5.719,.396],[-17.437,-21.466,3.529,.785,.424]])
  H.box(x,y,-.253,w,d,h+.253,ruin)
drum(H(-14.463,-17.692),-.287,1.142,.996,ruin,.461)
drum(H(-14.463,-17.692),-.22,.694,.336,{material:soot.material,colour:soot.colour,phase:'present'})

// Two angled lodging blocks turn towards the chapel. Only the back wall
// and isolated cross walls remain high. The four upper rooms have their
// own hoods and the passage mouth changes side at the bend.
const chapel=4.17, next=8.249
const guestLevels=[chapel,next]
function hearth(f,x,z,y) {
  f.box(x,y+.035,z,2.032,.331,1.477,soot)
  for(const s of [-1,1]) {
    f.box(x+s*.838,y+.337,z,.262,.677,1.513,ash)
    f.box(x+s*.838,y+.323,z+1.462,.358,.763,.15,pale)
  }
  f.box(x,y+.425,z+1.613,2.174,.623,.314,pale)
  rake(f(x,y+.683,z+1.881),f(x,y+.138,z+2.751),2.056,.196,dress)
  f.box(x,y+.611,z,2.173,1.233,.119,soot)
  f.box(x+.061,y+.747,z+.136,1.19,.23,.18,dark,8)
}
for(const [f,l,r,hx,pass,wy] of [[D,-7.21,9.231,3.546,6.585,-3.917],[C,-7.617,3.138,.372,-4.852,1.701]]){
  f.stretch(l,r,0,-4.229,8.193,4.296)
  f.stretch(l,r,-3.537,.059,1.61,chapel-.059)
  f.stretch(l,r,3.583,.058,1.192,.629)
  face(f,3.583,l,r,.686,chapel,1.192,[[(l+r)/2,1.109,.686,2.011,.476,dress]],lost)
  f.arch((l+r)/2,.123,.484,7.111,r-l,3.43,lost,90)
  f.stretch(l,r,-2.475,2.428,.735,.312,ruin)
  for(const z of guestLevels) {
    const holes=[[pass,1.264,z,z+1.823,.561]]
    if(z===next)holes.push([wy,1.026,z+1.09,z+2.496,.437])
    holes.sort((a,b)=>a[0]-b[0])
    face(f,-3.537,l,r,z,z+4.079,1.61,holes)
    hearth(f,hx,z,-2.734)
    if(z===next){
      f.box(wy,-2.721,z+1.075,1.224,.499,.155,pale)
      f.box(wy,-3.916,z+1.099,.776,.083,1.611,iron)
    }
    f.stretch(l,r,.116,z-.253,5.964,.253,oak)
    const offset=f===D?1.33:-2.366
    const w=f===D?[offset-5,offset+4.71]:[offset]
    face(f,3.588,l,r,z,z+4.079,1.191,[...w.map(x=>[x,1.71,z+.891,z+2.827,.705,dress]),...(f===D?[[2.371,1.296,z,z+1.889,.632,dress]]:[])].sort((a,b)=>a[0]-b[0]),lost)
    for(const x of w){
      f.box(x,4.143,z+.891,.142,.229,2.371,dress)
      glaze(f,x,4.10,1.71,z+.891,z+2.827,.705)
    }
  }
  f.box(hx,-3.475,12.291,1.064,1.664,3.561,pastAsh)
  f.box(hx,-3.471,15.811,1.216,1.811,.198,dress)
  f.roof((l+r)*.5,0,12.21,r-l+.456,8.899,2.913)
  broken(f,-3.561,l,r,12.31,1.574,.662)
}
D.box(-6.759,0,.046,1.104,7.339,12.291,lost)
C.box(-6.845,-.83,.054,.963,7.059,12.239)
C.box(-6.846,-.85,12.282,.95,6.888,.422,ruin)
const guestEntry=D.cross(2.371,5.449,0)
drum(guestEntry(0,0),-.41,1.719,.621,wall,.605)
drum(guestEntry(0,0),-.364,1.234,.575,lost)
for(const z of guestLevels)D.box(2.371,4.215,z-.211,.867,1.434,.211,dress)
for(const a of [0,43,87,133,180,227,271,315]){
  const f=guestEntry.cross(0,0,a)
  const holes=a===180?[[0,.951,.211,2.036,.474,dress]]:a===0?[[0,.988,4.179,6.147,.423,dress],[0,.982,8.249,10.219,.423,dress]]:[]
  face(f,-1.312,-.735,.735,.211,12.639,.567,holes,lost)
}
drum(guestEntry(0,0),12.639,1.769,.168,lead)
drum(guestEntry(0,0),.119,.192,12.517,lost)
// A turn and a half from the court to the first door. One more turn
// brings the treads to the opening in the same position one floor up.
for(let j=0;j<36;j++){
  const a=j<18?105+j*30:280+(j-18)*20
  const top=j<18?.211+(chapel-.211)*(j+1)/18:chapel+(next-chapel)*(j-17)/18
  guestEntry.cross(0,0,a).box(.575,0,top-.249,1.104,j<18?.589:.409,.249,dress)
}
D.box(-.633,-.572,chapel,.863,2.264,.612,oak)
D.box(-.622,-.565,chapel+.607,.941,2.312,.086,straw)
D.box(-.625,.284,chapel+.689,.786,.491,.144,lime)
chest(D,-2.812,-1.773,chapel)
D.box(4.856,-.272,chapel,.591,.56,.47,oak)
for(const z of guestLevels) for(const f of [D,C]) {
  const x=f===D?6.586:-4.842
  jambs(f,x,-2.782,z,1.364,1.85,.139,.203,pale)
}
// Closet tower. Axis through the partition turns with the corner. The
// narrow passages and opposed loops are left open behind both doors.
function oct(f,r,z,h,m=wall,t=0) {
  put(t?'ring':'column',f(0,0),z,r*2,r*2,h,f.a+22.5,{...m,sides:8,...(t?{thickness:t}:{})})
}
oct(Q,4.538,-7.8,6.373,wall)
oct(Q,4.387,-1.428,1.288,ash)
oct(Q,4.159,-.141,4.311,wall)
for(let i=-3;i<=3;i++) {
  const side=Q.cross(0,0,i*45)
  if(abs(i)===3)continue
  if(i===0){
    side.box(0,-3.252,chapel,3.235,1.224,8.953,ash)
    continue
  }
  for(const z of guestLevels) {
    const high=z===next?4.857:4.079
    if(abs(i)===1){
      face(side,-3.266,-1.614,1.614,z,z+high,1.194,[[0,.184,z+1.076,z+1.644]],ash)
      side.box(0,-3.878,z+1.604,.661,.014,.153,soot)
      side.box(0,-3.86,z+1.724,.154,.028,.561,soot)
    }else face(side,-3.266,-1.61,1.61,z,z+high,1.194,[[0,.247,z+1.514,z+2.815,.218]],ash)
  }
}
Q.box(0,-.184,chapel,.648,6.199,8.734)
for(const z of [next,12.329]){
  for(const s of [-1,1])Q.arch(s*1.367,-.183,z-1.281,2.691,5.551,1.292,wall)
}
oct(Q,4.22,13.081,.172,pale,.957)
oct(Q,4.212,13.251,.861,pastAsh,.974)
oct(Q,3.381,13.147,.11,lead)
// Chapel. Only the curtain retains the high window group. Three separate
// deep lights stand behind the two larger internal arches.
const outerChapel=-3.766,chapelTop=12.304
C.box(9.589,0,-9.834,13.341,8.379,9.905)
C.box(17.644,1.574,-9.826,2.846,5.198,9.891)
C.stretch(2.766,16.045,-3.581,.063,1.761,chapel-.063)
// Cross the basement threshold in line with the upper approach. Leave
// roughly a metre free between jambs even in the surviving sill course.
for(const [a,b] of [[2.947,4.55],[5.77,18.977]])C.stretch(a,b,3.42,.063,1.54,.731)
face(C,3.42,2.947,18.977,.789,chapel,1.54,[[5.16,1.22,.789,2.213,.418,dress]],lost)
C.arch(3.64,.026,.691,6.771,1.438,3.283,lost,90)
C.arch(5.16,.026,2.299,7.932,1.608,1.675,lost,90)
C.arch(11.112,.026,.691,6.771,10.304,3.283,lost,90)
C.arch(17.664,.027,2.131,6.629,2.872,1.84,lost,90)
C.box(10.732,0,chapel-.219,14.926,6.926,.219,covered(paving))
const chapelPartition=C.cross(3.016,0)
chapelPartition.box(0,0,.052,7.351,.649,11.917,lost)
const lights=[5.357,9.131,11.915]
face(C,-4.086,2.984,16.039,chapel,chapelTop,.736,lights.map(x=>[x,1.437,5.314,8.654,.836,warm]),ash)
face(C,-3.293,2.984,16.042,chapel,chapelTop,.866,[[5.357,2.783,5.018,8.915,1.439],[10.523,5.796,5.018,8.965,2.467]],wall)
for(const x of lights){
  window(C,x,-3.721,5.32,1.431,8.662,warm)
  glaze(C,x,-3.761,1.437,5.314,8.654,.836)
  C.box(x,-3.726,7.34,1.396,.183,.093,warm)
  C.box(x,-3.591,5.244,1.641,.437,.142,pale)
}
broken(C,-3.654,3.016,16.018,chapelTop,1.516,.761)
const chapelDoor=5.141
face(C,3.493,2.994,18.913,chapel,chapelTop,1.49,[[chapelDoor,1.327,chapel,6.212,.687,pale],
  [8.94,3.637,5.31,8.901,1.184,dress],[14.269,2.042,5.491,8.538,1.122,dress]],lost)
glaze(C,8.94,3.729,3.637,5.31,8.901,1.184)
glaze(C,14.269,3.729,2.042,5.491,8.538,1.122)
// Return the short end beside the tower, meeting its full octagonal face.
C.box(18.539,.284,.061,1.19,8.038,12.243,lost)
C.box(17.684,1.528,.063,.663,5.264,1.719,ruin)
C.box(15.611,.236,chapel,2.143,5.282,.179,pastAsh)
C.box(15.765,.02,chapel+.177,1.136,2.881,.953,oak)
C.box(15.771,.047,chapel+1.123,1.244,3.013,.132,lime)
C.box(15.181,.029,chapel+.311,.083,2.889,.829,cloth)
for(const s of [-1,1]) {
  drum(C(15.739,s*1.029),5.418,.114,.343,bronze)
  drum(C(15.739,s*1.029),5.759,.061,.464,lime)
}
C.box(16.304,0,5.417,.121,.188,1.279,bronze)
C.box(16.308,0,6.261,.136,.835,.149,bronze)
for(const x of [6.664,8.457,10.413]){
  C.box(x,.769,4.586,.46,2.855,.126,oak)
  for(const s of [-1,1])C.box(x,s*1.023+.765,chapel,.431,.159,.431,dark)
}
C.roof(10.951,0,12.114,16.675,9.381,2.666)
C.cross(10.535,0).roof(0,0,12.157,10.276,6.564,2.658)
for(const x of [7.623,13.424]){
  C.box(x,0,11.493,.244,6.212,.364,dark)
  for(const s of [-1,1])rake(C(x,s*2.957,9.826),C(x,s*1.59,11.58),.216,.192,oak)
}
// The internal tower remains square above the winding stair. Two crude
// head stops stand for the carving, without attributing portraits.
const porchH=18.926
P.box(0,0,-.323,4.802,5.394,.586,ash)
face(P,2.187,-2.358,2.358,.248,porchH,1.027,[[0,1.63,.251,2.596,.347],[0,1.678,4.837,7.079,.569],
  [0,.836,9.014,10.619,.362],[0,.479,12.873,14.253],[0,.729,16.356,18.174]],ash)
for(const s of [-1,1]){
  const panel=P.cross(s*1.906,0)
  if(s>0)face(panel,0,-2.892,2.252,.256,2.808,.911,[[-1.347,1.167,.256,2.107,.493]],ash)
  face(panel,0,-2.892,2.252,s>0?2.808:.256,porchH,.911,[[0,1.434,4.658,6.381,.658],[0,.553,12.611,14.219],[0,.688,16.376,17.992]],wall)
  P.box(s*1.091,2.806,2.675,.308,.363,.347,warm)
  P.box(s*1.091,2.868,2.919,s<0?.387:.314,.378,.167,pale)
  P.box(s*1.09,2.871,3.093,.174,.241,.238,pale)
  const x=s*.368
  P.arch(x,2.629,6.87,.689,.181,.391,pale)
  for(const sign of [-1,1])P.arch(x+sign*.241,2.643,6.676,.246,.173,.216,pale)
}
P.box(0,2.839,3.241,2.531,.267,.164,pale)
jambs(P,0,2.697,.256,1.662,2.362,.179,.277,pale)
P.box(0,2.685,4.83,.182,.313,2.304,pale)
P.box(0,2.704,4.762,1.894,.346,.177,pale)
face(P,-2.644,-2.332,2.332,.255,porchH,1.031,[[0,1.232,.255,2.235,.502],[0,1.253,chapel,6.21,.681],[0,.783,16.164,17.735]],wall)
P.box(0,0,11.276,4.939,5.716,.221,pale)
for(const [l,b,h] of [[2.195,0,0],[0,-2.392,90],[0,2.334,90],[-2.217,0,0]])P.box(l,b,18.819,.556,5.165,.974,pastAsh,h)
P.box(0,0,18.777,4.733,5.444,.206,lead)
broken(P,2.155,-2.315,2.315,18.913,.956,.618)
drum(P(-2.448,-.841),-.587,1.076,12.199,wall)
drum(P(-2.448,-.841),11.603,1.055,7.752,lost)
for(let j=0;j<18;j++) {
  const a=-.479+j*.105
  // The underside of the upper treads sits clear of the return below.
  const bed=j<10?.251:2.288
  P.box(.314*sin(a)-.143,1.614-j*.209,bed,1.671,.421,.251+.213*(j+1)-bed,ash,a*17)
}
P.box(0,-1.819,chapel-.285,3.171,1.108,.285,ash)
P.arch(0,0,6.913,3.288,4.131,1.257,lost)
for(const z of [11.284,14.959])P.box(0,-.16,z,3.242,4,.189,oak)

// The chapel tower is a hollow octagon, facing back into the east end of
// the chapel. Its lower chamber lies below the undercroft in this version.
// Expose the shaft mouth without inventing a chamber of known depth.
const cell=-1.28, radius=4.38, reach=radius*cos(rad*22.5)
const thick=1.361, bay=2.002
oct(O,radius,-11.92,10.382,wall,3.574)
oct(O,radius,-1.54,.26,paving,3.534)
for(let i=0;i<8;i++) {
  const side=O.cross(0,0,45*i),y=-reach+thick/2
  const holes=[]
  if(i===4)holes.push([0,1.232,cell,1.299,.513],[0,1.296,chapel,6.112,.633])
  if(i===0||i===2)holes.push([0,.374,.353,1.669],[0,.567,5.385,6.864,.463],[0,.639,10.271,11.841,.42])
  if(i===5)holes.push([0,.668,9.58,11.86,.324])
  face(side,y,-bay,bay,cell,13.445,thick,holes,ash)
  if(i===0||i===2){
    side.box(0,y+thick/2,.244,.769,.352,.111,pale)
    side.box(0,y+thick/2,1.663,.726,.322,.146,pale)
    jambs(side,0,y+thick/2,.333,.618,1.346,.102,.312,pale)
  }
  if(i%2===0)side.box(0,y-.632,12.73,.464,.648,.571,pale)
  side.box(0,y,13.445,bay*1.938,.685,.981,pastAsh)
}
oct(O,radius+.124,13.274,.216,pale,1.228)
oct(O,3.776,13.493,.11,lead)
oct(O,3.883,3.823,.348,paving)
oct(O,3.853,8.791,.276,paving)
for(const z of [3.882,8.873,13.22]){
  // Intersecting diagonal vaults give a deliberately approximate crown.
  for(const a of [45,135])O.arch(0,0,z-1.536,6.484,5.341,1.567,wall,a)
}
hearth(O,0,chapel,-2.719)
chest(O,-.381,1.718,9.067,1.54)
// Continue the cellar slab over the top of the stair.
O.box(0,6.213,cell-.118,1.291,1.061,1.462,ash)
for(let j=0;j<7;j++)O.box(0,4.229+j*.238,cell-.132,1.261,.246,.119+j*.213,ash)
for(const s of [-1,1]){
  O.box(s*1.078,4.345,cell,.849,2.311,1.344)
  O.box(0,s*.885,cell+.139,1.802,.071,.068,rust)
  for(const t of [-1,1])O.box(s*.888,t*.872,cell,.078,.078,.981,rust)
  O.box(0,s*.886,cell+.918,1.825,.069,.071,rust)
  O.box(s*.888,0,cell+.917,.075,1.829,.071,rust)
}
for(let j=-3;j<=3;j++)O.box(j*.177,0,cell+.022,.029,1.714,.023,rust)
// An external steel landing at the lost chapel floor is modern.
C.box(13.748,3.587,chapel-.162,5.659,1.579,.168,rust)
for(const x of [11.011,13.666,16.416])C.box(x,4.154,-.266,.112,.107,5.391,rust)
for(const z of [4.673,5.076])C.box(13.74,4.161,z,5.529,.078,.084,rust)
rake(C(8.028,3.492,.234),C(11.201,3.492,4.072),1.026,.191,rust)
rake(C(8.017,4.023,1.267),C(11.129,4.025,5.081),.076,.083,rust)
bar(C(18.326,3.159),H(21.137,-4.32),-.8,1.301,11.266,lost)
bar(C(18.326,3.159),H(21.137,-4.32),-.81,1.212,1.911,ruin)
// Remnants of two round towers and short straight curtains, markedly lower
// than either of the two large ranges. A former lodging near the gate has
// lost most of the face looking into the court.
for(const [p,r,t,h,v] of [[west,4.489,2.731,.923,4.321],[bastion,2.884,1.552,.476,6.142]]){
  drum(p,-4.4,r,4.4+h,wall,t)
  drum(p,h,r,v-h,lost,t)
  drum(p,v,r+.061,.183,dress,t-.151)
  drum(p,v-.132,r-t+.079,.137,oak)
}
const line=[G(-8.391,6.312),west,[-25.679,8.682],[-21.14,17.647],[-14.484,24.442],bastion,H(-19.56,-4.785)]
for(let i=1;i<line.length;i++){
  const q=span(line[i-1],line[i])
  const start=i===2?3.193:i===6?2.073:0,end=q.length-(i===1?3.713:i===5?2.169:0)
  const a=q.pt(start),b=q.pt(end)
  const z=.263+.104*(i%3)
  bar(a,b,-3.11,1.566,3.11+z,wall,.373)
  bar(a,b,z,1.566,5.24-z,lost,.373)
  bar(q.pt(start,.521),q.pt(end,.521),5.23,.591,.987,pastAsh,.373)
  broken(frame(a,q.angle),0,0,end-start,z,1.474,.362)
}
const gable=frame([-23.89,-8.529],-60)
gable.box(.218,-.163,-1.137,9.791,5.918,1.206,wall)
gable.box(.245,-2.512,.061,9.864,1.111,7.294,lost)
face(gable,2.385,-4.672,5.121,.062,7.411,1.076,[[-2.997,.976,4.011,6.147,.502,dress],
  [.015,1.326,.062,1.883,.665,dress],[3.21,1.03,4.08,6.14,.509,dress]],lost)
for(const i of [-1,1])gable.box(.241+i*4.264,0,.066,1.07,4.777,7.291,lost)
gable.arch(0,0,1.613,5.503,8.573,1.534,lost,90)
gable.roof(.195,-.058,7.317,10.421,6.374,2.501)
gable.box(-2.816,2.427,.061,3.818,1.101,1.396,ruin)
gable.box(3.019,2.427,.061,4.131,1.101,.738,ruin)
gable.box(.186,-2.541,.061,9.756,1.156,1.487,ruin)
gable.box(-4.06,0,.059,1.112,4.562,2.583,ruin)
// A later grate and the proposed earlier windlass.
drum(well,-3.571,1.364,3.901,wall,.363)
drum(well,-.846,2.352,.854,wall,1.106)
drum(well,.317,1.394,.087,pale,.419)
drum(well,.401,1.366,.344,lost,.343)
const W=frame(well,3)
for(const sign of [-1,1]){
  for(let j=-3;j<=3;j++)W.box(sign===1?j*.238:0,sign===1?0:j*.238,.308+sign*.012,2.15*Math.sqrt(1-(.221*j)**2),.037,.042,rust,sign===1?90:0)
  W.box(sign*1.131,0,.729,.154,.204,1.798,dark)
  rake(W(sign*1.135,sign*.68,.722),W(sign*1.135,0,1.619),.132,.146,oak)
}
W.box(0,0,2.066,2.867,.266,.283,oak)
W.box(-1.513,.012,1.681,.121,.127,.683,iron)
W.box(-1.682,.01,1.666,.434,.114,.107,oak)
drum(well,-1.122,.036,3.213,oak)
cask(W(.173,1.996),.036,.276)
for(const [a,b,w] of [[G(.151,7.661),[-9,-5],3.152],[[-9,-5],[0,1.437],3.318],[[0,1.437],H(-4.154,-7.748),2.598],
  [[0,1.437],P(0,2.882),2.921],[[-9,-5],[-10,-1.236],2.079]])bar(a,b,-.294,w,.354,track,.597)
// Distant roofs give scale to the settled side. No properties are surveyed.
for(const [x,y,w,d,a] of [[-51,-32,13,6,4],[-57,-21,11,6,10],[-67,-9,14,6,18],[-82,-13,12,6,6],
  [-33,-56,9,6,34],[-43,-65,11,6,15]]) {
  const f=frame([x,y],a)
  f.box(0,0,-6,w,d,8.86,{material:'plaster',colour:'#d4c7ac',pastColour:'#ccb890'})
  f.roof(0,0,2.83,w+.643,d+.654,2.471,{material:'slate',colour:'#716e65',pastColour:'#968055'})
  f.box(.31*w,0,2.78,1.112,.973,2.976,ash)
}

// A first approach and a look back from the projecting rooms bracket
// twelve places where people, goods and authority could move in the house.
for(const [key,eye,look] of [
  ['crest',[-73,-69,42],[-2,0,2.911]],
  ['spur',G(-3.862,-25.162,1.886),G(.127,-.234,6.946)],
  ['bar',G(-.523,-4.831,1.722),G(.162,3.111,2.223)],
  ['draw',[-3.258,1.622,2.295],[-9.122,.931,1.223]],
  ['flour',H(-15.421,-29.111,2.711),H(-13.162,-19.131,2.871)],
  ['cellar',H(-9.537,2.481,1.691),H(-5.606,.09,1.832)],
  ['company',H(-8.269,-.755,7.052),H(.884,-.025,7.583)],
  ['garden',H(17.235,-1.377,7.049),H(17.169,6.244,7.688)],
  // Keep the orbit centre away from the return of the adjoining block.
  ['guests',D(4.68,2.59,5.839),D(4.697,2.13,5.793)],
  ['heads',P(2.335,17.212,1.634),P(1.057,9.517,3.421)],
  ['lights',C(8.879,7.211,6.344),C(8.823,2.915,6.944)],
  ['altar',C(9.246,2.332,5.816),C(10.073,1.935,5.773)],
  ['below',O(-.133,3.026,.472),O(-.099,2.34,.147)],
  ['accounts',[69,-51,45],[1.866,-.318,4.414]]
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
crest:[G(0,-.81,5),H(0,0,9),P(0,0,18.338)],
spur:[G(-5.21,-2.917,10.476),G(5.044,-2.872,9.93),G(0,-1.417,11.551),G(0,-1.5,1.111)],
bar:[G(.01,.785,2.801),G(-.442,7.13,.951),G(0,.35,3.152)],
draw:[W(1.38,.036,2.461),W(.12,.18,2.211),W(1.441,.038,.479),[west[0]+4.63,west[1],1.055]],
flour:[H(-16.117,-5.221,1.251),H(-6.791,-7.87,5.976),H(-3.581,-5.551,1.602),H(-14.463,-17.69,.843)],
cellar:[H(-3.046,-2.868,1.464),H(-3.222,-3.772,1.551),H(-2.514,-3.388,1.237),H(-4.056,-3.352,1.198),H(1.191,-3.423,1.848),H(6.887,-2.621,1.672),H(7.93,-1.723,1.323),H(.677,-.491,4.237)],
company:[H(9.297,-1.721,7.464),H(8.743,.889,6.167),H(-2.156,-1.87,6.43),H(6.045,.31,10.832)],
garden:[H(17.731,10.496,8.787),H(15.826,8.187,8.652),H(18.361,8.131,8.76),H(17.218,7.072,5.913)],
guests:[D(3.527,-2.047,5.456),D(3.577,-1.753,6.811),D(6.598,-2.773,5.483),D(5.931,-2.646,5.482)],
heads:[P(-1.11,3.125,2.843),P(1.046,3.064,2.91),P(0,2.979,.63),P(.365,2.987,6.917)],
lights:[C(5.451,-3.191,7.796),C(9.14,-3.51,7.976),C(11.91,-3.341,7.958),C(10.524,-2.746,10.65)],
altar:[C(15.063,.402,4.893),C(15.117,1.354,5.447),C(16.127,.041,6.361),C(16.982,-2.159,5.522),C(17.586,-3.712,5.646),C(17.84,-3.158,5.232),C(17.764,-3.411,6.336)],
below:[O(.158,-.633,-1.122),O(.006,-.078,-1.193),O(-.586,-.69,-1.214),O(.469,.441,-1.187),O(-.621,.706,-.751),O(0,-1.471,-.171),O(.58,-1.683,-.433)],
accounts:[P(0,0,18.214),O(0,0,12.32),Q(0,0,13.344),H(16.948,2.322,8.586)]
}

for(const [key,targets] of Object.entries(focus)) {
  for(const bias of [1,426/390]) for(const target of targets) {
    visible(key,target,bias)
    if(!['crest','accounts'].includes(key)){
      for(const phase of ['present','past'])clearRay(key,phase,target,bias)
    }
  }
}
// Door, light, stair and headroom tests are independent of camera aim.

for(const phase of ['past','present']){
for(const [k,a,b] of [
 ['Through portcullis',G(0,-4.651,1.88),G(0,10.611,1.88)],
 ['Door from gate to western guard room',G(0,3.719,1.53),G(-4.461,3.719,1.53)],
 ['Door from gate to east guard room',G(0,3.719,1.53),G(2.989,3.719,1.53)],
 ['Main portal',H(greatDoor,-9.789,1.632),H(greatDoor,1.588,1.632)],
 ['Kitchen cellar',H(-16.01,-8.338,1.633),H(-16.01,.366,1.633)],
 ['Solar connection',H(8,.24,1.323),H(16,.24,1.323)],
 ['Lower cusped window',H(1.18,.68,1.767),H(1.18,-7.53,1.767)],
 ['Porch entrance',P(0,4.392,1.732),P(0,1.063,1.732)],
 ['Chapel door',P(0,-1.084,5.582),P(0,-4.861,5.582)],
 ['Side rooms',D(6.585,.357,5.596),D(6.585,-5.2,5.596)],
 ['Chapel tower',O(0,4.66,5.712),O(0,.826,5.712)],
 ['Prison threshold',O(0,5.688,1.539),O(0,2.4,-.041)],
 ['Prison slit',O(0,-2.002,.71),O(0,-5.866,.71)],
 ...lights.map(x=>['Chapel light',C(x+.27,-2.223,6.743),C(x+.27,-5.573,6.743)])
]) segment(k,phase,place(a),place(b))
}
for(const [k,a,b] of [
 ['Entry stair',H(-6.341,-6.679,7.267),H(-14.431,-6.679,2.183)],
 ['Upper door',H(-5.03,-6.55,7.288),H(-5.03,.34,7.288)],
 ['Solar',H(9.442,.212,7.332),H(16,.212,7.332)],
 ['Service',H(-9.442,.212,7.332),H(-16,.212,7.332)],
 ['Hall',H(-11.71,.123,8.501),H(11.61,.123,8.501)],
 ['Chapel',C(8,.12,8.722),C(11,.07,8.722)],
 ['Guest chamber',D(1.07,1,6.532),D(4.535,1.1,6.532)],
])segment(k,'past',place(a),place(b))


for(const phase of ['past','present']){
  for(const x of [-.326,0,.326]) {
    segment('Porch side',phase,place(P(3.36,-1.347+x,2.077)),place(P(0,-1.347+x,2.077)))
    segment('Under stair',phase,place(P(x,-1.347,2.077)),place(C(x+5.16,.472,1.861)))
    segment('Chapel basement',phase,place(C(5.16,-.33+x,1.99)),place(C(17.34,-.33+x,1.99)))
    segment('To prison',phase,place(C(17.336+x,.266,1.832)),place(O(x,5.785,1.809)))
    segment('Lower stairs',phase,place(O(x,6.912,1.971)),place(O(x,5.716,1.78)))
    segment('Lower stair',phase,place(O(x,5.716,1.78)),place(O(x,3.93,.557)))
  }
}
// Support under the upper landing is as important as clear headroom.
for(const x of [-.364,0,.364])for(let j=0;j<=92;j++){
  const y=4.122+.032*j
  const z=y>5.785?.064:cell-.013+.213*min(6,Math.floor((y-4.11)/.238))
  assert(parts.some(p=>!p.phase && p.type==='box' && contact(place(O(x,y,z-.044)),p,0)),
    'Prison stair unsupported '+x+' '+y)
}
for(const [x,z] of [[-10.85,1.779],[-7.96,1.698]])
  segment('Under hall stair','past',place(H(x,-8.188,z)),place(H(x,-1.586,z)))
for(const z of guestLevels)
  segment('Guest door','past',place(guestEntry(0,-.761,z+1.691)),place(guestEntry(0,-3.32,z+1.691)))

for(let j=0;j<36;j++){
  const a=j<18?105+j*30:280+(j-18)*20
  const top=j<18?.211+(chapel-.211)*(j+1)/18:chapel+(next-chapel)*(j-17)/18
  const f=guestEntry.cross(0,0,a)
  assert(!parts.some(p=>p.phase!=='present'&&contact(place(f(.712,0,top+1.723)),p,0)),
    'Guest stair overhead '+j)
}
assert(abs(distance(H(-12,0),H(12,0))-24)<.01 && hallWidth===7,'Main vault')
assert(abs(distance(H(-18.61,-3.5),H(-13.61,-3.5))-5)<.01,'Kitchen')
assert(abs(distance(H(13.61,8.5),H(20.61,8.5))-7)<.01,'Solar')
assert(abs(distance(H(17,-3.5),H(17,8.5))-12)<.01,'Wing length')
assert(level(0,37)<-6.5 && level(0,48)>-1.7 && level(0,27)>-.5,'Ditch control')
assert(level(...O(0,0))<cell-1.7 && level(...well)<-1.5,'Two lower openings')
assert(level(...G(0,-20.52))>-.52 && level(...G(0,-6.51))<-4,'Crossing')
assert(level(166,0)<-25 && level(-72,2)>-5,'Eastern fall')
assert(chapel+.19*3<gallery && gallery+4.83<eaves && porchH>eaves+4,'Roof lines')
assert(parts.length<=1500 && views.length===14,'Model budget')
assert(grid.heights.every(Number.isFinite),'Finite heights')
const chapters=parseGuide(readFileSync(file('guide.md'),'utf8'))
const record=siteRecord(fileURLToPath(file('')).replace(/[\\/]$/,''))
assert(record.chapters.every(c=>c.sources.length>=3),'Chapter sources')
assert.deepEqual(views.map(v=>v.key),chapters.map(c=>c.key))
const scene={finish:'castle',terrain:true,ground:'#889257',parts,glazing,views,groves}
checkScene(scene,chapters)
checkTerrain(grid)
for(const [name,data] of [['terrain.json',grid],['scene.json',scene]]) {
  const text=JSON.stringify(data)+'\n'
  if(process.argv.includes('--check')) {
    assert.equal(text===readFileSync(file(name),'utf8').replaceAll('\r\n','\n'),true,'Regenerate '+name)
  } else writeFileSync(file(name),text)
}
console.log('Llawhaden Castle',parts.length,'parts,',views.length,'views,',grid.heights.length,'terrain samples')
