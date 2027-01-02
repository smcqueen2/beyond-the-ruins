// Aberystwyth Castle, around 1290. Run with Node 24 in the repository root.
// Read sites/aberystwyth/README.md for the dimensional conflicts and choices.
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

const stone=['coursed','#92908a','#b1aba1'], foot=['coursed','#6d7170','#88867b']
const core=['stone','#78776d','#a0998c'], block=['stone','#878272','#b9aa94']
const trim=['stone','#ad9f86','#dfc194'], cap=['stone','#82826e','#b8ae96']
const oak=['timber','#a07550'], wood=['timber','#6a432a']
const metal=['metal','#4c4540'], steel=['metal','#838681']
const dark=['stone','#323530','#4a4539'], coal=['plaster','#262727']
const slate=['slate','#5c676a'], lead=['metal','#657377'], plaster=['plaster','#eadbc4']
const shore=['rock','#454c4c'], grass=['grass','#8b8c4e']
const worn=['path','#b19b7e'], dirt=['earth','#958062']
const sea=['water','#416f78'], gold=['metal','#ae844e']
let seed=1277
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
// Local independent fit to the long and short spans, using the 200 ft
// bars in Hughes and the 100 m checks in Core Maps 1–3. See site notes.
const NW=[-44.72,.88], N=[6.54,60.61], S=[19.42,-75.1]
const ni=[1.18,38.84], wi=[-31.33,.17], si=[16.04,-43.32]
const southwest=[-6.89,-26.76], southeast=[29.94,-30.03]
const westSide=line(N,NW), innerSide=line(ni,wi)
const great=frame(34.22,-4.36,95.1)
const townGate=great.sub(0,-8.85)
const innerJoin=great.xy(12.37,14.66)
const southJoin=great.xy(-12.75,10.82)
const outerJoin=townGate.xy(-7.21,5.45)
// Allow the radial distance to the exposed tower foot before measuring
// along the curtain to the trench and the near edge of the projection.
const towerFoot=4.36, projection=1.067, span=1.283
const main=frame(...N,-62.9)
const butt=main.xy(towerFoot+27.13,0)
const section=towerFoot+14.33
const bend=[32.97,14.37]
const turn=[bend,[35.32,11.06],[37.47,7.77],townGate.xy(7.29,4.88)]
const seaDoor=innerSide.sub(innerSide.length*.645,0)
const seaward=line(NW,N)
// Carry the passage's normal to its intersection with the outer line.
const [dx,dy]=seaDoor.xy(0,1).map((v,i)=>v-[seaDoor.x,seaDoor.y][i])
const at=((seaDoor.x-NW[0])*dy-(seaDoor.y-NW[1])*dx)/
  (Math.cos(seaward.a*rad)*dy-Math.sin(seaward.a*rad)*dx)
const seaGate=frame(...seaward.xy(at,0),seaDoor.a)
// The short outer bastions project ahead of the return wall. The
// gradients are illustrative, including the climb to the inner gateway.
const quay=seaGate.sub(0,-2.02)
const northWestRise=-1.42
const bridges=[
  {f:townGate,length:11.41,landing:-1.71,d:8.61,z:0},
  {f:quay,length:9.32,landing:-2.04,d:5.58,z:northWestRise}
]
const levels=[N,butt,...turn,townGate.xy(7.4,2.12),townGate.xy(-7.37,2.14),
  outerJoin,southeast,S,NW]

// Rock and ditch. The stated drop is local to the investigated section.
// Keep the corresponding rock plane level near this part of the NE face.
const rockDatum=-1.94, bottom=rockDatum-1.35
const smooth=n=>clamp(n)**2*(3-2*clamp(n))
function terrainAt(x,y) {
  let inside=false, ds=1e6
  for(let j=0;j<levels.length;j++) {
    const [a,b]=levels[j], [u,v]=levels[(j+1)%levels.length]
    if((b>y)!==(v>y)&&x<a+(y-b)*(u-a)/(v-b)) inside=!inside
    const k=clamp(((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2))
    ds=Math.min(ds,(x-a-k*(u-a))**2+(y-b-k*(v-b))**2)
  }
  const d=Math.sqrt(ds)*(inside?-1:1)
  const wave=Math.cos(x*.33-y*.17)*.24+Math.sin(.45*x+.76*y)*.18+Math.cos(x*.73-y*.56)*.11
  const fold=.9*Math.sin(.13*x+.08*y)+.71*Math.cos(.073*x-y*.11)+wave
  const town=smooth((x-32)/7)*smooth((7.4-Math.abs(y+4-(x-34)*.09))/4)
  const western=smooth((-x-11)/24)*smooth((1-y)/8)
  const north=smooth((y-51)/13)
  const slope=1-smooth((d+7)/6.4)
  const ditch=smooth((d-1.11)/2.61)*(1-smooth((d-5.47)/3.13))
  const local=1-smooth((Math.hypot(x-15,y-44)-6)/7)
  const cut=ditch*(1-western)
  // Traverse from the flat hall and gateway through sloping outer ground.
  let h=-.039*slope+(rockDatum+town*1.76-1.06*north)*(1-slope)
  h-=cut*(1.35+(1-local)*(.48+wave))
  const open=smooth((d-7.1)/10)
  const high=smooth((x-81)/65)
  const cliffs=4.98*Math.cos(x*.033+y*.076)+3.82*Math.sin(.044*y-.036*x)+2.5*fold
  const country=-2.24+.47*fold+high*(16+cliffs)
    -4.62*smooth((y-28)/40)-3.77*smooth((-y-59)/37)
  h=h*(1-open)+open*country
  h+=.13*wave*smooth(d/3)*(1-local)
  // Continue the hollow across each gate approach. Feather the sides
  // into the banks, leaving the landing at the height of the path.
  for(const {f,length,landing,d,z} of bridges) {
    const a=f.a*rad, l=x-f.x, r=y-f.y
    const u=l*Math.cos(a)+r*Math.sin(a), v=r*Math.cos(a)-l*Math.sin(a)
    if(Math.abs(u)>8 || v<-length-4 || v>d+6) continue
    const flank=1-smooth((Math.abs(u)-3.12)/4.73)
    const hollow=smooth((-v-.36)/2.39)*smooth((length+v-.31)/2.69)
    const slope=f===quay?Math.max(0,v-d)*.395:0
    const lid=z+.095+(landing-z-.095)*clamp(-v/length)+slope
    const cut=lid-.19-.22*smooth((length+v)/2.1)-1.83*hollow
    const width=smooth((v+length+2.85)/1.91)*(1-smooth((v-d-2.47)/3.43))
    h-=Math.max(0,h-cut)*flank*width
  }
  // A rocky headland with a wider apron around the modern memorial.
  const south=(-y-75)*.84
  const seaEdge=Math.max(-x-108-.19*y,.83*y-.62*x-141,-y*.78-x*.63-82,
    .83*y-.71*x-136,south-.36*x-25, .89*y-.63*x-135)
  const green=smooth((-x-36)/34)*smooth((y-18)/29)
  h=h*(1-.44*green)-4.3*green
  const plain=1-smooth((Math.hypot(x+75,y-67)-9)/14)
  h=(1-plain)*h+plain*(-4.63)
  const parade=smooth((y-41)/31)*smooth((-x-4)/28)
  h+=.38*fold*parade
  const eastShore=y*.98-x*.86-77
  const edge=Math.max(seaEdge+fold, Math.min(eastShore, y+.9*x-74+fold))
  const crag=.1+wave+.18*Math.sin(y*1.8)
  const coast=smooth((edge+18)/14)
  const fall=Math.max(.001,(grade+h)*(1-coast)+coast*(.7+crag))
  return fall*(1-smooth((edge+5)/8))*smooth((160-Math.max(Math.abs(x),Math.abs(y)))/12)
}
const size=257, step=1.25
const terrain={
  crs:'LOCAL:1',east:0,north:0,datum:0,size,step,
  source:'Illustrative local surface at Castle Point. Hughes 1904, pp. 318–320 informs one ditch section. See sites/aberystwyth/README.md.',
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
box(0,0,-grade-.17,1450,1460,.91,sea)
// Tree clumps follow the town approach and the inland hills, scarce at the point.
const groves=[
  [34,38,6,4],[52,21,7,5],[52,-37,11,4],[32,-56,8,6],[35,48,6,4],
  [66,73,12,5],[68,19,11,5],[73,-36,12,7],[56,-78,17,7],[68,-108,17,7],
  [52,-93,13,7],[103,63,24,6],[97,37,15,6],[120,90,31,8],[130,124,36,9],
  [117,-37,27,6],[137,-72,29,7],[126,-110,33,8],[143,31,29,6],
  [137,-6,24,7],[111,-85,32,7],[87,106,23,8],[-25,61,5,4],[-35,-53,8,4]
]

// Porth Mawr. Frame coordinates follow the two passages from town to court.
// The flanking rooms are deliberately undivided. See Ashbee, 2021, fig. 17.
const length=18.5, radius=5.89, offset=7.26, threshold=.095
const ward=11.97, outerTop=7.16
function raisedGate(f,u,v,z,w,h) {
  const pitch=w/10
  for(let j=-4;j<=4;j++) f.box(u+j*pitch,v,z,.107,.121,h,wood,past)
  for(const dz of [.29,h*.45,h-.21]) f.box(u,v,z+dz,w,.143,.12,metal,past)
}
function leaves(f,w,v,z,h) {
  for(const s of sides) {
    f.add('door',s*(w/2-.19),v+w/4,z,w*.5,.147,h,oak,past,90)
    for(const d of [z+h*.73]) {
      f.box(s*(w/2-.091),v,d-.04,.18,.25,.21,metal,past)
      f.box(s*(w/2-.279),v+w/5,d,.07,w*.4,.118,metal,past)
    }
    f.box(s*(w/2-.12),v-.17,z,.27,.32,h+.02,trim,f===great?past:both)
  }
}
// A faceted half-round exterior is tangent to both straight flanks.
// Keep the chamber inside the curve open from the long room and retain
// selected loops as true cuts. Heavy torn haunches replace complete drums today.
function beak(f,R,t,z,h,wallTopAt,rich=false) {
  const n=rich?9:5
  const w=2*R*Math.tan(Math.PI/(2*n))+.051
  for(let i=-(n-1)/2;i<=(n-1)/2;i++) {
    const q=f.sub(0,0,i*180/n).sub(0,-R+t/2)
    const high=wallTopAt(i)
    const slit=i===0 || (rich && Math.abs(i)===3)
    const lightZ=z+2.02
    if(rich && slit && high<lightZ) {
      q.box(0,0,z-1.41,w,t,high-z+1.41)
      q.wall(-w/2,w/2,0,t,high,h,[[0,.16,lightZ,lightZ+1.24]],stone,past)
    } else {
      q.box(0,0,z-1.41,w,t,high-z+1.41)
      q.box(0,0,high,w,t,h-high,stone,past)
    }
    if(i%2===0) {
      q.box(0,-.13,high-.16,w*.85,t*.82,vary(.35,.73),core,now,vary(-7,7)).pitch=round(vary(-8,11))
      q.box(0,-.5*t+.36,h,w*.87,.72,.86,stone,past)
    }
    if(rich) {
      q.box(0,-t/2,h-1.28,w,.22,.21,trim,past)
      if(i===0) {
        q.box(0,-t/2,h-3.99,.87,.09,1.81,trim,past)
        q.box(0,-t/2-.064,h-3.85,.53,.086,1.47,dark,past)
      }
    }
  }
}
for(const s of sides) {
  const axis=s*offset, g=great.sub(axis,radius)
  beak(g,radius,2.19,-.37,ward,i=>.7+.44*Math.sin(i*1.77+s)+(s===1&&i>1?2.14:0),true)
  // Open mouths between terminals and the passage. The passage walls
  // thicken into the projecting towers without narrowing the central lane.
  great.box(s*2.77,4.07,-1.22,1.83,3.47,2.51,foot)
  great.box(s*2.77,4.07,1.29,1.83,3.47,ward-1.29,stone,past)
  const flank=great.sub(axis,0,90)
  const side=s===1?4.13:.92
  const rear=s===1?16.66:length
  flank.box((rear+5.23)/2,-s*4.79,-1.84,rear-5.23,2.2,side+1.84)
  flank.wall(5.27,rear,-s*4.79,2.2,side,ward,[[7.49,1.11,5.78,7.22,.62],[13.36,1.21,6.13,7.31,.67]],stone,past)
  crest(flank,5.45,rear-.24,-s*4.79,2.18,side,2.59,1)
  flank.box((rear+5.35)/2,-s*4.84,ward-1.19,rear-5.35,1.96,.19,trim,past)
  teeth(flank,5.76,rear,-s*5.46,ward)
  // Chamber door and flanking slit face the carriageway.
  const entry=s>0?12.18:11.37
  const cuts=[[6.94,.29,1.28,2.61],[entry,1.48,threshold,2.13,.79]]
  flank.wall(4.18,length,s*4.49,1.84,-1.28,3.16,cuts,stone,past)
  flank.box(11.41,s*4.49,3.16,14.27,1.84,1.27,stone,past)
  flank.jambs(entry,s*5.39,threshold,1.45,2.13,.82,trim,past)
  for (const [l,r,z] of [[4.18,6.81,.68],[7.11,entry-.74,1.31],[entry+.74,length,.87]]) {
    flank.box((l+r)/2,s*4.49,-.87,r-l,1.84,z+.87,foot,now)
    crest(flank,l,r,s*4.49,1.84,z,1.77,.61)
  }
  great.box(axis,11.46,-.42,7.79,11.94,.515,dirt)
  great.drum(axis,radius,-.39,3.82,.473,dirt)
  // Loops in the court-facing wall. Take the stair well off the back corner.
  great.wall(axis-5.16,axis+(s>0?3.36:5.16),17.54,1.92,-.93,3.98,
    [[axis-.83,.28,1.28,2.64],[axis+.83,.28,1.28,2.64]],stone,s>0?both:past)
  if(s<0) great.box(axis,17.54,-1.37,10.32,1.92,2.13,foot,now)
  great.wall(axis-5.16,axis+5.16,17.54,1.92,3.98,ward,[
    [axis,1.59,5.34,7.01,.92]
  ],stone,past)
  great.box(axis,17.3,8.52,4.91,.32,.23,trim,past)
  great.box(axis,18.58,5.09,1.88,.49,.26,trim,past)
  great.box(axis,18.52,5.34,.132,.29,2.34,trim,past)
  great.drum(axis,radius,4.13,4.07,.3,oak,past)
  great.drum(axis,radius,8.1,4.07,.29,oak,past)
  great.drum(axis,radius,10.68,5.31,.27,lead,past)
  great.add('cone',axis,radius,10.94,10.41,10.41,1.67,slate,past).sides=12
  const stair=great.sub(s*11.92,17.96)
  const top=s>0?5.81:1.22
  if(s<0) stair.ring(0,0,-1.18,2.04,top+1.18,1.05,stone)
  else {
    // Leave a true entry to the winding remnant on the court side.
    stair.ring(0,0,-1.18,2.04,1.27,1.05,foot)
    stair.ring(0,0,2.68,2.04,top-2.68,1.05,stone)
    const door=stair.sub(0,0,17)
    for(let j=1;j<8;j++) {
      const q=door.sub(0,0,j*45)
      if(j===1||j===7) {
        q.box(0,1.73,.09,1.55,.52,2.62)
        q.box(0,1.31,.09,.61,.52,2.62)
      } else q.box(0,1.49,.09,1.71,1.09,2.62)
    }
    door.jambs(0,1.95,.09,1.39,1.91,.73,trim)
    door.arch(0,1.29,1.91,1.32,1.06,.77,stone)
  }
  stair.ring(0,0,top,2.04,13.17-top,1.05,stone,past)
  stair.drum(0,0,13.16,2.14,.22,trim,past)
  stair.add('cone',0,0,13.36,4.41,4.41,2.32,slate,past).sides=12
  if(s>0) {
    stair.drum(0,0,-.19,.21,top+.66,block)
    for(let j=0;j<6;j++) {
      const q=stair.sub(0,0,47+j*30)
      q.box(.64,0,.094+j*.19,.98,.61,.19,block)
    }
  }
  for(let j=0;j<2;j++) stair.box(0,2.04,2.94+j*3.41,.18,.1,1.31,dark,j===0&&s>0?both:past)
  great.box(s*1.94,2.7,.02,.24,.41,3.71,trim,past)
  great.box(s*1.86,3.08,.09,.17,.23,3.17,dark,past)
}
great.box(0,10.38,-.18,3.91,17.41,.274,block)
for (const [a,b] of [[1.85,2.96],[3.29,9.71],[9.71,16.3],[16.3,18.51]]) {
  great.arch(0,(a+b)/2,2.92,4.37,b-a,1.49,stone,past)
  great.box(0,(a+b)/2,4.41,4.33,b-a,.42,foot,past)
}
for(const v of [1.83,10.66,18.49]) {
  great.jambs(0,v,threshold,3.84,2.82,1.51,trim,past)
  for(const s of sides) {
    great.drum(s*1.73,v,.14,.109,2.64,block,past)
    great.box(s*1.75,v,2.71,.42,.44,.18,trim,past)
  }
}
raisedGate(great,0,3.1,2.55,3.7,3.99)
leaves(great,3.74,3.56,.11,2.93)
leaves(great,3.74,16.44,.12,2.88)
for (const v of [2.29,17.54]) {
  great.wall(-2.77,2.77,v,v<5?1.29:1.92,4.41,ward,[[0,1.5,5.72,7.19,.84]],stone,past)
  great.box(0,v,5.72,.14,v<5?1.38:1.99,2.03,trim,past)
}
// Lead strips over the two short shoulders where the rounded fronts
// return to the wall across the passage.
for(const s of sides) {
  great.box(s*3.37,3.24,10.69,2.69,3.11,.36,lead,past)
  great.box(s*2.76,2.56,5.66,.37,1.35,2.91,block,past)
}
great.box(0,10.51,4.43,22.71,13.62,.28,oak,past)
great.box(0,10.51,8.11,22.71,13.62,.29,oak,past)
great.box(0,10.61,10.69,24.56,14.72,.36,lead,past)
great.add('roof',0,11.58,10.96,25.31,11.72,2.11,slate,past)
great.box(0,11.58,12.98,25.38,.34,.19,lead,past)
teeth(great,-10.52,10.52,18.19,ward)
for(const s of sides) {
  great.box(s*11.42,12.51,11.64,1.42,1.38,2.76,stone,past)
  great.box(s*11.42,12.51,14.4,1.64,1.62,.21,trim,past)
}

// Smaller paired bastions at the east and the more exposed northwest gate.
// A thin modern bridge follows each opening across the dry hollow.
function outer({f,length,landing,d,z}) {
  const coastal=f===quay, h=coastal?5.6:outerTop
  const R=coastal?2.46:3.13, off=R+1.34
  for(const s of sides) {
    const u=s*off
    const tall=(coastal?s<0:s>0)
    beak(f.sub(u,0),R,1.87,z-.67,h,i=>z+.47+(tall?1.6:0)+.29*Math.sin(i*1.91),false)
    const a=tall?h-2.88:z+.83
    f.box(u,d/2,z-2.85,R*2,d,a-z+2.85,stone)
    f.box(u,d/2,a,R*2,d,h-a,stone,past)
    crest(f,u-R,u+R,d/2,d,a,1.88,.83)
    f.box(u,d/2,h-.71,R*2+.06,d+.08,.19,trim,past)
    f.box(u+s*(R-.36),d/2,h-.51,.74,d,.52,stone,past)
    teeth(f,u-R,u+R,d-.38,h)
    f.box(u,d+.02,z+.11,1.31,.09,1.97,dark,tall?both:past)
    f.arch(u,d+.02,z+2.07,1.46,.21,.62,trim,tall?both:past)
    f.drum(u,0,h-.49,R-.37,.21,lead,past)
  }
  f.arch(0,d*.46,z+2.76,3.25,d+.36,1.46,stone,past)
  f.box(0,d*.46,z+4.22,3.28,d+.36,h-z-4.22,stone,past)
  f.jambs(0,-.37,z+.06,2.94,z+2.73,1.47,trim,past)
  f.box(0,-.27,h-.58,3.39,.71,.64,cap,past)
  f.box(0,-.31,h,1.32,.71,.82,stone,past)
  f.box(0,-.17,h-1.66,.2,.13,.77,dark,past)
  f.box(0,d/2+.04,z-2.66,3.14,d+.26,2.746,foot)
  f.box(0,d*.5,z+.075,2.73,d,.021,worn)
  for(const s of sides) f.box(s*1.38,.72,z+.07,.17,.21,3.13,trim,past)
  const endLevel=level(...f.xy(0,-length))
  const floor=landing
  const eyeHeight=z+.095
  f.box(0,-length,endLevel-2,3.32,2.27,floor-endLevel+2,foot)
  for(const [phase,surf,width] of [[past,oak,2.89],[now,wood,1.97]]) {
    f.rake([0,0,eyeHeight-.23],[0,-length,floor-.23],width,.24,surf,phase)
    for(const s of sides) {
      const u=s*(width/2-.13)
      f.rake([u,0,eyeHeight-.44],[u,-length,floor-.44],.23,.25,wood,phase)
      f.rake([u,-.52,eyeHeight+.88],[u,-length,floor+.96],.109,.122,surf,phase)
      for(let j=0;j<=3;j++) {
        const r=.05+j*.312
        const p=eyeHeight*(1-r)+floor*r
        f.box(u,-length*r,p-.26,.13,.13,1.24,surf,phase)
      }
    }
  }
  for(const j of [1,2]) {
    const v=-length*j/3
    const t=eyeHeight*(1-j/3)+floor*j/3
    for(const s of sides) {
      const z0=level(...f.xy(.78*s,v))
      f.box(.78*s,v,z0-1.73,.27,.33,t-z0+1.59,wood)
    }
    f.box(0,v,t-.51,2.93,.27,.24,wood)
  }
}
bridges.forEach(outer)

// The secondary inner gate occupies a bowed tower in the northwest curtain.
// Keep the slotted lane in stone. Its upper fittings are lost.
const W=seaDoor
W.box(0,.59,-1.94,3.74,8.26,1.98,block)
W.rake([0,-3.08,-.916],[0,-6.63,northWestRise-.871],2.51,1.03,block,both)
for(const s of sides) {
  W.box(s*2.76,.38,-2.53,3.17,6.44,9.88)
  W.box(s*2.76,.38,7.35,3.17,6.44,2.57,stone,past)
  crest(W,s*2.76-1.55,s*2.76+1.53,.31,6.41,7.35,1.74,1.13)
  W.box(s*2.88,-2.79,-2.62,2.83,1.78,8.4,stone,both,-s*27)
  W.box(s*2.88,-2.79,5.78,2.83,1.78,4.14,stone,past,-s*27)
  W.box(s*1.18,-1.26,.076,.146,.214,3.18,dark)
  W.box(s*1.18,1.48,1.17,.13,.37,.28,dark)
  W.box(s*1.14,.22,1.16,.08,.18,1.07,foot)
}
for(const [a,b] of [[-3.45,-2.5],[-2.17,-1.48],[-1.09,3.64]]) {
  W.arch(0,(a+b)/2,2.35,2.93,b-a,1.49,stone)
  W.box(0,(a+b)/2,3.84,2.97,b-a,.82,stone)
}
// L, Exterior. Build a pointed order on either side of the interrupted
// barrel. The facets approximate the profile rather than individual stones.
for(const v of [-3.39,3.62]) for(const s of sides) {
  W.box(s*1.28,v,.02,.36,.79,2.12,trim)
  W.rake([s*1.1,v,2.1],[s*.99,v,2.69],.81,.38,trim,both)
  W.rake([s*1,v,2.65],[s*.65,v,3.15],.8,.38,trim,both)
  W.rake([s*.66,v,3.13],[-s*.042,v,3.539],.816,.38,trim,both)
}
W.box(0,-3.03,4.64,3.84,1.26,1.13,stone)
W.box(0,2.85,4.63,3.17,1.48,1.18,stone)
W.wall(-1.66,1.66,-3.03,1.26,5.76,9.92,[[0,1.16,5.81,7.48,.74]],stone,past)
W.wall(-1.66,1.66,2.85,1.48,5.81,9.92,[[0,1.29,5.91,7.56,.76]],stone,past)
W.box(0,.09,9.25,8.04,6.51,.27,lead,past)
for(const y of [-3.24,3.18]) teeth(W,-3.87,3.87,y,9.92)
W.drum(-4.03,.36,-2.4,1.89,10.78).sides=8
W.drum(-4.03,.36,8.38,1.89,2.77,stone,past).sides=8
W.add('cone',-4.03,.36,11.15,4.19,4.19,2.05,slate,past).sides=8
for(const z of [2.91,5.84,9.08]) W.box(-4.03,-1.5,z,.17,.11,1.01,dark,z>8?past:both)
raisedGate(W,0,-1.27,2.18,2.4,3.46)
leaves(W,2.48,1.75,.08,2.39)

// Curtain sections are followed clockwise. The positive face looks out.
function course(f,a,b,deep,top,lo,adds=true) {
  const width=b-a
  const thick=deep?2.4:1.67
  const base=deep?-1.77:-7.6, shoulder=deep?-1.01:-1.37
  const z=deep?8.88:5.36
  assert(width>.22 && top>base && top<=z)
  const u=(a+b)/2
  if(top<-.9) f.box(u,0,base,width+.31,thick,z-base,stone,past)
  else {
    f.box(u,0,base,width+.31,thick,top-base)
    f.box(u,0,base-.072,width+.41,thick+.35,shoulder-base+.07,foot)
  }
  if(z>top && top>=-.9) f.box(u,0,top,width+.3,thick,z-top,stone,past)
  if(width>3.31 && top>.035) crest(f,a,b,0,thick,top,lo*1.28,Math.min(.81,.34+top*.21))
  if(!adds) return
  f.box(u,thick/2-.26,z-.73,width+.19,.82,1.25,stone,past)
  if(top>.53) f.box(u,thick/2-.25,z-1.11,width+.28,.91,.42,cap,past)
  teeth(f,a,b,thick/2-.25,z+.52,past,deep?3.61:3.45)
}
function run(start,end,deep,top,step=2.64,detail=true) {
  const f=line(start,end)
  course(f,0,f.length,deep,top,step,detail)
}
const end=towerFoot+27.13
course(main,3.1,9.5,false,rockDatum+6.25,1.97)
course(main,9.5,17.45,false,1.11,2.49)
course(main,17.45,end,false,-.83,2.59)
const offsetButt=.835+projection-.7
main.box(end+span/2,offsetButt,-5.18,span,1.4,5.76,stone)
main.box(end+span/2,offsetButt,.58,span,1.4,4.95,stone,past)
// Hughes H04 D lay just beyond the projection. Model a broken,
// curved inner face without deciding which ward it came from.
const fallD=main.sub(end+1.52,4.87,-22)
for(let i=-2;i<=2;i++){
  const q=fallD.sub(0,3.61,14*i).sub(0,-3.61)
  const z=level(...q.xy(0,0))
  const h=[1.13,1.88,1.69,2.22,1.14][i+2], tilt=[10,7,-17,9,-15][i+2]
  q.box(0,0,z-.66,1.21,1.91,h+.075,core,now,-i*2).pitch=tilt
  q.box(0,.81,z-.48,1.01,.62,h-.23,stone,now).pitch=tilt-5
}
run(butt,bend,false,-.83,2.82)
// Short linked sections turn around the projecting northern wing.
for(let j=0;j<3;j++) run(turn[j],turn[j+1],false,.71+j*.57,2.9)
run(outerJoin,southeast,false,-.24,3.32)
run(southeast,S,false,-1.51,2.73)
const cliff=line(S,NW)
course(cliff,0,16.15,false,1.47,2.17)
course(cliff,16.15,cliff.length-24,false,-.87,2.81)
course(cliff,cliff.length-24,cliff.length,false,-1.95,3.66)
course(seaward,0,at-5.31,false,-1.88,3.76)
course(seaward,at+5.31,at+11.61,false,1.37,2.04)
course(seaward,at+11.61,seaward.length-14,false,-.73,2.35)
course(seaward,seaward.length-14,seaward.length-3.1,false,2.51,2.35)
const innerNE=line(ni,innerJoin)
course(innerNE,0,innerNE.length-12,true,-1,3.42)
course(innerNE,innerNE.length-12,innerNE.length,true,1.53,2.28)
const back=line(wi,ni)
course(back,0,back.length*.355-3.91,true,.41,2.29)
course(back,back.length*.355+4.01,back.length,true,-1,2.44)
run(si,southwest,true,1.87)
run(southwest,wi,true,.77)
// Three-quarter exposed drums. Inner corners are less secure. The missing
// seaward outer corner is restrained to a return, with no matching round tower.
function crown(x,y,r,t,h,survival,accent=false) {
  const z=h-1.28
  drum(x,y,-5.56,r+.29,4.65,foot)
  ring(x,y,-.91,r,survival+.91,t,stone)
  ring(x,y,survival,r,h-survival,t,stone,past)
  ring(x,y,z,r+.12,.23,.95,cap,past)
  drum(x,y,h-.87,r-.33,.32,oak,past)
  world.add('cone',x,y,h-.55,(r-.69)*2,(r-.69)*2,r*.49,slate,past).sides=12
  const angle=vary(-21,25)
  for(let i=0;i<7;i++) {
    const q=frame(x,y,360*i/7+angle)
    q.box(0,-r+.4,h,1.46,.83,.88,stone,past)
    if(i%3===1) q.box(0,-r,h-3.76,.19,.13,1.41,dark,past)
    if(accent || i%3===1) {
      q.box(0,-r+t*.53,survival-.13,r*.67,t*.84,vary(.53,accent?1.98:1.02),core,now,vary(-7,7)).pitch=round(vary(-10,10))
    }
  }
}
crown(...ni,4.19,2.07,10.74,.92)
crown(...wi,4.07,2.22,11.67,1.89,true)
crown(...si,3.88,1.91,10.41,.47)
crown(...southwest,3.23,1.74,9.72,.63)
crown(...southeast,2.42,1.24,5.97,.36)
crown(...S,3.38,1.79,7.14,3.54,true)
// Inner western tower. Keep the six upright facets on the existing
// drum. The fracture across the exposed core is illustrative. Each
// row gives the height control, direction of fall and horizontal run.
const tooth=[[1.94,35,.91],[3.88,53,.82],[5.57,49,.93],
  [6.77,0,0],[5.25,-54,.91],[3.26,-36,.97]]
const startTooth=parts.length
for(const [i,[h,pitch,run]] of tooth.entries()) {
  const t=frame(...wi,i*15-144)
  const top=1.74+h+.33
  if(!pitch) {
    // A narrow bed of loose stone preserves the original high point.
    t.box(0,-3.1,1.74,1.17,1.99,h-.46,stone,now)
    t.box(-.06,-3.1,top-.88,.77,1.52,1.01,core,now,-9).broken=true
    continue
  }
  const a=pitch*rad, rise=run*Math.abs(Math.tan(a)), depth=rise*Math.cos(a)+.14
  // Pitch pivots about the lower face. Offset the sloping piece so
  // its lip stays on this bed and its back seats in the next facet.
  const u=Math.sign(pitch)*(run/2-.56)+depth*Math.sin(a)
  t.box(0,-3.1,1.74,1.17,1.99,top-rise+.042-1.74,i===2||i===4 ? block : stone,now)
  t.box(u,-3.01,top-rise/2-depth*Math.cos(a),run/Math.cos(a),1.76,depth,core,now).pitch=pitch
}
// Test the rounded geometry, including the joint between adjacent
// facets. A clear underside here would read as floating masonry.
const beds=parts.slice(startTooth).filter((_,i)=>i%2===0)
for(const [i] of tooth.entries()) {
  const cap=parts[startTooth+2*i+1]
  const [x,y,z]=cap.at, [w,d]=cap.size
  const f=frame(x,y,cap.rotate), a=(cap.pitch||0)*rad
  for(let j=0;j<=50;j++) for(let k=0;k<=50;k++) {
    const u=w*(j/50-.5), v=d*(k/50-.5)
    const point=[...f.xy(u*Math.cos(a),v),z+u*Math.sin(a)]
    assert(beds.some(b=>contains(point,b)),'West tower cap outside its bed')
  }
}

// The surviving northern drum. Its cross loop is a void through a facet,
// with a broader damaged shoulder in the modern face. Compare castle.webp.
const loop=frame(...N,-79)
const R=4.02, thickness=2.11
drum(...N,-8,towerFoot,5.96,foot)
drum(...N,-2.04,R+.28,1.61,foot)
drum(...N,-.43,R,.88,stone)
drum(...N,1.96,R-.77,.19,oak,past)
const facet=2*R*Math.tan(Math.PI/16)+.046
for(let i=-7;i<=8;i++) {
  const f=loop.sub(0,0,22.5*i).sub(0,-R+thickness/2)
  const h=5.54+.69*Math.sin(i*.78+.22)+.81*Math.cos(i*1.41)
  if(i===0) {
    const a=facet/2
    f.box(0,0,.43,facet,thickness,2.13)
    f.wall(-a,a,0,thickness,2.56,3.36,[[0,.31,2.56,3.36]])
    f.wall(-a,a,0,thickness,3.36,3.73,[[0,1.41,3.36,3.73]])
    f.wall(-a,a,0,thickness,3.73,h,[[0,.31,3.73,4.75,.12]])
    f.box(0,-.92,3.25,.95,.28,.11,trim,past)
  } else if(Math.abs(i)===1) {
    // Two overlapping leaves of masonry follow the narrower internal
    // circumference. A full-width prism here would clip the cross arms.
    f.box(0,-.71,.43,facet,thickness-.71*2,h-.43)
    f.box(.31*i,.32,.43,facet-.62,thickness-.64,h-.43)
  } else if (Math.abs(i)>=6) {
    // Split the inward face of the same solid wall from the outer face.
    // Suggest the shade behind the cross loop, leaving the full cut open.
    f.box(0,-.058,.43,facet,thickness-.116,h-.43)
    f.box(0,(thickness-.116)/2,.43,facet,.116,h-.43,dark)
  } else f.box(0,0,.43,facet,thickness,h-.43)
  f.box(0,-.05,h-.08,facet*.81,1.6,vary(.19,.54),core,now,vary(-6,6)).pitch=round(vary(-6,6))
  f.box(0,0,h,facet,thickness,7.48-h,stone,past)
  if(i%2===0) f.box(0,-.63,7.48,1.6,.86,.83,stone,past)
}
ring(...N,6.76,R+.16,.21,.93,trim,past)
drum(...N,6.81,3.21,.18,oak,past)
world.add('cone',...N,6.99,6.38,6.38,2.59,slate,past).sides=12

// Fit the southern range along the inside of the southeast wall.
// One working reading, southwest of the great gate, allows a clear 15 x 6 m hall.
const hall=line(si,southJoin), h0=5.41, h1=h0+15, centre=(h0+h1)/2
hall.box(hall.length/2,0,-1.61,hall.length+.29,2.4,2.13)
crest(hall,0,hall.length,0,2.4,.52,2.89,.61)
const outerLights=[[7.29,1.25,1.27,3.12,.81],[16.46,1.16,1.32,3.12,.81]]
hall.wall(0,hall.length,0,2.4,.52,8.88,outerLights,stone,past)
for(const [x,w,sill,t,h] of outerLights)
  glazing.push(pane([...hall.xy(x,-.63),grade+sill],hall.a+180,w,t-sill,h))
hall.box(hall.length/2,-.83,8.88,hall.length,.77,.58,stone,past)
teeth(hall,0,hall.length,-.83,9.46)
for(const x of [7.29,16.46]) {
  hall.box(x,1.21,1.12,1.51,.31,.16,trim,past)
  hall.box(x,-.63,1.27,.106,.23,2.39,trim,past)
  for(const s of sides) hall.box(x+.55*s,.72,1.3,.134,.83,1.8,oak,past)
}
hall.box(centre,4.21,-.21,15.17,6.27,.27,dirt)
for(const s of sides) {
  const u=centre+s*8.04
  hall.box(u,4.23,-.54,1.08,6.33,1.04)
  hall.box(u,4.23,.5,1.08,6.33,4.81,stone,past)
  hall.add('roof',u,4.23,5.31,1.08,6.47,2.75,stone,past)
  hall.rake([centre,4.23+s*3.82,4.97],[centre,4.23,8.22],17.39,.24,slate)
  hall.rake([centre,4.23+s*3.72,4.79],[centre,4.23,8.06],16.98,.24,wood)
}
hall.box(centre,4.23,8.27,17.45,.27,.19,lead,past)
for(const u of [6.47,9.98,13.53,17.05]) {
  hall.box(u,4.23,4.89,.31,6.66,.36,wood,past)
  hall.box(u,4.23,5.25,.21,.23,2.93,wood,past)
  for(const s of sides) hall.rake([u,4.23+s*3.39,5.17],[u,4.23,7.82],.25,.22,oak)
}
const innerLights=[[6.24,1.76,1.26,3.22,.97],[11.74,1.67,1.09,3.21,1.05]]
hall.wall(3.18,20.36,7.75,1.09,-.52,5.43,[...innerLights,[17.45,1.98,0,2.36,1.24]],stone,past)
for(const [x,w,sill,t,h] of innerLights)
  glazing.push(pane([...hall.xy(x,7.92),grade+sill],hall.a,w,t-sill,h))
for(const [a,b] of [[3.18,16.44],[18.46,20.36]]) {
  hall.box((a+b)/2,7.75,-.66,b-a,1.09,1.02,foot,now)
  crest(hall,a,b,7.75,1.09,.36,2.54,.27)
}
hall.jambs(17.45,8.32,.06,1.92,2.33,1.22,trim,past)
const fire=hall.sub(11.78,1.22,180)
fire.box(0,-.31,.034,3.32,1.12,.117,foot)
fire.box(0,-.043,.147,2.09,.16,1.88,dark,past)
for(const s of sides) {
  fire.box(s*1.2,-.31,.111,.34,.76,1.84,trim,past)
  fire.box(s*1.2,-.44,1.94,.49,.97,.23,block,past)
  fire.box(s*.32,-.37,.147,.96,.21,.226,wood,past,s*13)
  fire.drum(s*.82,-.51,.146,.055,.42,metal,past)
}
fire.box(0,-.51,2.13,3.01,1.13,.44,trim,past)
fire.box(0,-.54,2.57,3.22,1.24,.19,block,past)
fire.box(0,-.23,2.76,2.91,.56,.84,stone,past)
fire.rake([0,-1.11,2.74],[0,-.19,3.86],2.98,.24,trim)
fire.box(0,.71,7.71,2.16,1.72,3.88,stone,past)
fire.box(0,.71,11.59,2.39,1.91,.31,trim,past)
const table=hall.sub(10.27,5.37)
for(const u of [-3.19,3.19]) {
  table.box(u,0,.06,.21,1.21,.11,oak,past)
  table.box(u,0,.17,.19,.25,.63,wood,past)
  table.box(u,0,.8,.21,1.08,.09,oak,past)
  table.box(u,.95,.06,.16,.37,.44,wood,past)
}
table.box(0,0,.29,6.57,.129,.102,wood,past)
table.box(0,0,.89,7.72,1.06,.093,oak,past)
table.box(0,.95,.5,7.22,.37,.077,oak,past)
for(const u of [-3.02,-1.37,.44,2.76]) {
  table.drum(u,.14,.983,.18,.032,wood,past)
  table.ring(u-.27,.23,.983,.077,.151,.021,gold,past)
}
table.drum(1.17,-.18,.983,.152,.251,['stone','#aa6536'],past)
table.ring(1.17,-.18,1.234,.085,.113,.035,['stone','#a36335'],past)

// A few broken curved stretches give the eye an inside and an outside.
// The pair of flat planes inside suggests a faceted room. Their exact falls,
// as well as the provenance of each mass, remain open to interpretation.
function broken(x,y,a,width,h,tilt) {
  const f=frame(x,y,a),z=level(x,y)
  const R=width*1.6
  for(let i=-2;i<=2;i++) {
    const q=f.sub(0,R,i*8.9).sub(0,-R)
    const l=width*.31
    const t=h*(.84+.18*Math.cos(i*1.91)+.12*i)
    const u=level(...q.xy(0,0))
    q.box(0,.11,u-1.03,l,width*.42,t+1.12,core,now).pitch=round(tilt+i)
    q.box(0,-width*.16,u-.36,l*.94,width*.13,t+.21,stone,now).pitch=round(tilt+i)
    if(i%2===0) q.box(.04,-.04,u+t-.12,l*.91,width*.29,.32,block,now,-13).pitch=round(tilt+4)
  }
  for(const i of sides) f.box(i*width*.17,width*.22,z-.43,width*.36,.39,h*.87,foot,now,-i*19)
}
broken(-26.34,.24,128,3.74,1.61,-11)
broken(31.12,17.44,-107,3.57,2.11,7)
broken(2.89,44.81,-34,2.83,1.37,-13)
for(const [x,y] of [[-23.66,-3.6],[-25.8,2.43],[-27.75,4.33],[22.43,33.54],[30.73,16.88],[2.36,42.71],[-5.42,-22.71],[-15.38,-9.4]]) {
  box(x,y,level(x,y)-.38,vary(.87,1.67),vary(.6,1.27),vary(.57,1.09),core,now,vary(0,180)).pitch=round(vary(-16,16))
}

// Stones in the inner ward. Refer to G rather than counting county names.
// Taller slabs are inlaid with a separate face. No invented inscriptions.
const circle=frame(-9.61,-3.44,26)
for(let i=0;i<11;i++) {
  const f=circle.sub(0,0,360*i/11).sub(0,-7.29+vary(-.29,.29))
  const h=vary(1.37,2.03), w=vary(.74,1.12)
  const t=round(vary(-6,6))
  const m=i%3===0?['rock','#6b6963']:i%3===1?['rock','#88857f']:['rock','#878577']
  f.box(0,0,-.22,w,.52,h+.22,m,now).pitch=t
  f.box(-t*.029,0,h-.13,w*.82,.44,vary(.21,.46),m,now).pitch=round(vary(-17,21))
}
for(const [u,v,a] of [[-3.41,-2.92,-6],[-4.23,-8.86,11],[3.19,-8.81,-12]]) {
  circle.box(u,v,-.26,.93,.53,1.81,core,now,a).pitch=a/2
}
for(const i of sides) circle.box(i*.71,0,-.27,.51,1.14,1.02,shore,now,i*8)
circle.box(0,0,.72,2.17,1.47,.56,core,now,-4)
circle.box(.03,-.16,1.27,1.88,1.12,.132,foot,now,-5)

// Unlettered massing of the seaward memorial. Avoid reproducing the sculptures.
const plinth=frame(-75,67,18)
const monument=level(-75,67)
for(let i=0;i<5;i++) plinth.box(0,0,monument-2.4,14.82-i*1.52,14.82-i*1.52,2.53+i*.29,stone,now)
plinth.box(0,0,monument+1.28,7.5,7.48,1.82,foot,now)
plinth.box(0,0,monument+3.09,7.81,7.81,.44,trim,now)
plinth.box(0,0,monument+3.51,6.16,6.16,1.05,stone,now)
plinth.box(0,0,monument+4.55,6.56,6.54,.41,cap,now)
for(let i=0;i<4;i++) {
  plinth.add('column',0,0,monument+4.93+i*3.41,4.35-i*.48,4.35-i*.48,3.41,stone,now).sides=8
  plinth.add('column',0,0,monument+8.13+i*3.41,4.58-i*.48,4.58-i*.48,.25,trim,now).sides=8
}
plinth.add('column',0,0,monument+18.57,3.81,3.81,.46,foot,now).sides=8
plinth.drum(0,0,monument+19.03,.87,.73,cap,now)
const bronze=['metal','#506357']
plinth.drum(0,0,monument+19.76,.44,2.05,bronze,now)
for(const s of sides) plinth.rake([0,0,monument+20.89],[s*1.67,.14,monument+22.81],.41,.32,bronze,now)
plinth.drum(0,0,monument+21.81,.25,.52,bronze,now)
plinth.box(0,-4.19,monument+.99,1.95,1.91,2.44,foot,now)
plinth.drum(0,-4.21,monument+3.43,.61,2.19,bronze,now)

// Town streets and waterfront. Short returns indicate the town wall
// connections. Modern roofs and an outline of the Old College frame the view
// from the surviving north loop without attempting a streetscape survey.
function townWall(a,b) {
  const f=line(a,b)
  f.box(f.length/2,0,-10.21,f.length+.41,1.81,13.72,stone,past)
  f.box(f.length/2,-.49,3.45,f.length+.47,.84,.86,stone,past)
}
townWall(S,[48,-101])
townWall(N,[34,55.11])
townWall([34,55.11],[94,106])
townWall([48,-101],[116,-99])
for(const [x,y,a] of [[83,-16,10],[78,16,13],[107,21,19],[114,-11,9],[99,-43,18],[87,45,19],[115,-78,12],[121,5,18]]) {
  const f=frame(x,y,a)
  const z=level(x,y)
  f.box(0,0,-11,12.41,6.4,z+14,stone,past)
  f.add('roof',0,0,z+3,13.52,7.41,3.61,['earth','#a48758'],past)
  f.box(0,0,-12,20.43,8.31,z+19.92,plaster,now)
  f.add('roof',0,0,z+7.9,21.21,8.82,3.41,slate,now)
  for(const s of sides) f.box(s*7.1,.84,z+9.12,.81,1.34,3.11,foot,now)
  for(const i of [-1,1]) f.box(i*6.46,y>0?-4.14:4.14,z+4.34,1.36,.09,1.91,['glass','#506477'],now)
}
const college=frame(49.1,92.45,49)
college.box(0,0,-13,42.51,11.47,20.48,trim,now)
college.add('roof',0,0,7.43,43.58,12.17,4.04,slate,now)
for(let i=-2;i<=3;i++) {
  college.add('roof',i*6.41,.11,6.92,13.28,5.83,4.84,stone,now,90)
  for(const j of [-1,1]) college.box(i*6.41+j*1.21,5.79,-2.46,.79,.32,8.84,['glass','#4b6068'],now)
}
college.drum(-19.14,4.98,-11,3.22,20.11,trim,now)
college.add('cone',-19.14,4.98,9.11,7.12,7.12,7.87,slate,now)
college.box(11.41,-4.11,-11,7.79,7.66,23.1,stone,now)
college.box(11.41,-4.11,12.08,8.18,8.09,.41,cap,now)
for(const side of sides) for(const j of sides) college.drum(11.41+side*3.17,-4.11+j*3.19,12.41,.81,2.09,trim,now)
// Worn approaches. The court well is marked on both of Hughes's plans.
// Give it an illustrative early curb, without assuming an exposed ruin.
const well=frame(1.69,-14.56,-9)
well.ring(0,0,-.22,1.23,1.02,.29,core,past)
well.ring(0,0,.8,1.31,.21,.43,trim,past)
well.drum(0,0,-.101,.947,.127,dark,past)
for(const side of sides) well.box(.87*side,0,.07,.16,.21,2.08,wood,past)
well.box(0,0,2.09,2.43,.27,.17,oak,past)
well.drum(0,0,1.01,.025,1.08,wood,past)
great.box(0,26.57,-.32,3.75,16.61,.37,worn,past)
great.box(0,25.12,-.26,2.17,13.51,.278,worn,now)
great.box(0,1.04,-.57,2.61,5.76,.637,worn)
great.box(7.27,14.72,.026,8.71,1.61,.08,worn,now)

// A few thin ledges along the intertidal edge. Their centres follow the
// computed triangles instead of hovering on the projected water plane.
for(const [x,y] of [[-72,-24],[-85,-2],[-101,23],[-106,55],[-94,73],[-77,87],[-18,-69],[-35,-53]]) {
  for(let i=-1;i<=1;i++) {
    const u=x+vary(-3,3),v=y+i*4.41,z=level(u,v)
    if(z>-6) continue
    const w=vary(6.1,11.32),h=vary(1.39,1.94)
    box(u,v,z-1.22,w,2.13,h,shore,both,vary(51,86)).pitch=round(vary(-8,8))
  }
}
// Mark the cross passage with an open door and a chest against
// the jambs in the northern room. Furnishings indicate scale only.
function chest(f,x,y,z,a=0) {
  const q=f.sub(x,y,a)
  q.box(0,0,z,1.46,.69,.56,wood,past)
  q.box(0,0,z+.56,1.49,.73,.076,oak,past)
  for(const s of sides) q.box(.53*s,0,z,.07,.76,.65,metal,past)
  q.box(0,-.35,z+.46,.17,.053,.12,metal,past)
}
chest(great,10.13,11.43,.095,-90)
chest(hall,5.27,3.44,.06,90)
for(const s of sides) {
  const f=great.sub(offset*s,0)
  for(const u of [-2.92,2.92]) f.box(u,15.41,.095,.39,1.89,.47,trim,past)
}
// The truncated pier sits beyond the modern college in a compressed bay.
const pier=frame(9.09,114.25,-10)
pier.box(0,0,-7.03,91,7.91,.71,wood,now)
for(let j=-42;j<=42;j+=16.8) for(const s of sides) pier.drum(j,3.34*s,-12,.19,5.04,metal,now)
pier.box(41.46,0,-11.96,7.31,8.14,5.03,foot,now)

function view(key,eye,look) {
  const raise=([x,y,z])=>[x,y,z+grade].map(round)
  return {key,eye:raise(eye),look:raise(look)}
}
const from=(f,u,v,h)=>[...f.xy(u,v),h]
const views=[
  view('point',[114,-158,128],[1,-3,2.21]),
  view('borough',from(townGate,7.88,-28.13,9.97),from(townGate,.54,3.43,3.89)),
  view('bend',from(main,16.94,8.37,3.11),from(main,32.15,.94,-.17)),
  view('porth',from(great,-28.7,-19.54,21.43),from(great,-4.91,6.21,6.64)),
  view('leaves',from(great,-.37,-.91,1.84),from(great,.01,7.64,2.01)),
  view('stairs',from(great,8.81,28.89,2.29),from(great,11.53,18.29,3.11)),
  view('board',from(hall,19.01,4.62,1.61),from(hall,16.81,4.405,1.68)),
  view('gathering',[8.24,-22.93,6.93],[-8.11,-5.03,1.97]),
  view('fragments',[-16.97,6.73,4.24],[-26.57,.81,2.88]),
  view('smallgate',from(W,.18,8.55,1.78),from(W,.04,3.18,2.1)),
  view('crossing',from(quay,-.88,-15.12,.31),from(quay,-.31,-.45,1.31)),
  view('parade',from(loop,.36,-19.47,4.22),from(loop,-1.76,-3.77,3.86))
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
function through(f,a,b,z) {
  for(let j=0;j<=250;j++) {
    const v=a+(b-a)*j/250
    clear(from(f,0,v,z(v)+grade),'passage '+round(v))
  }
}
through(great,-28,21,()=>1.73)
through(W,-23,6,v=>1.71+Math.max(-1.42,Math.min(0,(v+3.4)*.41)))
for(let i=0;i<=30;i++) {
  const v=-4.14+i*.081
  for(const [u,z] of [[0,4.01],[.42,3.54],[-.42,3.54]]) clear(from(loop,u,v,z+grade),'north loop')
}
// Reject even shallow grass intrusions, including at the outer stringers.
for(const {f,length,landing,d,z} of bridges) {
  for(let j=0;j<=240;j++) {
    const v=-length+(length+d)*j/240
    const top=z+.095+(landing-z-.095)*clamp(-v/length)
    for(let i=-15;i<=15;i++) {
      assert(level(...f.xy(i*.1,v))<top-.15,'Ground fouls deck or passage at '+v)
    }
  }
}
// A pitched box starts at its lower face. The exposed stone surface at
// the top is offset from it by thickness times the secant of the pitch.
for(let j=0;j<=88;j++) {
  const v=-6.96+3.49*j/88, slope=1.375/3.55
  const top=(v+6.63)*slope+1.03*Math.hypot(1,slope)-2.291
  for(let i=-13;i<=13;i++) assert(level(...W.xy(i*.1,v))<top-.15,'Grass on west ramp')
}
// Keep the high inner gate visible above its outer neighbour, the
// cups in the same field as the hearth and the early well in the court.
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
visible('borough',from(great,0,1.79,grade+10.6))
visible('borough',from(townGate,0,-6,grade-.81))
visible('board',from(table,2.49,.23,grade+1.108))
visible('board',from(fire,0,-1.08,grade+2.23))
visible('gathering',from(well,0,0,grade+1.62))
visible('gathering',from(circle,0,0,grade+1.32),now)
visible('crossing',from(W,0,-3.6,grade+3.2),now)
visible('parade',from(loop,0,-4.04,grade+3.47),now)
// Internal checks of adopted controls and assumptions, not survey claims.
assert(Math.abs(Math.hypot(butt[0]-N[0],butt[1]-N[1])-towerFoot-27.13)<.001)
assert(Math.abs(level(...main.xy(section,0))-rockDatum)<.08)
assert(Math.abs(level(...main.xy(section,4.4))-bottom)<.13)
assert(Math.abs(N[1]-S[1]-136)<2 && Math.abs(ni[1]-si[1]-83)<2)
assert(S[0]-N[0]>10 && S[0]-N[0]<14)
assert(Math.abs(span-50.5*.0254)<.001 && Math.abs(projection-3.5*.3048)<.001)
assert(Math.abs(great.x-wi[0]-66)<1 && Math.abs(great.xy(0,length)[0]-wi[0]-46)<2)
assert(Math.abs(townGate.xy(0,-3.13)[0]-NW[0]-90)<2)
assert(Math.abs(length-18.5)<.01)
assert(Math.abs(Math.hypot(...main.xy(towerFoot,0).map((a,i)=>a-butt[i]))-27.13)<.001)
assert(Math.abs(h1-h0-15)<.001 && Math.abs(7.75-1.09/2-1.2-6)<.01)
const modern=parts.filter(p=>p.phase===now)
assert(modern.some(p=>p.at[0]===-75&&p.at[1]===67))
assert(!parts.some(p=>p.phase!==now&&p.at[0]===-75&&p.at[1]===67))
assert(Math.hypot(W.x-quay.x,W.y-quay.y)>11)
for (const p of parts) {
  // The stones, like the war memorial, should have no early equivalent.
  if(Math.hypot(p.at[0]-circle.x,p.at[1]-circle.y)<7.95 && p.at[2]>=grade-.3 && p.material==='rock') {
    assert(p.phase===now)
  }
}
assert(views.length===12 && parts.length<=1500)
const dir = new URL('../../sites/aberystwyth/',import.meta.url)
const chapters=parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(ch=>ch.key),views.map(v=>v.key))
const data={finish:'castle',ground:'#819051',terrain:true,parts,glazing,views,groves}
checkTerrain(terrain)
checkScene(data,chapters)
for (const [name,record] of [['terrain.json',terrain],['scene.json',data]]) {
  const json=JSON.stringify(record).replaceAll('},{','},\n{')+'\n'
  const file=new URL(name,dir)
  if (process.argv.includes('--check')) {
    assert(readFileSync(file,'utf8').replaceAll('\r\n','\n')===json,name+' needs regenerating')
  } else writeFileSync(file,json)
}
console.log('Aberystwyth', parts.length, 'parts,', views.length, 'views')
