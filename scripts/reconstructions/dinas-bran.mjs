// Castell Dinas Brân, c.1270. All dimensions and judgements in sites/dinas-bran/README.md.
// Run from the project root with Node 24. Uses only the local guide and authoring checks.
import { pane } from './glazing.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide} from '../community/content.mjs'
import {checkScene, checkTerrain} from '../heritage/model.mjs'

const glazing=[]
const file = name=>new URL('../../sites/dinas-bran/'+name,import.meta.url)
const parts=[], views=[]
const bearing=19, court=76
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
let state=34421
const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const vary=(a,b)=>a+random()*(b-a)
const change=(a,b,t)=>a+(b-a)*t
const shale={material:'stone',colour:'#92908c',pastColour:'#bbb7ad'}
const pale={material:'stone',colour:'#c7ae8c',pastColour:'#e2c797'}
const ruin={material:'stone',colour:shale.colour,phase:'present'}
const lost={material:'stone',colour:shale.pastColour,phase:'past'}
const dress={material:'stone',colour:pale.pastColour,phase:'past'}
const rock={material:'rock',colour:'#898781'}
const oak={material:'timber',colour:'#916040',phase:'past'}
const dark={...oak,colour:'#61422e'}
const iron={material:'metal',colour:'#4c4540',phase:'past'}
const straw={material:'earth',colour:'#ac8b55',phase:'past'}
const slate={material:'slate',colour:'#69737d',phase:'past'}
const lime={material:'plaster',colour:'#e6d7b2',phase:'past'}
const track={material:'path',colour:'#a78960',phase:'past'}
function put(type,p,z,w,d,h,a=0,surface=shale) {
  assert(min(w,d,h)>.001, 'Bad size at '+p)
  parts.push({type,at:place([...p,z]),size:[w,d,h].map(round),rotate:round(a+bearing),...surface})
}
const box=(...args)=>put('box',...args)
function bar(a,b,z,d,h,surface=shale,extra=0) {
  const {length,angle}=span(a,b)
  box(middle(a,b),z,length+extra,d,h,angle,surface)
}
function drum(p,z,r,h,surface=shale,thickness=0) {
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

// The defences of the two periods have different centres. The curved bank
// reaches far to the east of the great ditch. A low break suggests a SW entry.
function contour(x,y) {
  const weather=sin(.409*x+.52*y)+.74*sin(.83*x-.192*y)+.69*sin(.132*x-.345*y)
  const folds=sin(x/13+y/31)+.56*sin(x/7-y/16)+.76*cos(y/12)
  const west= -68+.011*max(0,-y-16)**2
  const curve=(hypot((x-36)/107,(y-21)/(y>21 ? 78:112))-1)*107
  const edge=max(west-x,y-26-.025*x,curve)+1.5*folds+.27*weather
  const outer=min(edge-33,hypot((x-164)*.94,y+12)-22)
  const gap=smooth((hypot(x+36,y+60)-6)/15)
  const front=smooth((26-y)/20)*gap
  const spoil=2.85*bump((x+30.5-.016*(y+51)**2)/4.39)*bump((y+51)/13.5)
  const rise=spoil+front*(2.1*bump((edge+5)/3.2)-4.8*smooth((edge+5)/9)-.65*bump((edge-4)/3)
    +.7*bump((outer+2)/3)-.93*smooth(outer/5))
  const hill=max(-x-45,y-22,x-60,(-y-29)*.72,hypot(x*.8,y*1.04)-60)
  const crag=max(0,y-21-max(0,x-43)*.19+.62*folds+.41*weather)
  const fall=max(0,edge+1)*.43 + max(0,hill)*.112
  const ridge=smooth(max(0,hill)/25)
  const spine=8*bump((y+1)/26)*smooth((x-110)/48)
  let z= -fall-11*smooth(crag/11)-.33*crag + ridge*(2.13*folds+.54*weather) + rise + spine
  // Separate landform for the far sides of the valleys. Keep the border at
  // the viewer's ground datum. This is a scenic impression, not surveyed relief.
  // Carry the distant folds obliquely across the whole view. The main
  // shoulder sweeps along the valley. Spurs run down from the crest,
  // interrupted by small streams of scree and shaded gullies.
  const u=.916*x+.4*y, v=.916*y-.4*x
  const bed=v+14*sin(u/93)+3*cos(u/22)+1.1*sin(u/7)
  const ridgeLine=157+u*.081+7*sin(u/57)
  const spineHeight=33+.051*u+8*sin(u/48)+3.1*sin(u/19)
  const summit=spineHeight*bump((bed-ridgeLine)/(bed>ridgeLine?85:46))
  const buttress=15*bump((bed-111+5*sin(u/31))/32)*(.64+.36*sin(u/31-v/21))
  const rib=u-.42*v+3.5*sin(v/31)+1.3*cos(u/17)
  const gullies=(1.4*sin(rib/6)+1.9*sin(rib/15)+.75*sin(rib/3.4)+.45*weather)*
    smooth((bed-75)/31)*smooth((190-bed)/31)
  const opposite=22*bump((v+185+21*sin(u/106))/52)*(1+.29*cos(u/56))
  const recess=11*bump((u-187+.49*v)/48)+14*bump((u+186+.17*v)/63)
  const valley=-court+3+.53*folds+summit+buttress+gullies+opposite+recess
  z=max(z,valley)
  // Main quarry. Its inner lip follows the south projection and turns past
  // the keep. The NE bridge springs from an uncut tongue behind the outer bank.
  const bow=5.45*bump((x-7.61)/5.32)
  const inside=max(-19.9-y-bow, x-58.18, min((x-43.28),y-2.45))
  const outside=max(-35.8-y-bow*.41,x-76.55,min((x-63.05),y-6.2))
  const limit=smooth((x+46)/9)*smooth((21.1-y)/6.8)
  const innerLip=inside+.28*weather+.35*folds+.51*sin(x/4.4)*smooth((-y-14)/8)
  const cut=smooth((innerLip+.28)/5.1)*smooth((-outside+.46*weather+.49*folds)/5.7)
  const bank=1.25*bump((outside-1.5)/3.16)
  z=change(z,-.59-(7.02+.47*weather)*cut+bank+.15*weather,limit*smooth((inside+.65)/1.5)*smooth((11-outside)/8))
  z+=.38*cut*weather+.45*cut*sin(.74*x-.12*y)
  const tongue=smooth((x-60)/4)*smooth((86-x)/12)*smooth((6.2-abs(y-12))/3)
  z=change(z,-.84,tongue)
  // Secondary cut west of the keep. Its north end leaves the approach to
  // the stair connected to the yard. The central tread of the court is level.
  const small=min(x-28.82,37.83-x,y+14.13,4.17-y)
  const pad=max(x-57.2,-43-x,-19.63-y-bow,y-19.27)
  const plane=-2.98*smooth((small+.11*weather)/2.98)
  return change(z,plane,smooth((1.6-pad)/1.88)*smooth((1.51-inside)/1.45))
}
const grid={
  crs:'EPSG:27700',east:322240,north:343060,datum:234,
  size:257,step:2,
  source:'Original illustrative summit and banks. Court above a relative datum, after Cadw DE021, CPAT 1739 §§4.7–4.13 and King (1974). No survey raster.',
  licence:'CC BY-SA 4.0',heights:[]
}
const half=(grid.size-1)/2
for(let row=0;row<grid.size;row++) for(let col=0;col<grid.size;col++) {
  const x=(col-half)*grid.step,y=(half-row)*grid.step
  const border=smooth((256-max(abs(x),abs(y)))/48)
  grid.heights.push(round(border*(court+contour(...shift([0,0],x,y,-bearing)))))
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

// Woodland follows the lower shoulders. Leave the summit, the steep north
// face and the SW approach exposed. Centre each grove in the terrain frame.
const groves=[
  [-93,-25,17,6],[-91,-48,19,6],[-74,-75,15,5],[-64,-92,23,7],
  [-109,-18,22,8],[-115,-57,29,8],[-99,-83,22,8],[-86,-110,22,6],
  [-147,-34,31,9],[-150,32,35,7],[-167,63,26,8],[-181,-47,31,9],
  [-142,-89,28,7],[-123,-114,25,6],[-65,-148,27,7],[-25,-149,28,9],
  [-12,-120,21,5],[17,-127,27,7],[61,-132,23,8],[96,-123,27,8],
  [148,-89,28,8],[183,-59,25,7],
  [191,-12,22,8],[152,35,19,6],
  [179,78,28,8],[89,123,28,7],[44,148,32,7],[-14,158,32,7],
  [-52,124,26,7],[-78,105,22,6],[-118,122,24,6],[-126,64,18,5],
  [-121,104,19,6],[-82,141,14,5],
  [-55,99,18,6],[-49,108,17,6],[-36,123,13,5],[-27,115,15,5],
  [11,104,18,6],[21,123,17,6],[41,129,18,7],[55,124,17,6],
  [97,151,18,6],[95,114,16,6],
  [-44,-113,15,5],[75,-105,13,4],[122,-83,21,6],[158,-47,12,5]
].map(([x,y,r,h])=>[...shift([0,0],x,y,bearing).map(round),r,h])

// Damaged masonry has varying wall-head levels in the surviving layer.
// Exposed core, a few surviving facing stones and tipped caps in turn break
// the silhouette. A continuous extra lift in the past closes each gap.
function remnant(a,b,depth,base,survives,original,stones=0,body=shale) {
  const {length,angle,pt}=span(a,b)
  if (survives>base) {
    bar(a,b,base,depth,survives-base,body)
    for(let i=0;i<stones;i++) {
      const p=pt((i+.5)*length/stones,vary(-.23,.23)*depth)
      const w=min(.98,length/stones*vary(.77,1.35)),d=vary(.44,.79)*depth
      box(p,survives-.11,w,d,vary(.19,.49),angle+vary(-8,8),
        {...ruin,pitch:round(vary(-12,12)),colour:['#908779','#827e73','#9d988b'][i%3]})
    }
  }
  if (original>survives) bar(a,b,max(base,survives),depth,original-max(base,survives),lost)
}
function battlement(a,b,z,out,step=2.74) {
  const {length,angle,pt}=span(a,b),n=max(1,Math.round(length/step))
  bar(pt(0,out),pt(length,out),z,.59,.76,lost,.04)
  for(let j=0;j<n;j++) box(pt((j+.5)*length/n,out),z+.76,length/n*.58,.62,.96,angle,lost)
}
function aperture(p,axis,w,d,sill,spring,rise,mat=pale,dressing=.17) {
  const pt=u=>shift(p,u,0,axis)
  for(const side of [-1,1])
    box(pt((w-dressing)*side/2),sill,dressing,d+.056,spring-sill,axis,mat)
  if(rise) put('arch',p,spring,w,d+.06,rise,axis,mat)
}
// A face with a real opening. Head and sill leave both reveals clear.
// Shared walls take a height for the surviving section and an upper lift.
function pierced(a,b,depth,z0,h,ops,surface=lost,reverse=false) {
  const {length,angle,pt}=span(a,b)
  const segment=(l,r,z,top)=> {
    if (r-l>.001 && top-z>.001) box(pt((l+r)/2),z,r-l,depth,top-z,angle,surface)
  }
  let left=0
  for(const [u,w,sill,spring,rise=0,glazed=false] of ops) {
    assert(u-w/2>=left-.001 && u+w/2<=length+.001 && sill>=z0 && spring+rise<h+.001,'Opening '+a+' '+u)
    segment(left,u-w/2,z0,h)
    segment(u-w/2,u+w/2,z0,sill)
    segment(u-w/2,u+w/2,spring+rise,h)
    if(rise) aperture(pt(u),angle,w,depth,sill,spring,rise,surface.phase?dress:pale)
    if(glazed && rise) glazing.push(pane(place([...pt(u),spring-.06]),bearing+angle+(reverse?180:0),w,.06,rise))
    if(glazed) put('window',pt(u),sill,w-.34,.093,spring-sill,angle,{material:'glass',colour:'#667778',phase:'past'})
    left=u+w/2
  }
  segment(left,length,z0,h)
}
const wallTop=6.73
function curtain(a,b,depth,profile,side,z=wallTop) {
  const {length,pt}=span(a,b)
  let start=0
  for(const [u,h,n] of profile) {
    const end=u??length
    assert(end>start && end<=length+.001,'Curtain station '+a+' '+u)
    remnant(pt(start),pt(end),depth,-1.48,h,z,n)
    start=end
  }
  assert(abs(start-length)<.01,'Curtain unfinished '+a)
  battlement(a,b,z,side*(depth/2-.31))
}
// Set back the west return and bend the northern skyline towards the gate.
const NW=[-38.2,16.02], SW=[-41,-17.6],pinch=[19.35,18.02]
curtain(SW,NW,1.92,[[2.9,1.18,3],[5.8,.53,2],[14,.04],[21,-.06],[28.4,.24,4],[30.2,1.72,2],[32.1,2.54,2],[null,2,2]],1)
curtain(NW,pinch,1.94,[[4.9,1.73,3],[7.9,.38,2],[10.85,-.08],[13.77,1.76,3],[15,3.6,2],[16.21,1.34,2],[24.5,.23,4],[31.9,.07],[35.6,1.25,3],[39.5,1.58,4],[48.5,.25,4],[null,.73,6]],1)
curtain(pinch,[33.23,17.32],1.94,[[2.88,.97,3],[6.83,1.68,4],[9.36,1.87,2],[null,1.66,3]],1)
// Secondary gate. Its existence and treatment are less certain than the NE entrance.
curtain(SW,[-34.18,-17.6],1.95,[[3.49,1.14,3],[null,1.53,3]],-1)
curtain([-32.38,-17.6],[3.35,-17.6],1.95,[[2.6,1.21,3],[5.5,.36,3],[12,.08],[25,.02],[30,.19,4],[33.4,.53,3],[null,1.52,3]],-1)
aperture([-33.28,-17.6],0,1.8,1.95,0,1.86,.85,dress)
bar([-34.18,-17.6],[-32.38,-17.6],2.71,1.95,wallTop-2.71,lost)
battlement([-34.18,-17.6],[-32.38,-17.6],wallTop,-.68)
put('door',[-33.28,-17.96],.02,1.5,.14,1.98,0,oak)
for(const z of [.27,1.53]) box([-33.28,-17.96],z,1.42,.19,.11,0,iron)
console.log('Outer curtains',parts.length)

// The NE gate is a pair of narrow rooms carried much further back than their
// rounded heads. Its outer face sits behind the forward SE keep. Both arches
// in the eye-level view use the actual side walls as their supports.
const gateY=12.04, crown=8.41, nose=39.83
for (const side of [-1,1]) {
  const south=side<0,cy=gateY+4.06*side
  const floorWidth=1.94
  const p=(x,u)=>[x,cy+u*side]
  const lower=south ? 3.02 : 1.48
  for (const edge of [-1,1]) {
    const y=cy+edge*side*1.52
    remnant([29.93,y],[32.17,y],1.1,-.7,south?1.41:.29,4.36,2)
    remnant([32.17,y],[36.96,y],1.1,-.7,lower,4.36,4)
    remnant([36.96,y],[nose+.25,y],1.1,-.7,lower+.2,4.36,3)
    if(edge>0) {
      pierced([29.84,y],[nose+.1,y],1.1,4.36,crown,
        [[2.4,.23,5.16,6.84],[5.52,.97,5.45,6.45,.58,true],[8.46,.23,5.16,6.84]],lost,south)
      battlement([29.84,y],[nose+.05,y],crown,.26*side)
    }
  }
  const vault=south ? {...shale,colour:'#7e776e',pastColour:'#aaa294'} : lost
  put('arch',[36,cy],1.36,2.41,7.87,1.44,90,vault)
  put('arch',[31.04,cy],1.36,2.41,2.16,1.44,90,lost)
  bar([29.96,cy],[39.95,cy],2.8,floorWidth+.03,1.56,lost)
  // Segment each horseshoe around the curve only. A breach through the
  // surviving south head suggests an enlarged loop. Retain a narrow slit in 1270.
  for(let i=-3;i<=3;i++) {
    const angle=i*180/7,r=1.52
    const c=shift([nose,cy],r,0,angle)
    const width=4.15*Math.tan(Math.PI/14)+.035
    if (i===0) {
      const base=south ? .04 : .71
      box(c,-.78,width,1.16,base+.78,angle+90)
      for(const sign of [-1,1])
        box(shift(c,0,sign*(width+.21)/4,angle),base,(width-.21)/2,1.16,1.95-base,angle+90,lost)
      box(c,1.95,width,1.16,1.17,angle+90,south?shale:lost)
      box(c,3.12,width,1.16,crown-3.12,angle+90,lost)
    } else if(abs(i)===1) {
      // Two steps in the reveal preserve the loop through the curved head.
      for(const [radial,w] of [[.29,width],[-.29,.629]]) {
        remnant(shift(c,radial,-w/2,angle),shift(c,radial,w/2,angle),
          .58,-.78,lower+.18*cos(i),crown,0)
      }
    } else {
      remnant(shift(c,0,-width/2,angle),shift(c,0,width/2,angle),1.16,-.78,lower+.18*cos(i),crown,1)
    }
    box(c,crown,width,.62,i%2===0?1.61:.7,angle+90,lost)
  }
  box([34.92,cy],.01,9.94,1.98,.1,0,straw)
  box([34.97,cy],4.36,10,2.45,.19,0,oak)
  box([39.78,cy],8.31,.51,3.48,.13,0,dark)
  box([30.05,cy],3.04,.57,4.07,1.49,0,lost)
  pierced([30.07,cy-1.91],[30.07,cy+1.91],.72,4.53,crown,[[1.91,1.48,5.23,6.89,.75,true]])
  battlement([30.07,cy-1.91],[30.07,cy+1.91],crown,0)
  drum([nose,cy],4.31,1.37,.21,oak)
  drum([nose,cy],8.07,1.42,.26,oak)
}
// The long entrance vault is distinct from the barrel in the flanking room.
// A speculative rhythm of ribs marks the bays, springing from engaged shafts.
box([35.23,gateY],-.2,11.1,3.94,.31,0,{...rock,phase:'past'})
box([34.95,gateY],4.39,9.95,4.61,.16,0,oak)
for(const x of [31.13,34.25,37.37,39.61]) {
  for (const side of [-1,1]) {
    const loc=[x,gateY+1.73*side]
    const footMaterial=x===31.13 && side<0?pale:dress
    box(loc,.012,.63,.57,.27,0,footMaterial)
    drum(loc,.28,.298,.11,footMaterial)
    drum(loc,.39,.193,1.98,dress)
    drum(loc,2.37,.258,.18,dress)
    box(loc,2.55,.57,.55,.16,0,dress)
  }
  put('arch',[x,gateY],2.71,3.9,.48,1.54,90,dress)
}
put('arch',[34.79,gateY],2.81,4.01,9.96,1.6,90,lost)
for(const side of [-1,1]) {
  const axis=gateY+1.83*side
  for(const [x,len] of [[33.95,8.14],[39.31,1.83]])
    box([x,axis],-.06,len,.4,.27,0,side<0?pale:dress)
  // Leave a gap across the kerb and up the jamb. The raised grille and
  // unbarred door leaves are proposals for the visit, not conserved timber.
  for(const x of [38,38.47]) box([x,axis],.17,.22,.38,3.03,0,dress)
  put('door',[30.05,gateY+1.625*side],.16,1.57,.16,2.46,0,oak)
  for(const z of [.51,1.49,2.25]) box([30.05,gateY+1.625*side],z,1.53,.22,.097,0,iron)
}
for(let i=-4;i<=4;i++) box([38.23,gateY+i*.386],2.56,.131,.117,1.76,0,dark)
for(const z of [2.86,3.46]) box([38.22,gateY],z,.156,3.38,.127,0,iron)
for(const x of [30.12,39.37]) {
  pierced([x,9.68],[x,14.4],.94,4.41,crown,[[2.36,1.86,5.18,6.72,.9,true]],lost,x>39)
  battlement([x,9.83],[x,14.25],crown,.09)
}
// Pitched roof sits behind the parapet. Keep their surface below the ridge.
box([34.92,gateY],8.14,9.16,10.74,.24,0,oak)
put('roof',[34.92,gateY],8.38,9.41,10.74,2.54,0,slate)
box([34.92,gateY],10.83,9.51,.22,.15,0,dark)
for(const x of [30.36,39.48]) put('roof',[x,gateY],8.38,.37,11.39,2.81,0,lost)
remnant([39.46,6.53],[39.46,1.65],2,-1,1.16,wallTop,4)
battlement([39.46,6.53],[39.46,1.65],wallTop,.65)
// Interpret a pair of privies on the north face, cut back above each outlet.
for(const x of [32.15,33.44,34.73]) box([x,18.24],-.54,.65,1.49,2.27,0,shale)
box([33.44,18.24],1.73,3.23,1.49,.22,0,shale)
box([33.44,18.24],1.95,3.23,1.49,5.36,0,lost)
console.log('Gatehouse',parts.length)

// Timber link over the dry quarry. Raking braces under four pairs of posts
// spring from individual measured-in-model footing levels. A short last span
// can be lifted independently. No surviving bridge is implied.
const bridgeEnd=63.4
const deckZ=.142
box([65.16,gateY],-2.58,4.55,4.06,2.7,0,{...rock,phase:'past'})
const stepCount=5
for(let j=0;j<stepCount;j++) box([67.68+j*.39,gateY],-1.45,.4,3.97,1.44-.19*j,0,lost)
for(const side of [-1,1]) {
  const y=gateY+side*1.415
  box([53.55,y],-.43,19.94,.32,.37,0,dark)
  box([53.56,y],1.05,19.9,.13,.13,0,oak)
  for(const x of [43.72,46.15,48.58,51.01,53.44,55.87,58.3,60.73,63.36])
    box([x,y],.13,.15,.16,.98,0,oak)
}
for(const x of [44.66,49.85,55.12,60.04]) {
  box([x,gateY],-.68,.41,3.86,.26,0,dark)
  for(const side of [-1,1]) {
    const y=gateY+side*1.386, z=level(x,y)
    box([x,y],z-1.95,1.03,1.26,2.4,0,{...rock,phase:'past'})
    box([x,y],z+.44,.38,.41,-z-1.12,0,dark)
    if (z<-3) {
      rake([x,y,-2.36],[x+1.74,y,-.32],.24,.23)
      rake([x,y,-2.36],[x-1.74,y,-.32],.24,.23)
    }
  }
}
box([53.54,gateY],-.067,19.78,3.32,.209,0,oak)
box([41.86,gateY],-.109,3.68,3.05,.252,0,dark)
for(let j=0;j<10;j++) box([40.19+j*.36,gateY],deckZ,.311,3.08,.042,0,oak)
for(const x of [40.26,43.49]) box([x,gateY],.169,.11,3.12,.036,0,iron)
console.log('Crossing',parts.length)

// Forward keep. There is a full void at the base of the damaged west
// opening today. In the earlier phase close it behind the rising stair.
// Above, the high doorway, floor beams, window seats and roof are conjectural.
const keepTop=10.47, highFloor=3.64
const kw=43.51,ke=55.39,ks=-13.27,kn=.92
const keepDepth=2.32
for (const [y,end,h] of [[-14.24,-12.64,6.53],[-12.64,-11.67,7.26],
  [-11.67,-10.81,6.01],[-10.81,-9.6,4.42],[-7.49,-6.62,4.36],
  [-6.62,-5.16,5.79],[-5.16,-4.05,5.43],[-4.05,-3.21,4.63],[-3.21,-2.44,2.6]])
  remnant([kw,y],[kw,end],keepDepth,-1.08,h,keepTop,2)
aperture([kw,-8.545],90,2.11,keepDepth,.02,1.79,1.14,shale)
remnant([kw,-9.6],[kw,-7.49],keepDepth,2.93,3.51,keepTop,3)
box([kw,-8.545],0,2.24,1.94,2.89,0,lost)
remnant([kw,-2.44],[kw,2.03],keepDepth,-1.29,.86,highFloor,3)
pierced([kw,-2.44],[kw,2.03],keepDepth,highFloor,keepTop,[[1.67,1.97,highFloor,5.98,1.06]])
// South wall and paired shafts. Real gaps between the pier bases give a
// view into the outlets. The rooms above them have no surviving ceiling.
remnant([44.6,ks],[49.03,ks],2.22,-1.21,5.26,keepTop,5)
for(const [x,end,h] of [[49.03,50.77,5.48],[50.77,53.43,5.04],[53.43,56.53,4.67]]) {
  remnant([x,ks],[end,ks],2.22,-1.13,h,5.48,3)
}
pierced([49.03,ks],[56.53,ks],2.22,5.48,keepTop,[[3.56,1.71,5.48,7.13,.93,true]],lost,true)
for(const x of [43.22,45.21,47.2]) box([x,-15.17],-1.5,.99,1.78,4.18,0,shale)
for(const x of [44.215,46.205]) {
  box([x,-15.16],-1.5,1,1.8,1.93,0,shale)
  put('arch',[x,-15.17],1.94,1.05,1.86,.74,0,shale)
}
remnant([42.72,-15.16],[47.7,-15.16],1.8,2.68,4.81,7.65,6)
box([45.21,-15.16],7.65,5.22,2.02,.19,0,dress)
rake([45.21,-16.18,7.9],[45.21,-14.07,8.53],5.28,.21,slate)
remnant([ke,-12.2],[ke,-7.68],2.28,-1.47,.61,.88,4)
remnant([ke,-7.68],[ke,.12],2.28,-1.47,.07,.88,3)
pierced([ke,-12.2],[ke,.12],2.28,.88,highFloor,[[2.5,.22,1.2,2.54],[9.6,.22,1.2,2.54]])
pierced([ke,-12.2],[ke,.12],2.28,highFloor,keepTop,
  [[2.83,1.66,4.98,7.15,.86,true],[9.2,1.66,4.98,7.15,.86,true]],lost,true)
remnant([44.6,kn],[56.53,kn],2.23,-1.36,.12,highFloor,3)
pierced([44.6,kn],[56.53,kn],2.23,highFloor,keepTop,
  [[3.1,1.56,4.95,6.87,.8,true],[8.51,1.56,4.95,6.87,.8,true]])
for(const [x,side] of [[kw,1],[ke,-1]])
  battlement([x,-14.31],[x,2.03],keepTop,.77*side)
for(const [y,side] of [[ks,-1],[kn,1]])
  battlement([43.07,y],[55.82,y],keepTop,.8*side)
box([49.52,-6.27],.01,9.92,12.36,.134,0,straw)
// A hatch supplies the low store from above. Keep its opening true.
box([48.21,-6.18],highFloor-.18,7.42,12.48,.18,0,oak)
for(const [y,d] of [[-8.97,6.93],[-2.06,4.28]]) box([53.13,y],highFloor-.18,2.42,d,.18,0,oak)
for(const y of [-11.84,-9.84,-7.84,-5.84,-3.84,-1.84,-.31]) {
  box([49.45,y],highFloor-.49,10.41,.22,.32,0,dark)
  box([49.45,y],9.71,10.58,.24,.36,0,dark)
}
for(const y of [-9.37,-3]) for(const dy of [-.61,.61])
  box([ke,y+dy],4.98,2.13,.33,.48,0,dress)
// A low bed, chest and cover hint at a lived-in chamber without assigning
// the room to a particular member of the household.
box([46.22,-10.59],highFloor,1.91,2.49,.46,0,dark)
box([46.22,-10.58],highFloor+.46,1.83,2.36,.19,0,lime)
box([46.22,-10.17],highFloor+.65,1.86,1.69,.046,0,{...lime,colour:'#8e4a3c'})
for(const x of [45.34,47.1]) for(const y of [-11.78,-9.4]) drum([x,y],highFloor,.079,.83,oak)
box([51.12,-11.62],highFloor,1.53,.74,.6,0,oak)
box([51.12,-11.62],highFloor+.6,1.57,.76,.105,0,dark)
for(const x of [50.65,51.59]) box([x,-11.62],highFloor+.02,.083,.772,.697,0,iron)
box([49.51,-6.14],10.07,10.21,12.61,.22,0,oak)
put('roof',[49.51,-6.14],10.29,12.63,10.22,2.68,90,slate)
box([49.51,-6.14],12.87,12.73,.18,.17,90,dark)
for(const y of [-12.39,.12]) put('roof',[49.51,y],10.23,.47,10.76,3.06,90,lost)
// Stair and short bridge. Leave the upper stages open to view from the court.
const steps=17,foot=.15,going=.398,rise=(highFloor-foot)/steps
const runStart=-8.92
for(let i=0;i<steps;i++) box([40.96,runStart+going*i],-.16,2.56,going+.002,.16+foot+rise*(i+1),0,dress)
{
  const x=40.02
  rake([x,runStart,foot+rise+.91],[x,runStart+going*16,highFloor+.91],.11,.11)
  for(const n of [0,4,8,12,16]) box([x,runStart+n*going],foot+(n+1)*rise,.1,.1,.91,0,oak)
}
box([41.02,-1.15],-.25,2.77,2.47,highFloor+.25,0,lost)
box([44.06,-.75],highFloor-.13,4.02,1.94,.13,0,oak)
remnant([39.26,-9.18],[39.26,-3.1],.85,-.88,.53,.95,5)
remnant([39.26,-3.1],[39.26,1.89],.85,-.88,.97,4.58,6)
box([40.91,-9.76],-.54,2.82,1.39,.69,0,shale)
box([33.88,-9.83],-.14,11.88,1.93,.29,0,oak)
for(const y of [-10.66,-9]) {
  box([33.88,y],-.42,12.09,.21,.28,0,dark)
  box([33.88,y],1.05,11.82,.1,.12,0,oak)
  for(const x of [28.07,30.94,33.81,36.67,39.54]) {
    const z=level(x,y)
    if (z<-.51) box([x,y],z-1,.23,.23,.65-z,0,dark)
    box([x,y],.15,.11,.11,.96,0,oak)
  }
}
assert(abs((steps*rise+foot)-highFloor)<.001,'Keep stair rise')
assert(runStart+going*(steps-.5)>-2.385,'Top of stair')
console.log('Forward keep',parts.length)

// South tower. Its open, broken sides are a signature of the skyline. Keep
// both arches through the thick flanks. The curve has a much lower survival.
const centre=7.62, curveY=-17.89, bowTop=9.16
for(const side of [-1,1]) {
  const x=centre+side*4.28
  const w=side<0?2.55:2.3
  const spring=side<0?1.78:1.92, rise=1.16
  const y=-14.27
  const face=(a,b,h,top=3.74,n=1)=>remnant([x,a],[x,b],1.76,-1.26,h,top,n)
  face(-18.18,-16.64,1.46)
  face(-16.64,y-w/2,2.66)
  face(y+w/2,-11.74,3.74)
  face(-11.74,-9.64,3.74)
  aperture([x,y],90,w,1.76,.02,spring,rise,shale,.23)
  remnant([x,y-w/2],[x,y+w/2],1.76,spring+rise,spring+rise+.34,3.74,4)
  remnant([x,-18.18],[x,-13.12],1.76,3.74,3.74,bowTop)
  remnant([x,-13.12],[x,-11.92],1.76,3.74,side<0?5.43:6.55,bowTop,3)
  remnant([x,-11.92],[x,-9.64],1.76,3.74,side<0?6.53:5.76,bowTop,4)
  battlement([x,curveY],[x,-9.88],bowTop,-.54*side)
  for(const z of [3.35,5.19]) box([x-side*.81,-11.43],z,.65,.54,.21,0,shale)
}
for(let i=0;i<11;i++) {
  const a=180+(i+.5)*180/11, p=shift([centre,curveY],4.28,0,a)
  const width=10.38*Math.tan(Math.PI/22)+.026
  const edge=sign=>shift(p,0,sign*width/2,a)
  const h=[1.25,.61,.18,.06,.05,.11,.09,.22,.46,.82,1.43][i]
  remnant(edge(-1),edge(1),1.76,-2.36,h,4.31,h>.45?2:0)
  if([2,5,8].includes(i)) pierced(edge(-1),edge(1),1.76,4.31,bowTop,
    [[width/2,1.05,5.19,6.82,.64,true]],lost,true)
  else bar(edge(-1),edge(1),4.31,1.76,bowTop-4.31,lost)
  box(shift(p,.52,0,a),bowTop,width,.63,i%2===0?1.56:.68,a+90,lost)
}
const back=-10.47
remnant([4.12,back],[6.34,back],1.61,-1.29,.31,bowTop,3)
remnant([8.34,back],[11.18,back],1.61,-1.29,2.07,4.31,4)
aperture([7.34,back],0,2,1.61,0,1.96,.97,dress)
bar([6.34,back],[8.34,back],2.93,1.61,bowTop-2.93,lost)
pierced([8.34,back],[11.18,back],1.61,4.31,bowTop,[[1.44,1.25,5.26,6.94,.65,true]])
battlement([3.05,back],[12.2,back],bowTop,.51)
for(const z of [.031,4.13,8.84]) {
  const surface=z<1 ? straw:oak
  drum([centre,curveY],z,3.56,.18,surface)
  box([centre,-14.34],z-.009,7.08,7.46,.18,0,surface)
}
// The stair and fittings above the arches are lost. The roof is inset so the
// rear ridge meets the half-cone on its centre line.
put('cone',[centre,curveY],9.02,7.16,7.16,2.6,0,slate)
put('roof',[centre,-14.55],9.02,6.68,7.16,2.6,90,slate)
put('roof',[centre,-11.13],9.02,.4,7.26,2.68,90,lost)
box([centre,-14.55],11.51,6.92,.22,.18,90,oak)
console.log('South tower',parts.length)

// Two light openings in the south curtain. The old apertures have lost much
// of their surrounds. The torn eastern head is drawn separately from the
// more complete west arch. Narrow timber lights are restored only in 1270.
const south=-17.6
for(const [a,b,z,n] of [[12.55,14.62,5.87,4],[14.62,15.94,5.54,2],[18.7,20.71,5.48,4],
  [20.71,22.4,5.62,3],[25.16,26.29,5.15,3],[26.29,27.11,3.68,2],[27.11,28.63,2.17,3]])
  remnant([a,south],[b,south],1.96,-1.73,z,wallTop,n)
for(const [x,east] of [[17.32,false],[23.78,true]]) {
  box([x,south],-1.43,2.76,1.96,2.57,0,shale)
  put('arch',[x,south],3.55,2.76,1.96,1.41,0,east?lost:shale)
  if(east) {
    // The exposed core slopes up into the torn head. Keep the two
    // shoulders incomplete, with their outer edges buried in the wall.
    for(const side of [-1,1])
      for(let j=0;j<3;j++) box([x+side*(1.19-.28*j),south],3.45+.43*j,.6+j*.15,
        1.84+j*.05,1.61-.43*j,0,{...ruin,pitch:-side*([22,27,14][j]+side*3)})
  }
  remnant([x-1.38,south],[x+1.38,south],1.96,4.96,east?5.21:5.49,wallTop,4)
  for(const side of [-1,1]) {
    box([x+side*1.18,south],1.14,.4,2,2.41,0,dress)
    put('arch',[x+.47*side,south+.12],3.27,1.08,.31,.89,0,dress)
    // Keep the inner arris, but seat the back of the surviving jamb
    // into the return even at the narrow end of the angled reveal.
    box([x+side*1.31,south],1.14,.39,1.67,1.78,side*6,ruin)
    // Paired opening shutters are folded back against the deep reveals.
    put('door',[x+side*.901,south+.54],1.3,.83,.07,1.94,90,oak)
    for(const z of [1.61,2.98]) box([x+side*.901,south+.54],z,.86,.099,.072,90,iron)
  }
  // Keep the folded shutters and the lower view through both recesses.
  glazing.push(pane(place([x,south+.12,3.27]),bearing+180,2.76,3.55-3.27,1.41))
  box([x,south+.12],1.14,.17,.36,2.96,0,dress)
  box([x,south+.04],1.13,2.96,2.21,.15,0,dress)
}
battlement([12.55,south],[28.63,south],wallTop,-.66)
curtain([28.63,south],[39.46,south],1.98,[[1.22,.74,2],[5,.12],[8,-.07],[null,.18,3]],-1)
curtain([39.46,south],[43.42,-13.24],2,[[1.34,.57,2],[3.62,.16,2],[null,1.12,3]],-1)
const hallRidge=-12.88, eaves=5.07, peak=8.12
pierced([12.63,-9.12],[28.47,-9.12],.96,0,eaves,
  [[3.07,1.81,1.77,3.47,1,true],[7.92,3.27,0,2.52,1.43],[13.59,1.81,1.77,3.47,1,true]])
bar([28.26,-17.63],[28.26,-8.71],0,.74,eaves,lost)
bar([12.18,-9.91],[12.18,-8.71],0,1.23,eaves,lost)
box([20.29,hallRidge],-.09,15.79,7.93,.223,0,oak)
for (const x of [12.68,28.33])
  put('roof',[x,hallRidge],eaves,.56,8.23,peak-eaves+.23,90,lost)
for(const side of [-1,1]) {
  const edge=hallRidge+4.26*side
  rake([20.43,edge,eaves-.19],[20.43,hallRidge,peak],15.94,.21,slate)
  box([20.43,edge-side*.19],eaves-.42,15.69,.19,.24,0,dark)
  for(const x of [13.29,16.86,20.47,24.08,27.58]) {
    rake([x,edge-side*.43,eaves-.19],[x,hallRidge,peak-.27],.21,.27,oak)
    rake([x,edge-side*.72,3.64],[x,edge-side*1.97,eaves-.14],.18,.21,dark)
  }
}
for(const x of [13.29,16.86,20.47,24.08,27.58]) {
  box([x,hallRidge],eaves-.26,7.8,.24,.26,90,oak)
  box([x,hallRidge],eaves,.21,.22,peak-eaves-.2,0,oak)
  for(const side of [-1,1]) box([x,hallRidge+side*3.48],3.39,.42,.48,.3,0,dress)
}
box([20.43,hallRidge],peak-.14,16.15,.27,.27,0,slate)
// A pair of lift-off boards makes the hall reading legible. No fixed
// throne, altar, or claim to the location of a particular assembly.
for(const x of [17.42,23.2]) {
  box([x,hallRidge],.853,5.27,.96,.109,0,oak)
  for(const side of [-1,1]) {
    box([x+side*1.91,hallRidge],.133,.19,.7,.72,0,dark)
    box([x,hallRidge+side*.9],.5,4.92,.37,.094,0,oak)
    for(const d of [-1.81,1.81]) box([x+d,hallRidge+side*.9],.133,.23,.32,.37,0,dark)
    put('column',[x+side*1.61,hallRidge-.07],.962,.42,.42,.05,0,{...straw,colour:'#ac7149'})
    drum([x+side*1.24,hallRidge+.13],.962,.079,.164,{...straw,colour:'#85472e'})
  }
  drum([x,hallRidge],.962,.19,.117,oak,.039)
}
console.log('Hall or chapel',parts.length)

// Lower western buildings follow the taper in the curtain. Leave open bays,
// a worn apron and supported low divisions rather than assign every room.
const service=span(SW,NW)
{
  const {pt,angle}=service
  const bay=3.31, first=5.49, n=7
  const joint=(i,u=0)=>pt(first+i*bay,-6.42+u)
  box(joint(3.5,2.72),-.11,n*bay,5.82,.227,angle,straw)
  for(let i=0;i<=n;i++) {
    const p=joint(i)
    box(p,-.22,.5,.57,.67,angle,shale)
    box(p,.45,.25,.26,2.85,angle,oak)
    box(joint(i,2.75),3.16,5.93,.18,.22,angle+90,dark)
    for(const sign of [-1,1]) if (i+sign>=0 && i+sign<=n)
      rake([...p,2.33],[...shift(p,.84*sign,0,angle),3.21],.14,.17)
  }
  box(joint(3.5),3.1,n*bay+.4,.28,.36,angle,oak)
  for(const i of [0,2,4,7]) {
    const p=joint(i,2.79)
    box(p,-.1,.46,5.87,i===2 ? .24 : .55,angle,shale)
    box(p,i===2 ? .14 : .45,.17,5.63,i===2?1.07:2.85,angle,dark)
  }
  put('roof',joint(3.5,2.76),3.37,n*bay+.73,6.52,2.17,angle,slate)
  for(const i of [0,7]) put('roof',joint(i,2.76),3.34,.24,6.39,2.32,angle,oak)
  box(joint(3.5,2.76),5.45,n*bay+.9,.23,.19,angle,dark)
  for(const i of [1,2]) {
    box(joint(i-.5,1.36),.115,2.86,.65,.63,angle,oak)
    box(joint(i-.5,1.36),.748,2.66,.49,.05,angle,straw)
    for(const z of [.48,.95]) box(joint(i+.5,.24),z,bay,.14,.11,angle,oak)
  }
  for(const [i,d] of [[3.71,.65],[4.28,.67],[4.62,1.19],[5.01,1.34],[6.74,.87]]) {
    const p=joint(i,d)
    drum(p,.11,.37,.9,oak)
    for(const z of [.24,.82]) drum(p,z,.385,.07,iron)
  }
  // A pair of isolated uprights inside the western court.
  for (const [a,b,h] of [[[-30.59,6.92],[-30.22,9.69],3.77],[[-31.91,-11.16],[-34.56,-10.93],1.77]])
    remnant(a,b,1.16,-.41,h,h,4,ruin)
}
console.log('Western range',parts.length)
// Paths are narrow, flat ground elements. Terminate them at the edges of
// the actual crossings, never over the steep parts of either cut.
const routes=[
  [[-33.26,-17.32],[-29.52,-8.43],2.17],
  [[-29.76,-9.12],[-28.24,11.14],2.9],
  [[-29.29,-5.48],[-10.72,-4.28],3.27],
  [[-11.83,-4.41],[12.49,.65],3.59],
  [[11.82,.19],[30.16,12.05],3.6],
  [[12.27,.73],[20.53,-7.16],2.69],
  [[20.55,-6.32],[20.55,-9.54],2.24],
  [[20.84,6.62],[26.22,-7.53],2.5],
  [[19.91,-6.79],[26.71,-7.53],1.89],
  [[6.26,-.89],[7.34,-10.29],2.29],
  [[-29.02,9.47],[22.83,7.19],2.57],
  [[-8.81,-4.51],[3.06,-14.2],2.12],
  [[3.51,-14.26],[7.32,-14.3],1.84]
]
for(const [i,[a,b,w]] of routes.entries()) {
  const {length,pt}=span(a,b)
  for(let j=0;j<=20;j++) for(const t of [-.49,0,.49])
    assert(level(...pt(j*length/20,t*w))>=-.13,'Unsupported route '+i)
  bar(a,b,-.14,w,.178+.0024*i,track)
}
// Present scuffs between the broken west return, the tower and keep.
for(const [j,[a,b]] of [
  [[-41.97,-4.31],[-27.74,-3.72]], [[-28.13,-3.73],[-7.9,-6.24]],
  [[-8.31,-6.11],[2.96,-14.31]], [[2.44,-14.25],[15.83,-14.24]],
  [[14.91,-14.23],[24.4,-9.63]], [[23.79,-10.11],[27.44,5.31]],
  [[27.31,5.08],[32.21,11.86]], [[31.65,11.93],[41.6,12.07]]
].entries()) bar(a,b,-.17,1.47,.191+j*.003,{material:'path',colour:'#a89f8a',phase:'present'})
// Tumbled lengths after Tregellas and King. Depth and present tilt are
// illustrations. Use pitch and plan rotation to avoid a field of upright cubes.
for(const [x,y,w,d,h,a] of [[-.4,-7.4,3.96,1.9,1.63,-47],[5,-6.9,4.61,1.83,1.55,24],
  [17.63,2.11,4.97,1.71,.87,41],[20.21,4.93,2.14,1.65,.69,61],[-20,5.68,2.31,1.22,.84,8]]) {
  box([x,y],-.49,w,d,h,a,{...ruin,pitch:8})
  for(let i=0;i<3;i++) {
    const p=shift([x,y],(i-1)*w*.32,d*.47, a)
    box(p,-.29,vary(.55,1.58),d*.57,h*vary(.57,.88),a+vary(-25,25),{...ruin,pitch:round(vary(-17,17))})
  }
}
console.log('Yard',parts.length)

// Exposed shale beds on the inner lip of the southern cut. Keep their centres
// below actual triangles, alternating shallow spills and steep broken faces.
function outcrop(x,y,a,w,d,h,tilt) {
  const z=level(x,y)
  const margin=abs(Math.sin(tilt*rad)*w/2)
  box([x,y],z-.4-margin,w,d,h+margin,a,{...rock,pitch:tilt})
}
for(let n=0;n<13;n++) {
  const x=14.61+3.22*n+vary(-1.29,1.11)
  const y=-24.9+vary(-1.11,.89)
  // Thin, tilted plates embedded in turf at the toe of the quarry.
  outcrop(x,y,round(vary(-27,24)),vary(1.12,2.36),.41,vary(.36,.71),round(vary(-27,10)))
  outcrop(x+vary(-1.4,1.4),y-.34,round(vary(-31,26)),vary(.81,1.8),.35,vary(.32,.62),round(vary(-23,11)))
}
for(let n=0;n<26;n++) {
  const x=vary(-33,67),y=vary(-32.1,-27.6)
  outcrop(x,y,round(vary(-76,76)),vary(.39,1.34),vary(.27,.61),vary(.35,.57),round(vary(-19,19)))
}
for(let n=0;n<16;n++) {
  const x=vary(-58,21),y=25+vary(-1.99,1.99)
  outcrop(x,y,round(vary(-12,12)),vary(1.2,3.23),vary(.35,.96),vary(.49,1.02),round(vary(-17,17)))
}
console.log('Dinas Bran total',parts.length)

const stops=[
  ['summit',[84.51,-124.41,75.76],[12.14,-9.82,-2.42]],
  ['bank',[-63.34,-85.48,13.27],[-36.32,-59.19,.39]],
  ['quarry',[75.23,-34.62,5.71],[33,-21.9,-2.31]],
  ['bridge',[79.15,14.1,2.61],[42.12,6.58,3.22]],
  ['slot',[41.83,13.41,1.91],[36.65,11.36,1.6]],
  ['vault',[26.18,8.02,1.45],[33.67,8,1.63]],
  ['stair',[24.73,-6.39,3.12],[40.24,-5.12,2.25]],
  ['chutes',[48.95,-28.13,-1.03],[45.26,-15.68,1.98]],
  ['lights',[20.55,-5.53,1.87],[20.55,-11.33,2.14]],
  ['bow',[-5.52,-14.75,1.66],[4.48,-14.28,3.1]],
  ['service',[-18.63,-11.58,1.83],[-31.85,.78,2.31]],
  ['threshold',[-28.22,9.66,2.17],[-21.91,8.85,2.58]]
]
for(const [key,eye,look] of stops) views.push({key,eye:place(eye),look:place(look)})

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
  if(part.type==='column' && (u/(.5*w+pad))**2+(v/(.5*d+pad))**2>1) return false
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
  assert(!parts.some(part=>contact(eye,part,.07)),'Camera in building '+key+' '+bias)
}

// Cross-check King plan controls and named features. No independent registration
// or surveyed elevations are implied by these internal consistency tests.
assert(abs(distance(SW,[39.46,south])-82)<2,'Court length')
assert(abs(distance([19.35,south],pinch)-35)<1,'Court depth')
assert(abs(2*1.15+ke-kw-14)<.5,'Main keep width')
assert(abs(kn-ks+2.1-16)<.6,'Main keep length')
assert(ke-nose>13 && level(33.54,-6)<-2.5,'Projecting keep and inner cut')
assert(level(31,-28.5)<-6 && level(52,12)<-6 && level(-6,31)<-6,'Dry quarry or crag missing')
assert(level(-19,-65)>level(-19,-77)+4,'Earlier bank indistinct')
assert(parts.length<=1500,'Part budget')
assert(grid.heights.every(Number.isFinite),'Terrain')

function clearRay(key,phase,target,bias) {
  const a=camera(key,bias), b=place(target)
  const n=Math.ceil(distance(a,b)/.085)
  for(let k=0;k<=n;k++) {
    const hit=a.map((v,j)=>change(v,b[j],k/n))
    const [x,y,z]=unplace(hit)
    assert(level(x,y)<z,'Terrain blocks '+key)
    for(const p of parts) {
      if(p.phase && p.phase!==phase) continue
      const width=p.size[0]+p.size[1]+p.size[2]
      if(abs(hit[0]-p.at[0])>width || abs(hit[1]-p.at[1])>width) continue
      assert(!contact(hit,p,0),'Hidden view '+key+' '+phase+' at '+unplace(p.at))
    }
  }
}
// Check sightlines through the vault, both archways in the apsidal tower,
// two window lights and both outlets, plus the kerb and the western stairs.
for(const phase of ['past','present']) for(const bias of [1,426/390]) {
  for(const [key,target] of [
    ['bridge',[41,gateY,1.89]],['slot',[38.23,10.37,.32]],['slot',[31.49,10.4,.22]],
    ['vault',[42,7.98,1.36]],['bow',[13.4,-14.27,1.99]],['stair',[40.4,-7.42,1.28]],
    ['lights',[17.51,-18.87,2.49]],['lights',[23.59,-18.87,2.49]],
    ['chutes',[44.21,-16.05,.91]],['chutes',[46.205,-16.05,1.22]]
  ]) clearRay(key,phase,target,bias)
}
const chapters=parseGuide(readFileSync(file('guide.md'),'utf8'))
assert.deepEqual(views.map(v=>v.key),chapters.map(c=>c.key))
const scene={finish:'castle',terrain:true,ground:'#929962',parts,glazing,views,groves}
checkScene(scene,chapters)
checkTerrain(grid)
for(const [name,data] of [['terrain.json',grid],['scene.json',scene]]) {
  const text=JSON.stringify(data)+'\n'
  if(process.argv.includes('--check')) {
    assert.equal(text===readFileSync(file(name),'utf8').replaceAll('\r\n','\n'),true,'Regenerate '+name)
  } else writeFileSync(file(name),text)
}
