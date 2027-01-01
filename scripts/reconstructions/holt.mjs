// Holt Castle on the Dee, around 1495. Run with Node 24 in the repository root.
// Read sites/holt/README.md for the dimensional conflicts and choices.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide } from '../community/content.mjs'

const glazing=[]
const both='both', past='past', now='present'
const sides=[-1,1], parts=[]
const grade=12, rad=Math.PI/180
const round=n=>Math.round(1000*n)/1000
const clamp=n=>Math.min(1,Math.max(0,n))

const stone=['coursed','#ac7967','#c18c76'], foot=['coursed','#956755','#ad7761']
const block=['stone','#b27a68','#c48770'], core=['stone','#815b4d','#a37059']
const trim=['stone','#c49a82','#d6a987'], cap=['stone','#a9846d','#c89c7d']
const rock=['rock','#b9785f'], rose=['rock','#a06752'], bed=['rock','#ca9071']
const dark=['stone','#41342c'], lead=['metal','#656c73'], metal=['metal','#524a43']
const steel=['metal','#9a9186'], silver=['metal','#f5f1e8'], bright=['plaster','#eee8d8'], brass=['plaster','#e9bd67']
const clay=['stone','#ad6037'], ivory=['plaster','#eadcbb'], plaster=['plaster','#ebd1ac']
const wood=['timber','#694228'],oak=['timber','#9c653c'],slate=['slate','#4a525b']
const grass=['grass','#7d8847'],worn=['path','#ae9a72'],earth=['earth','#705635']
const green=['grass','#687943'],water=['water','#557667']
let seed=1495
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
const world=frame(0,0)
const {box,drum,ring,rake,wall,arch,jambs}=world
function line([x,y],[u,v]) {
  return {...frame(x,y,Math.atan2(v-y,u-x)/rad),length:Math.hypot(u-x,v-y)}
}


// Leave the low wall in both states and complete just the upper part in the
// reconstruction. Break up the exposed core and split stones in the ruin.
function crest(f,a,b,v,d,z,step=1.53,m=.48) {
  const n=Math.max(1,Math.round((b-a)/step))
  let edge=a
  for(let i=0;i<n;i++) {
    const r=i===n-1?b:a+(i+vary(.78,1.22))*(b-a)/n
    const h=vary(.14,m)
    const p=f.box((r+edge)/2,v,z-.13,r-edge+.072,d*vary(.68,.99),h+.13,
      i%4===1?block:core,now,vary(-6,6))
    p.pitch=round(vary(-8,8))
    edge=r
  }
}
function teeth(f,a,b,v,z,p=past,spacing=2.78) {
  const n=Math.max(1,Math.round((b-a)/spacing))
  for(let i=0;i<n;i++) {
    const u=a+(i+.5)*(b-a)/n
    f.box(u,v,z,(b-a)/n*.53,.71,.88,stone,p)
  }
}

// Local metres. The two plausible readings of 51 feet are treated in
// README. One court side here spans that distance. All other vertices
// and the outward offsets are independent estimates, not traced outlines.
const ft=.3048, half=51*ft/2, rooms=22*ft, outside=2.54
const depth=rooms+outside
const NE=[half,9.43], NW=[-half,9.43], E=[12.08,-4.11]
const S=[.11,-12.92], SW=[-11.97,-3.81]
const vertices=[NE,NW,SW,S,E]
const faces=vertices.map((p,i)=>line(p,vertices[(i+1)%5]))
const [entry,kitchen,park,south,hall]=faces
const gate=entry.sub(half,0), main=40*ft, span=20*ft, bridgeWidth=10*ft
const span1=8.11, square=30*ft, rear=main+span, front=rear+square
const approach=front+span1
const pivot=(vertices,index)=>vertices[(index+vertices.length)%vertices.length]
function corner(i,delta) {
  const a=pivot(faces,i-1).a, b=faces[i].a
  const dx=Math.tan(((b-a+540)%360-180)*rad*.5)*delta
  return faces[i].xy(-dx,-delta)
}
function offsets(f,d) {
  const i=faces.indexOf(f)
  const prev=pivot(faces,i-1).a, next=pivot(faces,i+1).a
  return [-Math.tan(((f.a-prev+540)%360-180)*rad*.5)*d,
    f.length+Math.tan(((next-f.a+540)%360-180)*rad*.5)*d]
}
const drums=faces.map((f,i)=>corner(i,depth-.73))
const chapel=frame(...drums[4],90)
const sill=-3.71
const head=10.76, floor=3.74
const from=(f,u,v,h)=>[...f.xy(u,v),h]
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// The cut around the rock serves as today's quarry bottom. The earlier
// perimeter has additional strips of water. An open channel joins the Dee
// only at the east, near the extension. No continuous flooded ring.
const tide=-10.48, bank=y=>61.5+11.6*Math.sin((y+3)*.034)+4.47*Math.sin((y-24)*.041)
// Close the southern wet strip inside its own banks before the chapel
// projection. Its trial level is higher than that of the river entrance.
const wet=[kitchen,park,south].map(f=>{
  const [l,r]=offsets(f,17.22)
  return {f,ends:[l,f===south?r-11:r]}
})
function terrainAt(x,y) {
  const a=.71*Math.sin(x*.116-y*.081)+.36*Math.cos(x*.19+y*.13)
  const b=.19*Math.sin(.43*x-.31*y)+.083*Math.cos(x*.92+y*.41)
  const c=6.31*Math.cos(.044*y+.026*x)+4.27*Math.sin(.061*x-.033*y)
  const dee=Math.abs(x-bank(y))+a+.26*b
  const ditch=Math.hypot(x,y*.91)+a
  const south=smooth((-y-13)/36),west=smooth((-x-12)/16)
  const lip=smooth((ditch-30)/16)
  const yard=smooth((y-35)/12)*smooth((47-x)/22)
  const hill=smooth((Math.max(Math.abs(y)-22,Math.abs(x+12)-38)-37)/68)
  let z=-9.36+.43*a+.39*b
  z+=lip*(1.18+2.07*south+6.25*west+(a+.5*b)*1.44)
  z+=hill*(6.11+c*.83)+hill*a
  z+=smooth((-x-86)/41)*(4.18+c*.3)
  z=z*(1-yard)+yard*(-.21+a*.11+b*.14+smooth((y-81)/44)*(3.1+c))
  const path=smooth((y-37)/8)*(1-smooth((Math.abs(x)-4)/5.1))*(1-smooth((y-77)/5))
  z=z*(1-path)+path*(-.16)
  let channelDistance=100
  for(const {f,ends:[l,r]} of wet) {
    const a=f.a*rad, dx=x-f.x, dy=y-f.y
    const u=dx*Math.cos(a)+dy*Math.sin(a),v=dy*Math.cos(a)-dx*Math.sin(a)
    channelDistance=Math.min(channelDistance,Math.max(Math.abs(v+17.22),l-u+2.09,u-r+2.09))
  }
  const side=smooth((channelDistance-1.55)/1.64)
  const rim=1-smooth((channelDistance-3.88)/4)
  z=z*(1-rim)+(-9.81+side*1.6+b*.55)*rim
  const bankCut=smooth((26-dee)/10)
  z=z*(1-bankCut)+(-9.34+.43*b+.11*a)*bankCut
  const channel=1-smooth((Math.abs(y-chapel.y-.41*Math.sin(.31*x))-2.32)/4)
  const feed=channel*smooth((x-25)/3.76)*(1-smooth((x-51)/7))
  const river=Math.max(feed,smooth((17.76-dee)/4.93))
  return (grade+z)*(1-river)+.37*river
}
const size=257, step=1.25
const terrain={
  crs:'LOCAL:1',east:0,north:0,datum:0,size,step,
  source:'Illustrative local terrain around a sandstone remnant. See Cadw DE106 and sites/holt/README.md.',
  licence:'Original terrain, CC BY-SA 4.0',
  heights:Array.from({length:size*size},(_,i)=>round(terrainAt((i%size-128)*step,(128-Math.floor(i/size))*step)))
}
function level(x,y) {
  if(Math.max(Math.abs(x),Math.abs(y))>=160)return -grade
  const u=128+x/step, v=128-y/step, a=Math.floor(u), b=Math.floor(v)
  const i=b*size+a,p=u-a,q=v-b,H=terrain.heights
  return (p+q<=1?H[i]*(1-p-q)+H[i+1]*p+H[i+size]*q:
    H[i+size+1]*(p+q-1)+H[i+size]*(1-p)+H[i+1]*(1-q))-grade
}

box(0,0,-grade-.05,320,320,grade+tide+.05,water)
// Low strips of water in the earlier ditch, with dry ground under the
// northern crossing. The river edge and water levels are proposals.
for(const {f,ends:[l,r]} of wet) {
  f.box((l+r)/2,-17.22,-11.64,r-l+3.63,7.18,2.73,water,past)
}
const groves=[
 [-48,25,9,6],[-63,36,11,7],[-37,44,6,5],[-34,4,6,6],
 [33,22,6,5],[31,36,7,4],[44,46,6,6],[35,55,6,6],
 [-41,-50,17,5],[-52,-25,12,6],[-31,-59,8,5],[-68,-37,12,6],
 [-8,-58,11,4],[12,-59,8,5],[23,-43,5,5],[16,-89,13,6],
 [86,-21,13,6],[88,9,6,5],[109,26,17,6],[100,72,7,7],
 [-90,67,14,7],[-66,94,15,6],[-53,117,14,7],[37,108,13,5],
 [-123,-112,23,7],[131,37,23,7],[104,-89,20,7],[-55,-112,19,8],
 [129,111,18,7],[6,131,17,6],[117,-38,12,6],[-122,1,21,6]
]

// Shaped bedrock and its dressed upper courses. Keep the south opening
// and the smaller outlet separate. The stair cuts right through the court.
const door=10.91, drain=1.47
const lowest=-4.37
function capCourt(f,h,v1,v2,l,r,except=false) {
  const fill=(a,b)=>f.box((a+b)/2,(v1+v2)/2,lowest-.21,b-a,v2-v1,h-lowest+.21,stone)
  if(except) {
    fill(l,door-.81)
    if(r>door+.81) fill(door+.81,r)
  } else fill(l,r)
}
world.add('column',0,-.3,-11.01,23.12,23.73,6.57,rock).sides=5
world.add('column',0,-.32,-4.64,11.75,12.61,4.63,stone).sides=5
for(const [index,f] of faces.entries()) {
  const L=f.length
  for(const [v1,v2] of [[.91,2.61],[2.58,4.23],[4.21,6.21]]) {
    const [l,r]=offsets(f,Math.min(0,.43-v1))
    capCourt(f,-.018+.004*index,v1,v2,l-.04+(f===hall?.67:0),r+.04,f===south)
  }
  for(let i=0;i<6;i++) {
    const u=(i+.5)*L/6
    const r=L/6+.27
    const eroded=f===park&&i<2
    const o=eroded?.82:vary(-.11,.08)
    const tilt=vary(-10,10)
    f.box(u,1.98+o,-11.8,r,3.98,-lowest+3.06,i%2?rock:rose,both,vary(-3,3))
    f.box(u,1.02+o,-7.21,r-.05,2.02,2.89,i===2?bed:rock,both,vary(-4,4))
    const z=-8.83+vary(-.09,.73)
    f.box(u,.31+o,z,r+.08,.91,vary(1.31,2.41),i%3?rose:rock,both,vary(-4,4)).pitch=round(tilt)
    if(f===south||f===park||i%2===0) {
      f.box(u,.19+o,-6.61,r+.04,.61,.34,i%2?rose:bed,both,vary(-4,4)).pitch=round(tilt*.41-8)
      f.box(u,.12+o,-5.03,r,.35,.74,i%3===1?rose:rock,both,vary(-5,5)).pitch=round(tilt*.59)
    }
  }
  let top=[.07,-.13,.18,.21,-.06][index]
  f.wall(-.16,L+.16,.47,1.12,lowest,top,f===south?
    [[drain,.57,-3.57,-3.09],[door,1.56,sill,-1.92,.59]]:[],stone)
  if(f===south) {
    f.box(drain,.33,-3.61,.65,.047,.56,dark)
    f.box(drain,-.071,-3.12,.87,.26,.19,cap)
    for(const s of sides) {
      f.box(door+s*.83,-.035,sill,.17,.24,1.84,trim)
      f.box(door+s*.765,.36,-2.77,.071,.15,.17,dark)
      for(const z of [-3.61,-2.19]) f.box(door+s*.762,.85,z,.065,.18,.2,core)
    }
    f.arch(door,-.035,-1.92,1.79,.24,.67,trim)
    f.box(door,-.04,sill-.23,1.9,.53,.23,cap)
    f.box(door,.77,sill-.23,1.61,1.48,.23,foot)
    for(let j=-3;j<=3;j++) f.box(door+j*.174,.51,sill,.034,.046,2.07,metal,now)
    for(const z of [-3.51,-2.6,-1.92]) f.box(door,.5,z,1.53,.049,.048,metal,now)
    for(let j=0;j<18;j++) {
      f.box(door,1.12+(j+.5)*.185,lowest-.23,1.62,.19,sill-lowest+.23+(j+1)*(-sill/18),block)
    }
    f.box(door,5.51,lowest-.12,1.66,2.21,-lowest+.09,stone)
  }
  // A broken wall line. The low cap and safety fencing are illustrative.
  for(let j=0;j<9;j++) {
    const u=(j+.5)*L/9
    if(f===entry&&Math.abs(u-half)<2.51) continue
    const h=vary(.16,.61)*(f===south?1.18:.73)
    f.box(u,.46,top-.144,L/9+.13,vary(.69,1.14),h+.145,j%4?core:foot,now,vary(-8,8)).pitch=round(vary(-7,7))
    if(j%3===1) f.box(u,.47,top+h-.083,.86,.67,.19,block,now,vary(-10,11)).pitch=round(vary(-11,9))
  }
  for(const [a,b] of f===entry?[[.64,half-1.64],[half+1.64,L-.64]]:[[.67,L-.67]]) {
    for(let j=0;j<=5;j++) f.box(a+(b-a)*j/5,.99,-.18,.057,.057,1.26,metal,now)
    for(const z of [.42,1.04]) f.box((a+b)/2,.99,z,b-a,.048,.052,metal,now)
  }
}
// Paving in the imagined court. Leave contemporary grass above the rock.
world.add('column',0,-.32,-.12,11.96,12.21,.145,grass,now).sides=5
world.add('column',0,-.19,-.11,11.07,11.21,.151,stone,past).sides=5
for(let j=-1;j<=1;j++) for(let i=-2;i<3;i++){
  box(-3.43+i*.39+j*.05,2.75+j*.34,.016,.379,.331,vary(.031,.074),i%2?foot:block,past,vary(-2,2))
}

// Five round angles. The tower bases found in excavation do not stand
// clear of the present terrain. There is no complete drum in that state.
for(const [i,p] of drums.entries()) {
  const f=frame(...p,Math.atan2(p[1],p[0])/rad+90)
  const r=[4.63,4.77,4.45,4.82,4.94][i], top=[13.54,13.29,13.01,13.7,13.66][i]
  f.drum(0,0,-12.31,r+.84,4.09,foot,past)
  f.drum(0,0,-8.27,r+.42,1.43,stone,past)
  f.drum(0,0,-6.85,r+.17,.28,trim,past)
  f.drum(0,0,-6.58,r,top+5.93,stone,past)
  for(const z of [-2.5,7.49,top-.91]) f.drum(0,0,z,r+.14,.19,trim,past)
  f.drum(0,0,top-.74,r+.15,.22,lead,past)
  f.ring(0,0,top-.69,r+.19,.77,.76,stone,past)
  for(let j=0;j<9;j++) {
    const q=f.sub(0,0,j*40)
    q.box(0,-r+.17,top+.04,1.44,.81,.83,stone,past)
  }
  if(i!==4) {
    f.drum(1.2,2.46,top-.71,1.45,3.61,stone,past)
    f.drum(1.2,2.46,top+2.92,1.51,.23,trim,past)
    f.drum(1.2,2.46,top+3.15,1.37,.08,lead,past)
    f.box(1.2,1.02,top+.67,.18,.084,1.02,dark,past)
    f.box(1.76,2.86,top+3.16,.69,.61,1.03,foot,past)
  }
  for(const [j,z] of [[-33,-5.1],[21,-1.13],[-18,3.18],[37,5.38],[-37,9.19],[5,9.19]]) {
    const q=f.sub(0,0,j)
    if(i===4&&j>0) continue
    q.box(0,-r+.021,z,.94,.17,1.71,trim,past)
    q.box(0,-r-.075,z+.16,.59,.04,1.38,dark,past)
    if(z>4) q.box(0,-r-.11,z+.14,.09,.1,1.41,cap,past)
  }
}
// The east side contains the hall over a stable. Cut the outer lights
// and a stable entrance through the full thickness.
for(const [index,f] of faces.entries()) {
  if(f===entry) continue
  const [l,r]=offsets(f,depth)
  const a=l+1.17, b=r-1.17, v=-rooms-outside/2
  const courtTop=[0,-.13,.18,.21,-.06][index]
  const upper=f===hall?
    [[1.67,1.92],[6.36,2.1],[14.43,2.09]]:[[2.07,1.28],[8.25,1.62],[13.94,1.27]]
  if(f===hall) f.wall(a,b,v,outside,-11.3,floor,
    [[2.21,.24,-3.25,-2.02],[7.15,.26,-3.16,-1.95],[12.48,2.54,-5.81,-3.29,1.01]],stone,past)
  else f.box((a+b)/2,v,-11.41,b-a,outside,floor+11.41,stone,past)
  f.wall(a,b,v,outside,floor,head,upper.map(([u,w])=>[u,w,floor+1.19,7.21,.67]),stone,past)
  for(const [u,w] of upper) {
    f.box(u,v,floor+1.19,.17,outside+.14,2.73,trim,past)
    f.box(u,-depth,floor+.99,w+.38,.51,.21,cap,past)
    // The exact glazing scheme is unknown. Keep the folded shutters.
    glazing.push(pane([...f.xy(u,v),grade+floor+1.19],f.a+180,w,7.21-floor-1.19,.67))
  }
  f.box((l+r)/2,-depth+.38,head-.13,r-l,.83,.71,stone,past)
  f.box((l+r)/2,-depth+.15,head-.35,r-l,.74,.23,trim,past)
  teeth(f,l+3.51,r-3.41,-depth+.37,head+.57,past,2.39)
  // Court faces are lower. The upper passage is on the leads.
  const wid=f.length
  const inner=f===hall?[[4.31,1.94,4.72,7.01,.93],[9.27,1.72,4.72,7.01,.92],[12.27,2.25,floor,6.16,.86]]:
    [[3.27,1.37,4.95,6.84,.58],[9.81,1.52,4.95,6.84,.58]]
  f.wall(-.24,wid+.23,.48,1.11,courtTop,floor,
    f===hall?[[3.62,1.52,.16,2.28,.71],[9.85,.61,1.1,2.51,.34]]:
    [[7.11,1.78,.22,2.15,.87],[11.97,.88,1.34,2.42,.41]],stone,past)
  f.wall(-.24,wid+.23,.48,1.11,floor,head,inner,stone,past)
  for(const [u,w,z,t,h] of inner) {
    if(z===floor) continue
    glazing.push(pane([...f.xy(u,.59),grade+z],f.a,w,t-z,h))
    f.box(u,.52,z,.17,1.26,t-z+h,trim,past)
    f.box(u,1.1,z-.13,w+.42,.46,.18,trim,past)
  }
  f.box(wid/2,.67,head-.21,wid+.18,.84,.73,stone,past)
  teeth(f,.24,wid-.14,.77,head+.47)
  if(f!==hall) f.add('door',7.11,.79,.23,1.67,.21,2.64,wood,past)
  // The internal decks lap within the thickness of their adjoining range.
  for(const [z,h,m] of [[-.41,.42,oak],[floor-.37,.37,wood],[head-.82,.34,wood],[head-.47,.26,lead]]) {
    const [l,r]=offsets(f,rooms)
    f.box((l+r)/2,-rooms/2,z+.005*index,r-l,rooms+.11,h,m,past)
  }
  if(f!==hall) {
    f.box(wid/2,-rooms/2,-9.74,wid+3.91,rooms+.41,1.11,foot,past)
    f.box(wid/2,-rooms*.88,7.56,1.86,1.79,5.59,foot,past)
    f.box(wid/2,-rooms*.88,13.12,2.02,1.91,.24,cap,past)
  }
}

// Two defended passages and two bridges. Gate coordinates start at the
// court and decrease northwards. Palmer pp. 313, 394 and 399.
function grid(f,v,b,w,h,m) {
  for(let j=-4;j<=4;j++) f.box(j*w/9,v,b,.096,.125,h,m,past)
  for(const dz of [.27,.79,1.43]) f.box(0,v,b+dz,w,.12,.093,m,past)
}
function archway(f,v,w,h) {
  f.jambs(0,v,0,w,h,1.22,trim,past)
  for(const s of sides) {
    f.box(s*(w/2-.171),v,.17,.21,.43,h-.22,cap,past)
    f.box(s*(w/2-.17),v,h-.22,.33,.54,.19,trim,past)
  }
}
for(const [a,b,secondary] of [[0,main,false],[rear,front,true]]) {
  const height=secondary?7.38:head
  const width=secondary?5.08:4.23
  const d=b-a, v=-(a+b)/2
  // Rock below both passages. The barbican's east footing remains buried.
  gate.box(0,v,-11.19,secondary?10.39:5.49,d+.27,10.51,rose,secondary?past:both)
  gate.box(0,v,-1.22,secondary?10.57:5.13,d+.12,1.21,foot,secondary?past:both)
  gate.box(0,v,-.07,3.83,d+.07,.127,foot,secondary?past:both)
  for(const s of sides) {
    gate.box(s*(width+1.77)/2,v,-.05,width-1.77,d+.11,4.42,stone,past)
    gate.box(s*1.79,v,1.41,.11,.83,1.31,dark,past)
    gate.box(s*(width-.38),v,height-.41,.86,d,.97,stone,past)
    if(secondary) gate.box(s*(width-.12),v,-9.62,1.44,d+.47,4.43,foot,past)
  }
  for(const [j,t] of [[0,-a],[1,-b]]) {
    archway(gate,t,3.59,2.55)
    gate.box(0,t,height-.28,width*2+.13,.83,.88,stone,past)
    teeth(gate,-width,width,t,height+.59,past,2.36)
    gate.wall(-width,width,t+(j?1:-1)*.67,1.52,4.33,height-.31,
      [[0,1.37,4.91,6.33,.55]],stone,past)
    gate.box(0,t,4.91,.15,.51,1.83,trim,past)
    if(secondary||!j) {
      const slot=t+(j?1:-1)*.74
      grid(gate,slot,2.39,3.42,2.1,secondary?wood:metal)
      for(const s of sides) gate.box(s*1.742,slot,0,.11,.19,3.14,dark,past)
    } else {
      for(const s of sides) {
        gate.add('door',s*1.67,t+.93,.06,1.69,.13,2.58,wood,past,90)
        for(const z of [.61,1.92]) gate.box(s*1.59,t+.94,z,.071,1.52,.09,metal,past)
      }
    }
  }
  gate.arch(0,v,2.56,4.21,d,1.31,stone,past)
  gate.box(0,v,3.87,3.9,d,.49,stone,past)
  gate.box(0,v,height-.53,width*2,d,.38,lead,past)
  if(secondary) for(const s of sides) {
    const q=gate.sub(s*(width-.72),v,90)
    q.wall(-d/2,d/2,0,1.44,4.33,height,[[0,.81,4.92,6.12,.46]],stone,past)
    teeth(q,-4.1,4.1,0,height+.38,past,2.55)
  }
}
// The north range continues on each side of the taller gate.
for(const s of sides) {
  gate.box(8.97*s,-depth+.99,-11.43,10.23,2.07,head+11.43,stone,past)
  gate.box(6.01*s,.52,.06,4.01,1.15,head-.21,stone,past)
  gate.box(9.31*s,-depth/2,head-.64,10.63,depth+.63,.46,lead,past)
  gate.box(9.31*s,-depth/2,floor-.37,10.63,depth+.12,.37,wood,past)
  gate.box(9.31*s,-depth/2,-.38,10.63,depth+.06,.38,wood,past)
  gate.box(6.44*s,-depth+.17,head-.33,5.16,.87,.93,cap,past)
  gate.box(6.44*s,-depth-.11,5.36,1.52,.25,2.41,trim,past)
  for(const j of sides) gate.box(6.44*s+j*.362,-depth-.27,5.66,.56,.14,1.88,dark,past)
  teeth(gate,s>0?4.13:-9.42,s>0?9.42:-4.13,-depth+.16,head+.59,past,2.64)
  gate.box(s*3.71,-main*.5,4.27,1.05,main,head-4.27,stone,past)
  gate.box(s*3.59,-main+1.36,-10.43,1.35,3.24,20.91,stone,past)
  gate.box(s*3.59,-main+1.39,-.61,1.64,3.71,.38,trim,past)
  gate.box(s*3.59,-main+1.39,8.13,1.64,3.67,.35,trim,past)
  gate.box(s*3.62,-main-.22,2.34,.26,.18,1.17,dark,past)
}
// Projecting, unlettered relief. The pose is suggested by H, p. 395.
// No known surviving carving is used.
const relief=gate.sub(0,-main-.267)
relief.box(0,.03,6.98,3.29,.46,2.09,foot,past)
for(const z of [6.92,9.04]) relief.box(0,0,z,3.5,.58,.17,cap,past)
relief.box(0,-.23,7.87,1.45,.23,.49,trim,past).pitch=7
relief.drum(-.81,-.27,7.85,.336,.68,trim,past).sides=8
relief.box(-.81,-.54,7.94,.32,.23,.24,cap,past)
relief.box(-.81,-.656,8.091,.18,.063,.079,foot,past)
relief.box(-.81,-.654,8.017,.26,.029,.023,foot,past)
for(const s of sides) {
  relief.box(-.81+s*.143,-.564,8.311,.12,.093,.061,foot,past,s*-13)
  relief.box(-.81+s*.13,-.561,8.376,.18,.107,.071,cap,past,s*-17).pitch=s*17
}
for(const s of sides) {
  relief.box(-.81+s*.19,-.38,8.47,.134,.17,.17,trim,past,s*14)
  relief.rake([s*.51,-.25,7.91],[s*.71,-.25,7.44],.17,.18,trim)
  relief.box(s*.71-.13,-.25,7.4,.41,.21,.14,trim,past)
}
relief.rake([.61,-.24,8.1],[1.25,-.24,8.64],.18,.15,trim)
relief.rake([1.25,-.24,8.64],[.82,-.24,8.69],.18,.15,trim)
// Both spans are level with the causeway, except for a small lip.
for(const [a,b,w] of [[main,rear,bridgeWidth],[front,approach,3.43]]) {
  const d=b-a, v=-(a+b)/2
  gate.box(0,v,-.18,w,d+.19,.24,oak,past)
  for(const s of sides) {
    const u=s*(w*.5-.11)
    gate.box(u,v,-.54,.29,d+.28,.36,wood,past)
    for(let j=0;j<=3;j++) gate.box(u,-a-.17-j*(d-.34)/3,-.19,.14,.13,1.26,wood,past)
    for(const z of [.52,1.04]) gate.box(u,v,z,.14,d,.108,oak,past)
    gate.box(u,v,-11,.46,.51,10.52,wood,past)
    for(const j of sides) gate.rake([u,v,-3.19],[u,v+j*2.34,-.55],.31,.33,wood)
  }
}
gate.box(0,-approach-.78,-11.42,5.39,1.72,11.45,foot,past)
gate.box(0,-approach-13.92,-.97,3.9,27.97,.99,worn)
// Bury the end of the northern path in the near bank in both states.
gate.box(0,-approach-3.57,-11.93,5.17,7.19,11.68,grass)
gate.box(0,-approach-28.69,-.29,3.95,2.44,.33,worn)
// Substitute a bank and a low path for the timber spans today.
const run=approach-main
gate.box(0,-main-run/2,-11.74,6.01,run+.81,11.64,grass,now)
gate.box(0,-main-run/2,-.23,2.69,run+.23,.26,worn,now)
for(const s of sides) {
  // Closed triangular prisms along the causeway. Overlap their toes
  // into the quarry floor, drawing them back towards the root at each end.
  for(const [v,len,w] of [[.08,run+2.22,9.36],[.36,run+.93,14.81],[.88,run-2.41,19.22]]) {
    gate.add('roof',s*2.86,-main-run/2-v,-11.89,len,w,11.72,grass,now,90)
  }
  gate.box(s*2.23,-main/2,-1.04,.55,main,1.44,foot,now)
  gate.box(s*2.15,-main/2,1.02,.073,main,.084,steel,now)
  for(let j=0;j<=5;j++) gate.box(s*2.15,-main*j/5,.24,.067,.067,.83,metal,now)
}
// Fragmentary courses broken by the north approach.
for(const s of sides) {
  for(let j=0;j<4;j++) {
    const b=gate.box(1.83*s,-.76-j*1.16,.16,1.06,1.22,.69+(j%2)*.21,stone,now,j*3-3)
    b.pitch=(j%2?-1:1)*7
  }
}
gate.box(3.64,-main+2.32,-10.74,2.53,3.81,9.65,rose,now)
gate.box(3.64,-main+2.32,-1.09,2.43,3.71,1.57,foot,now)

// A direct ascent from just left of the gate to the lower end of
// the hall. Enter turning to the right. All furniture is indicative.
const stair=hall.sub(12.27,0,-90), rise=7*ft
for(let j=0;j<19;j++) {
  const h=(j+1)*floor/19
  stair.box(-6.44+(j+.5)*.288,0,-.12,.296,rise,h+.12,block,past)
}
stair.box(-.42,0,-.11,1.19,rise,floor+.11,cap,past)
for(const s of sides) {
  stair.rake([-6.51,s*1.16,.14],[-1.03,s*1.16,3.86],.26,.42,trim)
  stair.rake([-6.28,s*1.16,1.12],[-1.04,s*1.16,4.71],.16,.13,oak)
  for(let j=0;j<4;j++) stair.box(-6.24+1.7*j,s*1.16,.21+1.17*j,.14,.16,1.04,wood,past)
}
hall.jambs(12.27,1.12,floor,2.25,6.16,.86,trim,past)
hall.wall(-4.52,-.67,-.85,1.54,6.94,9.92,[],plaster,past)
const high=hall.sub(-.54,0,-90)
// Timber screen to a suggested chamber, with an open side door.
high.wall(-.26,7,0,.31,floor,9.99,[[1.43,1.68,floor,6.12,.72]],wood,past)
high.jambs(1.43,.19,floor,1.68,6.12,.72,cap,past)
for(let j=0;j<5;j++) high.box(2.71+j*.91,.19,floor,.141,.16,5.97,oak,past)
high.box(3.48,.18,7.28,7.21,.18,.21,oak,past)
high.add('door',2.21,-.82,floor,1.58,.14,2.49,oak,past,90)
high.box(3.13,-6.04,floor,7.83,.49,6.23,plaster,past)
high.box(2.63,-6.04,7.46,8.63,.59,.24,wood,past)
high.box(2.79,-5.78,4.63,6.22,.12,.16,oak,past)
for(const i of [1.02,2.99]) high.box(i,-5.72,floor,.16,.21,3.83,oak,past)
for(const i of [1.34,5.68,10.04,14.18]) {
  hall.box(i,-3.34,8.74,.31,6.83,.41,wood,past)
  for(const s of sides) hall.rake([i,-3.34+s*3.22,7.11],[i,-3.34+s*1.74,8.79],.26,.29,oak)
}
for(const v of [-1.19,-3.36,-5.64]) hall.box(7.61,v,9.12,16.59,.24,.33,oak,past)
for(const j of [1.67,6.36,14.43]) {
  const f=hall.sub(j,-rooms)
  f.box(0,.15,floor+.91,2.28,.61,.23,trim,past)
  f.box(0,.13,floor+1.1,.14,.23,2.68,block,past)
  for(const s of sides) f.box(s*1.39,.11,floor+1.1,.78,.16,2.18,wood,past)
}
const fire=hall.sub(10.32,-rooms)
fire.box(0,.43,floor,3.38,1.91,.12,foot,past)
fire.box(0,.04,floor+.12,2.37,.31,1.87,dark,past)
for(const s of sides) {
  fire.box(s*1.29,.47,floor+.12,.41,.98,1.83,cap,past)
  fire.box(s*1.3,.47,floor+1.94,.53,1.21,.29,trim,past)
  fire.box(s*.44,.52,floor+.13,.69,.41,.22,wood,past,s*12)
  fire.drum(.81*s,.82,floor+.1,.048,.48,metal,past)
}
fire.box(0,.51,floor+2.23,3.38,1.31,.4,trim,past)
fire.rake([0,1.21,floor+2.62],[0,.29,floor+3.94],3.29,.24,cap)
fire.box(0,-.51,floor+2.61,3.12,1.82,7.15,stone,past)
fire.box(0,-.54,13.48,3.33,2.08,.29,trim,past)
for(const s of sides) fire.box(s*.74,-.59,13.76,.71,.85,.36,foot,past)
// One board and a very small sample of metal plate. Jones p. 7 n. 21
// supports the class of objects, not this arrangement or the vessels.
function table(f,w,h) {
  f.box(0,0,h+.82,w,.94,.092,oak,past)
  for(const s of sides) {
    f.box(s*w*.36,0,h,.26,.85,.12,oak,past)
    f.box(s*w*.36,0,h+.12,.21,.22,.72,wood,past)
    f.box(s*w*.36,0,h+.73,.22,.91,.086,oak,past)
  }
}
const board=hall.sub(4.18,-3.78)
table(board,5.61,floor)
board.box(0,1.17,floor+.47,5.41,.52,.09,oak,past)
for(const s of sides) {
  board.box(1.87*s,1.17,floor,.17,.42,.48,wood,past)
  board.drum(s*1.48,.12,floor+.912,.196,.04,silver,past)
  board.ring(s*1.48,.12,floor+.951,.196,.028,.032,bright,past)
  board.ring(s*1.48,.12,floor+.976,.192,.009,.018,brass,past)
  board.ring(s*1.48,.12,floor+.951,.128,.008,.012,steel,past)
  const cup=board.sub(s*1.48-.35,.27)
  cup.drum(0,0,floor+.911,.079,.029,silver,past)
  cup.drum(0,0,floor+.94,.027,.077,brass,past)
  cup.drum(0,0,floor+1.002,.063,.033,brass,past)
  cup.drum(0,0,floor+1.024,.086,.019,bright,past)
  cup.ring(0,0,floor+1.039,.088,.094,.014,silver,past)
  cup.ring(0,0,floor+1.133,.089,.017,.017,brass,past)
}
const desk=high.sub(1.36,-2.73)
table(desk,1.73,floor)
// Groups of marks give the suggestion of tallying without inventing
// a text, seal or transcription from the inventory.
const page=desk.sub(-.26,0,17)
page.box(0,0,floor+.912,.67,.37,.008,ivory,past)
for(let i=0;i<5;i++) {
  const y=.11-.054*i,w=[.22,.16,.18,.24,.19][i]
  page.box(-.275+w/2,y,floor+.92,w,.011,.002,dark,past)
  page.box(.057,y,floor+.92,.053+.013*(i%3),.011,.002,dark,past)
}
desk.drum(.48,-.14,floor+.91,.087,.096,clay,past)
desk.drum(.48,-.14,floor+1.005,.071,.031,dark,past)
desk.ring(.48,-.14,floor+1.018,.085,.037,.021,clay,past)
desk.box(.16,.12,floor+.921,.41,.018,.018,wood,past,-27)
desk.box(.33,.033,floor+.923,.074,.023,.021,brass,past,-27)
const chest=high.sub(3.87,-1.36,-8)
chest.box(0,0,floor,1.61,.78,.71,oak,past)
chest.box(0,0,floor+.71,1.68,.81,.067,wood,past)
for(const s of sides) chest.box(s*.53,0,floor,.07,.84,.79,metal,past)
// A basement of the eastern range. Use real openings to the slope
// and let daylight fall down the line of the stalls.
const stable=-5.81, exit=hall.sub(12.48,-depth)
hall.box(7.31,-rooms/2,stable-.43,21.18,rooms+.41,.43,foot,past)
hall.box(7.21,-3.56,stable,21.23,6.31,.047,['stone','#815845'],past)
for(const j of [-.4,2.73,5.86,8.99,12.12,15.25]) {
  hall.box(j,-2.83,stable,.24,.27,-stable-.38,oak,past)
  hall.box(j,-3.35,-.72,.31,6.87,.36,wood,past)
  hall.box(j,-1.43,stable+.12,.15,2.89,1.31,wood,past)
  hall.box(j,-1.43,stable+1.43,.21,2.92,.12,oak,past)
  hall.box(j,-2.84,stable+1.38,.32,.34,.071,metal,past)
}
hall.box(6.82,-.42,stable+.69,15.01,.72,.34,oak,past)
hall.box(6.82,-.42,stable+.91,14.93,.56,.16,earth,past)
exit.jambs(0,-.031,stable,2.51,-3.29,1.01,trim,past)
// Both endpoints specify the underside. Clearance checks below use
// the actual upper face of the rounded, pitched box sent to the viewer.
exit.rake([0,0,stable-.81],[0,-9.81,-9.63],2.85,.82,foot)
const stableRamp=parts.at(-1)
for(const s of sides) exit.box(1.33*s,-2.96,-10.62,.46,6.16,2.97,foot,past)
south.box(7.41,-3.01,sill-.31,18.18,7.49,.31,block,past)
south.box(7.41,-3.02,-1.16,18.31,7.41,.31,wood,past)
south.box(7.41,-3.02,-1.19,18.14,7.41,.042,oak,past)

// Rectangular projection on the Chapel Tower. A low opening, short
// flight and interrupted barrel indicate a water route. Its course
// beyond the turn is intentionally omitted. Distinct from the south door.
const watergate=chapel.sub(0,-11.93)
const base=-9.82, chapelFloor=-4.92
const shrine=watergate.sub(0,1.81)
const chapelBreadth=12*ft, chapelLength=15*ft
for(const s of sides) {
  watergate.box(2.36*s,4.89,-12.36,2.83,9.77,7.01,foot,past)
  watergate.box(2.89*s,4.61,-11.61,2.4,9.58,3.02,stone,past)
  watergate.box(3.36*s,4.86,chapelFloor-.41,3.06,9.69,18.83,stone,past)
  watergate.box(4.82*s,4.86,13.14,.52,9.68,.26,cap,past)
  watergate.box(4.53*s,4.86,13.64,.73,9.69,.76,stone,past)
  watergate.box(3.37*s,-.076,1.69,.26,.121,1.76,dark,past)
  watergate.box(3.37*s,-.076,7.63,.26,.121,1.58,dark,past)
  watergate.box(4.11*s,.24,-9.03,1.07,1.61,10.11,foot,past)
}
watergate.box(0,1.65,base-.48,2.38,4.77,.48,foot,past)
watergate.arch(0,2.02,base+2.26,2.41,4.16,1.08,stone,past)
watergate.box(0,4.62,base+3.34,2.74,9.21,1.43,stone,past)
watergate.jambs(0,-.08,base,2.32,base+2.26,1.02,trim,past)
// Stop short of the solid drum. The door closes the visible landing.
const risers=7, riser=.205, tread=.32, first=3.72
const landing=base+risers*riser
for(let j=0;j<risers;j++) {
  watergate.box(0,first+j*tread,base-.71,2.13,tread+.01,.71+(j+1)*riser,j%2?cap:foot,past)
}
watergate.box(0,5.99,base-.73,2.13,.44,.73+landing-base,foot,past)
watergate.add('door',0,6.014,landing,1.79,.13,1.837,metal,past)
for(const s of sides) watergate.box(.866*s,5.984,landing,.17,.21,1.919,foot,past)
for(const z of [.31,1.43]) watergate.box(0,5.936,landing+z,1.57,.051,.114,steel,past)
watergate.box(0,4.77,chapelFloor-.37,4.01,9.61,.37,trim,past)
watergate.wall(-1.84,1.84,.905,1.81,chapelFloor,1.27,
  [[0,2.18,-3.72,-1.32,1.12]],stone,past)
watergate.jambs(0,-.061,-3.72,2.27,-1.32,1.11,trim,past)
for(const u of [-.52,.52]) {
  watergate.box(u,.78,-3.72,.079,1.71,2.53,trim,past)
  watergate.arch(u,.53,-1.62,.99,1.3,.81,trim,past)
}
watergate.box(0,.78,-3.72,.14,1.91,3.16,cap,past)
watergate.box(0,1.76,-3.72,2.19,.07,2.64,['glass','#a7ad9d'],past)
glazing.push(pane([...watergate.xy(0,1.76),grade-1.38],watergate.a+180,2.18,.06,1.12))
shrine.box(0,chapelLength+.28,chapelFloor,chapelBreadth,.56,6.24,foot,past)
shrine.box(0,.87,chapelFloor,1.77,.72,.97,trim,past)
watergate.box(0,4.46,.76,4.08,8.91,.51,stone,past)
watergate.wall(-1.88,1.88,.77,1.53,1.21,7.24,
  [[0,1.49,3.39,5.11,.69]],stone,past)
watergate.wall(-1.88,1.88,.77,1.53,7.24,13.61,
  [[0,1.39,8.51,10.43,.77]],stone,past)
for(const z of [3.39,8.51]) watergate.box(0,.71,z,.17,1.62,2.49,trim,past)
watergate.box(0,4.46,13.35,9.24,9.2,.41,lead,past)
watergate.box(0,.46,13.34,9.88,.92,.99,stone,past)
teeth(watergate,-4.91,4.91,.42,14.28,past,2.27)
for(const s of sides) {
  const f=watergate.sub(4.51*s,0,90)
  teeth(f,1.74,9.31,0,14.28,past,2.21)
}

// Outer yard. Timber stabling, barn and a court building follow the
// relationships in the surveys. Frontage lengths and spacing are proposals.
const yard=gate.sub(0,-56.87)
for(const s of sides) {
  yard.box(2.31*s,0,-1.92,.27,4.32,5.75,wood,past)
  yard.box(3.52*s,0,0,2.21,4.28,3.81,plaster,past)
  yard.box(4.61*s,0,-1.92,.23,4.63,5.75,wood,past)
  yard.rake([2.26*s,-2.18,2.21],[.81*s,-2.18,3.46],.23,.21,oak)
  yard.rake([2.26*s,2.18,2.21],[.81*s,2.18,3.46],.23,.21,oak)
}
yard.box(0,0,3.46,9.48,4.55,.44,wood,past)
yard.add('roof',0,0,3.86,10.18,5.48,2.47,slate,past)
for(const [u,w,roof] of [[-13.81,18.36,2.81],[14.72,20.02,3.63],[30.21,10.91,4.07]]) {
  const f=yard.sub(u,0)
  f.box(0,0,-3.71,w,7.29,7.53,plaster,past)
  f.add('roof',0,0,3.79,w+.96,8.27,roof,u<23?oak:slate,past)
  for(const s of sides) {
    f.box(0,s*3.68,3.61,w+.29,.17,.27,wood,past)
    f.box(0,s*3.68,2.31,w,.16,.16,wood,past)
    for(let i=-2;i<=2;i++) {
      const q=i*w/5
      f.box(q-w*.099,s*3.69,-.33,.16,.17,4.11,wood,past)
      if(i===0||s<0&&i%2===0) f.add('door',q,s*3.71,-.15,w*.124,.157,2.41,wood,past)
      if(s<0||i%2!==0) f.box(q,s*3.68,2.59,.86,.17,.69,dark,past)
    }
  }
}
const dove=yard.sub(-21.09,12.61)
dove.drum(0,0,-3.62,1.87,8.22,wood,past).sides=5
dove.add('cone',0,0,4.59,4.26,4.26,2.43,oak,past).sides=5
for(let i=0;i<5;i++) dove.sub(0,0,i*72+36).box(1.52,0,3.57,.07,.34,.42,dark,past)
// Group the roofs beyond the yard. No present-day property is represented.
for(const [x,y,a] of [[-55,28,8],[-53,48,13],[-41,68,22],[-73,11,-2],
  [-50,-11,-15],[-23,85,14],[16,89,-5],[-78,71,12],[-53,93,-7]]) {
  const f=frame(x,y,a),z=level(x,y)
  f.box(0,0,z-5,14.72,7.22,10.33,plaster)
  f.add('roof',0,0,z+5.31,15.43,7.84,3.11,slate)
  f.box(-4.44,1.62,z+5.06,.91,1.21,3.88,foot)
}
for(const x of [-15,17]) {
  box(x,65,-2.16,15.26,9.18,6.82,foot,now)
  world.add('roof',x,65,4.63,15.92,9.71,3.39,slate,now)
  for(const s of sides) for(const u of [-4,0,4]) {
    box(x+u,65+s*4.59,1.85,1.13,.13,1.55,['glass','#63717a'],now)
  }
  box(x-Math.sign(x)*5.36,65,7.12,.91,1.21,1.53,foot,now)
  world.add('door',x,60.39,-.25,1.51,.19,2.02,wood,now)
}

function view(key,eye,look) {
  const raise=([x,y,z])=>[x,y,z+grade].map(round)
  return {key,eye:raise(eye),look:raise(look)}
}
const views=[
  view('dee',[104.1,-48.07,58.11],[13,.71,1.92]),
  view('yard',from(yard,1.34,-14.72,1.81),from(yard,-.18,1.17,2.35)),
  view('chequers',from(gate,-30.67,-29.75,19.41),from(gate,-2.11,-23.98,2.74)),
  view('lion',from(gate,-.19,-18.31,9.36),from(gate,-.06,-15.93,8.41)),
  view('barriers',from(gate,.22,3.78,1.73),from(gate,.04,-2.21,2.06)),
  view('cobbles',[-2.21,3.41,29.23],[.24,-.71,1.48]),
  view('steps',from(stair,-9.84,-1.27,2.41),from(stair,-1.91,-.02,3.47)),
  view('plate',from(hall,8.52,-2.81,5.72),from(hall,3.13,-3.31,5.07)),
  view('account',from(high,1.51,-4.56,5.52),from(high,1.48,-1.47,4.71)),
  view('stalls',from(hall,13.52,-5.13,-4.09),from(hall,7.52,-3.53,-4.44)),
  view('channel',from(watergate,-1.09,-17.18,-6.52),from(watergate,.11,.21,-7.04)),
  view('door',from(south,9.37,-4.58,-2.46),from(south,10.32,-1.66,-2.42)),
  view('park',from(park,-8.46,-43.8,2.8),from(park,1.56,-14.9,.55)),
  view('quarry',from(south,8.87,-42.81,1.49),from(south,7.49,-2.74,-.21))
]

// Sample the triangle grid and the simple solids in both eras. Use the
// actual three-dimensional ray rather than only the plan distance.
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

function clear(point,label) {
  assert(point[2]-grade>level(...point),label+' under terrain')
  const hit=parts.find(p=>contains(point,p))
  assert(!hit,label+' in '+JSON.stringify(hit))
}
for(const {key,eye,look} of views) {
  for(let i=-7;i<16;i++) clear(eye.map((x,j)=>x+(look[j]-x)*i/20),key)
}
// Check the four barriers and yard, both flights, hall and undercroft.
function test(f,u,v,h,label,includeToday=true) {
  const pos=from(f,u,v,h+grade)
  assert(level(...pos)<h,label+' below ground')
  const hit=parts.find(q=>(includeToday||q.phase!==now)&&contains(pos,q))
  assert(!hit,label+' obstructed at '+[u,v,h])
}
for(let j=0;j<=260;j++){
  const d=j/4
  for(const u of [0,.73,-.73]) test(gate,u,-d,1.71,'gate line')
  for(const u of [-1.49,0,1.49]) {
    const gap=.02-level(...gate.xy(u,-d))
    assert(gap>.11,'ground in entrance paving')
    if(d>=main&&d<=rear) assert(gap>8,'second bridge crosses high ground')
    if(d>=front&&d<approach-3) assert(gap>.54,'first crossing')
  }
}
for(let j=0;j<=19;j++){
  for(const u of [-.41,.41]) {
    test(stair,-6.26+j*.289,u,(j+1)*floor/19+1.71,'stair')
    test(south,door+u,1.18+j*.185,sill+(j+1)*(-sill/18)+1.65,'south opening',false)
  }
  test(hall,j*.71,-4.49,stable+1.67,'stalls')
  test(high,1.43,-2.11+j*.21,floor+1.73,'chamber door')
}
// Headroom from the river mouth to the upper landing. Test both edges
// of each tread. The top of a tread must be supported, with no masonry
// on the walking line until the door itself.
for(const u of [-.53,0,.53]) {
  for(let j=0;j<36;j++) {
    for(const dz of [.033,.58,1.18,1.81]) test(watergate,u,j*.1,base+dz,'river entrance')
  }
  for(let j=0;j<=risers;j++) {
    const top=base+Math.min(j+1,risers)*riser
    const vList=j===risers?[5.846,5.89]:[-.142,0,.142].map(t=>first+tread*j+t)
    for(const v of vList) {
      const below=from(watergate,u,v,grade+top-.024)
      assert(parts.some(p=>p.phase===past&&contains(below,p)),'missing river tread')
      for(const dz of [.036,.61,1.14,1.61,1.82]) test(watergate,u,v,top+dz,'water stair',false)
    }
  }
  for(const dz of [.21,.96,1.64]) {
    const p=from(watergate,u,6.014,grade+landing+dz)
    assert(parts.some(q=>q.type==='door'&&contains(p,q)),'unseated iron door')
    assert(!parts.some(q=>q.type==='column'&&contains(p,q)),'iron door behind east drum')
  }
}
// No elevated water strip may enter the walkway in front of the iron door.
for(const strip of parts.filter(p=>p.material==='water')) {
  for(let i=-9;i<=9;i++) for(let j=0;j<=65;j++) {
    assert(!contains(from(watergate,i*.1,j*.1-.6,grade+base+.01),strip),
      'water above river threshold')
  }
}
// Sample the modern crossing from the quarry bottom to the path.
const bankParts=parts.filter(p=>p.phase!==past&&p.at[1]>19)
for(let j=0;j<=104;j++) {
  const d=main+.25*j
  for(const u of [-2.53,0,2.53]) {
    const [x,y]=gate.xy(u,-d)
    for(let z=level(x,y)+.02;z<-.32;z+=.16) {
      assert(bankParts.some(p=>contains([x,y,z+grade],p)),'hollow bank at '+[u,d,z])
    }
  }
}
// Transform sample points on the ramp itself. Pitch acts about the
// centre of the bottom face before rotation in plan.
{
  const {at:[x,y,z],size:[w,d,h],rotate,pitch}=stableRamp
  const f=frame(x,y,rotate), angle=pitch*rad
  for(let j=0;j<=120;j++) for(let k=-8;k<=8;k++) {
    const u=(j/120-.5)*w
    const p=f.xy(u*Math.cos(angle)-h*Math.sin(angle),d*k/16)
    const top=z-grade+u*Math.sin(angle)+h*Math.cos(angle)
    const gap=top-level(...p)
    assert(gap>0,'grass through stable ramp at '+p)
    if(j===120) assert(gap<.09,'stable ramp ends too high')
    if(j%3===0&&k%4===0&&Math.abs(k)<5) test(world,...p,top+1.8,'stable approach',false)
  }
}
function visible(key,mark,phase=past) {
  const {eye,look}=views.find(v=>v.key===key)
  const [x,y,z]=mark.map((p,i)=>p-eye[i])
  const [a,b,c]=look.map((p,i)=>p-eye[i])
  assert(Math.abs(Math.atan2(y*a-x*b,x*a+y*b))<17*rad,key+' horizontal framing')
  assert(Math.abs(Math.atan2(z,Math.hypot(x,y))-Math.atan2(c,Math.hypot(a,b)))<18*rad,key+' vertical framing')
  const visible=parts.filter(p=>!p.phase||p.phase===phase)
  for(let j=1;j<60;j++) {
    const pos=eye.map((p,k)=>p+(mark[k]-p)*j/60)
    assert(pos[2]>level(...pos)+grade && !visible.some(p=>contains(pos,p)),key+' hidden')
  }
}

visible('chequers',from(gate,0,-(front+approach)/2,grade+.07))
visible('chequers',from(gate,0,-(main+rear)/2,grade+.07))
visible('lion',from(relief,0,-.46,grade+7.98))
visible('lion',from(gate,0,-3.97,grade+.09),now)
visible('steps',from(hall,12.28,.91,grade+5.91))
for(const x of [-1.83,1.13]) visible('plate',from(board,x,.27,grade+floor+1.11))
visible('plate',from(high,1.43,.39,grade+5.27))
visible('account',from(high,1.43,0,grade+5.41))
visible('channel',from(watergate,0,-.19,grade-7.36))
visible('channel',from(watergate,0,-3.11,grade+tide+.04))
visible('channel',from(watergate,0,first-.18,grade+base+.15))
visible('door',from(south,door,-.1,grade-2.81),now)
visible('quarry',from(south,drain,-.11,grade-3.51),now)
// Test the chosen control readings. They are not surveyed dimensions.
assert(Math.abs(entry.length-15.5448)<.001 && Math.abs(rooms-6.7056)<.001)
assert(Math.abs(span-6.096)<.001 && Math.abs(bridgeWidth-3.048)<.001)
assert(Math.abs(square-9.144)<.001 && Math.abs(main-12.192)<.001)
assert(Math.abs(rise-2.1336)<.001)
assert(drums.length===5 && drums[0][1]>0 && drums[2][0]<0 && drums[4][0]>0)
assert(Math.abs(chapelBreadth-3.6576)<.001 && Math.abs(chapelLength-4.572)<.001)
assert(E[0]-SW[0]>23.9 && E[0]-SW[0]<24.2)
assert(Math.abs(level(0,0)+10)<1.13 && level(...watergate.xy(0,-2))<tide)
assert(!parts.some(p=>p.phase!==past && p.type==='column' && p.at[2]>grade-10 && p.size[2]>6))
assert(views.length===14 && parts.length<=1500,`${parts.length} parts`)
const dir = new URL('../../sites/holt/',import.meta.url)
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(ch=>ch.key),views.map(v=>v.key))
const data={finish:'castle',ground:'#799354',terrain:true,parts,glazing,views,groves}
checkTerrain(terrain)
checkScene(data,chapters)
for (const [name,record] of [['terrain.json',terrain],['scene.json',data]]) {
  const json=JSON.stringify(record).replaceAll('},{','},\n{')+'\n'
  const file=new URL(name,dir)
  if (process.argv.includes('--check')) {
    assert(readFileSync(file,'utf8').replaceAll('\r\n','\n')===json,name+' needs regenerating')
  } else writeFileSync(file,json)
}
console.log('Holt', parts.length, 'parts,', views.length, 'views')
