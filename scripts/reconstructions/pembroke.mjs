// Pembroke Castle. Run with Node 24, optionally --check. See the site README for the evidence.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {checkScene, checkTerrain} from '../heritage/model.mjs'
import {parseGuide} from '../community/content.mjs'
const glazing=[]
const dir = new URL('../../sites/pembroke/',import.meta.url)
const parts=[], rad=Math.PI/180, round=n=>Math.round(n*1000)/1000
const past='past',now='present',wood='timber',rock='rock'
function add(type,xy,z,w,d,h,a=0,phase,material='stone',extra={}) {
  const tint = phase===past ? {colour:'#c8bda3'} : phase ? {} : {colour:'#928e83',pastColour:'#bfb49c'}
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
function tower(p,r,h,base=-5){
  ring(p,base,r+.36,1.6-base,2)
  ring(p,1.55,r,h-1.55,1.75)
  ring(p,1.38,r+.47,.27,2.1)
  crown(p,r,h)
  for(let i=0;i<6;i++){
    const a=60*i+15
    for(const z of [3,h-3.1])box(off(p,a,r),z,.07,.18,1.63,a,undefined,wood,{colour:'#28261e'})
  }
  for(const z of [h-5,h-.18])add('column',p,z,2*r-.55,2*r-.55,.2,0,past,wood,{sides:24})
}
function passage(p,a,width,deep,z,w,spring,h,phase){
  for(const s of [-1,1])box(off(p,a,s*(width+w)/4),z,(width-w)/2,deep,h,a,phase)
  add('arch',p,z+spring,w,deep,w*.48,a,phase)
  box(p,z+spring+w*.48,w,deep,h-spring-w*.48,a,phase)
}
function stair(p,a,n,hi,run,w,phase,z=0){
  for(let i=0;i<n;i++)box(off(p,a,(i+.5)*run/n),z-.18,w,run/n+.01,(i+1)*hi/n+.18,a+90,phase)
}
// River, Monkton Pill, and eastward neck. Plan control after DAT 2018 fig. 2.
// The two chambers fronting the cave are turned onto a local axis along the cliff.
const K=[-24,19], D=[-1,16], M=[-51,-29], W=[-19,-68], H=[19,-65]
const A=[-57,3], N=[-41,57], B=[16,31], E=[46,18], F=[55,5], T=[72,-17]
const outline=[A,[-66,18],[-63,38],[-51,53],N,[-34,56],B,[31,25],E,F,T,[67,-46],[49,-61],H,W,M,[-54,-13]]
const C=[0,39], ca=-26, c=(x,y=0)=>off(C,ca,x,y)
const along=(p,a,x,y)=>(x-p[0])*Math.cos(a*rad)+(y-p[1])*Math.sin(a*rad)
function height(x,y){
  let inside=false,dist=999
  for(let i=0;i<outline.length;i++){
    const p=outline[i],q=outline[(i+1)%outline.length],dx=q[0]-p[0],dy=q[1]-p[1]
    const t=Math.max(0,Math.min(1,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy)))
    dist=Math.min(dist,Math.hypot(x-p[0]-t*dx,y-p[1]-t*dy))
    if((p[1]>y)!=(q[1]>y)&&x<p[0]+(y-p[1])*dx/dy)inside=!inside
  }
  const neck=Math.min(x-30, -18+.24*x-y,y+108-.29*x)
  const edge=Math.max(inside?dist:-dist,neck)
  const noise=Math.sin(.55*x-.15*y)*.56+Math.cos(.48*y)+.4*Math.sin(1.46*x+y)
  let z=Math.min(0,(x+38)*.043,(x+y+55)*.048)-.1
  z+=Math.min(0,edge+2.8+noise)*1.91
  if(x< -43&&x> -53&&y<1&&y> -15)z-=Math.max(0,2.2-Math.abs(x+48)*.5)
  if(x> -36&&x<2)z-=Math.max(0,1.3-.3*Math.abs(y-.38*x-9))*Math.min(1,(x+36)/5,(2-x)/6)
  const u=along(C,ca,x,y),v=along(C,ca+90,x,y)
  if(Math.abs(u)<9 && v>-9)z=Math.min(z,-13+noise*.34)
  const far=Math.max(Math.hypot(x*.93,y*1.13)-126,-x-110)-.18*Math.max(0,x)
  const slope=Math.min(8,-18+far*.45+3*Math.sin(x*.07)*Math.cos(y*.05)+.39*noise)
  return round(Math.max(-19,slope,z))
}
const terrain={size:257,step:1.5,east:0,north:0,datum:0,crs:'LOCAL:1',
  source:'Original illustrative relief relative to ward level, informed by DAT 2018 sections 2–3 and figure 2. No elevation data imported.',
  licence:'CC BY-SA 4.0',heights:Array.from({length:257**2},(_,i)=>height((i%257-128)*1.5,(128-Math.floor(i/257))*1.5))}
box([0,0],-16,378,378,.32,0,undefined,'water',{colour:'#466965'})
add('column',[-43,-84],-18,77,54,3.05,32,now,'grass',{sides:16})
add('column',[-66,-78],-18,62,43,2.94,19,now,'grass',{sides:13})
const groves=[[-139,36,27,10],[-135,-46,27,12],[-88,131,35,13],[23,151,42,12],[91,148,34,10],[134,-131,45,10],[-71,-140,31,11],[155,1,27,9],[-103,94,21,8],[112,-27,14,7]]

// The outer ward, wrapping around the earlier inner court. The gallery on
// the south wall is only shown as extra thickness in the modern state.
for(const [p,q] of [[M,W],[W,H],[H,[37,-62]],[[49,-60],[67,-46]],[[67,-46],T],[T,F],[F,E],[E,[31,25]],[[31,25],B]]){
  curtain(p,q,10.35,-5)
}
curtain([-19,-66],[18,-63],9.93,-2,2.35,now,false)
tower(M,5,12.9)
tower(W,3.8,12.6)
tower(H,3.7,12.3)
tower(T,5.1,13.1)
for(const p of [E,F])tower(p,2.3,12)
for(const p of [[-55,-26],[-49,-32]])box(p,-4,4,4,14,36)
passage([-52.7,-21],101,9.6,2.32,-1.3,2.65,2.3,10.4)
curtain([-53.6,-16.4],A,8.2)
curtain(M,[-51.9,-25.5],9.15)
// South-east entry. Two separate portcullis rebates through a pierced ceiling.
const G=[43,-60],ga=11,g=(x,y)=>off(G,ga,x,y)
function road(p,q,w,z,phase){
  const {l,a,at}=frame(p,q)
  box(at(),z-.44,l+.8,w,.44,a,phase,'path',{colour:'#b09974'})
}
road(g(0,-1.75),g(0,15.8),3.95,-.034)
road(g(0,-1.34),off(G,301,33),3.86,-.028)
road(g(0,15.8),[26,-29],3.54,-.063,past)
road([26,-29],[2,-20],3.21,-.079,past)
road([2,-20],[-33,-17],3.12,-.054,past)
for(const s of [-1,1]){
  box(g(s*5.05,4.7),-2,6.2,12,15.3,ga)
  tower(g(s*3.65,10.6),2.25,14.2)
  for(const y of [2.4,6.6])box(g(s*1.93,y),.13,.14,.66,2.8,ga,undefined,wood,{colour:'#251d19'})
}
tower(g(-5.54,-1.55),3.67,13.5)
tower(g(10.6,.7),4,13.5)
for(const y of [-.92,4.5,10.1])add('arch',g(0,y),2.88,3.94,1.04,1.96,ga)
for(const [y,l] of [[-.57,1.55],[2.2,2.43],[6.11,4.33],[9.8,1.92]])box(g(0,y),4.81,4,l,.68,ga)
for(const s of [-1,1])box(g(s*1.38,4.7),4.83,1.17,12.05,.66,ga)
for(const y of [.6,8.55]){
  for(let i=-5;i<=5;i++)box(g(i*.305,y),2.86,.125,.135,2.7,ga,past,wood)
  for(const z of [3.28,4.13])box(g(0,y),z,3.42,.19,.105,ga,past,'metal')
}
for(const s of [-1,1])add('door',g(s*1.8,2.24),0,1.83,.18,2.8,ga+90,past,wood)
for(const y of [-.8,10.2]){
  box(g(0,y),5.48,4.07,1,7.91,ga)
  cren(g(0,y),ga,14,13.3)
  for(const x of [-4.1,0,4.1]) {
    const p=g(x,y+(y>0?.57:-.57))
    add('window',p,8.46,1.24,.18,2.27,ga,undefined,'glass',{colour:'#495555'})
    box(p,8.33,1.55,.51,.22,ga)
  }
}
add('roof',g(0,4.68),13.27,15.9,10.9,2.7,ga,past,'slate')
for(let i=0;i<9;i++){
  const a=180+i*20
  const p=off(G,a+ga,10),q=off(G,a+ga+20,10)
  if(i===5){passage(frame(p,q).at(),a+ga+100,3.68,1.1,-.5,3.3,3.08,6.3);continue}
  curtain(p,q,5.8,-1.7,1.24)
}
for(let j=0;j<3;j++){
  const p=[82+23*j,-40+j*7]
  for(const s of [-1,1]){
    const q=off(p,19,0,s*12)
    box(q,-1.25,14,7,5.2,19,past,'plaster',{colour:'#cbbb9f'})
    add('roof',q,3.92,14.4,7.5,3.52,19,past,'slate')
    for(const x of [-4.5,4.5])add('window',off(q,19,x,-s*3.55),1.65,1.16,.15,1.25,19,past)
  }
}
// Inner circuit and its turning horseshoe passage. The altered surface of
// the ditch is suggested with a sloping change of grade below the bridge.
for(const [p,q] of [[A,[-66,18]],[[-66,18],[-63,38]],[[-63,38],[-51,53]],[[-51,53],N],[N,[-34,56]],[[-34,56],c(-13)]])curtain(q,p,5.3,-4,1.85)
curtain(A,[-43,3.6],7.23,-3)
curtain([-39.4,3.6],[-28,5.65],7.23,-3)
curtain([-28,5.65],D,7.23,-3)
curtain(D,[7,27],8.46,-2,2.84)
tower(D,4.57,10.8)
box([-6.2,20],-2,4.2,5.4,12.48,-29)
for(const phase of [past,now]){
  const h=phase===past?9.9:1.54
  curtain([-37.3,4],[-37.3,-4],h,-2,2,phase,phase===past)
  for(let i=0;i<6;i++)curtain(off([-41,-4],-30*i,3.67),off([-41,-4],-30*(i+1),3.67),h,-2,2,phase,phase===past)
  if(phase===past){
    passage([-44.63,-.09],90,8,2,0,3.48,2.35,h,phase)
    passage([-41.25,3.87],0,6.57,2,0,3.34,2.32,h,phase)
    box([-41,-.8],4.22,6,8,.28,0,phase,wood)
    add('roof',[-41,-.85],9.88,10,7.7,2.32,90,phase,'slate')
  } else for(const y of [-2.97,2.8])box([-44.63,y],-1,2,2.15,h+1)
}
box([-48.23,-.17],-.32,6.72,3.34,.41,0,past,wood)
for(const s of [-1,1]){
  for(let i=0;i<5;i++)box([-51.41+i*1.55,1.53*s-.17],-2.55,.2,.18,3.68,0,past,wood)
  box([-48.28,1.53*s-.17],1.04,6.55,.21,.17,0,past,wood)
}

// The drum is open from foot to vault. Build arc segments either side of
// each real embrasure. The stepped shell closes separately inside and out.
ring(K,-.6,9.38,1.68,6)
ring(K,1,8.96,1.81,5.57)
ring(K,2.79,8.54,1.41,5.16)
function tier(z,h,t,holes){
  for(let i=0;i<32;i++){
    if(holes.includes(i))continue
    const a=90+i*11.25
    // Splay the walls in plan without closing the inner throat of a light.
    const hole=holes.find(k=>[1,31].includes((i-k+32)%32))
    if(hole===undefined)box(off(K,a,8-t/2),z,t,1.582,h,a)
    else {
      const axis=90+hole*11.25, s=(i-hole+32)%32===1?1:-1
      for(let j=0;j<3;j++){
        const radius=7.98-(j+.5)*t/3, width=radius*.32-.77
        box(off(K,axis,radius,s*(.79+width/2)),z,t/3+.02,width,h,axis)
      }
    }
  }
  for(const i of holes){
    const a=90+i*11.25
    add('arch',off(K,a,8-t/2),z+h-.69,1.62,t+.03,.69,a+90)
    box(off(K,a,7.99),z-.14,1.87,.55,.18,a+90)
    if(z>6){
      box(off(K,a,7.95),z,.15,.38,h-.38,a)
      box(off(K,a,6.2),z,1.44,.07,h-.39,a+90,past,'glass',{colour:'#819099'})
      glazing.push(pane([...off(K,a,6.2),z+h-.75],a-90,1.62,.06,.69))
    }
  }
}
tier(4.18,3,4.46,[0])
ring(K,7.15,8,3.07,4.46)
tier(10.18,2.82,4,[0,8])
ring(K,12.97,8,2.44,4)
tier(15.38,2.84,3.62,[0,8])
ring(K,18.2,8,2.73,3.62)
for(const z of [4.03,9.29,14.67]){
  add('column',K,z,9,9,.17,0,past,wood,{sides:32})
  for(let i=-5;i<=5;i++)box(off(K,90,i*.71),z-.35,8.85,.29,.39,0,past,wood)
}
for(let i=0;i<24;i++){
  const a=i*15
  box(off(K,a,8),18.77,.15,.38,.51,a,undefined,wood,{colour:'#28201b'})
}
for(let i=0;i<20;i++){
  const r=4.42*Math.sqrt(1-((i+1)/20)**2)
  ring(K,19.52+i*.21,6.08,.216,6.08-Math.max(.15,r))
}
add('column',K,23.69,11.65,11.65,.25,0,undefined,'stone',{sides:32})
crown(K,8,20.91)
crown(K,6.09,22.8)
stair([-33.8,28.3],0,19,4.2,8.9,2.45,now)
box([-24,28.32],-.22,2.43,2.53,4.43,0,now)
box([-24,28.5],3.89,2.8,3.17,.31,0,past,wood)
for(const s of [-1,1]){
  box([-24+s*.99,29.56],-.2,.26,.28,5.37,0,past,wood)
  for(const i of [0,10])box([-24+s*.99,36.49-.35*i],-.2,.16,.19,1.48+.21*i,0,past,wood)
  box([-24+s*.99,33.17],2.02,8.02,.21,.24,90,past,wood,{pitch:-31})
  box([-24+s*.99,33.17],3.04,8.02,.15,.15,90,past,wood,{pitch:-31})
}
for(let i=0;i<20;i++)box([-24,36.49-.35*i],.08+.21*i,2,.36,.15,0,past,wood)
// Wogan. Retain the solid roof, floor, back and stepped sides supporting
// the hall. The wall across the opening is the same in both periods.
const wet='#525e68', shade='#707b88', grey='#7d8894', pale='#8a96a6', seam='#66727e'
const bed=(x,y,z,w,d,h,a=0)=>box(c(x,y),z,w,d,h,ca+a,undefined,rock,{colour:shade})
bed(0,.7,-6.5,21.66,22.6,6.39)
bed(0,.62,-16.4,21.1,20.12,3.87)
bed(0,-8.83,-13,19.51,1.65,7.1)
for(const s of [-1,1]){
  for(let j=0;j<5;j++){
    const x=s*(9.44-j*.54)
    // The upper shoulders meet the back of the screen. End their
    // returns short of its front so both outer loops remain visible.
    const cut=j>=3 ? 1.62 : 0
    bed(x,1.45-cut/2,-13+j*1.32,4.32,20.1-j*.71-cut,7-j*1.26,s*(j-2)*2)
    bed(s*(10.8+j*1.48),4.65-j*.79,-16.33,4,12,15.9-j*.87,s*(j-2)*4)
  }
}
passage(c(0,8),ca,15,2.55,-12.59,3.34,2.76,6.31)
for(const s of [-1,1])for(const x of [3.55,5.4])for(const z of [-11.46,-8.51])box(c(s*x,9.3),z,.21,.09,1.12,ca,undefined,wood,{colour:'#25231f'})
for(const x of [-.49,.49])add('window',c(x,9.32),-8.14,.78,.14,1.06,ca)
// Broken beds in front of the solid section. Their dips and jointing
// are illustrative, as are the higher ledges and the dark wet margin.
// A slab pivots about its lower face. Keep its centre fixed as it tips.
function slab(x,y,z,w,d,h,yaw,dip,colour){
  const p=off(c(x,y),ca+yaw,h*.5*Math.sin(dip*rad))
  box(p,z-h*.5*Math.cos(dip*rad),w,d,h,ca+yaw,undefined,rock,{pitch:dip,colour})
}
function ledge(x,y,z,w,d,h,yaw,sides,colour){
  add('column',c(x,y),z,w,d,h,ca+yaw,undefined,rock,{sides,colour})
}
// Low talus at the waterline, interlocking with the ledges.
function face(x,y,z,w,d,h,yaw,sides,colour){
  add('cone',c(x,y),z,w,d,h,ca+yaw,undefined,rock,{sides,colour})
}
// Cover the wedge of grassy terrain where the grid crosses the rear
// wall of the recess. Leave the threshold and cave floor at their levels.
ledge(-1.79,-8.12,-13.16,3.02,1.82,5.51,-5,7,seam)
// Vary the lip of the overhang without obscuring the openings below it.
ledge(-8.7,11.6,-6.94,8.3,5.1,3.87,12,6,grey)
ledge(-4.9,11.55,-6.27,11.4,5.1,3.42,-9,6,grey)
slab(-3.7,11.52,-6.02,6.4,3.84,.66,4,9,shade)
ledge(1.3,11.76,-6.44,7.6,4.8,1.01,-6,7,seam)
ledge(4.4,11.5,-6.85,5.8,4.3,2.56,-7,5,grey)
ledge(8.4,11.56,-6.6,8.4,4.86,2.73,6,6,shade)
slab(8.2,11.76,-6.07,5.5,3.2,.48,9,-2,pale)
slab(-9.65,11.79,-4.71,3.65,5.92,1.62,107,31,shade)
ledge(-5.1,11.41,-4.94,6.1,5.4,2.4,-4,7,pale)
slab(-2.61,11.55,-3.65,8.47,4.61,.39,6,11,shade)
slab(.6,11.63,-4.37,4.02,7.28,1.69,78,21,grey)
ledge(4.6,11.39,-5.21,8.96,5.43,1.53,-8,6,grey)
ledge(9.76,11.1,-4.95,8.3,5.28,3.3,-16,6,grey)
ledge(-9.46,11.06,-3.62,10.67,5.95,2.54,5,7,grey)
ledge(-5.62,11.37,-2.86,8.8,5.28,2.01,10,5,pale)
slab(-2.28,11.07,-1.46,8.61,3.43,1.03,-7,7,grey)
ledge(1.63,11.62,-2.63,5.5,4.61,2.12,9,5,grey)
ledge(7.93,11.46,-2.62,9.45,5.63,2.31,2,7,pale)
slab(6.77,11.97,-2.18,7.66,4.03,.49,3,-11,shade)
ledge(-7.41,11.18,-1.18,8.31,4.42,.86,7,6,seam)
slab(-2.85,11.6,-.76,6.28,3.46,.82,5,4,seam)
ledge(4.27,11.39,-.89,9.5,3.92,.74,-4,7,grey)

// The ends turn back into the headland. Offset the joints on opposing
// sides and tuck the inner edges behind the jambs and the narrow loops.
for(const s of [-1,1]){
  const y=10.43+s*.42
  ledge(s*12.3,y,-16.5,8.17,7.51,5.21,-s*22,6,wet)
  ledge(s*9.91,y,-13.52,6.1,5.68,5.48,-s*19,7,grey)
  slab(s*10.86,y+.49,-12.32+s*.21,4.76,6.82,2.34,90-s*16,-18,shade)
  ledge(s*10.63,y+.29,-10.26,7.01,6.29,2.43,-s*9,6,grey)
  ledge(s*13.38,y-1.39,-10.66,8.01,6.99,6.28,-s*28,5,shade)
  ledge(s*12.36,y-.43,-8.23,9.7,6.88,2.11,-s*21,5,grey)
  slab(s*13.32,y-1.74,-4.74+s*.55,6.84,6.02,2.37,90-s*32,-29,pale)
  ledge(s*16.26,6.34,-16.74,8.74,10.48,5.64,-s*19,7,shade)
  ledge(s*15.04,8.24,-14.96,9.41,8.32,2.59,-s*39,6,grey)
  ledge(s*17.03,5.39,-11.72,7.35,7.9,5.75,-s*17,6,grey)
  slab(s*15.74,6.89,-10.81,5.7,5.01,.61,-s*21,-9,pale)
  slab(s*16.01,6.44,-7.17,7.42,4.42,3.66,90-s*31,-19,grey)
  face(s*12.94,y-.23,-16.65,9.96,9.58,4.89,-s*26,6,wet)
  slab(s*11.41,y+.18,-8.07+s*.47,6.81,5.98,.44,-s*16,-9,shade)
  slab(s*13.81,y-1.32,-11.67+s*.62,7.62,5.22,.61,-s*22,-9,grey)
}
// Low shelves and separate spalls run into the water below the threshold.
ledge(-7.83,11.42,-16.61,7.06,6.49,3.14,-17,6,wet)
ledge(-6.28,10.01,-14.84,8.54,6.26,2.36,17,5,grey)
slab(-3.13,10.55,-15.37,5.66,7.4,3.12,86,-21,wet)
slab(-1.24,10.91,-13.34,7.59,3.32,1.41,-8,-3,shade)
slab(3.16,10.03,-15.36,5.97,7.25,3.11,99,-18,wet)
ledge(5.26,10.39,-14.28,7.31,5.91,1.82,8,7,grey)
ledge(8.54,10.88,-16.62,6.67,5.91,4.25,12,5,shade)
face(-8.22,12.79,-16.35,10.51,7.96,3.35,12,6,wet)
face(-3.81,11.45,-16.25,6.05,7.54,2.42,18,7,wet)
face(2.9,11.86,-16.46,7.4,8.8,3.12,-21,5,wet)
face(11.05,12.16,-16.44,7.17,9.7,4.23,-7,6,wet)

// The two halls share a long wall. A pitched pair of shallow roof planes
// sits behind a parapet. The window recesses remain open in the modern form.
function hall(x,y,w,d,h,n,old=false){
  const p=c(x,y), loc=(u,v)=>off(p,ca,u,v), step=w/n
  const face=old?-1:1
  for(const s of [-1,1]){
    const z=s===1?h:h*.38
    box(loc(s*w/2,0),-.46,1.32,d+.8,z+.46,ca)
    if(s===-1){
      passage(loc(-w/2,0),ca+90,d,1.3,z,2.3,1.93,h-z,past)
      add('door',loc(-w/2-.14,0),z,1.72,.12,2.4,ca+90,past,wood)
      stair(loc(-w/2-7,0),ca,17,z,6.45,2.32,past)
    }
  }
  if(!old)box(loc(0,-d/2),-.42,w,1.31,h+.42,ca)
  for(let i=0;i<n;i++){
    const u=step*(i+.5)-w/2, v=d*face/2, sill=h*.47
    const q=loc(u,v), wid=old?1.43:2.67
    box(q,-.63,step,1.39,sill+.63,ca)
    passage(q,ca,step,1.4,sill,wid,2.26,h-sill)
    // The horizontal timber marks the division above the shutters.
    glazing.push(pane([...q,sill+1.21],ca+(old?180:0),wid,2.26-1.21,wid*.48))
    box(loc(u,v+.7*face),sill-.2,wid+.5,.59,.21,ca)
    if(!old){
      box(q,sill,.21,.96,2.69,ca)
      for(const s of [-1,1])add('arch',loc(u+s*.6,v),sill+2.03,1.28,.92,.73,ca)
    }
    box(q,sill+1.18,wid,.08,.07,ca,past,wood)
    box(loc(u,0),h-.84,.37,d+.2,.32,ca,past,wood)
    box(loc(u,0),h-.61,.28,.26,1.14,ca,past,wood)
    for(const s of [-1,1]){
      box(loc(u,s*(d/2-1.19)),h-2.02,3.47,.27,.23,ca+90,past,wood,{pitch:-s*42})
    }
  }
  box(p,h*.38-.23,w,d,.23,ca,past,wood,{colour:'#966f53'})
  for(const s of [-1,1])add('roof',loc(s*w/2,0),h-.34,1.32,d,.99,ca,past,'stone')
  for(const s of [-1,1])box(loc(0,s*d/4),h+.14,d*.54,w+.8,.18,ca+90,past,'slate',{pitch:-s*11})
  box(loc(0,d*face/2),h-.1,w+.7,1.52,.28,ca)
  box(loc(w/2-.86,0),h-.9,1.54,2.01,2.75,ca,past)
  box(loc(w/2-.86,0),h+1.67,1.82,2.33,.28,ca,past)
}
hall(.6,-3.93,24.8,8.86,10.6,5)
hall(-1.2,-12.1,17.7,7.47,9,4,true)
box(c(-1.2,-12.1),-.58,17.69,7.46,.52,ca,now,'grass')
for(const p of [c(-12.32,.55),c(13.28,.55)])tower(p,2.11,10.4)
curtain(B,c(13.28,.55),7.72,-3,2.27)
curtain(c(-13),c(-12.32,.55),7.94,-2)
for(const [p,q] of [[c(7.62,-8.26),c(7.62,-16.42)],[c(13,-8.26),c(13,-13.7)],[c(13,-13.7),D]]){
  curtain(p,q,6.2,-1,1.25,undefined,false)
  curtain(p,q,10,6.18,1.25,past,false)
}
add('roof',c(10.21,-11.56),9.9,6.6,6.82,2,ca,past,'slate')
// A dais, board on trestles, paired benches and shutter backs.
box(c(9.8,-4),4,4.8,7.96,.28,ca,past,wood)
for(const x of [-2,3]){
  box(c(x,-4),4.79,4.56,1.12,.1,ca,past,wood,{colour:'#d1a16a'})
  box(c(x,-4),4.88,4.51,.59,.032,ca,past,'plaster',{colour:'#dfcfae'})
  for(const s of [-1,1])add('column',c(x+s*1.12,-4),4.91,.36,.36,.048,0,past,wood,{colour:'#b8845f'})
  for(const s of [-1,1]){
    box(c(x+s*1.62,-4),4.02,.17,1.08,.79,ca,past,wood)
    box(c(x,-4+s*1.23),4.45,4.52,.38,.12,ca,past,wood,{colour:'#bb885e'})
    for(const t of [-1,1])box(c(x+t*1.57,-4+s*1.23),3.99,.18,.32,.49,ca,past,wood)
  }
}
// Western Hall and adjacent lower foundations. Identification of the second
// room as the castle chapel is tentative.
for(const y of [4.2,10.4,16.7]){
  curtain([-58,y],[-44,y],y>11?1.3:6,-1.6,1.3,undefined,false)
}
for(const x of [-57.5,-44.4])passage([x,7.37],90,6.52,1.12,-.42,2.38,2.41,6.42)
add('roof',[-51,7.3],5.99,14.75,7.47,2.63,0,past,'slate')
for(let i=0;i<5;i++)add('arch',[-56+2.5*i,7.32],2.1,5.1,2.53,2.61,90)
// Corbels under the outer lip, sockets and the lintel band of the tower.
for(let i=0;i<24;i++){
  const a=i*15
  box(off(K,a,8.04),20.35,.33,.38,.52,a)
  box(off(K,a,8.09),20.66,.45,.54,.22,a)
}
for(const z of [4.05,9.93,15.1])ring(K,z,8.12,.17,1.03)
// Braced square shutters and dressed jambs on the inner returns of the hall.
for(let i=0;i<5;i++){
  const x=.6+4.96*(i-2)
  for(const s of [-1,1]){
    box(c(x+s*1.43,-.32),4.94,.26,.29,2.46,ca)
    box(c(x+s*1.95,-.41),4.97,.96,.11,2.25,ca+s*5,past,wood,{colour:'#956746'})
  }
}
// Drum of the winding mechanism above the entrance.
for(const y of [.6,8.55]){
  for(const s of [-1,1])box(g(s*1.58,y),5.44,.22,.44,1.66,ga,past,wood)
  box(g(0,y),6.56,3.92,.36,.36,ga,past,wood)
  for(const x of [-1,1])box(g(x,y),5.03,.08,.09,1.68,ga,past,'metal')
}
const views=[
  ['tidal-spur',[-138,121,71],[-6,-3,1]],
  ['oblique-gate',[59.5,-87.2,3.31],[42.94,-60,6.12]],
  ['outer-green',[-18,-9,11.3],[23,-59,4.3]],
  ['horseshoe',[-58,-29,17.3],[-40,-2,8.3]],
  ['high-door',[-37,52.8,5.8],[-35.53,49.55,6.22]],
  ['dome',[-24.33,17.92,15.93],[-24.29,18.56,17.1]],
  ['paired-halls',[-36,45,20.5],[-4,32,4.65]],
  ['high-table',[...c(-8.63,-6.52),6.17],[...c(-6.59,-5.62),6.23]],
  ['wogan',[...c(4.4,41.1),-11.55],[...c(0,7.3),-5.85]],
  ['wall-walk',[93,55,38],[32,-21,5.4]]
].map(([key,eye,look])=>({key,eye:eye.map(round),look:look.map(round)}))
const scene={finish:'castle',ground:'#7e8e57',terrain:true,groves,parts,glazing,views}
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
