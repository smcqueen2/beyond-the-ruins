import { pane } from './glazing.mjs'
import { setting } from './relief/setting.mjs'
// Oystermouth around 1350. Run with Node 24 from the project root.
// Dimensions and source conflicts are recorded in sites/oystermouth/README.md.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide } from '../community/content.mjs'

const glazing=[]
const both='both', past='past', now='present'
const sides=[-1,1], parts=[]
const grade=16, rad=Math.PI/180
const round=n=>Math.round(1000*n)/1000
const clamp=n=>Math.min(1,Math.max(0,n))
const stone=['stone','#989282','#b3ae9e']
const foot=['stone','#726f5f','#918977']
const lime=['plaster','#d8c9a6','#f6e9cf']
const chalk=['plaster','#f2e6cb']
const dressed=['stone','#b6a48a','#d9c59f']
const pennant=['stone','#898371','#988974']
const cap=['stone','#858161','#a99b7e']
const sutton=['stone','#d7c5a5','#eed8b7']
const dark=['plaster','#292720']
const soot=['stone','#645849','#4c4036']
const timber=['timber','#6d452d']
const oak=['timber','#9f734c']
const slate=['slate','#536064']
const glass=['glass','#95bfbe']
const steel=['metal','#898887']
const iron=['metal','#40372e']
const worn=['path','#a59272']
const earth=['earth','#998666']
const grass=['grass','#79814d']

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
  function rake([u,v,z],[l,q,t],d,h,m=timber,p=past) {
    const yaw=Math.atan2(q-v,l-u)/rad
    box((u+l)/2,(v+q)/2,(z+t)/2,Math.hypot(l-u,q-v,t-z),d,h,m,p,yaw)
      .pitch=round(Math.atan2(t-z,Math.hypot(l-u,q-v))/rad)
  }
  // A wall course with through-openings. Each cut gives centre, span,
  // threshold, springing and optionally the height of its head.
  function wall(lo,hi,v,d,z,top,cuts=[],mat=stone,p=both) {
    const slab=(l,r,b,h)=>{ if(r>l+.001 && h>b+.001) box((l+r)/2,v,b,r-l,d,h-b,mat,p) }
    let edge=lo
    for(const [u,w,s,t,h=0,stonework=dressed] of cuts) {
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
  function jambs(u,v,s,w,t,h,mat=dressed,p=both) {
    for (const j of sides) box(u+j*(w/2-.073),v,s,.16,.28,t-s,mat,p)
    if(h) arch(u,v,t,w+.16,.32,h+.13,mat,p)
    else box(u,v,t,w+.29,.3,.18,mat,p)
  }
  return {xy,sub,add,box,drum,ring,rake,arch,wall,jambs}
}
const world=frame(0,0)
const {box,drum,ring,rake,wall,arch,jambs}=world
function line([x,y],[u,v]) {
  return {...frame(x,y,Math.atan2(v-y,u-x)/rad),length:Math.hypot(u-x,v-y)}
}

// Irregular coping sits on truncated walls in the ruin only.
function broken(f,a,b,v,d,z,h=.68,interval=1.31) {
  const n=Math.max(2,Math.round((b-a)/interval)), w=(b-a)/n
  for(let i=0;i<n;i++) {
    const u=a+(i+.5)*w
    const r=.5+Math.sin(u*4+v*2)*.24+Math.cos(u+v*.3)*.24
    f.box(u,v,z,w,d-.04,.11+h*r,cap,now).broken=true
  }
}
function roof(x,y,w,d,z,h,turned=false) {
  const f=frame(x,y,turned?90:0)
  for(const j of sides) {
    f.rake([0,j*d/2,z],[0,0,z+h],w,.2,slate)
    f.rake([0,j*d/2,z-.16],[0,0,z+h-.16],w-.26,.17,timber)
    f.box(0,j*(d/2-.34),z-.33,w-.2,.3,.34,timber,past)
    f.add('roof',j*(w/2-.7),0,z-.24,1.13,d-.12,h+.33,stone,past)
  }
  f.box(0,0,z+h+.1,w+.08,.3,.19,slate,past)
}
function truss(f,u,d,z,h,king=true) {
  f.box(u,0,z-.63,.29,d,.36,timber,past)
  for(const j of sides) {
    f.rake([u,j*d/2,z-.29],[u,0,z+h-.39],.25,.24,oak)
    f.box(u,j*(d/2-.5),z-1,.46,.69,.37,dressed,past)
  }
  if(king) f.box(u,0,z-.28,.24,.24,h+.16,timber,past)
}

// This coarse envelope is for checking the magnitude of the enclosure and
// founding the hill. It does not supply a surveyed boundary.
const outline=[[-23.8,23.5],[-8.4,23.5],[-8.4,18.1],[8.4,18.1],[8.4,4.3],
  [21.85,4.3],[21.85,-6],[24.4,-7.3],[21.2,-25.1],[22.9,-32.4],
  [12,-37.61],[7.1,-30],[-18.8,-17.3],[-24,-7.65]]
const area=Math.abs(outline.reduce((sum,[x,y],i)=>{
  const [u,v]=outline[(i+1)%outline.length]
  return sum+x*v-y*u
},0)/2)
assert(Math.abs(area-1906)<1906*.08)
const gate=frame(14.57,-29.88,25)
const court=y=>Math.min(0,Math.max(-1.8,(y+6)*.09))
function level(x,y) {
  let inside=false, edge=1e5
  for(let i=0;i<outline.length;i++) {
    const [p,q]=outline[i], [a,b]=outline[(i+1)%outline.length]
    if((q>y)!==(b>y) && x<p+(y-q)*(a-p)/(b-q)) inside=!inside
    const k=clamp(((x-p)*(a-p)+(y-q)*(b-q))/((a-p)**2+(b-q)**2))
    edge=Math.min(edge,Math.hypot(x-p-k*(a-p),y-q-k*(b-q)))
  }
  const S=t=>clamp(t)**2*(3-2*clamp(t))
  const hill=(p,q,w,d)=>Math.exp(-(((x-p)/w)**2+((y-q)/d)**2))
  const rock=Math.cos(x*.39+y*.63)*.33+Math.cos(y*.25-x*.81)*.26+Math.sin(y*.7+x)*.17
  const folds=Math.cos(x*.16-y*.13)+Math.sin(y*.067+x*.049)+rock
  const outside=inside?0:edge
  const knoll=hill(24,-48,10,10)
  const east=S((x-7)/15)
  let z=court(y)-.04
  // Western basements and the northern undercrofts are cut into the slope.
  const west=S((-x-13)/2)*S((y+8)/2)
  const rear=S((y-10)/1.8)*S((9-x)/1.7)
  z=Math.min(z,-3.56*west,-1.36*rear,-5.34*S((-x-6)/3)*S((y-14)/2))
  z+=S((y+2)/3)*S((10-y)/2)*S((x+11)/4)*S((6-x)/3)*2.31
  const slope=S((outside-.42)/(east*8+14))
  const countryside=-11.95+folds*.58+hill(-72,65,51,53)*13+hill(15,95,53,37)*8
    +hill(-106,-56,33,55)*6+hill(-34,-109,51,26)*9
  const ramp=S((outside-.5)/30)
  z=z*(1-slope)+countryside*slope+rock*S(outside/4)*(1-ramp)
  // A broken southern saddle and a natural outcrop, not a measured ditch.
  if(outside>0 && y<-32) {
    z=Math.max(z,-12.7+knoll*8.5+hill(27,-49,14,23)*1.21+rock*.33)
    const track=S((4-Math.abs(x-14.57+(y+29.88)*.466))/2.1)
    z=Math.max(z,-1.85-Math.max(0,-y-35)*.149-Math.max(0,-y-51)*.3-(1-track)*14)
  }
  return Math.max(0,grade+z)
}
const step=1.25, size=257
const terrain={
  crs:'EPSG:27700',east:261325,north:188367,datum:0,size,step,
  source:'Illustrative knoll at Oystermouth around the Cadw reference point. Compressed distant relief.'
}
setting(terrain,'oystermouth',level,{start:72,end:236,level:2.5,scale:.49})
box(609.5,0,-grade-.19,1059,2278,.68,['water','#477a81'])
const groves=[
  [-35,22,12,9],[-44,1,13,8],[-32,-20,9,7],[-39,48,23,9],[-20,41,17,8],
  [1,33,13,7],[21,24,11,6],[40,28,18,7],[48,53,23,8],[67,70,26,6],
  [8,64,29,7],[-20,77,26,11],[-49,97,33,9],[-76,30,33,9],[-71,-19,22,7],
  [-58,-39,16,7],[-34,-51,13,7],[-22,-42,8,4],[-78,-66,22,8],
  [42,-47,14,6],[57,-29,8,4],[70,-6,21,6],[66,25,26,7],[77,-43,13,5],
  [3,-86,17,6],[-42,-105,36,8],[-71,-94,21,7],[42,-116,34,8],
  [85,107,34,8],[30,122,38,8],[-99,83,29,10],[-106,34,36,8],
  [-102,-48,42,8],[-93,-101,28,8],[-9,120,29,8],[55,-90,18,5]
]
// Illustrative woodland on the outer relief, shared by both eras.
groves.push(
  [-183,45,57,9],[-211,69,66,12],[-246,169,78,10],[-176,194,64,10],
  [-83,269,72,12],[60,201,58,9],[119,221,79,10],[149,285,68,10],
  [148,338,57,11],[-69,388,81,15],[-213,313,72,10],[-249,-114,71,11]
)
// Foot-worn line up the court and around the west side of the hall.
rake([12.76,-26,-1.808],[1.12,-6,-.008],3.68,.024,worn)
rake([1.47,-6,-.01],[-12.31,-5.33,-.01],2.63,.022,worn)
rake([12.76,-26,-1.81],[8.03,-6,-.01],2.85,.05,worn,now)
rake([8.03,-6,-.01],[-5.21,-5.3,-.01],2.5,.04,worn,now)
box(-12.82,4.8,-.47,3.93,21.9,.49,earth)

// Fire surrounds have real projecting cheeks. Place the local origin
// on the face towards the room. The flue and fireback are schematic.
function fire(f,z,w=1.6,hood=true,mat=pennant) {
  const h=Math.min(w*.8,1.58)
  f.box(0,-.18,z-.15,w+.62,.98,.195,foot)
  f.box(0,-.037,z+.044,w,.11,h,soot)
  for(const j of sides) {
    f.box(j*(w+.18)/2,-.17,z+.04,.29,.5,h,mat)
    f.box(j*(w+.15)/2,-.26,z+h,.43,.7,.25,mat)
  }
  const p=hood?both:past
  f.box(0,-.31,z+h+.24,w+.79,.89,.34,mat,p)
  f.box(0,-.32,z+h+.57,w+.91,.99,.13,dressed,p)
  f.box(0,-.12,z+h+.7,w+.52,.41,.41,stone,p)
  f.rake([0,-.7,z+h+.69],[0,-.22,z+h+1.14],w+.52,.15,mat,p)
  if(w<2.5) for(const i of sides) f.box(i*w*.112,-.35,z+.045,w*.48,.16,.16,timber,past,i*9)
}

// The arc of each cheek is concave. Leave the lost tower volumes open.
const sill=-1.8, deck=3.38
gate.box(0,0,-3.54,3.78,11.2,1.74,foot)
for(const s of sides) {
  gate.box(2.14*s,-.02,-5.6,1.21,10.34,7.78)
  gate.box(s*3.15,.98,-5.36,1.45,7.56,7.56)
  gate.box(s*6.54,.93,-5.36,2.77,7.6,7.56)
  gate.box(s*4.54,-1.75,-4.91,1.5,.86,7.11)
  gate.box(s*4.46,-1.19,-2.12,1.14,.14,2.31,foot)
  for(let i=0;i<5;i++) gate.box(s*4.47,2.21+i*.41,-2.58,1.47,.42,.23+i*.138)
  gate.box(s*4.47,.4,-3.51,1.49,3.32,1.16,foot)
  gate.arch(s*4.48,1.48,.17,1.72,6.18,1.04)
  gate.box(s*4.46,1.48,1.21,1.54,6.29,1.21)
  gate.jambs(4.47*s,4.78,-1.8,1.73,.16,.96)
  for(let i=0;i<9;i++) {
    const a=(i-4)*19*rad
    const t=gate.sub(s*(5+2.9*Math.sin(a)),-5.23+2.9*Math.cos(a),-s*a/rad)
    t.box(0,.24,-5.3,1.28,.88,12.68)
    if(i%2) t.box(0,-.12,7.35,1.06,.39,.29,cap)
    if(i===4) {
      t.box(0,-.315,-2.29,1.44,.25,2.74,soot)
      t.jambs(0,-.57,-2.24,1.51,.26,.87,sutton)
      t.box(0,-.421,.42,.76,.093,.35,soot)
    }
    if(i%4===2) t.box(0,-.19,2.76,.31,.14,.3,dark)
  }
  gate.box(s*2.32,-3.33,2.16,1.84,4.08,5.63)
  gate.box(s*7.39,-3.28,-5.44,1.31,4.19,13.02)
  gate.box(s*1.53,-3.69,-1.71,.166,.23,3.91,foot)
  gate.box(s*1.47,-2.21,-1.76,.135,2.22,2.85,timber,past)
  for(const z of [-1.31,.45]) {
    gate.box(s*1.39,-2.18,z,.092,2.07,.13,iron,past)
    gate.box(s*1.55,-3.33,z,.13,.27,.23,dark)
  }
}
// A continuous vault with slots and three concentric orders at its inner end.
for(const [a,b] of [[-5.26,-3.86],[-3.51,-.64],[.11,5.26]]) {
  gate.arch(0,(a+b)/2,.68,3.85,b-a,1.39)
  gate.box(0,(a+b)/2,2.07,4.02,b-a,1.31)
}
for(const s of sides) {
  gate.box(s*1.24,-.265,1.94,1.67,.75,1.44)
  gate.box(s*5.08,1.41,2.18,5.84,7.61,1.2)
  gate.box(s*4.82,-1.34,2.22,4.87,2.31,1.16)
}
gate.jambs(0,-5.29,sill,3.57,.66,1.45)
for(let i=0;i<3;i++) gate.jambs(0,5.27+.13*i,sill,3.59+i*.33,.67,1.27+.14*i)
gate.box(0,-4.61,3.38,4.53,1.43,4.62)
gate.box(0,-3.79,4.63,.21,.13,1.31,dark)
gate.box(0,-5.27,4.37,.16,.19,1.36,dark)
// Upper room, north window seat and the stone fireplace at the west end.
gate.wall(-7.84,7.84,4.73,1.09,3.38,7.82,[
  [-5.52,1.46,deck,5.21,.74],[0,1.7,3.97,5.91,.79]
])
glazing.push(pane([...gate.xy(0,4.92),grade+3.97],25,1.7,5.91-3.97,.79))
gate.box(0,4.09,3.38,1.97,.57,.59,foot)
gate.jambs(0,4.18,3.97,1.58,5.91,.83)
for(const j of sides) {
  gate.box(j*.73,4.77,3.98,.12,.84,1.89,timber,past)
  gate.box(j*6.98,1.32,3.37,1.72,6.24,4.46)
  gate.box(j*4.64,-1.97,3.36,3.58,1.51,4.46)
  gate.box(j*4.39,-1.25,5.68,.17,.14,1.07,dark)
  gate.box(j*3.67,4.74,7.82,8.4,1.16,.56,cap)
}
fire(gate.sub(-6.12,1.27,90),deck,1.82)
for(const u of [-5.41,-1.79,1.79,5.52]) {
  gate.box(u,1.42,7.49,.23,6.76,.3,timber,past)
  for(const j of sides) gate.box(u,j>0?4.08:-1.16,7.15,.36,.36,.34,dressed)
}
gate.box(0,1.3,7.78,14.15,6.72,.19,timber,past)
gate.box(0,1.3,7.97,14.12,6.74,.16,slate,past)
gate.box(0,-2.24,7.56,8.01,1.34,.79,cap)
for(const s of sides) gate.box(s*2.76,-2.59,7.74,.98,2.59,.29,cap)
for(let i=-3;i<=3;i++) gate.box(i*2.11,4.78,8.36,1.14,1.08,.88,stone,past)
broken(gate,-6.48,7.23,4.71,1.03,8.38,.7,2.12)
// Hardware is explanatory. Seat the lifted portcullis into both cheeks.
for(let i=-4;i<=4;i++) gate.box(i*.33,-3.69,.55,.122,.14,4.01,timber,past)
for(const z of [.92,1.89,3.89,4.41]) gate.box(0,-3.68,z,z>3?3.51:3.14,.16,.128,oak,past)
for(const s of sides) {
  gate.box(s*1.14,-3.17,3.33,.26,.32,2.63,timber,past)
  gate.rake([s*.94,-3.66,4.51],[s*.94,-3.34,5.71],.069,.082,oak)
  gate.box(s*1.14,-3.15,5.37,.38,.41,.41,iron,past)
}
gate.box(0,-3.17,5.41,2.76,.34,.35,oak,past)
gate.rake([0,-3.64,5.23],[0,-2.58,6.03],.094,.111,oak)
gate.rake([0,-3.48,6.01],[0,-2.83,5.15],.094,.111,oak)
// The outside flight rises against the western flank. Its upper door is real.
for(let i=0;i<23;i++) gate.box(-5.5,11.91-i*.29,-2.28,1.74,.3,1.04+(i+1)*4.62/23,stone)
gate.box(-5.5,5.35,-2.31,1.76,.74,5.69,stone)
gate.rake([-4.68,12.01,-.22],[-4.68,5.33,4.31],.075,.084,steel,now)
for(let j=0;j<=5;j++) gate.box(-4.68,12.01-j*1.336,-1.3+j*.907,.063,.075,1.18,steel,now)
gate.drum(6.38,4.1,-2.68,1.84,11.26)
gate.drum(6.38,4.1,8.58,.54,.62,['stone','#aaa9a4'],now)
gate.ring(6.38,4.1,8.58,1.82,.46,.74,cap)

// Facets lead towards the gate at different angles. Keep the south yard
// clear of the latest service buildings in the fourteenth-century view.
function curtain(a,b,z,teeth) {
  const f=line(a,b), w=f.length
  f.box(w/2,0,-9.2,w+1.12,1.98,z+9.2)
  f.box(w/2,-.09,-9.3,w+1.17,2.23,8.05,foot)
  f.box(w/2,-.68,z-.29,w+.62,.82,.33,pennant)
  f.box(w/2,-.66,z,w+.62,.69,1.26)
  f.box(w/2,-.67,z+1.26,w+.45,.72,.2,cap)
  for(let j=0;j<teeth;j++) {
    const u=(j+.5)*w/teeth
    f.box(u,-.64,z+1.46,1.29,.69,.83,stone,past)
    if(j%3===1) f.box(u,-1.01,z+.54,.14,.14,.68,dark)
    if(j%4===1) f.box(u,-.71,z+1.46,1.21,.61,.19,grass,now)
  }
  f.box(w/2,.77,z+.99,w,.086,.079,steel,now)
  const n=Math.ceil(w/3.12)
  for(let j=0;j<=n;j++) f.box(w*j/n,.77,z,.061,.063,1.01,steel,now)
  return f
}
const east=curtain(gate.xy(6.82,2.88),[22.51,-7.21],5.87,6)
curtain([22.51,-7.21],[20.3,-6.43],5.87,1)
const west=curtain([-18.51,-16.64],gate.xy(-7.18,2.51),5.81,10)
curtain([-23.21,-7],[-18.51,-16.64],5.81,4)
box(23.58,-8.66,-6.85,3.77,3.89,14.31,stone,now,-12)
box(25.41,-9.08,3.02,.22,.19,1.05,dark,now)
box(-18.79,-18.16,-6.89,3.45,3.73,13.94,stone,now,-26)
for(const [f,len,span] of [[east,13.24,5.71],[west,18.51,5.39]]) {
  // Exposed returns, pads and rear of the hearths in the later ranges.
  const v=span+1.03
  f.box(len/2,v,-2.66,len,.64,2.24,foot,now)
  f.box(len*.77,v,-.42,len*.45,.6,.63,stone,now)
  for(const u of [.42,len/2,len-.28]) f.box(u,span/2+1,-2.35,.59,span,1.99,foot,now)
  for(const k of [.28,.8]) {
    const u=k*len
    f.box(u,1,-1.38,1.75,.22,1.71,soot,now)
    f.arch(u,1.16,.31,2.17,.4,.71,dressed,now)
    f.box(u,1.02,-1.46,2.16,.16,1.82,foot,now)
  }
}
west.box(2.27,2.46,-1.49,1.18,3.04,2.06,stone,now)
east.box(5.87,1.59,-1.69,1.41,1.25,4.64,stone,now)
east.box(5.83,2.24,1.84,.89,.12,.93,soot,now)

// Hall-keep and later north range. The court rises to a stone porch.
// Use the upper hall as the common level for the adjacent chapel.
const lower=2.76, upper=6.19
const keepWidth=16.8, keepDepth=10, thick=1.7
assert(keepWidth-2*thick===13.4)
const flank=frame(0,0,90)
box(0,4.88,-1.52,16.88,10.24,4.28,foot)
box(0,5.03,2.62,13.64,7.23,.154,earth)
wall(-8.4,8.4,.85,thick,2.76,6.19,[[-5.39,1.9,lower,4.74,.98],[2.32,1.23,3.38,4.92,1.06]])
jambs(-5.39,1.68,lower,1.92,4.74,.98)
box(2.3,1.65,3.12,1.45,.74,.27,dressed)
// Blocked south doorway with a loop, lower than the later entrance.
arch(-1.93,-.29,2.78,2.09,.29,.92,dressed)
for(const s of sides) box(-1.93+s*.91,-.29,.94,.28,.24,1.86,dressed)
box(-1.93,-.18,1.17,1.57,.17,1.86,foot)
box(-1.93,-.29,1.92,.13,.1,1.06,dark)
box(-1.93,-.3,2.97,.41,.22,.14,dressed)
jambs(2.32,-.03,3.38,1.14,4.92,1.01)
wall(-8.4,8.4,.85,thick,upper,10.77,[[2.28,2.05,6.96,9,1.41]],stone,past)
box(-6.55,.85,upper,3.7,thick,4.57,stone,now)
box(7.56,.85,7.64,1.76,thick,3.1,stone,now)
for(const x of [-7.57,7.57]) box(x,9.15,10.36,1.74,1.71,.38,stone,now)
box(6.17,.85,upper,4.46,thick,1.45,stone,now)
broken(world,-4.69,3.92,.85,thick,upper,1.08,1.48)
jambs(2.28,-.04,6.96,1.99,9,1.29,dressed,past)
box(2.28,.29,6.96,.13,.28,3.19,dressed,past)
glazing.push(pane([2.28,.29,grade+6.96],180,2.05,9-6.96,1.41),
  pane([-7.95,5.08,grade+6.91],90,1.81,9.15-6.91,1.03))
wall(-8.4,8.4,9.15,1.7,-2.24,upper,[[-4.32,1.55,lower,4.62,.91]])
wall(-8.4,8.4,9.15,1.7,upper,10.72,[[-4.32,1.54,upper,8.23,.92]],stone,past)
for(const x of [-7.02,7.02]) box(x,9.15,upper,2.76,1.7,4.18,stone,now)
broken(world,-5.63,5.63,9.15,1.71,upper,1.89,1.71)
box(.72,9.14,upper,2.57,1.74,3.18,stone,now)
jambs(-4.32,8.24,lower,1.46,4.62,.91)
fire(frame(.72,8.3),lower,1.92,false)
fire(frame(.72,10,180),lower,1.87)
fire(frame(.72,8.3),upper,2.26,false)
box(.72,9.14,10.71,2.37,1.71,3.55,stone,past)
box(.72,9.14,14.21,2.63,1.93,.29,dressed,past)
for(const x of [-.03,.72,1.47]) box(x,9.15,14.48,.49,.51,.77,foot,past)
// Side walls, south room and the broad aperture into the chapel to the east.
flank.wall(1.7,8.3,-7.55,thick,lower,upper,[[5.43,1.61,3.36,4.74,1.04]])
flank.wall(1.7,8.3,-7.55,thick,upper,10.77,[[2.61,1.8,upper,8.3,1],[5.93,1.76,6.95,9.02,1.22]])
flank.wall(1.7,8.3,7.55,thick,lower,upper,[[7.24,1.45,lower,4.76,.71]])
flank.wall(1.7,8.3,7.55,thick,upper,10.77,[[2.38,1.27,upper,8.22,.76],[5.08,1.81,6.91,9.15,1.03],[7.33,1.23,upper,8.12,.79]])
flank.jambs(2.61,-6.69,upper,1.79,8.3,1)
box(6.53,5.42,3.14,.78,1.95,.22,dressed)
for(const x of [6.36,6.58]) for(const y of [4.71,6.16]) box(x,y,lower,.31,.4,.39,stone)
for(const x of [-7.53,7.53]) {
  world.add('roof',x,5,10.72,1.71,9.33,5.02,stone)
  flank.box(5,-x,11.02,1.13,1.74,1.42,foot)
  flank.arch(5,-x,12.44,1.21,1.83,.76,dressed)
}
roof(0,5.03,17.54,10.53,10.86,5.57)
for(const u of [-5.51,-1.85,1.85,5.51]) truss(frame(0,5),u,7.51,10.54,5.7)
// Floor and the visible sockets left when the beams have gone.
box(0,5.02,5.93,13.69,6.94,.26,timber,past)
for(let i=0;i<15;i++) {
  const x=-6.26+i*.893
  box(x,5,5.7,.29,7.21,.24,oak,past)
  box(x,8.3,5.66,.31,.125,.31,dark,now)
}
// North cellar, projecting northern face and solar. Three slit heads,
// then three broader lights and finally the two upper windows.
box(0,13.51,-2.38,13.67,7.53,1.37,foot)
wall(-8.38,8.38,17.31,1.72,-4.85,2.75,[-4.3,0,4.3].map(x=>[x,.61,.05,1.63,.43]))
wall(-8.38,8.38,17.31,1.72,lower-.01,upper,[-4.3,0,4.3].map(x=>[x,1.17,3.45,4.98,.89]))
wall(-8.22,8.22,17.23,1.54,upper,10.72,[[-3.54,1.35,6.96,8.99,1],[3.54,1.35,6.96,8.99,1]])
// The broader lights in the north range. Keep the low slits and the
// chapel's five separately fitted, coloured windows out of this group.
for(const x of [-4.3,0,4.3])glazing.push(pane([x,17.7,grade+3.45],0,1.17,4.98-3.45,.89))
for(const x of [-3.54,3.54])glazing.push(pane([x,17.59,grade+6.96],0,1.35,8.99-6.96,1))
for(const x of [-7.54,7.54]) {
  glazing.push(pane([x,13.63,grade+3.47],x>0?-90:90,1.61,5.1-3.47,.92))
  flank.wall(10,16.57,-x,1.69,-4.88,10.73,[[13.63,1.61,3.47,5.1,.92]])
  box(x,13.34,7.11,1.89,1.48,1.71,foot)
}
box(.02,13.31,2.54,13.71,6.89,.22,foot)
world.add('arch',0,13.14,.32,7.39,13.63,2.25,stone,both,90)
box(0,13.42,5.96,13.59,7.19,.23,timber,past)
for(const x of [-4.3,0,4.3]) box(x,16.43,lower,1.53,.64,.71,dressed)
for(const x of [-7.52,7.52]) world.add('roof',x,13.61,10.71,1.66,8.77,4.18,stone)
roof(0,13.72,17.51,9.49,10.82,4.97)
for(const x of [-3.66,0,3.66]) box(x,13.37,10.19,.29,7.24,.38,timber,past)
for(let j=0;j<8;j++) box(-5.94,10.39+j*.48,lower-(j+1)*.47,1.08,.49,(j+1)*.47,stone,now)

// Porch on the west side of the old facade. A second slot crosses its vault.
const porch=frame(-5.39,-2.29)
for(const s of sides) porch.box(s*1.48,0,-2.21,1.23,4.63,9.03)
porch.box(0,0,-1.87,1.86,4.59,4.63,foot)
for(const v of [-1.87,.57]) porch.arch(0,v,4.65,2.19,v<0?.86:3.42,1.04,dressed)
porch.jambs(0,-2.29,lower,2.1,4.65,1.04)
porch.box(0,-1.87,5.69,2.41,.86,.58,stone)
porch.box(0,.57,5.69,2.41,3.42,.58,stone)
porch.box(0,-1.96,upper,3.04,.72,.8,stone)
porch.wall(-2.06,2.06,-1.85,.93,6.99,9.91,[[0,.78,7.24,8.53,.57]],stone,past)
for(const s of sides) porch.box(s*1.48,.02,6.82,1.23,4.61,3.1,stone,past)
porch.box(0,0,9.91,4.27,4.7,.21,slate,past)
for(let i=0;i<14;i++) porch.box(0,-2.47-i*.288,-.74,2.82,.3,3.5-i*.216,dressed)
for(const s of sides) {
  porch.rake([s*1.37,-2.46,3.71],[s*1.37,-6.24,.91],.074,.079,steel,now)
  for(let i=0;i<=3;i++) porch.box(s*1.37,-2.46-i*1.26,2.64-i*.933,.062,.063,1.11,steel,now)
}
box(-9.77,3.88,-1.75,2.41,8.29,4.5,foot)
box(-10.53,3.86,lower-.02,1.03,7.92,3.29)
box(-9.39,3.78,6.01,3.77,7.68,.18,timber,past)
flank.wall(-.12,7.62,10.53,1.03,6.03,8.13,[[2.21,.86,6.76,7.92]],stone,past)
for(const y of [-.03,7.39]) box(-9.69,y,6.19,2.44,.79,1.94,stone,past)
for(const y of [1.4,4.87]) box(-11.04,y,3.83,.14,.21,1.33,dark)
// An arch spans the lane. Its short return meets the guardroom plinth.
box(-10.37,-2.11,-.72,1.64,4.31,5.86,stone)
arch(-12.95,-3.76,3.13,3.91,1.27,1.14)
box(-12.95,-3.76,4.27,4.01,1.28,.81,stone)
box(-14.89,-3.72,2.53,.36,1.36,2.61,dressed)
rake([-10.88,3.69,7.81],[-8.12,3.69,9.54],8.34,.22,slate)
wall(-11.23,-7.41,-.02,1.04,lower-.02,6.21,[[-9.34,1.49,lower,4.74,.91]])
box(-9.84,9.09,-1.22,3.04,4.24,3.98,foot)
ring(-9.31,9.31,lower,2.19,8.22,1.03,stone)
drum(-9.31,9.31,lower,.24,8.57,dressed)
ring(-9.31,9.31,10.98,2.24,.56,1.09,cap)

// The west wing is built down the slope. Two cellars sit side by side
// under the southern range. The northern addition closes the gap.
box(-14.45,4.29,-3.69,1.19,21.43,3.69,foot)
box(-19.48,-.91,-4.84,9.29,12.77,2.59,foot)
wall(-24.08,-14.84,-6.48,1.52,-6.57,8.48,[[-19.45,2.69,3.46,6.56,1.68]])
flank.wall(-7.21,5.62,23.29,1.61,-5.52,2.57,[[-3.92,1.11,-.65,1.37,.52],[2.35,.96,-.47,.91,.46]])
flank.wall(-7.21,5.64,23.31,1.52,2.57,8.47)
flank.wall(-7.18,5.84,15.47,1.28,-4.24,2.57,[[-3.58,1.58,-.21,1.47,.83],[2.23,1.48,-.21,1.41,.84]])
flank.wall(-7.18,5.84,15.47,1.28,2.57,5.68,[[3.57,1.48,2.57,4.46,.82]])
flank.box(-.67,15.47,5.68,13.02,1.28,2.76,stone,past)
broken(flank,-7.2,5.7,15.47,1.28,5.68,.86,2.3)
box(-19.56,-.83,-2.26,6.48,.74,4.71)
for (const y of [-3.45,2.04]) {
  // Spring the vault just below the top of the earlier west opening.
  world.add('arch',-19.34,y,1.21,5.79,6.87,1.25,stone,both,90)
  for(let j=0;j<6;j++) box(-16.18-j*.36,y,-2.27,.382,1.52,2.29-j*.34,stone)
  flank.jambs(y,14.79,-.01,1.52,1.41,.81)
}
box(-19.34,-.62,2.44,6.66,11.22,.13,foot)
box(-19.48,5.18,-4.21,9.28,1.29,6.78)
wall(-24.12,-14.84,5.18,1.29,2.57,8.44,[[-19.56,2.12,2.57,5.61,1.21]])
fire(frame(-22.58,-2.75,90),2.57,1.94,false)
roof(-19.46,-.69,13.41,9.77,8.38,3.75,true)
box(-19.55,10.51,-4.08,9.17,9.56,3.73,foot)
flank.wall(5.79,15.35,23.34,1.55,-4.49,8.35,[[10.23,1.18,3.11,4.77,.63]])
flank.wall(5.79,15.34,15.57,1.55,-3.87,8.38,[
  [7.15,1.16,.01,1.92,.42],[10.05,1.57,2.57,4.61,.8],[13.3,1.35,3.14,4.67,.72]
])
for(const z of [2.35,5.15]) box(-19.46,10.49,z,6.91,9.77,.22,timber,past)
box(-14.09,12.49,-2.18,1.69,3.23,7.08)
world.add('roof',-14.07,12.49,4.89,3.38,2.02,.9,stone,both,90)
for(const y of [11.71,13.25]) box(-13.22,y,2.94,.12,.67,1.09,foot)
roof(-19.45,10.72,10.21,9.91,8.34,3.61,true)
for(let j=0;j<11;j++) box(-14.47,6.51+.269*j,-.04,1.23,.28,.26+.229*j,stone)
box(-14.45,9.97,-.02,1.22,1.6,2.59,stone)
box(-24.83,13.54,-6.7,1.56,2.43,14.5)
box(-24.73,13.55,7.8,1.79,2.57,.26,cap)
box(-24.09,4.25,6.82,.28,22.88,.21,dressed)

// At the northwest corner the two cellars are superimposed. The eastern
// stair approaches the watch chamber, leaving the lower vault lightless.
box(-15.84,19.39,-6.17,16.42,8.84,1.22,foot)
flank.box(19.23,23.32,-7.11,8.67,1.58,16.19)
flank.box(19.19,8.56,-5.42,8.68,1.51,14.52)
box(-20.95,19.51,-5.02,.85,7.32,7.79,foot)
box(-21.91,19.43,-5,.96,.51,7.78,foot)
wall(-24.12,-7.84,15.54,1.44,-5.56,2.76,[
  [-19.64,1.38,-4.95,-2.64,.71],[-12.58,1.64,-.31,1.52,.78]
])
wall(-24.12,-7.84,22.76,1.61,-7.2,2.75,[
  [-17.82,1.19,.29,1.35,.42],[-11.62,1.08,.31,1.37,.39]
])
world.add('arch',-14.74,19.04,-2.29,6.5,11.53,1.83,foot,both,90)
box(-14.84,19.21,-.55,11.68,6.23,.35,foot)
world.add('arch',-14.82,19.1,1.18,6.44,11.75,1.52,stone,both,90)
box(-14.82,19.22,2.7,11.72,6.4,.06,foot)
box(-15.18,19.15,-.28,.74,.76,2.31,dressed)
box(-15.18,19.15,2.03,.98,.94,.35,dressed)
box(-15.18,19.15,2.38,1.17,1.12,.14,stone)
box(-15.18,19.15,-.24,1.11,1.07,.31,stone)
for(const x of [-17.82,-11.62]) {
  jambs(x,21.92,.29,1.08,1.34,.46,dressed)
  box(x,21.82,.06,1.47,.59,.24,dressed)
  box(x-.43,22.58,.3,.14,.95,1.12,timber,past)
}
for(const y of [21.91,16.24]) for(let i=0;i<4;i++) if(y>20 || i!==3) box(-19.47+i*2.49,y,.67,.24,.097,.28,dark)
box(-21.34,20.43,1.67,1.76,2.31,1.12,stone)
box(-13.18,15.02,-.66,2.43,1.27,.45,foot)
wall(-24.09,-7.81,22.76,1.61,lower,9.08,[
  [-18.33,1.19,2.97,4.11],[-15.37,1.28,3.82,5.46],[-11.28,1.23,3.91,5.48]
])
wall(-24.1,-7.81,15.58,1.47,lower,9.08,[[-11.95,1.42,lower,4.86,.79]])
box(-15.68,19.12,5.93,14.19,6.33,.26,timber,past)
broken(world,-23.2,-11.83,22.75,1.54,9.08,1.26,1.45)
roof(-16.01,19.17,16.74,9.16,8.95,3.69)
box(-9.76,21.41,9.02,3.99,3.87,3.71)
box(-9.79,21.35,12.72,4.26,4.27,.37,cap)
box(-9.71,23.35,9.93,.59,.14,1.59,foot)
box(-16.39,23.91,-6.36,1.21,1.4,12.22,stone)

// Chapel tower. A three-level range fitted against the southeastern corner.
// The lower room has a 12.5 by 5.5 m clear rectangle. See the evidence note.
const cx=13.69, cy=.2, mid=3.04
const westEnd=7.44, eastEnd=19.94, near=-2.55, far=2.95
assert(eastEnd-westEnd===12.5 && far-near===5.5)
const chapelStone=['stone','#a8a08c','#cec3aa']
const eastFace=frame(eastEnd,cy,-90)
box(cx,cy,-3.44,15.71,8.87,3.44,foot)
box(cx,cy,-.16,12.54,5.57,.16,earth)
wall(7.4,20.04,-3.46,1.82,-2.41,mid,[
  [9.68,1.62,0,1.93,1],[18.79,1.07,0,1.68,.64]
],chapelStone)
wall(7.4,20.04,-3.46,1.82,mid,upper,[[10.39,.91,3.81,5.16,.74]],chapelStone)
jambs(9.68,-4.38,0,1.51,1.93,.86,dressed)
wall(8.18,20.04,3.86,1.82,-2.41,mid,[[10.25,.96,.75,2.09,.68]],chapelStone)
wall(8.18,20.04,3.86,1.82,mid,upper,[[10.31,.89,3.72,5.15,.69],[18.75,1.16,mid,4.78,.67]],chapelStone)
for(const z of [.75,3.72]) box(10.31,4.61,z,.83,.16,1.53,foot,now)
eastFace.wall(-4.57,4.57,.85,1.7,-3,mid,[[0,.88,.62,2.14,.71]],chapelStone)
eastFace.wall(-4.57,4.57,.85,1.7,mid,upper,[[0,.89,3.71,5.19,.69]],chapelStone)
for(const z of [0,mid]) {
  eastFace.box(0,-.14,z,1.29,.76,.54,dressed)
  eastFace.jambs(0,1.69,z+.67,.9,z+2.14,.64,dressed)
}
box(6.62,-1.14,-2.34,1.64,2.84,15.57,chapelStone)
box(7.96,.69,-1.27,.96,1.66,14.38,chapelStone)
box(7.51,2.24,0,1.77,1.57,lower,chapelStone)
box(7.79,2.27,10.76,1.37,1.59,2.57,chapelStone)
box(7.41,-.58,mid-.24,1.73,4.48,.24,timber,past)
box(7.41,-.58,upper-.24,1.73,4.48,.24,timber,past)
box(cx,cy,mid-.18,12.7,5.74,.18,timber,past)
box(cx,cy,upper-.21,12.7,5.74,.21,timber,past)
for(let i=0;i<5;i++) box(8.47+2.61*i,cy,2.61,.28,5.83,.25,timber,past)
for(let i=0;i<14;i++) {
  const x=7.93+i*.887
  box(x,cy,5.75,.2,5.84,.23,timber,past)
  if(i%2===0) box(x,far,5.74,.22,.12,.24,dark,now)
}
fire(frame(cx,far),0,2.81)
fire(frame(cx,near,180),mid,1.71)
// The corner containing the newel projects above the parapet.
box(6.22,-4.27,-3.53,3.48,3.49,19.96,chapelStone)
box(6.22,-4.27,16.43,3.57,3.61,.29,cap)
for(let i=0;i<4;i++) {
  box(6.05,-6.02,2.06+i*3.71,.18,.13,1.22,dark)
  box(4.48,-4.41,1.12+i*3.71,.13,.19,1.22,dark)
}
for(const s of sides) {
  const y=cy+4.92*s
  box(20.11,y,-4.71,3.27,2.13,19.29,chapelStone)
  box(20.11,y,14.58,3.48,2.32,.32,cap)
  box(20.11,y,14.9,3.11,2.06,.69,stone,past)
  for(const z of [1.12,4.29,11.39]) box(21.74,y,z,.14,.21,1.08,foot)
  box(20.11,y+s*1.04,8.39,.16,.14,1.43,dark)
  box(13.74,y,-2.55,3.24,2.14,8.74,chapelStone)
  // Hollow central buttress above the flue. Leave the deep niche open.
  box(13.74,y+s*.58,upper,3.24,1.02,6.45,chapelStone)
  for(const j of sides) box(13.74+j*1.31,y,upper,.62,2.14,6.45,chapelStone)
  box(13.74,y,10.99,2.16,2.18,1.65,chapelStone)
  box(13.74,y,12.64,3.21,2.18,1.31,stone)
  box(13.74,y,13.95,3.48,2.34,.28,dressed)
  box(13.74,y,14.23,3.15,2.19,.66,cap)
}
// The wall openings pass through the full thickness. Dress the inner reveals,
// then set narrower shafts, lights and stone tracery out near the weather face.
eastFace.wall(-4.57,4.57,.85,1.7,upper,12.87,[[0,3.87,7.62,10.41,2.05]],chapelStone)
function lights(f,n,w,z,t,h,outer) {
  const pitch=(w*.807)/n
  const y=outer-.34
  f.arch(0,-.04,t,w+.26,.32,h+.17,dressed)
  f.arch(0,outer,t,w+.17,.34,h+.17,sutton)
  f.box(0,-.11,z-.18,w+.2,.43,.19,dressed)
  f.box(0,outer,z-.17,w+.28,.37,.18,sutton)
  for(const s of sides) {
    f.drum(s*(w/2-.13),-.138,z,.093,t-z,sutton)
    f.box(s*(w/2-.12),-.12,t-.12,.32,.41,.17,dressed)
    f.box(s*(pitch*n/2+.13),y,z,.28,.36,t-z,sutton)
    if(n===3) f.box(s*(w/2-.09),outer,z,.27,.26,t-z,sutton)
  }
  for(let i=1;i<n;i++) f.box((i-n/2)*pitch,y,z,.142,.31,t-z,sutton)
  for(let i=0;i<n;i++) {
    const u=(i-(n-1)/2)*pitch
    f.arch(u,y,t-.25,pitch+.04,.27,.64,sutton)
    // The viewer fits translucent glazing to these restored edge markers.
    // Leave the centre clear for the masonry checks below.
    f.box(u+.407*pitch,y+.05,z,.13,.08,t-z+.077,['glass',i%2?'#73958a':'#658291'],past)
    if(n===3) f.box(u,y+.13,z+1.09,pitch,.04,.034,iron,past)
  }
  for(const s of sides) {
    f.rake([s*pitch*(n/2-.56),y,t+.27],[0,y,t+h-.24],.19,.135,sutton,both)
    f.rake([s*pitch*(n/2-.54),y,t+.26],[0,y,t+.63],.12,.088,sutton,both)
  }
}
lights(eastFace,3,3.87,7.62,10.41,2.05,1.7)
for (const s of sides) {
  const side=frame(cx,cy+2.75*s,s===1?0:180)
  const cuts=[[-3.46,2.37,7.57,9.76,1.47],[0,2.47,upper,9.52,1.47],[3.46,2.37,7.57,9.76,1.47]]
  side.wall(-6.25,6.25,.91,1.82,upper,12.87,cuts,chapelStone)
  for(const x of [-3.46,3.46]) lights(side.sub(x,0),2,2.37,7.57,9.76,1.47,1.82)
  side.jambs(0,-.04,upper,2.45,9.52,1.49,dressed)
  side.box(0,1.31,upper-.31,2.68,2.59,.31,foot)
  side.box(0,2.29,upper,2.21,.24,3.74,s===1?lime:stone)
  side.box(0,.92,12.87,12.92,1.84,1.12,chapelStone)
  side.box(0,1.52,13.83,13.12,1.13,.34,cap)
  for(let j=-2;j<=2;j++) side.box(j*2.66,1.52,14.17,1.63,1.03,.78,stone,j===-2?both:past)
  for(let j=-2;j<=2;j++) side.box(j*2.36,-.085,11.89,.26,.45,.44,sutton)
  side.box(0,-.07,12.29,13.02,.28,.22,dressed)
}
eastFace.box(0,.85,12.87,9.31,1.77,1.17,chapelStone)
eastFace.box(0,1.34,13.98,9.58,1.15,.28,dressed)
for(const u of [-3.1,0,3.1]) {
  eastFace.box(u,1.41,14.26,1.49,1.09,.71,stone)
  eastFace.box(u,1.97,14.27,.16,.13,.61,dark)
}
for(const s of sides) eastFace.box(s*2.38,.98,14.19,1.45,.88,.21,grass,now)
for(const s of sides) {
  rake([13.52,cy+3.46*s,12.46],[13.52,cy,13.68],13.46,.21,slate)
  rake([13.52,cy+3.46*s,12.24],[13.52,cy,13.49],13.06,.23,oak)
}
for(let i=-2;i<=2;i++) box(13.78+i*2.66,cy,12.29,.22,5.83,.23,oak,past)
box(13.44,cy,13.75,13.44,.29,.17,slate,past)

// Chapel fittings. A short hood and carved basin suggest the piscina.
// The cupboard faces west. Neither profile is a measured carving.
const gilt=['metal','#cc9a52'], lake=['plaster','#963f30']
const carbon=['plaster','#473e2f'], ochre=['plaster','#c78a42']
box(18.82,-2.528,7.02,.83,.105,.79,soot)
arch(18.82,-2.42,7.64,.92,.36,.55,sutton)
for(const s of sides) {
  drum(18.82+s*.42,-2.31,6.96,.068,.72,sutton)
  arch(18.82+s*.269,-2.25,7.58,.34,.104,.16,sutton)
}
arch(18.82,-2.25,7.7,.38,.11,.25,sutton)
box(18.82,-2.32,6.86,.97,.57,.13,dressed)
ring(18.82,-2.26,6.98,.241,.092,.056,sutton)
eastFace.box(2.31,0,7.03,.68,.07,1.13,soot)
eastFace.box(2.31,-.06,7.03,.57,.09,1.06,timber,past)
eastFace.box(2.31,-.07,8.14,.88,.28,.16,dressed)
for(const v of [7.19,7.84]) eastFace.box(2.16,-.124,v,.34,.071,.071,iron,past)
// Original abstract pigment marks. No complete picture or heraldic attribution.
const pigment=frame(cx,-4.585,180)
pigment.box(0,.037,upper,2.04,.114,3.77,chalk,past)
for(const s of sides) {
  pigment.box(s*.89,-.032,6.68,.048,.04,2.46,lake,past)
  pigment.box(s*.846,-.034,6.67,.026,.045,2.51,ochre,past)
  pigment.box(s*.93,-.029,6.49,.048,.041,2.8,carbon,past)
  pigment.rake([s*.79,-.041,8.76],[0,-.041,9.57],.043,.06,lake)
  pigment.rake([s*.79,-.043,8.62],[0,-.043,9.42],.044,.034,ochre)
  for(let i=0;i<4;i++) {
    const x=.25+s*.16, z=7.26+i*.131
    pigment.rake([x,-.057,z],[x+s*.31,-.057,z+.32],.041,.068,i%2?ochre:lake,i===1&&s>0?both:past)
  }
}
for(const z of [6.66,6.87,9.71]) pigment.box(0,-.06,z,1.93,.045,.053,lake,past)
for(let j=-3;j<=3;j++) {
  const x=j*.24
  pigment.rake([x,-.049,6.68],[x+.107,-.049,6.81],.036,.081,j%2?ochre:carbon)
}
for(let i=0;i<6;i++) {
  const a=(i-3)*.52
  pigment.rake([.26+Math.sin(a)*.26,-.046,8.37+Math.cos(a)*.26],
    [.26+Math.sin(a+.52)*.26,-.046,8.37+Math.cos(a+.52)*.26],.04,.048,ochre,i>=3?both:past)
}
// Leave only a small plaster witness and flecks today.
for(const [x,z,w,h] of [[.47,7.25,.65,.56],[.51,7.81,.42,.48],[.42,8.29,.37,.33],[.14,8.48,.19,.22]]) {
  pigment.box(x,.04,z,w,.14,h,chalk,now)
}
pigment.rake([.38,-.052,7.51],[.58,-.052,7.75],.041,.058,lake,now)
pigment.rake([.36,-.059,7.71],[.56,-.059,7.95],.041,.059,ochre,now)
// An altar set against the east end and modest domestic-scale furnishings.
box(18.76,cy,upper,1.94,4,.17,dressed,past)
box(18.86,cy,6.36,.96,2.38,.88,stone,past)
box(18.84,cy,7.24,1.22,2.64,.12,chalk,past)
box(18.22,cy,6.54,.064,2.49,.8,lake,past)
box(18.18,cy,6.62,.023,2.51,.051,ochre,past)
for(const s of sides) {
  box(18.18,cy+s*.92,6.55,.023,.072,.79,ochre,past)
  drum(19.11,cy+s*.9,7.36,.139,.07,gilt,past)
  drum(19.11,cy+s*.9,7.43,.046,.26,gilt,past)
  drum(19.11,cy+s*.9,7.69,.09,.051,gilt,past)
  drum(19.11,cy+s*.9,7.741,.051,.28,chalk,past)
}
box(19.25,cy,7.36,.32,.49,.11,gilt,past)
box(19.25,cy,7.47,.08,.08,.78,gilt,past)
box(19.25,cy,7.96,.078,.53,.083,gilt,past)
drum(18.73,-.12,7.36,.157,.031,gilt,past)
for(const x of [11.17,12.64,15.72]) {
  box(x,1.97,6.6,.44,1.59,.09,oak,past)
  for(const s of sides) box(x,1.97+s*.55,upper,.37,.12,.41,timber,past)
}
// The modern walk reads as narrow blue-green planes and a steel frame.
// Leave the air above the glazed edge strips open for the sight line through.
box(8.97,1.64,6.02,2.76,2.43,.17,steel,now)
box(13.89,cy,5.99,10.91,1.77,.2,glass,now)
for(let i=0;i<=9;i++) {
  const x=8.49+i*1.21
  box(x,cy,5.89,.109,1.92,.31,steel,now)
  for(const s of sides) if(i>1||s<0) box(x,cy+s*.867,6.15,.053,.059,1.09,steel,now)
}
for(const s of sides) {
  const len=s===1?8.47:10.89
  const y=cy+s*.867
  box(19.38-len/2,y,6.18,len,.06,.22,glass,now)
  box(19.38-len/2,y,7.17,len,.057,.069,steel,now)
  box(13.89,y,5.69,12.19,.14,.27,steel,now)
}
box(19.38,cy,7.17,.057,1.76,.069,steel,now)
box(19.38,cy,6.18,.06,1.76,.22,glass,now)
box(10.93,2.03,7.17,.065,2.01,.069,steel,now)
box(10.39,2.06,6.02,1.14,1.96,.17,steel,now)
box(10.93,2.84,6.15,.061,.07,1.08,steel,now)
box(10.91,2.04,6.18,.061,2,.22,glass,now)

function cask(x,y,z) {
  drum(x,y,z,.314,.91,oak,past)
  drum(x,y,z+.18,.342,.55,timber,past)
  for(const h of [.08,.222,.64,.78]) ring(x,y,z+h,h===.08||h===.78?.33:.355,.054,.04,iron,past)
  drum(x+.04,y-.19,z+.91,.043,.017,timber,past)
}
function chest(x,y,z,a=0) {
  const f=frame(x,y,a)
  f.box(0,0,z,1.41,.67,.56,timber,past)
  f.box(0,0,z+.495,1.45,.71,.091,oak,past)
  for(const s of sides) f.box(s*.54,0,z,.062,.716,.61,iron,past)
  f.box(0,-.344,z+.36,.11,.04,.19,iron,past)
}
cask(-18.66,17.23,-.2)
cask(-19.44,17.65,-.2)
chest(-19.76,19.34,-.2,90)
cask(4.98,7.59,lower)
chest(3.25,7.61,lower)
chest(...gate.xy(-2.64,3.53),deck,25)
// A trestle board set short of the door to the chapel.
const board=frame(.91,5.05)
for(const u of [-2.41,2.41]) {
  board.box(u,0,upper,.24,1.14,.094,timber,past)
  board.box(u,0,upper+.094,.19,.23,.617,timber,past)
  board.box(u,0,upper+.711,.22,1.06,.103,oak,past)
  board.box(u,1.14,upper,.18,.36,.44,timber,past)
}
board.box(0,0,upper+.3,4.89,.12,.093,timber,past)
board.box(0,0,upper+.814,6.46,1.08,.096,oak,past)
board.box(0,1.14,upper+.44,5.93,.41,.079,oak,past)
for(const u of [-2.4,-.86,.86,2.4]) {
  board.drum(u,.16,7.1,.19,.024,timber,past)
  board.ring(u-.24,.32,7.1,.073,.16,.019,gilt,past)
}
board.drum(.08,-.11,7.1,.153,.26,['stone','#975730'],past)
board.ring(.08,-.11,7.36,.099,.083,.04,['stone','#975730'],past)
board.drum(-1.78,-.23,7.1,.16,.088,oak,past)

// A few distant rooflines are enough to place the gate above Mumbles.
// Neither these terraces nor the lower medieval buildings depict specific properties.
for(const [x,y,a,l] of [[14,-74,21,22],[35,-66,21,20],[57,-58,18,23],[64,-79,-38,26],[-9,-71,-16,18],[74,-40,102,19]]) {
  const f=frame(x,y,a), floor=level(x,y)-grade
  f.box(0,0,-16,l,7,21+floor,lime,now)
  f.add('roof',0,0,floor+5,l+.69,7.62,2.62,slate,now)
  for(const s of sides) f.box(s*l*.31,-.71,floor+6,.89,1.08,2.29,foot,now)
  for(let j=-1;j<=1;j++) f.box(j*l*.26,3.49,floor+2.74,1.36,.13,1.43,['glass','#495458'],now)
  if(x>0 && x<70) {
    f.box(0,0,-16,l*.46,5,18.66+floor,stone,past)
    f.add('roof',0,0,floor+2.66,l*.49,5.81,2.92,['earth','#a18359'],past)
  }
}

// Matched positions include virtual eyes over floors which have gone.
// The gate-axis transect stays open beneath the portcullis in both eras.
function view(key,eye,look) {
  const raise=([x,y,z])=>[x,y,grade+z].map(round)
  return {key,eye:raise(eye),look:raise(look)}
}
const atGate=(x,y,z)=>[...gate.xy(x,y),z]
const approach=gate.xy(-1.7,-26.21)
const views=[
  view('ridge',[-23,-97,54],[.3,-6.21,2.64]),
  view('knoll',[...approach,level(...approach)-grade+2.36],atGate(-.59,-2.01,2.52)),
  view('grille',atGate(.31,-7.08,.02),atGate(-.13,3.71,.87)),
  view('winch',atGate(1.42,2.39,4.98),atGate(-.11,-1.02,5.04)),
  view('court',[17.21,-10.52,10.89],[14.6,-21.62,5.69]),
  view('porch',[-1.43,-15.09,1.13],[-3.42,-6.52,3.02]),
  view('hearth',[-4.95,2.52,4.39],[-1.89,5.66,4.384]),
  view('alley',[-11.57,3.76,1.63],[-12.84,.94,1.49]),
  view('vaults',[-10.38,17.32,1.35],[-12.83,18.75,1.287]),
  view('hall',[-4.85,4.06,7.84],[-.83,3.59,7.95]),
  view('paint',[13.05,.31,7.85],[13.58,-3.74,8.07]),
  view('tracery',[10.19,.23,7.79],[14.53,.22,8.44])
]

// Guard the camera starts in both states and the centre of the sight line
// as far as the first wall. This is a coarse test of solids, not a walk mesh.
function contains([x,y,z],p) {
 x-=p.at[0]
 y-=p.at[1]
 z-=p.at[2]
 let a=(p.rotate||0)*Math.PI/180
 let b=(p.pitch||0)*Math.PI/180
 const [w,d,h]=p.size
 const u=x*Math.cos(a)+y*Math.sin(a),v=y*Math.cos(a)-x*Math.sin(a)
 let l=u*Math.cos(b)+z*Math.sin(b),t=z*Math.cos(b)-u*Math.sin(b)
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

function open(point,label) {
  assert(point[2] > level(...point), label+' falls below ground')
  const hit=parts.find(p=>contains(point,p))
  assert(!hit, label+' blocked by '+JSON.stringify(hit))
}
for(const {key,eye,look} of views) {
  for(let i=-7;i<16;i++) open(eye.map((v,j)=>v+(look[j]-v)*i/20),key)
}
for(let i=-52;i<=53;i++) open([...gate.xy(0,i/10),grade+sill+1.7],'gate vault')
for(let i=0;i<13;i++) {
  open([-5.39,-4.5+i*.5,grade+lower+1.67],'porch')
  open([6.45+.19*i,2.36,grade+upper+1.68],'chapel threshold')
}
// Verify that all eleven principal lights actually pierce the masonry.
for(const offset of [-1.03,0,1.03]) {
  for (let j=0;j<=20;j++) open([19.91+.09*j,cy+offset,grade+9.16],'east window')
}
for(const x of [10.23,17.15]) for(const s of sides) {
  for(const offset of [-.48,.48]) {
    for (let j=0;j<=20;j++) open([x+offset,cy+s*(2.75+.092*j),grade+9.16],'side light')
  }
}
// A moving observer can still pick out the lost-tower blocking and winding gear.
for (const [key,point] of [['knoll',atGate(-5,-3.09,-.37)],['winch',atGate(0,-2.92,5.52)]]) {
  const {eye,look}=views.find(v=>v.key===key)
  for (const bias of [1,1.1,1.35]) for(let j=0;j<=80;j++) {
    const ray=eye.map((v,i)=>{
      const start=v+(bias-1)*(v-look[i])
      return start+(point[i]+(i===2?grade:0)-start)*j/80
    })
    open(ray,key+' detail')
  }
}
assert(parts.length<=1500)
assert(views.length===12)
const dir = new URL('../../sites/oystermouth/',import.meta.url)
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(ch=>ch.key),views.map(v=>v.key))
const data={finish:'castle',ground:'#869151',terrain:true,parts,glazing,views,groves}
checkTerrain(terrain)
checkScene(data,chapters)
for (const [name,record] of [['terrain.json',terrain],['scene.json',data]]) {
  const json=JSON.stringify(record).replaceAll('},{','},\n{')+'\n'
  const file=new URL(name,dir)
  if (process.argv.includes('--check')) {
    assert(readFileSync(file,'utf8').replaceAll('\r\n','\n')===json,name+' needs regenerating')
  } else writeFileSync(file,json)
}
console.log('Oystermouth', parts.length, 'parts,', views.length, 'views,', round(area), 'square metres in envelope')
