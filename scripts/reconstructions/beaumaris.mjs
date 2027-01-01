import { pane } from './glazing.mjs'
import { setting } from './relief/setting.mjs'
// Beaumaris, late in the building campaign. Run with Node 24 from the repository root.
// See sites/beaumaris/README.md for evidence and the limits of these approximations.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { parseGuide } from '../community/content.mjs'

const glazing=[]
const parts = []
const grade = 1.2
const stone = ['coursed', '#a29e8f', '#b9b4a4']
const base = ['coursed', '#797a68', '#8c887a']
const trim = ['coursed', '#b9a687', '#cfbfa3']
const crest = ['coursed', '#979271', '#b8b2a0']
const lime = ['plaster', '#efe6cf', '#ece2c9']
const ashlar = ['coursed', '#d7cdb8', '#ddd0b5']
const dark = ['plaster', '#24221e']
const water = ['water', '#49736e']
const mud = ['path', '#a49070']
const timber = ['timber', '#735037']
const wood = ['timber', '#946c43']
const iron = ['metal', '#342f29']
const slate = ['slate', '#566063']
const both = 'both', past = 'past', now = 'present'
const sides = [-1, 1]
const radians = Math.PI / 180
const round = v => Math.round(v * 1000) / 1000

// Local courses run left to right. Negative depth is towards the observer.
function face(x, y, bearing = 0) {
  const c = Math.cos(bearing * radians), s = Math.sin(bearing * radians)
  const xy = (u, v) => [x + c*u - s*v, y + s*u + c*v]
  function add(type, u, v, z, w, d, h, finish = stone, phase = both, turn = 0, thickness) {
    const [material, colour, aged] = finish
    const part = {type, at:[...xy(u,v), z+grade].map(round), size:[w,d,h].map(round), material, colour}
    if (phase === both && aged) part.pastColour = aged
    if (phase !== both) part.phase = phase
    if (turn + bearing) part.rotate = round(turn + bearing)
    if (thickness) part.thickness = thickness
    parts.push(part)
  }
  const box = (...p) => add('box', ...p)
  const arch = (...p) => add('arch', ...p)
  const drum = (u,v,z,r,h,f,p) => add('column',u,v,z,2*r,2*r,h,f,p)
  const ring = (u,v,z,r,h,t,f,p) => add('ring',u,v,z,2*r,2*r,h,f,p,0,t)
  const local = (u,v,a=0) => face(...xy(u,v),bearing+a)
  const slit = (u,v,z,h=1.18) => box(u,v,z,.15,.12,h,dark)
  return {add,box,arch,drum,ring,local,slit}
}

const world = face(0,0)
const {box,drum,ring,arch} = world
function run([x,y],[u,v]) {
  return {length:Math.hypot(u-x,v-y), ...face((x+u)/2,(y+v)/2,Math.atan2(v-y,u-x)/radians)}
}

// A pitched member follows the line between two points at the middle of its underside.
function rake(a,b,d,h,finish,phase=past) {
  const [x,y,z]=a, [u,v,t]=b
  box((x+u)/2,(y+v)/2,(z+t)/2,Math.hypot(u-x,v-y,t-z),d,h,finish,phase,Math.atan2(v-y,u-x)/radians)
  parts.at(-1).pitch=round(Math.atan2(t-z,Math.hypot(u-x,v-y))/radians)
}

// A shallow octagon. The southern gate interrupts one facet and the dock cuts the next.
const outline = [[-50,-44],[-1,-56],[50,-44],[54,0],[50,45],[-4,59],[-50,45],[-54,3]]
// A modelled depression following the walls, with a tongue of land for the bridge.
// A single surface under both eras keeps the surviving moat edge registered.
const ramp = v=>Math.max(0,Math.min(1,v))
const strand=x=>-129+.20*Math.min(0,x-10)+4*Math.sin(.034*x)+3*Math.sin(.061*x-.4)
function level(x,y) {
  let dist=Infinity, inside=true
  for (let i=0; i<8; i++) {
    const [u,v]=outline[i], [p,q]=outline[(i+1)%8]
    const dx=p-u, dy=q-v
    const t = ramp(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy))
    if ((x-u)*dy>(y-v)*dx) inside=false
    dist = Math.min(dist,Math.hypot(x-u-t*dx,y-v-t*dy))
  }
  if (inside) return grade-.015
  const noise = Math.sin(x*.27+y*.18)*.47+Math.cos(x*.73-y*.68)*.23+Math.cos(y*.07-x*.09)
  const approach = Math.min((-y-70)/3, (4+Math.max(0,-y-73)*.94-Math.abs(x+13.5))/2,(-x-8)/2)
  const bank = (dist-17+noise)/4
  const mouth = ramp((-y-87)/42)
  const channel = Math.min((-y-53)/3,(10+8*mouth-Math.abs(x+1)+noise*.5)/2.5)
  const bankTop = .97+noise*.16+ramp((dist-28)/90)*(1.6+noise*1.2+Math.sin(x*.039)*1.5)
  const height = Math.max(
    grade*ramp(1-dist/1.64),
    grade*ramp(approach),
    Math.max(.73*ramp((Math.max(Math.abs(x),Math.abs(y))-96)/7),bankTop)*ramp(bank)*(1-ramp(channel))
  )
  // Inferred strand below the supply channel.
  const shore=ramp((y-strand(x)+2*noise)/13)
  return height*shore
}
const size=257, step=1.5
const terrain = {
  crs:'EPSG:27700', east:260712, north:376238, datum:0, size, step,
  source:'Illustrative near banks and moat at Beaumaris around the Cadw reference point.'
}
// Continue the compressed strand into open water. A direct crossfade
// would strand the channel behind a strip of modern dry ground.
setting(terrain,'beaumaris',level,{
  start:138,end:268,level:2.5,
  shape(x,y,far) {
    const reach=ramp((strand(x)+10-y)/20)*ramp((450-Math.max(Math.abs(x),Math.abs(y)))/120)
    return far*(1-reach)-1.6*reach
  }
})
// Sample the centre line of the reconstructed supply route all the way
// out to the strait. The profile indicates continuity, not navigable depth.
for(let r=128+58;r<terrain.size;r++)
  assert(terrain.heights[r*terrain.size+128]<.3,'Blocked channel')
for(const ring of terrain.rings.slice(0,-1))
  assert(ring.heights[640]<.3,'Blocked approach from the strait')
// The same hollow appears as a shallow grass depression where there is no water today.
box(0,0,-grade-.1,176,181,.43,water,past)
box(0,-129,-grade-.1,49,85,.412,water,past)
box(-39.5,1,-grade-.1,97,178,.43,water,now)
box(40,63,-grade-.1,70,50,.41,water,now)
// Keep the two outer water surfaces clear of the dry part of the moat.
box(0,-621.5,-grade-.1,2278,1035,.403,water)
box(621.5,517.5,-grade-.1,1035,1243,.403,water)

// Lower defences. Thin dark marks represent a selection of loops, not a firing survey.
function curtain(a,b) {
  const {length:w,box,slit} = run(a,b)
  box(0,0,-grade,w+.24,1.8,6.35)
  box(0,0,-grade,w+.27,2.08,1.67,base)
  box(0,0,4.88,w+.2,2.22,.32,trim)
  box(0,-.71,5.2,w+.2,.73,.83,crest)
  const n = Math.floor(w/4.2)
  for (let j=1; j<n; j++) {
    const u = w*(j/n-.5)
    if (j%2) slit(u,-.91,.76)
    box(u,-.98,4.52,.39,.35,.39,trim)
  }
}
for (const i of [2,3,5,6,7]) curtain(outline[i],outline[(i+1)%8])
curtain(outline[0],[-18.6,-51.69])
curtain([9,-55],outline[2])
curtain(outline[4],[28,50.7])
curtain([13,54.59],outline[5])

// The two north corners are larger. Their lower floors and joists are interpretive.
function turret(x,y,r,h,dir) {
  drum(x,y,-grade,r+.16,1.74,base)
  ring(x,y,.54,r,h-.9,1.15)
  ring(x,y,h-.36,r+.12,.36,1.31,crest)
  drum(x,y,3.55,r-.98,.16,timber,past)
  for (const a of [-51,0,51]) {
    const f = face(x,y,dir+a)
    f.slit(0,-r,1,1.04)
    f.slit(0,-r,4.59,.91)
    if (!a && r>4) f.box(0,-r+.4,h,1.1,.74,.65,stone,past)
  }
}
for (const s of sides) {
  turret(s*50,45,4.39,8.61,s*141)
  turret(s*50,-44,2.86,7.27,s*43)
  turret(s*52,23,2.32,6.83,s*90)
  turret(s*54.9,s<0?3:0,2.64,7.62,s*90)
  turret(s*52,-21,2.31,7.03,s*90)
}
turret(-4,60.22,3.11,7.66,180)
turret(-28,53.2,2.84,7.41,160)

// Llanfaes. The rear arcades span the open-backed stubs. Never give them north walls.
const north = face(20.5,52.65,165.46)
for (const side of sides) {
  north.box(4.9*side,0,-grade,6,1.88,7.25)
  for (const x of [1.86,7.68]) {
    const d = side>0 && x>7 ? 7.5 : 4.7
    north.box(side*x,-d/2+.37,-grade,1.51,d,7.14)
    north.box(side*x,-d+.54,5.94,1.17,.95,1.17,crest)
    north.slit(side*x,-d+.36,.9)
  }
  north.box(side*4.8,-.98,.32,1.23,.17,2.29,dark)
  north.arch(side*4.8,-3.77,4.62,4.82,1.23,1.42,stone,now)
  north.box(side*1.85,-1,0,.19,.22,5.49,trim)
}
north.arch(0,0,2.6,3.1,1.9,1.78,trim)
north.box(0,0,4.38,3.1,1.9,1.67)
north.add('door',0,-.15,0,2.64,.17,3.55,timber,now)
north.box(0,-.04,3.53,2.85,.44,.73,stone,now)

// Gate Next the Sea. Corbelled heads on angular feet, only one projecting platform.
const sea = face(-13.5,-54)
for (const s of sides) {
  const u=s*4.86, v=s<0?.56:-.44
  sea.box(u,v,-grade,5.83,5.37,5.17,base,both,s<0?-11:4)
  sea.drum(u,v,3.97,3.33,.25,trim)
  sea.ring(u,v,4.22,3.49,4.46,1.47)
  sea.ring(u,v,8.68,3.58,.34,1.6,crest)
  for (let i=-2; i<=2; i++) {
    const t = sea.local(u,v,i*30)
    t.slit(0,-3.49,5.36,1.21)
    t.box(0,-3.05,3.36,.45,.71,.68,trim)
    t.box(0,-3.07,9.02,.89,.71,.69,stone,i===1?both:past)
  }
  sea.box(s*2,.02,-grade,.64,6.08,6.23)
  sea.slit(s*4.7,s<0?-2.22:-3.13,.94)
  sea.box(s*1.63,-3,0,.24,.39,3.1,trim)
  sea.box(s*1.33,-3.01,3.55,.135,.16,.62,iron)
  rake([-13.5+s*1.33,-57.04,3.89],[-13.5+s*1.5,-62.73,.037],.075,.077,iron)
  sea.box(s*1.5,-8.74,.05,.19,.28,.14,iron,past)
}
sea.box(4.88,-4.77,-grade,3.95,4.39,6.07)
sea.box(4.88,-5.03,4.87,4.21,4.04,.26,trim)
for (let i=-1; i<=1; i++) sea.box(4.88+i*1.57,-6.56,5.13,.85,.76,.94)
for (const v of [-2.15,0,2.15]) sea.arch(0,v,3,3.8,1.71,1.2,trim)
sea.box(0,.05,4.2,4.41,6,3.78)
sea.slit(0,-2.99,5.42)
sea.box(0,-3.06,7.62,4.6,.89,.65,crest)
for (let n=-3; n<=3; n++) sea.box(n*.62,-3.09,7.11,.35,.86,.52,trim)
sea.box(0,-5.78,-.32,3.31,6.16,.38,timber,past)
sea.box(0,-13.49,-.32,3.31,9.19,.38,wood,past)
sea.box(0,-8.86,-.21,3.29,.13,.28,iron,past)
for (let j=0; j<4; j++) sea.box(0,-3.21-j*1.59,.056,3.23,.048,.013,wood,past)
sea.box(0,-10.37,-.26,2.75,15.34,.32,wood,now)
for (const side of sides) {
  sea.box(side*1.27,-10.52,.97,.11,15.02,.12,timber,now)
  sea.box(side*1.24,-13.49,-.59,.25,9.38,.35,wood)
  for (let i=0; i<6; i++) {
    sea.box(side*1.27,-3.26-i*2.89,.05,.13,.13,.99,timber,now)
    if (i>1) sea.box(side*1.24,-3.26-i*2.89,-grade,.29,.29,.87,wood)
  }
}
sea.box(0,-19.32,-grade,5.16,3.03,grade,base)
sea.box(0,-.14,-.15,3.3,6.58,.2,base)
sea.box(0,5.52,-.23,3.22,7.56,.26,mud)
box(-9.47,-47.45,-.19,9.7,3.2,.25,mud)

// The unloading door actually opens into the outer ward. A short jetty is conjectural.
for (const x of [-3.54,5.59]) box(x,-55.61,-grade,7.55,1.82,7.11)
arch(.99,-55.61,2.08,1.68,1.82,.68,trim)
box(.99,-55.61,2.76,1.75,1.82,3.15)
box(1,-55.61,5.91,16.8,2.04,.26,crest)
box(1,-55.43,-grade,1.79,2.74,1.23,base)
box(1,-59.5,-.25,4.82,6.48,.26,timber,past)
for (const x of [-.94,2.94]) box(x,-59.49,-.49,.29,6.37,.26,wood,past)
for (const [x,y] of [[2.39,-60.17],[2.55,-59.21],[-.47,-58.34]]) {
  drum(x,y,.01,.362,.89,wood,past)
  for (const z of [.16,.71]) drum(x,y,z,.39,.067,iron,past)
}
box(.68,-61.29,.01,1.11,.63,.48,wood,past,-13)
for (const x of [-1.1,3.1]) for (const y of [-57.1,-62.25]) drum(x,y,-grade,.18,1.56,wood,past)

// A speculative small trader broadside to the landing. Rounded 13.2 by 3.7 m
// from the shorter Magor Pill hypothesis (Redknap & Gifford, pp. 137–139).
// No implication that the Monmouthshire boat visited Ynys Môn.
const oak=['timber','#563821'], cord=['timber','#ae8c5d']
const cx=.35, cy=-64.72
const stations=[[0,1.774,-.18],[2.2,1.63,-.14],[4.34,1.24,.004],[5.66,.72,.2],[6.5,.042,.47]]
for (const s of sides) {
  for (const t of sides) {
    for (let i=1; i<stations.length; i++) {
      const [x,y,z]=stations[i-1], [u,v,w]=stations[i]
      const a=[cx+s*x,cy+t*y,z], b=[cx+s*u,cy+t*v,w]
      // Shift the base along the rake so the sheer lands exactly on
      // the joint above it, and take each end well below the water.
      const h=w+1.07, slope=h*(w-z)/Math.hypot(u-x,v-y,w-z)
      const dx=s*slope*(u-x)/Math.hypot(u-x,v-y)
      const dy=t*slope*(v-y)/Math.hypot(u-x,v-y)
      const drop=Math.sqrt(h*h-slope*slope)
      const lower=([p,q,r])=>[p+dx,q+dy,r-drop]
      rake(lower(a),lower(b),.13,h,timber)
      rake(a,b,.177,.104,wood)
    }
  }
  rake([cx+s*5.76,cy,-.96],[cx+s*6.58,cy,.72],.224,.19,oak)
  rake([cx,cy,6.43],[cx+s*6.52,cy,.58],.052,.052,cord)
}
world.add('column',cx,cy,-1.07,12.02,3.48,.38,oak,past)
for (const i of [-4.58,-2.96,0,2.96,4.58]) box(cx+i,cy,-.32,.29,i===0?3.56:Math.abs(i)>4?2.37:3.1,.138,wood,past)
drum(cx,cy,-.69,.127,7.51,timber,past)
rake([cx-2.97,cy-.17,5.46],[cx+2.97,cy-.17,5.87],.16,.16,wood)
for (const s of sides) {
  rake([cx,cy,5.79],[cx-s*2.95,cy+1.47,-.17],.047,.047,cord)
  rake([cx+s*2.95,cy+1.5,-.14],[1+s*2.1,-62.25,.25],.06,.061,cord)
}
box(cx-1.38,cy+.09,-.69,1.43,1.07,.69,wood,past)
box(cx+1.77,cy-.27,-.69,1.46,1.04,.51,timber,past)

// Gunners Walk. A resurvey published in NPRN 302767 questions the mill.
// Carry the recorded 0.83 m channel right through the projection to the dock.
// Its vertical clearance, sill and position along the spur are illustrative.
const sluiceY=-69.29, waterway=.83
const edgeN=sluiceY+waterway/2, edgeS=sluiceY-waterway/2
box(9.21,-70.95,-.32,3.17,31.11,5.31)
for (const [a,b] of [[-86.505,edgeS],[edgeN,-55.395]]) box(9.21,(a+b)/2,-grade,3.17,b-a,.88,base)
for (const s of sides) {
  box(6.51,sluiceY+s*(waterway/2+1),-grade,3.45,2,.88,base)
  box(10.82,sluiceY+s*.54,-grade,.32,.25,1.61,trim)
}
box(10.81,sluiceY,-.36,.34,1.44,.33,trim)
box(7.83,sluiceY,-grade,6.18,waterway,.24,base)
box(9.21,-70.95,4.99,3.52,31.21,.26,trim)
for (const s of sides) box(9.21+s*1.35,-70.95,5.25,.7,31.21,.96,crest)
for (let j=0; j<9; j++) box(10.81,-58.3-j*3.07,.87,.09,.17,1.21,dark)
ring(7.56,sluiceY,-.32,2.87,5.72,.98)
ring(7.56,-69.29,5.4,2.97,.94,.69,crest)
box(9.21,-83,-grade,4.22,10.6,6.48,base)
box(9.21,-83,5.28,4.72,11.02,1.33)
for (let j=-2; j<=2; j++) box(9.21+j*.87,-88.21,4.55,.46,.78,.74,trim)
box(9.21,-88.3,6.61,4.72,.62,.76,crest)

// Inner circuit. Curtain body and parapet total 11 m, width 4.7 m.
// Model a few surviving teeth on the upper edges, avoiding a complete conjectural crown.
function highWall(a,b) {
  const {box,slit,length:w} = run(a,b)
  box(0,0,-.22,w,4.7,10.12)
  box(0,0,-.18,w,5.02,.88,base)
  box(0,-2.1,9.58,w,.98,.41,trim)
  box(0,-2.16,9.99,w,.82,1.01,crest)
  const n = Math.floor(w/2.27)
  for (let j=1; j<n; j++) {
    const u = w*(j/n-.5)
    box(u,-2.37,9.21,.47,.48,.45,trim)
    if (j%2===1) slit(u,-2.35,5.26)
    if (j%4===2) box(u,-2.16,11,1.31,.77,.49,crest)
  }
  box(0,2.41,.17,1.16,.17,2.23,dark)
  box(0,2.46,2.4,1.47,.23,.32,trim)
}

for (const s of sides) {
  for (const n of sides) {
    highWall([s*32.25,n*(s*n===-1?27.6:6)],[s*32.25,n*(s*n===-1?6:27.6)])
    highWall([s*(s*n<0?12.1:30.94),n*29.55],[s*(s*n<0?30.94:12.1),n*29.55])
  }
}
function greatTower(x,y,dir) {
  const r = 6.47
  drum(x,y,-.09,r+.67,1.08,base)
  drum(x,y,.99,r+.41,1.07)
  drum(x,y,2.06,r+.22,.78)
  ring(x,y,2.84,r,8.14,3.23)
  ring(x,y,10.98,r+.09,.41,3.33,crest)
  drum(x,y,5.02,3.41,.27,timber,past)
  world.add('cone',x,y,10.68,7.19,7.19,1.07,slate,past)
  parts.at(-1).sides=8
  const f = face(x,y,dir)
  f.slit(0,-r,3.16,1.28)
  f.box(0,-r,6.32,1.29,.21,1.67,trim)
  for (const side of sides) f.box(side*.273,-r-.11,6.49,.41,.11,1.35,base)
  f.box(0,-r,6.11,1.55,.44,.24,trim)
  f.box(0,r,0,1.34,.24,2.43,dark)
  f.box(0,r,2.43,1.58,.35,.26,trim)
  for (const a of [11,83,173,290]) f.local(0,0,a).box(0,-5.34,11.39,1.77,1.96,a===173?.86:.34,crest)
}
for (const s of sides) for (const n of sides) greatTower(s*34.53,n*32.32,s*(n<0?44:135))
greatTower(-38.27,0,-90)
for (const side of sides) box(-34,side*5,-.2,8.3,3.09,11.13)
box(-32.25,0,0,4.7,11.74,10.97)

// The barbican is entered from the west. It diverts the route across the line of the gates.
box(.41,-50.43,-.14,11.78,1.68,6.56)
for (const x of [-3.29,.42,4.11]) world.slit(x,-51.29,1.48,1.5)
for (const x of [-3.93,4.78]) box(x,-51.41,5.45,.39,1.04,.34,trim)
box(5.59,-46.02,-.1,1.71,8,6.53)
box(6.46,-47.6,1.48,.11,.22,1.43,dark)
const sideGate = face(-4.35,-47.49,-90)
for (const s of sides) sideGate.box(s*2.28,0,-.15,1.47,1.75,6.6)
sideGate.arch(0,0,2.45,3.21,1.79,1.72,trim)
sideGate.box(0,0,4.17,3.17,1.76,2.28)
for (const s of sides) {
  const phase = s===-1 ? past : both
  for (let j=0;j<6;j++) sideGate.box(1.44*s,-.64,j*.41,.34,.68,.4,trim,phase)
  sideGate.box(1.45*s,-.64,2.4,.54,.84,.18,ashlar,phase)
}
for (let j=0; j<6; j++) box(4.12,-48.94+j*.35,-.11,1.27,.36,.31+.19*j)
box(.3,-47.8,-.12,9.35,3.17,.18,base)
box(0,-36.81,-.14,3.74,19.94,.19,base)

// Gatehouse: parameter v grows towards the inner ward in either orientation.
// Keep the unbuilt half of the south gatehouse at the level of footings.
function gatehouse(northFacing) {
  const f = northFacing ? face(0,0,180) : world
  const h = northFacing ? 15.14 : 10.11
  const r = 5.89
  for (const side of sides) {
    const x = side*7.64
    f.drum(x,-40,-.1,r+.4,1.1,base)
    f.drum(x,-40,1,r+.16,1.04)
    f.ring(x,-40,2.04,r,h-2.38,3.06)
    f.ring(x,-40,h-.34,r+.06,.34,3.18,crest)
    if (northFacing) f.box(x,-31,-.16,11.73,2.14,h+.16)
    else {
      // The unbuilt rear rooms leave the upper doorways exposed.
      f.box(x,-31,-.16,11.73,2.14,4.71)
      f.box(side*3.09,-31,4.55,2.65,2.14,h-4.55)
      f.box(side*9.71,-31,4.55,7.6,2.14,h-4.55)
      f.arch(side*5.16,-31,6.59,1.51,2.14,.67,trim)
      f.box(side*5.16,-31,7.26,1.51,2.14,h-7.26)
    }
    for (const t of sides) f.box(x+t*4.55,-35.61,-.13,2.82,9.13,h+.13)
    f.box(x,-36.16,4.38,6.44,10.11,.17,timber,past)
    f.drum(x,-40,4.38,2.94,.17,timber,past)
    f.slit(x,-40-r,1.62,1.69)
    f.box(x,-40-r,6.29,1.28,.09,1.78,trim)
    f.box(x,-40-r-.06,6.37,.94,.08,1.58,dark)
    f.box(x,-40-r-.13,6.37,.12,.21,1.58,trim,past)
    if (northFacing) {
      f.box(x,-40-r,10.75,.88,.12,1.71,dark)
      f.box(x+side*r,-40,10.21,.13,1.54,2.46,dark)
      f.box(x+side*r,-40,11.66,.24,1.81,.17,trim)
    }
    const back = northFacing ? 11.89 : .94
    f.box(side*12.4,northFacing?-26:-27,-.16,2.27,northFacing?7.98:5.98,back+.16)
    f.box(side*1.84,-26,-.16,.91,7.98,northFacing?4.8:1.13)
    if (northFacing) f.drum(side*13.02,-22,-.06,3.21,back+.43)
    else {
      f.ring(side*13.02,-22,-.06,3.19,.97,1.52,stone)
      f.ring(side*13.02,-22,.91,3.19,.18,1.57,crest)
      f.box(side*6.35,-22,-.04,8.19,2.29,1.06)
      f.box(side*8.41,-29.47,-.07,2.31,1.19,.25,base)
      for (const j of sides) f.box(side*8.41+j*.91,-29.63,.18,.34,.62,.71,trim)
      if (side<0) {
        f.drum(-13.02,-22,-.08,.36,1.51,trim)
        for (let j=0; j<5; j++) {
          const step=f.local(-13.02,-22,j*24-105)
          step.box(.96,0,-.03,1.57,.54,.22+.204*j,stone)
        }
      }
    }
    f.box(side*1.65,-34.48,1.32,.09,.17,1.01,dark)
    f.box(side*1.65,-42.07,.02,.11,2.01,2.88,wood,past)
    for (const z of [.72,2.32]) f.box(side*1.58,-42.07,z,.08,1.88,.13,iron,past)
    for (const z of [.63,1.13]) f.box(side*1.66,-39.63,z,.17,.33,.24,dark)
  }
  // Temporary low coverings over the fore rooms. Keep the unfinished
  // southern guard rooms, missing upper storeys and barbican open.
  for (let j=0;j<4;j++) f.box(0,-39.58+j*2,4.35,4.24,1.48,.19,timber,past)
  f.box(0,-36.57,h-.62,24.18,9.31,.29,timber,past)
  for (const side of sides) f.drum(side*7.64,-40,h-.62,3.04,.29,timber,past)
  f.arch(0,-41.83,2.84,3.97,1.26,1.65,trim)
  f.box(0,-41.77,4.49,4.06,1.21,h-4.49)
  f.box(0,-42.41,5.62,1.1,.16,1.93,dark)
  f.arch(0,-42.44,h-2.19,5.19,1.67,1.72,stone)
  f.arch(0,-31,2.86,3.92,2.14,1.4,trim)
  f.box(0,-31,4.26,3.97,2.14,h-4.26)
  for (let i=0; i<4; i++) {
    const y = -39.58+2*i
    if (!northFacing) f.arch(0,y,2.78,3.92,1.44,1.6,stone)
    else for (const side of sides) f.box(side*1.6,y,2.78,.52,1.03,.37,trim)
  }
  // A raised grille over the passage. Its lower edge and timberwork are conjectural.
  for (let i=-4; i<=4; i++) f.box(i*.34,-40.89,2.72,.12,.12,1.92,timber,past)
  for (const z of [2.97,3.59,4.12]) f.box(0,-40.88,z,z>4?3.89:3.28,.15,.13,timber,past)
}
gatehouse(false)
gatehouse(true)
box(0,31.4,-.13,3.51,22.82,.19,mud)
box(0,-3.08,-.055,4.93,49.17,.071,mud,past)
box(-1.08,17.69,-.054,2.51,4.82,.082,mud,past,27)
box(11.58,2.04,-.057,2.87,23.21,.073,mud,past,78)

// The five bays include a doorway on the west. Light can pass right through in either era.
arch(0,22,2.82,3.4,2.45,1.17,trim)
box(0,22,3.99,3.48,2.45,.92)
// Two elevated lights clear the stone flight. The third, east of the entrance,
// is lower. The actual arrangement of blocking and glazing remains uncertain.
function chamberFront(start,end,holes) {
  let a=start
  for (const [x,z,w,h] of holes) {
    const b=x-w/2
    box((a+b)/2,22,-.04,b-a,2.45,4.95)
    box(x,22,-.04,w,2.45,z+.04)
    box(x,22,z+h,w,2.45,4.91-z-h)
    box(x,20.74,z-.14,w+.41,.34,.14,trim)
    box(x,20.72,z+h,w+.4,.37,.23,trim)
    for (const s of sides) box(x+s*(w+.14)/2,20.73,z,.14,.32,h,ashlar)
    a=x+w/2
  }
  box((a+end)/2,22,-.04,end-a,2.45,4.95)
}
chamberFront(-11.74,-1.62,[[-5.42,3.56,.57,.77],[-3.24,3.56,.59,.77]])
chamberFront(1.62,11.74,[[6.3,1.87,.83,1.08]])
box(0,20.7,4.74,23.61,.34,.25,trim)
for (let i=-2.5; i<3;i++) box(4.39*i,20.68,7.53,1.76,.31,.18,trim)
for (let j=-2; j<=2; j++) {
  const x = j*4.39, door = j===-2, sill = door?4.91:5.48
  if (!door) box(x,22,4.91,2.63,2.46,.57)
  for (const side of sides) {
    box(x+side*1.15,22,sill,.27,2.45,8.71-sill,trim)
    box(x+side*1.28,20.73,sill,.14,.29,8.71-sill,ashlar)
  }
  arch(x,22,8.71,2.63,2.48,1.19,trim)
  box(x,22,9.9,2.64,2.45,1.99)
  if (!door) {
    // Above the transom only. Keep the doorway and lower shutters clear.
    glazing.push(pane([x,21.04,grade+7.65],180,2.63,8.71-7.65,1.19))
    box(x,21.04,5.48,.17,.22,4.11,trim,past)
    box(x,21.04,7.53,2.14,.23,.17,trim,j===2?both:past)
    for (const side of sides) box(x+side*.88,21.56,5.53,.21,1.03,3.24,wood,past)
  }
  arch(x,23.25,8.71,2.89,.29,1.46,ashlar)
}
for (let j=-2.5; j<3; j++) box(j*4.39,22,4.91,1.76,2.45,6.98)
for (const x of [-13.02,13.02]) {
  world.slit(x,18.79,6.42)
  ring(x,22,12.26,3.23,.58,1.31,crest)
}
// A single flight with an oak rail. The upper landing meets the west doorway
// without running across either window or the central carriageway.
const risers=24, climb=4.91, toe=-1.89, head=-7.79
for (let i=0; i<risers; i++) {
  const x = toe+(head-toe)*(i+.5)/risers
  box(x,19.84,-.07,(toe-head)/risers+.001,1.9,.07+(i+1)*climb/risers,stone,past)
}
box(-8.97,19.84,-.05,2.36,1.9,4.8,stone,past)
box(-8.97,19.84,4.75,2.39,2.03,.16,trim,past)
for (let i=0; i<=risers; i+=4) {
  const top=climb*Math.min(i+.5,risers)/risers
  box(toe+(head-toe)*i/risers,19,top-.22,.133,.13,1.12,wood,past)
}
rake([head,19,5.76],[toe,19,.85],.138,.133,wood)
box(-8.88,19,5.76,2.32,.138,.133,wood,past)
box(-9.94,19,4.9,.164,.158,1.05,wood,past)
box(-8.78,21.92,4.86,2.22,2.73,.078,trim)
world.add('door',-9.71,22.14,4.94,1.93,.17,3.82,timber,past,90)
for (const z of [5.52,7.92]) box(-9.6,22.15,z,.066,1.72,.112,iron,past)

// In the first-floor range keep the roof scars and corbel table visible
// in both periods. Truss form and the positions of the ties are proposals.
box(0,26.61,4.48,23.27,7.12,.43,timber,past)
for (const x of [-11.49,11.49]) world.add('roof',x,26.56,11.66,.78,9.71,2.65,stone,past)
for (const s of sides) {
  rake([0,26.56+s*4.94,11.53],[0,26.56,14.19],23.84,.21,slate)
  rake([0,26.56+s*4.28,11.68],[0,26.56,13.99],23.13,.22,oak)
  box(0,26.56+s*3.34,10.89,22.54,.37,.22,trim)
  box(0,26.56+s*1.73,12.91,22.94,.24,.38,timber,past)
}
box(0,26.56,14.29,24,.31,.19,slate,past)
for (let j=-2.5; j<3; j++) {
  const x=j*4.39
  box(x,26.56,11.1,.3,7.02,.32,timber,past)
  box(x,26.56,11.42,.26,.26,2.81,wood,past)
  for (const s of sides) {
    box(x,26.56+s*3.29,10.37,.37,.45,.4,trim)
    box(x,26.56+s*3.19,10.77,.55,.66,.15,ashlar)
    rake([x,26.56+s*3.22,11.37],[x,26.56,13.97],.27,.23,timber)
  }
}
// Ashbee's possible division is left open. The lateral hearth and east
// hearth need not have warmed a single room. The hoods have been lost.
function hearth(f,east=false) {
  const dress=east?past:both
  f.box(0,-.36,4.72,2.88,1.01,.22,base)
  f.box(0,-.012,4.94,2.08,.096,1.62,['stone','#776e5e','#5a5046'])
  for (const s of sides) {
    f.box(s*1.13,-.27,4.92,.33,.63,1.64,trim,dress)
    f.drum(s*1.046,-.57,4.94,.088,1.58,ashlar,dress)
    f.box(s*1.11,-.37,6.53,.47,.8,.18,trim,dress)
    f.box(s*1.11,-.48,6.7,.58,1.04,.18,ashlar,dress)
  }
  f.box(0,-.53,6.54,2.63,1.13,.69,trim,past)
  f.box(0,-.51,7.23,3.06,1.27,.14,ashlar,past)
  f.box(0,-.36,7.37,2.84,.82,.7,stone,past)
  f.box(0,-.16,8.07,2.17,.44,.64,stone,past)
  f.box(0,-.39,4.94,1.67,.42,.046,dark,past)
  for (const a of [-7,11]) f.box(a*.039,-.48,4.98,.83,.16,.13,timber,past,a)
}
hearth(face(.21,29.93))
hearth(face(11.27,26.47,-90),true)

// A portable table and bench suggest scale only. No particular feast is implied.
const board=face(1.08,26.11)
for (const x of [-2.12,2.12]) {
  board.box(x,0,4.91,.24,1.06,.1,timber,past)
  board.box(x,0,5.01,.18,.28,.61,timber,past)
  board.box(x,0,5.62,.21,.91,.09,timber,past)
  board.box(x,-1,4.91,.15,.42,.42,timber,past)
}
board.box(0,0,5.12,4.29,.12,.14,timber,past)
board.box(0,0,5.71,5.72,.99,.092,wood,past)
board.box(0,-1,5.33,5.41,.42,.088,wood,past)
for (const x of [-1.84,.25,2.1]) {
  board.drum(x,-.22,5.8,.17,.025,wood,past)
  board.ring(x+.26,.012,5.8,.069,.138,.02,['metal','#8e7953'],past)
}
board.drum(-.63,.17,5.8,.14,.26,['stone','#9a6037'],past)
board.ring(-.63,.17,6.06,.083,.086,.025,['stone','#9a6037'],past)

// Chapel Tower. Local right is north, the altar is to the east. The five lights
// pierce a faceted apse. Two nested leaves keep the reveals clear on the inside.
const chapel = face(38.4,0,90)
chapel.drum(0,0,-.1,7.05,1.16,base)
chapel.drum(0,0,1.06,6.71,3.42)
chapel.box(0,4.19,-.1,13.31,8.64,4.58)
chapel.box(0,1.91,4.48,6.92,8.79,.09,ashlar)
chapel.drum(0,0,4.48,3.52,.09,ashlar)
const blue = ['glass','#678bc6'], clear = ['glass','#bad6cb']
const red = ['glass','#9a4057'], gold = ['metal','#d2a967']
function niche(f,x,v) {
  f.box(x,v,4.57,.89,.18,1.79,['plaster','#c9bda9'])
  for (const s of sides) f.drum(x+s*.44,v+.1,4.57,.071,1.29,ashlar)
  f.arch(x,v+.11,5.86,.99,.22,.55,ashlar)
}
function light(a) {
  const f = chapel.local(0,0,a)
  const near = 3.22
  for (const [inner,outer,mat] of [[near,4.38,lime],[4.38,6.44,stone]]) {
    const w = outer*Math.tan(Math.PI/10)*2
    const z = (inner+outer)/2, t = outer-inner
    f.box(0,-z,4.48,w,t,2.43,mat)
    for (const s of sides) f.box(s*(w+1.07)/4,-z,6.91,(w-1.07)/2,t,2.1,mat)
    f.arch(0,-z,9.01,1.08,t,.87,lime)
    f.box(0,-z,9.88,w,t,1.17,mat)
  }
  f.box(0,-5.59,6.91,.96,.09,2.79,[...blue, clear[1]])
  for (const y of [7.21,7.94,8.67]) {
    f.box(0,-5.5,y,.45,.1,.47,red,now)
    f.box(0,-5.41,y+.16,.51,.08,.09,gold,now)
    f.box(0,-5.41,y,.09,.08,.56,gold,now)
  }
  for (const s of sides) {
    f.box(s*.49,-3.21,6.78,.15,.25,2.23,ashlar)
    niche(f,s*.498,-3.17)
  }
  f.box(0,-3.18,6.76,1.34,.39,.15,ashlar)
  f.arch(0,-3.2,9.01,1.21,.24,.88,lime)
  f.drum(.99,-3.09,4.57,.127,4.16,lime)
  f.drum(.99,-3.09,8.73,.21,.25,trim)
  f.box(0,-6.27,11.05,4.19,.52,.57,crest)
}
for (let i=-2; i<=2; i++) light(i*36)
for (const s of sides) {
  chapel.box(s*4.96,4.19,4.48,3.4,8.56,6.47)
  chapel.box(s*3.27,2.3,4.49,.14,4.83,5.98,lime)
  chapel.box(s*6.36,4.19,10.95,.59,8.57,.59,crest)
  const flank = chapel.local(s*3.18,2.59,s*-90)
  for (const u of [-1.94,-.99,0,.99,1.94]) niche(flank,u,0)
  flank.drum(0,.03,4.57,.16,4.16,ashlar)
  flank.box(0,.02,6.6,4.77,.19,.17,ashlar)
  for (const u of [-1.37,1.37]) {
    flank.box(u,.04,7.28,.46,.14,.93,dark)
    flank.arch(u,.14,8.21,.71,.21,.51,ashlar)
  }
  chapel.box(s*2.09,6.56,4.48,2.47,4.03,6.47)
  chapel.box(s*.84,8.58,4.48,.19,.29,2.17,trim)
  chapel.drum(s*1.78,8.43,10.23,.86,1.46,trim)
}
chapel.arch(0,6.56,6.65,1.92,4.15,1.13,trim)
chapel.box(0,6.56,7.78,1.99,4.03,3.17)
chapel.box(0,.72,10.39,7.89,8.74,.64,lime)
for (const v of [.07,2.62,4.49]) chapel.arch(0,v,8.54,6.49,.23,1.93,lime)
for (const angle of [-35,0,35]) chapel.arch(0,0,8.57,6.46,.19,1.89,lime,both,angle)
chapel.box(0,-1.72,4.57,3.52,1.99,.14,ashlar)
chapel.box(0,-1.88,4.71,1.83,.76,.79,ashlar,past)
chapel.box(0,-1.88,5.5,2.03,.93,.17,ashlar,past)
for (const s of sides) chapel.box(s*.74,-1.88,4.71,.14,.58,.86,timber,now)
chapel.box(0,-1.88,5.57,1.82,.69,.1,wood,now)
chapel.box(0,-2.06,5.67,.067,.082,.81,gold)
chapel.box(0,-2.06,6.21,.44,.082,.079,gold)

// Sparse evidence around the ward. A roof over a working hearth is only a possibility.
box(22.8,14.58,.02,.72,25.2,.42,base)
box(26.21,2,.02,7.61,.72,.42,base)
box(27.69,-21.8,0,5.24,.76,1.25,base)
box(-27.2,14,.01,.64,24,.33,base)
box(-24.91,19.62,0,9.87,.74,.52,stone)
box(-21.28,23.47,0,.78,7.51,.52,stone)
for (const y of [22.21,25.22]) box(-29.47,y,0,.83,.51,2.54,trim)
box(-29.79,23.72,.15,.35,2.49,2.33,dark)
world.add('roof',-25.43,23.21,3.46,8.43,8.99,1.97,slate,past,90)
for (const x of [-28.97,-21.51]) {
  box(x,23.42,3.17,.29,8.34,.31,timber,past)
  for (const y of [19.62,23.14,26.94]) box(x,y,.03,.29,.29,3.14,wood,past)
}
drum(15.69,25.93,.01,1.31,.57,base)
box(22.47,-27.18,0,14.81,.26,7.12,lime)

// Local camera heights start on the grass, like the part coordinates.
function view(key, eye, look) {
  const lift = ([x,y,z])=>[x,y,round(z+grade)]
  return {key,eye:lift(eye),look:lift(look)}
}
const views = [
  view('marsh', [-88,-147,97], [0,-4,2.6]),
  view('dock', [-20.4,-88,12.55], [2.7,-65.45,2.35]),
  view('cargo', [-4.91,-80.43,3.45], [1.44,-60.25,1.61]),
  view('bridge', [-15.7,-73.82,1.88], [-13.19,-54,3.95]),
  view('turn', [-17.58,-48.26,1.79], [-4.36,-47.39,3.06]),
  view('passage', [.27,-48.37,1.75], [0,-36.19,3.18]),
  view('court', [13.3,15.42,13.87], [0,-28,4.13]),
  view('hall', [10.35,-13.25,3.8], [-.4,22,6.6]),
  view('hearths', [-9.1,24.57,6.56], [4.91,27.62,7.19]),
  view('chapel', [34.31,-.18,6.21], [39.62,.11,7.16]),
  view('llanfaes', [37,80,15], [20.61,53,2.9]),
  view('rings', [122,76,144], [0,-3.91,3.8])
]
const dir = new URL('../../sites/beaumaris/',import.meta.url)
const chapters = parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(ch=>ch.key),views.map(v=>v.key))
// Indicative scrub and tree groups only. Leave the south channel open.
const groves = [[-131,95,38,7],[-114,136,36,8],[-27,137,34,7],[15,121,42,6],
  [102,131,38,6],[125,85,34,8],[142,34,27,8],[129,-22,23,6],[103,-73,26,5],
  [133,-103,32,8],[-123,-43,22,5],[-103,-14,18,5],[-103,56,23,6],
  [-86,33,14,5],[-136,12,31,9],[-158,43,34,9],[-78,114,31,5],
  [-137,-12,25,7],[72,106,29,8],[99,25,18,5],[87,-23,14,4],
  [72,-68,18,4],[-55,92,21,4],[48,85,15,5],[-144,-96,18,5]]
// Illustrative woodland on the outer relief, shared by both eras.
groves.push(
  [-218,24,69,9],[-271,34,72,11],[-329,-44,54,9],[-310,201,92,11],
  [-383,215,65,10],[-383,307,93,10],[-240,310,69,11],[-182,257,46,9],
  [-17,253,66,7],[28,285,43,8],[119,241,59,8],[170,265,52,9],
  [192,332,66,11],[186,379,81,11],[83,471,92,13],[-79,421,71,10],
  [-134,484,68,12]
)
const data = {finish:'castle',ground:'#809052',terrain:true,parts,glazing,views,groves}
checkTerrain(terrain)
checkScene(data,chapters)
for (const [name,record] of [['terrain.json',terrain],['scene.json',data]]) {
  const json = JSON.stringify(record).replaceAll('},{','},\n{') + '\n'
  const file = new URL(name,dir)
  if (process.argv.includes('--check')) {
    assert(readFileSync(file,'utf8').replaceAll('\r\n','\n') === json, name+' needs regenerating')
  } else writeFileSync(file,json)
}
console.log('Beaumaris:', parts.length, 'parts,',views.length,'views')
