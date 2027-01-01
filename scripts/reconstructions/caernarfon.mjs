import { pane } from './glazing.mjs'
import { setting } from './relief/setting.mjs'
// Rebuild the two JSON files with Node 24. See sites/caernarfon/README.md for evidence.
// Coordinates in this file are modelling choices in metres, never survey observations.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, checkTerrain } from '../heritage/model.mjs'
import { fileURLToPath } from 'node:url'
import { parseGuide, siteRecord } from '../community/content.mjs'

const glazing=[]
const dir = new URL('../../sites/caernarfon/', import.meta.url)
const parts = []
const angle = 16 // local long axis turns north of east
const deg = Math.PI / 180
const cos = a => Math.cos(a * deg), sin = a => Math.sin(a * deg)
const round = x => Math.round(x * 1000) / 1000
const shift = ([x,y], a, u, v = 0) => [x + u*cos(a) - v*sin(a), y + u*sin(a) + v*cos(a)]
const point = ([x,y,z]) => [...shift([0,0],angle,x,y),z].map(round)
const at = ([x,y],z) => [x,y,z]
const limestone = {material:'coursed', colour:'#999586', pastColour:'#bcae94'}
const sandstone = {material:'coursed', colour:'#756055', pastColour:'#906850'}
const coping = {material:'coursed', colour:'#b1a698', pastColour:'#cfc3ac'}
const dark = {material:'metal',colour:'#41443d'}
const oak = {material:'timber',colour:'#956e4b'}
const slate = {material:'slate',colour:'#5a6266'}
const past = {phase:'past'}, present = {phase:'present'}
const wood = {...oak,...past}
const copper = {material:'metal',colour:'#ad6740',...past}
function add(type, coords, size, a, options) {
  const part = {type, at:point(coords), size:size.map(round), rotate:round(a+angle), ...options}
  parts.push(part)
}
function local(center,a) {
  return (x,y,z,w,d,h,style = limestone,type = 'wall') =>
    add(type,at(shift(center,a,x,y),z),[w,d,h],a,style)
}
function polygon(center, a, n, r, z, h, style = limestone, thickness) {
  add(thickness ? 'ring' : 'column',at(center,z),[2*r,2*r,h],a,{...style,sides:n,thickness})
}

// An illustrative ridge with a cut on the town side. Tidal water masks its submerged part.
const clamp = t => Math.max(0,Math.min(1,t))
function ramp(a,b,x) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
function profile(pairs,x) {
  for (let j=1;j<pairs.length;j++) {
    const [a,b] = pairs[j-1], [c,d] = pairs[j]
    if (x <= c) return b + (d-b)*clamp((x-a)/(c-a))
  }
  return pairs.at(-1)[1]
}
function relief(east,north) {
  const [x,y] = shift([0,0],-angle,east,north)
  const shore = profile([[-85,1],[-70,-2],[-40,-23],[4,-15],[24,-16],[43,-21],[76,-19],[135,-58]],x)
  const ditch = profile([[-70,4],[-30,20],[13,16],[43,24],[67,14],[80,0]],x)
  const noise = sin(23*x+15*y)*.18 + cos(12*x-7*y)*.16 + cos(4*y)*.3
  // Keep the rock close to the south curtain. The Seiont reached its foot.
  const shoreRock = noise*2.81+.78*cos(6*x)+.54*sin(31*x-6*y)
  const south = ramp(-7,.42,y-shore+shoreRock)
  const west = ramp(-82,-73,x + 1.04*sin(4*y) + noise - clamp((y-11)/45)*5)
  const inner = Math.min(south,west)
  const ridge = 6 + 1.5*ramp(26,62,x)
  const channel = (1-ramp(ditch-1,ditch+8,y)) + ramp(33,39,y)
  const cut = Math.min(1,channel) * (1-ramp(73,83,x)) + ramp(86,98,x)
  const town = ramp(29,39,y)
  const slope = (1+ramp(105,220,Math.hypot(x,y))*5) * (.56+cos(1.7*x)*sin(2.2*y))
  const ground = (ridge-1.25)*Math.min(1,cut) + 1.25 + noise*(1-Math.min(1,cut))
  // Low street frontage north of the ditch, with a break towards the Maes.
  const waterline = Math.max(inner,town*ramp(-78,-68,x+2*cos(6*y)))
  const lowTown = (1-ramp(125,166,y)) * (1-ramp(91,134,x))
  const rolling = (5+slope)*ramp(106,186,y)*(1-lowTown)+ramp(100,220,x)*slope
  const raised = Math.max(waterline,ramp(-137,-174,y+6*cos(x))*ramp(-108,-65,x),ramp(-211,-269,x))
  const shoulder = .56*(sin(14*x+18*y)+cos(23*y-16*x))*south*(1-south)
  // The basement postern opens at the foot of a recessed approach.
  const [normal,tangent] = shift([0,0],-144,x+70,y)
  const path = ramp(2,4,normal)*(1-ramp(1.8,3.9,Math.abs(tangent)))
  const terrain = -1+(ground+1+rolling)*raised + shoulder
  return round(terrain-path*Math.max(0,terrain-3.22))
}
const size = 257, step = 1.78
const terrain = {
  size,step,crs:'EPSG:27700',east:247787,north:362663,datum:0,
  source:'Original illustrative relief around the CN079 reference point. Heights and shore are inferred in local metres, without a surveyed datum.',
  licence:'Beyond the Ruins · CC BY-SA 4.0'
}
setting(terrain,'caernarfon',relief,{start:145,end:280})
local([0,0],-angle)(0,0,-.3,2278,2278,.62,{material:'water',colour:'#3b7379'},'floor')

// Recessed two-light window. Small stone shoulders under the shared head.
function paired(draw,x,z) {
  draw(x,-.038,z,1.43,.136,1.89,dark,'box')
  draw(x,-.142,z,.152,.221,1.89,coping)
  draw(x,-.15,z-.12,1.71,.4,.15,coping)
  draw(x,-.13,z+1.89,1.73,.26,.17,coping)
  for(const side of [-1,1])draw(x+side*.706,-.12,z,.151,.29,1.92,coping)
}

// The north-western postern is independent of the unfinished water gate.
// Split the lower drum so the doorway penetrates the actual masonry.
function postern(t,turn,apothem) {
  const {pos,n,r,h}=t
  const faceWidth=2*r*sin(180/n)
  const level=4.16, spring=level+2.16, lintel=spring+1.13
  const thickness=r*.42*cos(180/n)
  polygon(pos,turn,n,r,-.4,level+.4,limestone,r*.42)
  polygon(pos,turn,n,r,lintel,h-lintel,limestone,r*.42)
  for(let i=0;i<n;i++) {
    const a=360*i/n
    const draw=local(shift(pos,a,apothem),a+90)
    if(a!==144) {
      draw(0,thickness*.5,level,faceWidth+.005,thickness,lintel-level)
      continue
    }
    // Adjacent tangent faces leave a minimum clear width through both cheeks.
    const cheek=(faceWidth-2.05)/2
    for(const side of [-1,1]) {
      draw(side*(1.025+cheek/2),thickness*.5,level,cheek,thickness,lintel-level)
      draw(side*1.125,-.103,level,.24,.36,spring-level,coping)
    }
    draw(0,thickness*.5,spring,2.05,thickness,lintel-spring,coping,'arch')
    draw(0,-.132,spring,2.32,.32,1.26,coping,'arch')
    draw(0,1.94,level-.11,2.56,4.29,.11,coping)
    for(let j=0;j<6;j++)
      draw(0,-.14-.367*j,-.34,2.52,.392,level+.34-j*.17,coping)
    // The stair was for those coming ashore. The floor beyond is a visual
    // limit to this study of the approach, not a reconstructed basement.
    polygon(pos,turn,n,6.2,3.93,.23,coping)
  }
}

// Only the exposed upper north and outer facets receive paired lights.
// Construct the reveals through a split ring rather than dark window plates.
function gateHead(t,apothem) {
  const {pos,r,n,h}=t
  const depth=.42*apothem, width=2*r*sin(180/n)+.012
  const foot=17.48, shoulder=19.68, crown=20.67
  polygon(pos,-180/n,n,r,-.3,foot+.3,limestone,.42*r)
  polygon(pos,-180/n,n,r,crown,h-.02-crown,limestone,.42*r)
  for(let j=0;j<n;j++) {
    const a=360*j/n
    const draw=local(shift(pos,a,apothem),a+90)
    if(a===90 || a===(pos[0]<12 ? 135 : 45)) {
      for(const s of [-1,1])
        draw(s*(width+1.64)/4,depth/2,foot,(width-1.64)/2,depth,crown-foot)
      draw(0,depth/2,shoulder,1.64,depth,crown-shoulder,coping,'arch')
      draw(0,.057,foot,.146,.21,2.72,coping)
      draw(0,.057,foot+1.26,1.655,.21,.123,coping)
      glazing.push(pane(point(at(shift(pos,a,apothem-.057),foot+1.32)),angle+a-90,
        1.64,shoulder-foot-1.32,crown-shoulder))
      draw(0,-.08,foot-.17,1.94,.38,.17,coping)
      for(const side of [-1,1])draw(.31*side,.065,foot+2.26,.83,.21,.112,
        {...coping,pitch:side*36},'box')
    } else draw(0,depth/2,foot,width,depth,crown-foot)
  }
}

// Faceted drum, recessed roof and merlons. The first vertex is half a facet from a face normal.
function battlements(center, n, start, r, deck, compact = false, style = limestone, tall = false) {
  const step = 360/n
  const side = 2*r*sin(step/2)
  const d = compact ? .42 : .74, h = compact ? .63 : 1.08
  polygon(center,start-step/2,n,r,deck,compact ? .42 : .88,style,d)
  const count = compact ? 1 : 2
  for (let i=0;i<n;i++) {
    if (compact && n===8 && !tall && i%2) continue
    const a = start + i*step
    const draw = local(shift(center,a,r*cos(step/2)-d/2),a+90)
    for (let j=0;j<count;j++) {
      const x = side*((j+.5)/count-.5)
      draw(x,0,deck+(compact ? .42 : .88),side/count*(compact && n===8 && !tall ? .96 : .63),d,h,style)
    }
  }
}
function loop(draw,x,z) {
  draw(x,-.018,z,.17,.07,1.44,dark,'box')
  if (z < 11 && z!==10.63) draw(x,-.022,z+.81,.48,.079,.105,dark,'box')
}
function lights(draw,x,z,near = false) {
  if (!near) return draw(x,-.055,z,1.27,.18,2.02,{colour:'#384444'},'window')
  draw(x,-.04,z,1.24,.15,2.04,dark,'box')
  draw(x,-.13,z,.13,.18,2.04,coping)
  draw(x,-.12,z-.17,1.57,.34,.19,coping)
  draw(x,-.12,z+2,1.53,.3,.22,coping)
  draw(x,-.13,z+1.3,1.31,.17,.11,coping)
  for (const s of [-1,1]) draw(x+s*.67,-.12,z,.14,.29,2.07,coping)
}
function turret(center,n,a,r,z,h,tall=false) {
  polygon(center,a-180/n,n,r,z,h)
  polygon(center,a-180/n,n,r+.12,z+h-.22,.23,coping)
  battlements(center,n,a,r+.08,z+h,true,limestone,tall)
  if(tall) {
    // A raised lower string and a narrow moulding immediately under the crest.
    polygon(center,a-180/n,n,r+.07,z+h*.47,.16,sandstone,.16)
    polygon(center,a-180/n,n,r+.14,z+h-.38,.19,sandstone,.27)
    for(const side of [-1,1]) {
      const face=a+side*90
      local(shift(center,face,r*cos(180/n)),face+90)(0,-.033,z+h*.28,.174,.076,1.22,dark,'box')
    }
  }
  for (const face of [a,a+180]) {
    const draw = local(shift(center,face,r*cos(180/n)),face+90)
    draw(0,-.016,z+h*.53,.15,.055,1.18,dark,'box')
  }
}
function tower(t) {
  const {pos,r,n,h,front,banded,cap = [], offset = 0,small = false} = t
  const turn = offset-180/n
  const apothem = r*cos(180/n)
  if(t.gate) gateHead(t,apothem)
  else if(t===eagle) postern(t,turn,apothem)
  else polygon(pos,turn,n,r,-.3,h+.28,limestone,r*.42)
  polygon(pos,turn,n,r-.68,h-.46,.46,t===cistern ? coping : slate)
  polygon(pos,turn,n,r+.12,h-.35,.35,coping,.92)
  if (banded) {
    for (const level of [4.2,8.2,12.3,16.5,20.7,24.9]) {
      if(level>=h-1 || (t===eagle && level<5)) continue
      const stone=t===eagle?{...sandstone,colour:'#837669',pastColour:'#98816b'}:sandstone
      polygon(pos,turn,n,r+.037,level,level<14 ? .47 : .33,stone,.25)
    }
  }
  for (let i=0;i<n;i++) {
    const a = offset + i*360/n
    const exterior = cos(a-front) > .3
    const draw = local(shift(pos,a,apothem),a+90)
    if (t.gate && exterior) {
      loop(draw,0,8.83)
      if(a===(pos[0]<12?135:45)) {
        draw(0,-.038,13.13,1.41,.15,1.96,dark,'box')
        draw(0,-.13,13.13,.16,.21,1.96,coping)
        draw(0,-.13,13,1.68,.4,.13,coping)
        draw(0,-.13,15.09,1.68,.33,.13,coping)
      } else loop(draw,0,13.28)
    } else if (t===eagle && (a===108 || a===144 || a===72)) {
      // The north lights differ from the narrow loops on the river front.
      paired(draw,0,21.44)
      if(a!==72) paired(draw,0,14.23)
      else loop(draw,.46,13.83)
    } else if (exterior && banded) {
      loop(draw,0,9.35)
      if (h>16) loop(draw,0,13.9)
      if (h>22) loop(draw,0,18.62)
    } else if (!small && Math.abs(cos(a-front))>.58) {
      if (h>21) lights(draw,0,18.1,t.gate && exterior)
      lights(draw,0,13.3,t.gate && exterior)
      if (exterior) loop(draw,0,8.8)
    }
  }
  battlements(pos,n,offset,r,h,small)
  for (const [bearing,height,radius] of cap) {
    turret(shift(pos,bearing,r-radius-(t===eagle ? .39 : 1)),8,bearing,radius,h-.12,height,t===eagle)
  }
}
const eagle = {pos:[-70,0],n:10,r:10.4,h:26.8,front:207,banded:true,
  cap:[[180,11,2.8],[55,10.33,2.59],[304,10.04,2.62]]}
const queen = {pos:[-39,-22],n:10,r:9.4,h:22.25,front:260,banded:true,offset:18,cap:[[240,7.3,1.93]]}
const chamberlain = {pos:[3,-14],n:8,r:7,h:22.35,front:270,banded:true,cap:[[306,6.7,1.95]]}
const black = {pos:[42,-21],n:8,r:6.7,h:21.5,front:270,banded:true,cap:[[252,6.45,1.75]]}
const cistern = {pos:[57,-20],n:6,r:3.45,h:17.25,front:270,banded:true,small:true,offset:30}
const watch = {pos:[73,4],n:8,r:2.95,h:28,front:0,banded:true,small:true}
const northeast = {pos:[67,13],n:8,r:8.15,h:22.1,front:30,banded:true,offset:20}
const granary = {pos:[42,24],n:8,r:6.75,h:22.5,front:90,cap:[[80,6.1,1.8]]}
const well = {pos:[-27,21],n:8,r:7.3,h:22.8,front:90,cap:[[125,6.8,1.75]]}
for (const t of [eagle,queen,chamberlain,black,cistern,watch,northeast,granary,well]) tower(t)
for (let i=0;i<3;i++) polygon([-40+i*1.4,-18],0,8,.49,22.1,2.45+i*.34,coping)
local(well.pos,0)(-6.4,0,0,3.6,3.3,22.7)
polygon(cistern.pos,0,6,2.5,17.25,.84,limestone,.38)
polygon(cistern.pos,0,6,2.14,17.26,.49,{material:'water',colour:'#426e66',...past})
// A small silhouette marks the surviving carving, without claiming a sculptural likeness.
const carving = local(shift(eagle.pos,180,7.21),270)
carving(0,-2.12,38.64,.422,.48,.81,coping)
carving(0,-2.24,39.41,.26,.31,.31,coping)
carving(0,-2.44,39.48,.12,.22,.13,coping)
for (const x of [-.31,.31]) carving(x,-2.09,39.01,.37,.26,.47,{...coping,pitch:x*56},'box')

// Two superimposed passages looking into the proposed great hall (3814,
// Exterior). A real mullioned opening interrupts the inner leaf on each floor.
// The exterior keeps a narrow slit with a deep reveal. Positions are estimates.
function hallWall(draw,l,face,deck) {
  const rooms=[-11,-4,3,10]
  draw(0,0,-.2,l,2*face,7.06)
  for(const base of [6.86,10.64]) {
    const upper=base>9
    const sill=base+.82, head=sill+1.98
    const gap=upper ? 1.58 : 1.33
    draw(0,1.61,base,l,.88,.82)
    draw(0,1.61,head,l,.88,.36)
    let edge=-l/2
    for(const x of rooms) {
      const until=x-gap/2
      draw((edge+until)/2,1.61,sill,until-edge,.88,head-sill)
      draw(x,1.86,sill,.17,.38,head-sill,coping)
      draw(x,1.69,sill-.14,gap+.41,1.13,.14,coping)
      edge=x+gap/2
    }
    draw((edge+l/2)/2,1.61,sill,l/2-edge,.88,head-sill)
    const slit=base+.97
    draw(0,-1.03,base,l,2.04,.97)
    draw(0,-1.03,slit+1.52,l,2.04,.67)
    for(let j=0;j<5;j++) {
      const left=j===0 ? -l/2 : rooms[j-1]+.501
      const right=j===4 ? l/2 : rooms[j]+.319
      draw((left+right)/2,-1.03,slit,right-left,2.04,1.52)
      // Shade the inner face separately. The coarse light field alone
      // washes out the passage behind the mullions. Leave the slit open.
      draw((left+right)/2,-.006,base,right-left,.042,3.16,
        {colour:'#46433d',pastColour:'#4d4539'})
    }
    draw(0,0,base+3.16,l,2*face,upper ? deck-base-3.16 : .62)
  }
}

// Only the river and east fronts carry the coloured courses. Connect in perimeter
// order, keeping ward to the left so the exterior is always local negative y.
function curtain(from,to,banded,options = {}) {
  const [x,y] = from.pos, [u,v] = to.pos
  const a = Math.atan2(v-y,u-x)/deg
  const l = Math.hypot(u-x,v-y) - (from.r+to.r)*.65
  const origin = shift(from.pos,a,from.r*.65 + l/2)
  const draw = local(origin,a)
  const depth = banded ? 4.1 : 3.1, deck = 16.15, face = depth/2
  if(options.hall)hallWall(draw,l,face,deck)
  else draw(0,0,-.2,l,depth,deck+.2)
  if (banded) for (const z of [4.2,8.2,12.3]) {
    if(!options.hall || z===4.2)draw(0,-face,z,l,.085,.47,sandstone)
    else for(let j=0;j<5;j++) {
      const left=j===0 ? -l/2 : -10.59+7*(j-1)+.091
      const right=j===4 ? l/2 : -10.59+7*j-.091
      draw((left+right)/2,-face,z,right-left,.085,.47,sandstone)
    }
  }
  if (options.base) {
    // Continuous battered apron rather than six ledges on the eastern plinth.
    add('box',at(shift(origin,a,0,-face-.54),2.52),[5.34,l+.21,.27],a+90,
      {...limestone,pitch:78})
  }
  const boxes = Math.max(1,Math.round(l/5.5))
  const edge = local(shift(origin,a,0,-face),a)
  for (let j=0;!options.hall && j<boxes;j++) {
    const q = l*((j+.5)/boxes-.5)
    if (banded) {
      loop(edge,q,9.42)
      loop(edge,q+.35,13.67)
    } else if (j%2) lights(edge,q,11.5)
    else loop(edge,q,10.63)
  }
  const walk = Math.max(1,Math.round(l/2.76))
  draw(0,-face+.42,deck,l,.84,.85)
  draw(0,face-.25,deck,l,.5,.82)
  draw(0,-face,deck-.28,l,.36,.3,coping)
  for (let j=0;j<walk;j++) {
    const q = l*((j+.5)/walk-.5)
    draw(q,-face+.42,deck+.85,l/walk*.66,.84,1.05)
    if (banded && j%3 === 0) draw(q,-face-.015,deck+.9,.16,.075,.86,dark,'box')
  }
  return {a,l,draw,origin}
}
const king = {pos:[12,16],a:0,r:6.2,half:7.86,deck:23.1,level:6.13,outer:1}
const east = {pos:[72,-13],a:58,r:5.28,half:6.98,deck:21.3,level:11.4,outer:-1}
for (const g of [king,east]) {
  for (const side of [-1,1]) {
    const t = {pos:shift(g.pos,g.a,g.half*side), n:8, r:g.r, h:g.deck,
      front:g.a+90*g.outer, offset:g.a, banded:g===east,gate:g===king}
    tower(t)
    g[side<0 ? 'left' : 'right'] = t
  }
}
const pinch = {pos:[25,-16.6],r:-.62}
curtain(eagle,queen,true)
const hall = curtain(queen,chamberlain,true,{hall:true})
curtain(chamberlain,pinch,true)
curtain(pinch,black,true,{base:true})
curtain(black,cistern,true,{base:true})
curtain(cistern,east.left,true,{base:true})
curtain(east.right,watch,true,{base:true})
curtain(watch,northeast,true,{base:true})
curtain(northeast,granary,false)
curtain(granary,king.right,false)
const kitchen = curtain(king.left,well,false)
curtain(well,eagle,false)

// Twin towers flank actual openings. Neither rear gets a conjectural completed hall.
for (const g of [king,east]) {
  const {pos,a,r,half,deck,level,outer} = g
  const draw = local(pos,a)
  // The outer arch rises past the chapel light. The gate and its grille
  // sit several metres behind it. Keep the Queen's Gate separate.
  const depth = g===king ? 5.06 : 1.32*r
  const front = outer*depth/2
  const w = 2*(half-r*cos(22.5))+.15
  draw(0,0,-.2,w+.9,depth,level+.2)
  for (const side of [-1,1]) draw(side*(w/2+.1),0,level,.52,depth,3.35,coping)
  draw(0,0,level+3.35,w,depth,2.06,coping,'arch')
  draw(0,0,level+5.41,w+.86,depth,deck-level-5.41)
  draw(0,front,level+3.35,w+.48,.54,2.42,coping,'arch')
  draw(0,front,level+5.73,w+.95,.68,.31,coping)
  draw(0,front+outer*.23,level+3.35,w+.71,.19,2.35,{colour:'#c7b698'},'arch')
  for (const s of [-1,1]) {
    draw(s*(w/2+.19),front+outer*.26,level,.21,.26,3.36,{colour:'#c7b698'})
    draw(s*(w/2+.19),front+outer*.26,level+3.17,.41,.47,.18,coping)
  }
  for (const side of [-1,1]) draw(side*w/2,front,level,.37,.6,3.35,coping)
  const railY=g===king ? 5.34 : front-outer*.34
  draw(0,railY,deck,g===king ? 10.69 : w+.6,.81,.85)
  for (const x of g===king ? [-4.39,-2.19,0,2.19,4.39] : [-1.5,0,1.5]) draw(x,railY,deck+.85,1.14,.81,1.05)
  const y = front-outer*.91
  if(g===king)draw(0,4.05,.31,4.54,3.13,level-.31)
  for (let i=-4;i<=4;i++) draw(i*.38,y,level+3.15,.105,.15,2.23,wood,'box')
  for (const lift of [3.39,4,4.58]) draw(0,y,level+lift,w-.1,.135,.12,wood,'box')
  if (g===east) continue
  const outerFace=5.76
  const face=local(shift(pos,a,0,outerFace),a+180)
  const recess=local(shift(pos,a,0,front),a+180)
  lights(recess,0,level+6.54,true)
  recess(0,-.24,level+6.05,w+.21,.44,.16,coping)
  for(const side of [-1,1]) {
    draw(side*3.73,4.05,level,2.79,3.36,10.87,limestone)
    draw(side*2.361,4.05,level,.21,3.39,8.25,coping)
    draw(side*3.65,4.05,0,2.99,3.36,level)
    draw(side*2.345,5.74,level,.38,.48,8.26,coping)
    face(side*3.12,-.04,level+2.46,.215,.145,1.79,dark)
    face(side*3.12,-.04,level+6.52,.215,.145,1.87,dark)
  }
  draw(0,4.15,level+8.25,4.69,3.23,2.62,coping,'arch')
  for(const [n,w,d] of [[0,4.94,.39],[1,5.23,.23]])
    face(0,-.12-n*.185,level+8.25,w,d,2.67+n*.17,coping,'arch')
  draw(0,4.06,level+10.87,10.48,3.37,deck-level-10.87)
  for(const side of [-1,1])
    face(side*2.13,-.11,level+11.48,.28,.32,1.98,dark)
  for(const z of [11.12,14.69])face(0,-.11,level+z,10.23,.711,.23,coping)
  draw(0,4.67,deck,10.31,2.07,.16,coping)
  for (const s of [-1,1]) {
    face(s*1.03,-.21,level+11.29,.24,.45,3.54,coping)
    add('cone',at(shift(pos,0,s*1.03,outerFace+.21),level+14.8),[.62,.62,.87],0,{...coping,sides:6})
  }
  face(0,-.29,level+11.21,1.74,.61,.26,coping)
  face(0,-.014,level+11.47,1.28,.15,2.48,dark)
  for (const s of [-1,1]) face(s*.67,-.23,level+11.41,.18,.52,2.56,coping)
  face(0,-.29,level+13.93,1.76,.74,.29,coping)
  polygon(shift(pos,0,0,outerFace+.27),0,8,.41,level+11.47,1.37,coping)
  polygon(shift(pos,0,0,outerFace+.33),0,8,.249,level+12.84,.46,coping)
  for(const side of [-1,1])
    face(side*.285,-.54,level+12.41,.58,.21,.18,{...coping,pitch:side*37},'box')
  add('cone',at(shift(pos,0,0,outerFace+.32),level+14.22),[1.62,1.18,1.18],0,{...coping,sides:6})
  draw(-8,-7.1,.25,9.8,8.6,17.4)
  draw(-8,-7.1,17.65,9.97,8.7,.33,slate)
}
// The deck connects the town bank at y=39 to the gate at y=20.
const bridge = local([12,29.5],0)
bridge(0,0,5.85,4.45,19.3,.28,wood,'floor')
bridge(0,0,5.79,4.58,19.3,.34,{...present,colour:'#b6ad9f'},'floor')
local([12,29.5],90)(0,0,1.8,19.3,4.22,4,{...present,colour:'#9d9485'},'arch')
for (const s of [-1,1]) {
  bridge(0,s*8.89,0,4.22,1.59,1.83,{...present,colour:'#9d9485'})
  bridge(s*1.82,0,5.36,.41,19.28,.49,wood)
  bridge(s*2.15,0,6.13,.17,19.26,.93,{...present,colour:'#a99d8d'})
  for (const y of [.9,6.45]) bridge(s*1.82,y,.3,.42,.42,5.06,wood,'box')
  for (let i=0;i<5;i++) bridge(s*2.05,i*2.15+.6,6.13,.14,.14,.99,wood,'box')
  bridge(s*2.05,4.9,7.04,.16,8.95,.14,wood,'box')
}
bridge(0,-4.73,6.11,4.46,9.54,.05,wood,'floor')

// The controversial hall is one possibility only, laid over the recorded outline.
// A real gap under the arch opens from the lower ward into the conjectural room.
const range = hall.draw
const built = {colour:'#b8ae9a',...past}
const limewash = {material:'plaster',colour:'#d8c6a2',...past}
const floor = {colour:'#8f826d',...past}
const ridge = {...slate,...past}
range(-1,7.8,5.76,30.5,11.53,.38,floor,'floor')
for (const x of [-15.8,13.8]) {
  range(x,7.86,5.52,1.03,11.76,1.1)
  range(x,7.86,6.62,1.03,11.76,6.91,built)
}
for (const [x,width] of [[-3.8,25],[12.5,3.65]]) {
  range(x,13.23,5.77,width,.94,.89)
  range(x,13.23,6.66,width,.94,1.63,built)
  range(x,13.23,11.94,width,.94,1.59,built)
}
range(9.69,13.23,8.17,2.11,.94,1.36,built,'arch')
range(9.69,13.23,9.53,2.11,.94,4,built)
// Two pitched roof planes leave a hollow interior and clearance for the
// upper gallery. The gables and trusses are reversible proposals.
for(const side of [-1,1]) {
  const span=6.34, lift=3.19
  add('box',at(shift(hall.origin,hall.a,-1,7.96+side*span/2),13.48+lift/2),
    [Math.hypot(span,lift)+.07,31.56,.21],hall.a+90,{...ridge,pitch:-side*Math.atan2(lift,span)/deg})
}
for(const x of [-15.8,13.8])for(let i=0;i<5;i++)
  range(x,7.96,13.53+i*.593,.96,10.21-i*2.31,.593,built)
range(-1,7.96,16.63,31.5,.31,.27,ridge)
range(-1,13.78,13.29,31.15,.34,.37,wood)
for (const [start,end,lights] of [[-16.3,8.7,5],[10.67,14.32,1]]) {
  const span = (end-start)/lights
  for (let i=0;i<lights;i++) {
    const x = start+span*(i+.5)
    const width = (span-1.63)/2
    for (const s of [-1,1]) range(x+s*(span-width)/2,13.23,8.29,width,.94,3.65,built)
    range(x,13.23,8.29,.16,.77,3.65,built)
    // Only the external lights of the proposed hall, above the transom.
    glazing.push(pane(point(at(shift(hall.origin,hall.a,x,13.23),10.68)),angle+hall.a,1.63,11.94-10.68))
    range(x,13.23,10.55,1.64,.77,.16,built)
    range(x,13.23,8.16,1.96,1.39,.15,built)
    range(x-span/2+.26,13.77,5.93,.5,.62,7.39,built)
  }
}
for (const x of [-13.8,-7.24,-.55,6.31,12.4]) {
  range(x,7.9,13.24,.38,11.2,.36,wood)
  range(x,7.96,13.59,.194,.28,2.91,wood)
  for(const sign of [-1,1])add('box',at(shift(hall.origin,hall.a,x,7.96+sign*2.93),14.87),[6.69,.24,.31],hall.a+90,{...wood,pitch:-sign*26.71})
  for (const y of [2.36,12.61]) range(x,y,6.09,.33,.34,7.15,wood)
}
for (const y of [5,8.25]) {
  range(-1,y,6.95,17,.9,.1,wood)
  for (const x of [-8,-3,2,6]) range(x,y,6.13,.19,.78,.82,wood)
}
for (const y of [4.05,9.18]) {
  range(-1,y,6.56,17,.39,.1,wood)
  for (const x of [-8,-3,2,6]) range(x,y,6.13,.27,.36,.43,wood)
}
for (const x of [.7,5.1]) {
  const c = shift(hall.origin,hall.a,x,5.09)
  polygon(c,0,12,.22,7.05,.04,wood)
  polygon(c,0,12,.22,7.09,.075,wood,.045)
  polygon(shift(c,hall.a,.46,0),0,10,.09,7.05,.21,{colour:'#946745',...past},.018)
}
for (const x of [-15.19,13.19]) range(x,7.84,6.15,.2,9.7,7.17,limewash)
for (const x of [-13.8,-7.24,-.55,6.31,12.4]) {
  for (const s of [-1,1]) {
    add('box',at(shift(hall.origin,hall.a,x,7.5+s*3.85),12.02),[3.61,.25,.22],hall.a+90,
      {...wood,pitch:-s*44})
  }
}
for (const x of [1.57,5.6]) {
  const c = shift(hall.origin,hall.a,x,8.18)
  polygon(c,0,12,.21,7.05,.07,{colour:'#b89162',material:'timber',...past})
  polygon(c,0,12,.21,7.12,.051,{colour:'#b89162',material:'timber',...past},.043)
  polygon(shift(c,hall.a,.42,.06),0,12,.096,7.05,.23,{colour:'#af7e4e',...past},.027)
}

// Cooking range, two circular settings and an open end to reveal the hearths.
const cook = kitchen.draw
cook(0,4.24,5.84,20,5.66,.24,{colour:'#938678'},'floor')
cook(0,7.01,5.75,20.34,.51,.7)
for (const x of [-10,2.78,10]) cook(x,4.26,5.79,.64,5.3,.7)
for (const x of [-10,2.78]) cook(x,4.26,6.49,.64,5.3,3.21,built)
cook(-3.61,7,6.48,12.75,.49,3.2,built)
cook(-3.61,4.52,9.67,14,6.44,2.07,ridge,'roof')
cook(-4.48,7.28,6.47,1.36,.27,2.19,wood,'door')
cook(-8,7.27,7.29,1.12,.15,1.6,{colour:'#374039',...past},'window')
cook(.16,7.27,7.29,1.12,.15,1.6,{colour:'#374039',...past},'window')
cook(-.5,3.19,6.05,1.75,1.58,7.66,built)
cook(-.5,3.19,13.67,1.9,1.71,.32,built)
for (const x of [3.05,6.52,9.8]) cook(x,6.76,6.39,.23,.23,3.12,wood)
cook(6.48,6.76,9.38,7.19,.27,.22,wood)
cook(6.48,4.33,9.58,7.45,5.97,1.78,ridge,'roof')
for (const s of [-1,1]) {
  cook(6.48+s*.61,6.74,9.02,1.59,.2,.16,{...wood,pitch:32*s},'box')
}
for (const x of [5.05,8.15]) {
  const c = shift(kitchen.origin,kitchen.a,x,3.84)
  polygon(c,0,16,1.1,6.05,.51,{colour:'#877d6a'},.39)
  polygon(c,0,16,.77,6.55,.24,copper,.18)
  polygon(c,0,16,.86,6.74,.38,copper,.13)
  polygon(c,0,16,.827,7.12,.09,copper,.12)
  polygon(c,0,16,.9,7.21,.06,copper,.22)
  polygon(c,0,16,.73,6.74,.2,{...dark,...past})
  for (const s of [-1,1]) cook(x+s*.88,3.84,7.06,.42,.15,.1,copper)
}
for (const [x,y] of [[3.74,6],[8.85,5.58],[8.82,6.42]]) {
  const c = shift(kitchen.origin,kitchen.a,x,y)
  polygon(c,0,14,.39,6.08,1.09,wood)
  for (const z of [6.25,6.9]) polygon(c,0,14,.408,z,.07,{...dark,...past},.06)
}
// The removed earthwork approaches the high threshold. The layered contour is illustrative.
for (let i=0;i<16;i++) {
  const x = 48+i*.56
  add('column',[x,-3-i*.33,7.05+i*.26],[48-i*1.39,33-i*.87,.48],-8,
    {material:'grass',colour:'#8a8d5c',...past})
}
local(east.pos,east.a)(0,7.4,10.93,3.82,8.75,.47,{material:'earth',colour:'#917b54',...past})
for (let i=0;i<13;i++) {
  local(east.pos,east.a)(0,4.1+i*.34,7.26,3.5,.37,4.12-i*.316,{...present,colour:'#938b7c'})
}
local([0,0],0)(9.88,3.29,5.93,3.9,18.98,.16,{material:'path',colour:'#a7997d'},'floor')
local([-22,0],0)(0,0,5.92,61,3.54,.16,{material:'path',colour:'#a7997d'},'floor')
const outer = local(eagle.pos,0)
outer(0,9.84,.72,3.02,4.05,11.45)
const entry = local(eagle.pos,90)
entry(0,-9.9,6,1.93,.21,2.7,oak,'door')
entry(0,-9.97,8.7,2.2,.22,1.28,coping,'arch')
for (let j=0;j<13;j++) {
  const p = shift(hall.origin,hall.a,11.93,-2.19-j*.39)
  local(p,hall.a)(0,0,.35,2.1,.42,5.75-j*.33,{colour:'#948778'})
}
const river = local(hall.origin,hall.a)
river(11.93,-2.16,6.09,1.72,.21,2.25,oak,'door')
river(11.93,-2.17,8.34,2.07,.32,.27,coping)

// Cadw's Waterfront study puts the early quay along the Menai edge, ending
// near Castle Ditch. Cadw records 91 m of stone wall contracted after 1316.
// The riverfront below the hall stays free of the much later Slate Quay.
const jetty = local([-79.5,26],90)
// A short timber platform at the toe is speculative. The masonry length
// is contractual, with its position and orientation only illustrative.
jetty(32.62,-6.32,-1.12,91,8.34,3.34,{colour:limestone.pastColour,...past})
jetty(32.62,-2.43,2.19,91,1.11,.23,{colour:coping.pastColour,...past})
jetty(0,0,1.84,27.4,4.67,.32,wood,'floor')
jetty(0,-6.78,1.84,4.76,9.76,.32,wood,'floor')

for(const side of [-1,1]) {
  jetty(side*1.84,-6.62,1.55,.27,9.81,.32,wood)
  jetty(side*1.84,-10.88,-1,.28,.28,3.41,wood)
}
for (const s of [-1,1]) {
  jetty(0,s*1.67,1.49,27.42,.32,.36,wood)
  for (let j=0;j<6;j++) polygon(shift([-79.5,26],90,-12.79+j*5.09,s*1.93),0,8,.197,-1.14,3.97,wood)
}
for (const x of [-8.8,-7.84]) {
  const c = shift([-79.5,26],90,x,.39)
  polygon(c,0,14,.4,2.16,1.12,wood)
  for (const z of [2.33,2.98]) polygon(c,0,14,.422,z,.066,{...dark,...past},.06)
}

// Listed structure 26629. The more pronounced batter turns at Aber Bridge.
// Show only the portion bordering the castle, including two sets of steps.
const quay = local([0,0],0)
const laterStone = {colour:'#817d73',...present}, paving = {colour:'#a19b8a',...present}
quay(-69.12,-15.26,-1.42,40.12,40.37,4.42,laterStone)
quay(.92,-25.89,-1.42,100.06,21.21,4.42,laterStone)
quay(71.81,-25.89,-1.42,41.89,21.21,4.42,laterStone)
quay(-69.12,-15.26,3,40.14,40.37,.14,paving,'floor')
quay(.92,-25.89,3,100.06,21.21,.14,paving,'floor')
quay(71.81,-25.89,3,41.89,21.21,.14,paving,'floor')
for(const [x,y,rotation,length,batter] of [[-89.53,-15.26,0,40.47,77],[-69.08,-35.82,90,40.62,77],[22,-36.68,90,141.82,84]]) {
  const draw=local([x,y],rotation)
  draw(0,0,.83,4.41,length,.41,{...laterStone,pitch:batter},'box')
  draw(.37,0,2.93,1.16,length,.29,paving)
}
for(let j=0;j<11;j++) {
  const x=-83.9+j*15.4
  polygon([x,x< -49?-34.35:-35.39],0,12,j%2?.27:.32,3.11,.7,j%2?{...dark,...present}:laterStone)
}
for(const y of [-31.32,1.57])for(let j=0;j<7;j++)
  quay(-90.13,y-j*.37,.19,1.92,.39,2.95-j*.305,paving)

// The first streets explain which way the King's Gate faces. Context only.
// Scale roof groups to a fraction of the 24 by 18 m burgage, leaving strips
// of open ground behind them. No continuity of individual houses is implied.
const street=local([0,0],0)
street(0,43.2,5.92,126,6.88,.197,{material:'path',colour:'#a0937a'},'floor')
for(const x of [-31.5,12,41.1]) {
  const z=6+1.5*ramp(26,62,x)
  street(x,76,z-.06,5.14,61,.133,{material:'path',colour:'#a0937a'},'floor')
}
for (const [j,x] of [-55,-41,-20,-6,26,53].entries()) {
  const width=[12,11,14,13,15,12][j], z=6+1.5*ramp(26,62,x)
  for(const i of [0,1,2]) {
    const y=[52.2,78.5,96.1][i]+1.11*cos(79*j+13*i)
    const d=[8.32,9.53,7.82][i], h=4.63+1.17*cos(31*i+63*j)+i*.37
    const face={material:'plaster',colour:['#d1bfa4','#cfc9ba','#bba490'][(j+i)%3],pastColour:'#b3a489'}
    const row=local([x,y],0)
    row(0,0,z-.86,width,d,h+.86,face)
    row(0,0,z+h,width+.64,d+.63,2.86,{...slate,pastColour:i===1?'#897359':'#6f716b'},'roof')
    if(i===0) {
      row(width*.36,0,z+h+1,1.01,.85,2.78,{material:'brick',colour:'#826654',...present})
      for(const side of [-1,1]) row(side*width*.22,-d/2,z+1.94,1.12,.17,1.71,dark,'window')
    }
  }
}
// Only the near returns of the town walls. The listing dates the western
// junction to 1326. Castle Ditch now breaches the eastern wall at the Maes.
street(-66.9,70,.45,1.73,69.8,13.17,limestone)
street(-66.9,19.81,.45,1.73,22.38,12.81,{...present,colour:'#989181'})
local([-66.9,33],90)(0,0,8.3,4.9,1.73,4.97,{...present,colour:'#a69b87'},'arch')
street(65,70,1.02,1.7,69.8,13.38)
street(65,24,1.02,1.7,22.4,13.38,{...past,colour:'#b8ac92'})
for(const side of [-1,1]) {
  const x=side<0?-66.9:65
  street(x,70,side<0?13.62:14.4,2.11,69.8,.38,coping)
}
polygon([-67.3,69.41],0,18,4.56,4.51,11.68,limestone,1.72)
polygon([-67.3,69.41],0,18,4.75,16.12,.38,coping,1.48)

const views = [
  ['seiont',[-116,-148,60],[-13,-6.8,14.4]],
  ['bands',[-24,-62,11],[-34,-21,14]],
  ['kings-gate',[8.19,49,8.17],[12,18.46,14.66]],
  ['kitchens',[-19,6.68,9.45],[-19.3,15.65,7.67]],
  ['hall',[-29,10.5,14.97],[-16.45,-10.2,10.08]],
  ['trestles',at(shift(hall.origin,hall.a,4.51,11.52),7.82),at(shift(hall.origin,hall.a,1.87,2.06),9.92)],
  ['eagle',[-141,11,17.6],[-70,1,20.44]],
  ['cistern',[60,-31,27],[57,-20,17.2]],
  ['queens-gate',[97,-26,23],[67,-10,13.9]],
  ['two-wards',[118,-17,93],[9,4,12]]
].map(([key,eye,look])=>({key,eye:point(eye),look:point(look)}))
// Illustrative distant vegetation only, leaving the town and approach clear.
const groves = [[-141,144,44,8],[-102,184,36,9],[24,191,48,10],[76,128,39,6],
  [132,138,32,9],[161,101,62,11],[181,41,44,8],[123,34,26,6],[166,-79,40,9],
  [-138,-186,60,9],[-62,-167,56,7],[44,-169,50,9],[92,-142,38,7]]
// Illustrative woodland on the outer relief, shared by both eras.
groves.push(
  [252,131,55,10],[303,117,69,12],[347,180,73,10],[359,247,80,11],
  [429,295,98,12],[206,284,76,9],[248,355,79,11],[120,337,62,10],
  [72,417,50,11],[125,475,76,9],[195,492,92,13],[-189,-246,79,10],
  [-282,-299,62,12],[-213,-321,98,10],[-45,-271,68,10],[36,-268,44,8],
  [114,-327,71,10],[146,-417,78,12],[-412,-338,84,11],[389,-90,83,11]
)
const scene = {finish:'castle',ground:'#83905c',terrain:true,parts,glazing,views,groves}
// Sample both phases in the generated metric frame. Treat arch heads as solid
// from springing to crown. These checks identify obvious obstructions only.
function atPoint(part,[x,y,z]) {
  const [cx,cy,cz]=part.at,[w,d,h]=part.size
  const [u,v]=shift([0,0],-part.rotate,x-cx,y-cy)
  const [X,Z]=shift([0,0],-(part.pitch||0),u,z-cz)
  if(Z<=.001 || Z>=h-.001 || Math.abs(X)>w/2 || Math.abs(v)>d/2) return false
  if(part.type==='column' || part.type==='ring') {
    const r=Math.hypot(X,v)
    return r<w/2 && r>w/2-(part.thickness||w)
  }
  return true
}

const mix=(a,b,t)=>a+(b-a)*t
function groundZ([east,north]) {
  const x=east/step, y=north/step
  const i=Math.floor(x),j=Math.floor(y)
  const g=(a,b)=>terrain.heights[(128-b)*257+128+a]
  return mix(mix(g(i,j),g(i+1,j),x-i),mix(g(i,j+1),g(i+1,j+1),x-i),y-j)
}
for(const era of ['past','present']) {
  const phase=parts.filter(p=>!p.phase||p.phase===era)
  function clear(pos,label) {
    const hit=phase.find(p=>atPoint(p,pos))
    assert(!hit,era+' '+label+' at '+pos+' intersects '+JSON.stringify(hit))
    assert(pos[2]>groundZ(pos),era+' '+label+' in ground at '+pos)
  }
  for(const view of views) {
    for(const scale of [1,1.08,1.13]) {
      const eye=view.eye.map((x,j)=>mix(view.look[j],x,scale))
      clear(eye,view.key+' eye')
      for(let f=.05;f<.65;f+=.05)
        clear(eye.map((x,j)=>mix(x,view.look[j],f)),view.key+' gaze '+f)
    }
  }
  for(const dx of [-.6,0,.6]) {
    for(let y=10;y<24;y+=.16)clear(point([12+dx,y,7.74]),'King’s Gate')
    for(let y=-5;y<4.5;y+=.16)clear(point(at(shift(east.pos,east.a,dx,y),13.03)),'Queen’s Gate')
    for(let r=4.8;r<12;r+=.16)clear(point(at(shift(eagle.pos,144,r,dx*.73),5.68)),'postern')
  }
  for(const x of [-11,-4,3,10])for(const z of [8.48,12.3])for(let y=-2.32;y<2.37;y+=.09)
    clear(point(at(shift(hall.origin,hall.a,x+.41,y),z)),'hall light')
}

const chapters = parseGuide(readFileSync(new URL('guide.md',dir),'utf8'))
assert.deepEqual(chapters.map(c=>c.key),views.map(v=>v.key))
assert(chapters.every(c=>c.sources.length>=2))
checkTerrain(terrain)
console.log('Caernarfon ·',parts.length,'parts,',views.length,'matched views')
checkScene(scene,chapters)

const records = [['terrain.json',terrain],['scene.json',scene]]
for (const [file,record] of records) {
  const json = JSON.stringify(record)+'\n'
  if (process.argv.includes('--check')) {
    assert(readFileSync(new URL(file,dir),'utf8').replaceAll('\r\n','\n')===json,file+' needs regenerating')
  } else writeFileSync(new URL(file,dir),json)
}

siteRecord(fileURLToPath(new URL('site.json',dir)).replace(/[/\\]site\.json$/,''))
