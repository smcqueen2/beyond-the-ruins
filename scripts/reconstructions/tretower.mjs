// Tretower Castle, c.1250. All dimensions and judgements in sites/tretower/README.md.
// Run from the project root with Node 24. Uses only the local guide and authoring checks.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide,siteRecord} from '../community/content.mjs'
import {fileURLToPath} from 'node:url'
import {checkScene, checkTerrain} from '../heritage/model.mjs'

const file = name=>new URL('../../sites/tretower/'+name,import.meta.url)
const parts=[], views=[]
const bearing=0, court=8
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
const wall={material:'stone',colour:'#a18977',pastColour:'#c5a78e'}
const pale={material:'stone',colour:'#c9b09c',pastColour:'#e2c797'}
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

const ash={material:'coursed',colour:'#9f8174',pastColour:'#be9781'}
const soffit={...pale,colour:'#ba9987'}
const soot={material:'stone',colour:'#644739',pastColour:'#57392b'}
const oldOak={material:'timber',colour:'#736353',phase:'present'}
const brick={material:'stone',colour:'#8e6d5d',pastColour:'#9c725a'}
const polar=(r,a,t=0)=>shift([0,0],r,t,a)
const ray=(a,r,z,t=0)=>[...polar(r,a,t),z]
const deg=Math.PI/180
function member(a,r,z,w,d,h,surface,t=0) {
  box(polar(r,a,t),z,w,d,h,a+90,surface)
}
function sideRoof(a,b,from,to,depth,h,mat=slate){
  rake([...a,from],[...b,to],depth,h,mat)
}

// Working level zero is the inner yard. The slight mound declines into the
// meadow well before the distant limbs of the Rhiangoll valley rise again.
// The great tower and tip pit have their own depressions. Their floors are
// fitted independently of this shared grid.
const yard=-3.14, moat=-3.81
const gate=[9.51,-5.41], approach=-17.1
const pit=(x,y=0)=>shift(gate,x,y,approach)
const outside=pit(16.7)
function river(x,y) {
  const channel=y+42+13*sin((x+47)/28)+7*cos((x+47)/13)+.16*x
  const turn=x+56+.24*y+5*sin(y/12)+1.8*cos(y/6)
  return min(hypot(max(0,-x-53),channel),hypot(max(0,-y-39),turn))
}
function landscape(x,y) {
  const r=hypot(x,y)
  const wave=sin(x*.49+y*.36)+.5*sin(x*1.3-y*.31)+.36*cos(.73*y+.27*x)
  const wet=river(x,y)
  const pasture=yard+.14*sin(x/16-y/7)+.08*cos(x/5+y/14)+.04*wave
  const hill=1.1*x+.59*y+6*sin(x/29)-9*sin(y/51)
  const fold=sin(x/30+y/17)+.42*sin(x/15-y/23)+.32*cos(x/12+y/9)
  const foothill=smooth((hill-91)/90)*(25+3.4*fold+7*sin(y/37))
    + smooth((-hill-79)/112)*(13+3.2*sin(x/19-y/22)+2.8*fold)
    + smooth((abs(y)-74)/86)*(12+2.2*fold)
  let z=pasture+foothill-1.56*smooth((4.7+.2*wave-wet)/3.16)
  // The outer ditch is discernible on the east, with a gap where a gate
  // might have served the yard. Its alignment is an illustrative choice.
  z-=.97*bump((x-62-.14*y)/2.76)*smooth((35-abs(y-6))/9)*smooth((abs(y-3)-2.7)/4)
  const collar=r-.636*sin(.147*x-.074*y)-.41*wave
  z=change(z,-4.55+.12*wave,smooth((24.37-collar)/3.42))
  const rise=max(smooth((17.67-r)/5.17),
    smooth((17.58-max(abs(x)*1.22,-y*.995,y*1.29))/4.01)*smooth((12-abs(x))/5))
  z=change(z,0,rise)
  const [u,v]=shift([0,0],x-gate[0],y-gate[1],-approach)
  z=change(z,0,smooth((6-u)/2.42)*smooth((5.14-abs(v))/1.95)*smooth((u+4)/2))
  z-=1.76*smooth((1.79-max(abs(u),abs(v)))/1.34)
  z=change(z,-2.72,smooth((5.81-r)/1.62))
  // Keep the bailey walkable without introducing level shelves on the ditch.
  const approachPlane=smooth((x-21)/5)*smooth((62-x+.13*y)/5)*smooth((44-abs(y))/11)
  return change(z,yard,approachPlane)
}
const grid={
  crs:'EPSG:27700',east:318454,north:221262,datum:86,
  size:257,step:1.35,
  source:'Original conjectural terrain, after Cadw BR014, Radford 1960 p. 24 and CPAT Tretower settlement survey. No imported terrain or elevation survey.',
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

// Keep the water away from the terrain edge. Beyond its limits the channel
// is hidden by low shoulders and trees.
const water={material:'water',colour:'#5b817c'}
box([3,1],moat-.22,245,235,.22,0,water)
const groves=[
  [-40,-24,9,7],[-51,-21,11,8],[-47,-5,9,6],[-62,4,14,9],[-61,19,9,8],
  [-69,33,11,10],[-66,47,14,8],[-71,52,12,7],[-67,61,16,9],[-89,55,19,8],
  [-98,27,21,10],[-105,4,24,8],[-113,-30,27,9],[-86,-56,20,8],
  [-41,-54,11,8],[-25,-61,12,9],[-18,-57,9,8],[-2,-53,8,7],[12,-45,10,11],
  [21,-43,8,8],[45,-56,13,10],[73,-64,15,8],[83,-44,10,6],[96,-31,10,7],
  [96,-17,8,6],[105,-14,10,7],[109,-3,12,7],[111,18,17,9],[111,38,19,8],
  [87,56,19,8],[76,69,16,9],[53,63,10,7],[41,66,13,8],[28,71,9,6],
  [5,68,13,8],[-8,63,11,9],[-22,64,14,9],[-35,70,14,7],
  [2,104,28,8],[37,115,23,9],[64,111,26,10],[-73,100,25,8],
  [-41,-100,20,8],[12,-98,19,9],[62,-99,19,7],[78,-96,16,8],
  [-24,22,5,10],[25,-29,6,7]
]

// Openings are cut from the wall at every depth. Straight radial strips
// leave elbow room at the inner jamb and a narrower light at the outer slit.
const floor=[-2.29,1.78,6.89,11.96,16.66]
const towerR=5.79, insideR=3.05
const band=4.48
const plaster={material:'coursed',colour:'#a99080',pastColour:'#e6d5bd'}
const flare=(angle,n)=>Math.abs((angle-n+540)%360-180)
const mouths=[
  [[75,'basement'],[165,'basement'],[270,'down']],
  [[45,'entry'],[135,'fire'],[225,'descent'],[315,'seat']],
  [[0,'stair'],[135,'fire'],[180,'bridge'],[270,'seat']],
  [[0,'stair'],[45,'seat'],[180,'seat']]
]
function opening(a,r1,r2,z,h,left,right,sill,spring,head,mat,lining,centre=0,descent=false) {
  const w=right-left,r=.5*(r2+r1),depth=r2-r1
  const side=(t,l,b,peak,surface=mat)=>{
    if(l>.001 && peak>b+.001)member(a,r,b,l,depth,peak-b,surface,t)
  }
  const p=(left+right)/2
  if(descent===1)side((left+.94)/2,.94-left,z,sill)
  else side(p,w,z,sill)
  side(p,w,spring+head,h)
  // The structural bay may extend past a neighbouring facet. The frame
  // sits in the full-width recess and can carry a separate pointed light.
  const gap=lining[0],jamb=lining[1],trim=lining[2]||pale
  for(const sign of [-1,1]) {
    const j=centre+sign*gap*.5
    const end=sign>0?right:left
    const sideDoor=descent===sign
    if(sideDoor) {
      const t=(j+end)/2,w=abs(end-j)
      // Side passages flank the north-east entry and south-west window.
      side(t,w,sill+1.91,spring+head)
      member(a,3.192,sill,w,.36,1.93,mat,t)
      member(a,4.413,sill,w,.204,1.93,mat,t)
      put('arch',polar(3.849,a,t),sill+1.548,.98,w+.033,.368,a,soffit)
    } else side((j+end)/2,abs(end-j),sill,spring+head)
    if(sideDoor){
      member(a,3.193,sill,jamb,.372,spring-sill,trim,j-jamb/2)
      member(a,4.406,sill,jamb,.219,spring-sill,trim,j-jamb/2)
    } else member(a,r,sill,jamb,depth+.018,spring-sill,trim,j-sign*jamb/2)
  }
  if(head)put('arch',polar(r,a,centre),spring,gap,depth+.02,head,a+90,trim)
  return r
}
// Fine pointed heads for the outer openings. The masonry behind the two
// raked stones remains visible at the shoulders of the recessed opening.
function point(a,r,t,sill,w,h,d=.16,mat=pale){
  const apex=ray(a,r,sill+h,t)
  for(const sign of [-1,1])rake(ray(a,r,sill,t+w*.5*sign),apex,d,.115,mat)
}
function chamber(a,storey,kind,lower,upper,outer){
  const z=floor[storey]
  const segment=(a1,a2,b,t,w=3.84,surface=plaster,v=0)=>{
    if(t>b)member(a,(a1+a2)*.5,b,w,a2-a1,t-b,surface,v)
  }
  if(kind==='fire'){
    // This half bay stops at the back of the fireplace. The ashlar hood
    // and hearth need to remain readable after loss of the floor.
    segment(3.72,band+.01,lower,upper,3.62,plaster)
    segment(3,3.74,z+1.66,upper,3.24,plaster)
    segment(3.675,3.74,z+.06,z+1.7,1.82,soot)
    for(const sign of [-1,1]){
      const t=sign*1.11
      segment(2.91,3.74,z,z+1.7,.56,soffit,t)
      member(a,3.11,z+.02,.19,.97,1.46,pale,sign*.85)
      drum(polar(2.72,a,sign*.86),z+.62,.129,.77,pale)
      drum(polar(2.72,a,sign*.86),z+1.39,.176,.22,pale)
      drum(polar(2.72,a,sign*.86),z+.51,.155,.144,soffit)
      member(a,2.75,z+1.59,.38,.51,.23,soffit,sign*.94)
      member(a,2.71,z+1.55,.29,.42,.15,pale,sign*1.21)
      drum(polar(2.72,a,sign*1.21),z+1.47,.116,.13,pale)
      // Returns at each edge of the hood.
      member(a,2.77,z+1.81,.188,.6,1.12,pale,sign*.94)
    }
    member(a,2.98,z-.03,2.14,1.64,.135,soot)
    member(a,2.68,z+1.79,2.29,.7,.26,pale)
    member(a,2.46,z+1.94,2.31,.24,.14,soffit)
    rake(ray(a,2.39,z+2.04),ray(a,2.99,z+3.27),2.04,.18,soffit)
    member(a,2.935,z+3.23,2.15,.42,.13,pale)
    if(storey===1){
      for(const sign of [-1,1]){
        member(a,3.14,z+.11,1.36,.17,.154,dark,.18*sign)
        drum(polar(2.68,a,1.21*sign),z+1.70,.085,.106,iron)
      }
    }
    return
  }
  if(kind==='basement'){
    // A low oblique shaft cut through the batter. Narrow the light at
    // the outer skin and step up its sill as it passes through the wall.
    opening(a,3.02,band,lower,upper,-1.89,1.89,-.32,.67,0,ash,[1.31,.079,ash])
    opening(a,band,outer,lower,upper,-.82,.82,.11,.81,0,ash,[.358,.04,soffit])
    return
  }
  if(kind==='down'){
    opening(a,3.02,3.423,lower,upper,-1.86,1.86,z,z+1.72,.39,ash,[1.09,.129])
    segment(band-.14,band+.02,lower,upper,2.65,ash)
    return
  }
  if(kind==='entry'||kind==='stair'){
    opening(a,2.99,band,lower,upper,-1.879,1.879,z,z+1.845,.69,plaster,[1.53,.155],0,kind==='entry'?-1:0)
    if(kind==='entry'){
      opening(a,band,outer-.02,lower,upper,-2.42,2.42,z,z+1.79,.77,ash,[1.62,.18,ash])
      point(a,outer+.014,0,z+1.85,1.48,.69,.19,dress)
      for(const sign of [-1,1]) member(a,outer-.01,z,.14,.19,1.89,dress,sign*.76)
      member(a,4.39,z-.16,1.33,3.09,.16,soffit)
      for(const r of [3.34,5.32]){
        put('door',polar(r,a,.59),z,.99,.085,1.79,a,oak)
        for(const h of [.39,1.45])box(polar(r,a,.59),z+h,.97,.14,.097,a,iron)
      }
    } else {
      // One slit beside each landing. Continue the curved back of the
      // stair enclosure into the thickness of the adjoining wall.
      const sill=z+1.33
      opening(a,band,outer,lower,upper,-.87,.87,sill,z+2.52,.32,ash,[.41,.071])
      for(const sign of [-1,1])segment(3.54,4.48,lower,upper,.98,ash,sign*1.17)
      member(a,4.21,z-.18,1.94,2.52,.18,soffit)
    }
    return
  }
  const ledge=z+(kind==='bridge'?0:.17)
  opening(a,3.01,band,lower,upper,-1.795,1.795,ledge,z+2.21,.61,plaster,[2.05,.109,soffit],0,kind==='descent'?1:0)
  for(const sign of [-1,1]) {
    const t=sign*.729
    if((sign<0 && kind==='bridge') || (sign>0 && kind==='descent'))continue
    member(a,3.87,z+.14,.365,1.3,.42,soffit,t)
    member(a,3.87,z+.52,.451,1.42,.09,pale,t)
  }
  if(kind==='descent') {
    for(const r of [3.396,4.313])member(a,r,ledge,.154,.153,1.549,pale,1.022)
    member(a,3.848,ledge-.096,.137,1.002,.109,pale,.882)
  }
  if(kind==='bridge'){
    // A second opening beside the light is set off-centre under the gable.
    opening(a,band,outer,lower,upper,-2.31,.227,z,z+1.81,.626,ash,[1.111,.105],-.379)
    opening(a,band,outer,lower,upper,.227,2.31,z+.91,z+2.06,.352,ash,[.601,.083],.581)
    member(a,5.57,z+.91,.028,.041,1.433,iron,.581)
    // Keep this door a genuine through-passage. The adjacent annexe wall
    // continues below the narrow outer light.
    member(a,4.46,z-.191,2.05,3.02,.19,soffit)
    point(a,outer+.02,-.379,z+1.79,1.12,.66,.18)
  } else {
    const sill=z+.934
    opening(a,band,outer,lower,upper,-.821,.821,sill,z+2.048,.48,ash,[.666,.081])
    point(a,outer+.005,0,z+2.09,.64,.49,.114)
    if(storey>=2){
      for(const t of [-.11,.11])member(a,outer-.34,sill,.026,.037,1.409,iron,t)
      member(a,outer-.34,sill+.7,.526,.04,.041,iron)
    }
    member(a,4.43,ledge-.08,1.8,.37,.11,pale)
    if (kind!=='descent')member(a,3.86,sill-.12,.344,1.34,.71,dark,-.675)
  }
  member(a,3.72,ledge-.077,1.86,1.735,.081,soffit)
}
for(let stage=0;stage<4;stage++){
  const base=floor[stage],top=floor[stage+1],outer=stage===3?5.615:5.79
  for(let i=0;i<24;i++) {
    const a=i*15
    const inside=mouths[stage].some(([u])=>flare(a,u)<16)
    const outside=mouths[stage].some(([u,k])=>!['fire','down'].includes(k)&&flare(a,u)<(['entry','bridge'].includes(k)?16:1))
    if(stage===0 && a===240)member(a,3.235,base,1.16,.37,top-base,plaster)
    else if(stage===1 && a===15) {
      member(a,3.29,base,1.16,.5,top-base,plaster)
      member(a,4.05,base+3.211,1.18,.99,top-base-3.211,ash)
    } else if(stage===1 && a===0){
      member(a,3.283,base,1.163,.462,top-base,plaster)
    } else if(stage===1 && (a===255 || a===270)) {
      member(a,3.258,base,1.175,.421,top-base,plaster)
      member(a,3.954,base+1.86,1.18,1.07,top-base-1.86,ash)
    } else if(!inside) member(a,(insideR+band)/2,base,1.191,band-insideR+.014,top-base,plaster)
    if(!outside)member(a,(band+outer)/2,base,2*outer*Math.tan(7.5*deg)+.021,outer-band+.009,top-base,ash)
  }
  for(const [a,kind] of mouths[stage])chamber(a,stage,kind,base,top,outer)
}

// Basement batter, the rolled string and slight set-off above. The roofless
// tower retains the ends of the timber gallery sockets. Ring heights stop
// below the high ends of the two cellar lights.
const origin=[0,0]
for(const [z,r,h] of [[-2.8,6.548,1.91],[-.9,6.325,.43],[-.47,6.12,.42],[-.05,5.98,.155],
  [1.587,5.986,.118],[1.7,6.041,.157],[1.853,5.957,.091],[11.81,5.862,.152]])
  drum(origin,z,r,h,ash,r-5.52)
drum(origin,-2.753,3.41,.463,wall)
// A low cellar vault is Robinson's interpretation of the missing ceiling.
// Orient the conjectural barrel to stop short of the turning stair.
put('arch',origin,.59,6.75,6.21,1.051,60,lost)
drum(origin,1.638,3.22,.142,oak)
for(const z of [floor[2],floor[3],floor[4]]) {
  for (const t of [-2.03,-.73,.73,2.03]) {
    const w=2*Math.sqrt(3.34**2-t*t)
    box(polar(t,45),z-.412,w,.273,.289,135,dark)
    if(t<0)for(const sign of [1,-1]) {
      const p=polar(w*.5*sign-.107*sign,135,-t)
      box(p,z-.371,.162,.306,.279,135,{...ruin,colour:'#524138'})
    }
  }
  drum(origin,z-.126,3.144,.126,oak)
}
// A curved stair starts at the side of the entrance vestibule. Only the
// first treads and a sample of each return are modelled in the dark recess.
for(let j=0;j<7;j++) {
  const a=30-4.65*j
  member(a,4.10,1.64+j*.189,.414,1.05,.34,wall)
}
for(const z of [6.89,11.96]){
  const o=[4.056,.04]
  drum(o,z-4.327,.139,4.331,wall)
  for(let j=0;j<(z===6.89?18:14);j++){
    const a=j*25-41
    box(shift(o,.48,0,a),z-.198*(j+1),.929,.414,.2,a,soffit)
  }
}
// A short descending flight curves south from the window recess. The
// intermediate turn to the basement opening remains unresolved.
for(let j=0;j<8;j++) {
  if(j<3)member(268-4*j,3.914,-2.29+j*.217,.349,1.064,.22,wall)
  const a=241+4*j,bed=1.525-j*.217
  member(a,3.914,bed,.333,1.082,.236,wall)
  if(j<7)member(a,3.914,bed+.209,.056,1.045,.03,soffit,.145)
}
// The current timber steps and guard in the basement are illustrative.
for(let j=0;j<10;j++)member(32,2.01-j*.24,-.44-j*.19,1.08,.248,.08,oldOak)
for(const t of [-.48,.48]) {
  rake(ray(32,-.19,-2.28,t),ray(32,2.14,-.45,t),.127,.168,oldOak)
  rake(ray(32,-.19,-1.34,t),ray(32,2.14,.54,t),.081,.088,oldOak)
  for(const j of [0,4,9])member(32,2.01-j*.24,-.44-j*.19,.092,.094,.99,oldOak,t)
}
member(32,2.64,-.52,1.285,1.25,.17,oldOak)
// Illustrative vessels and a raised chest in the store, below a single
// bed, travelling coffer, low stools and cloth on the room levels.
function barrel(at,z,r) {
  drum(at,z,r,2.57*r,oak)
  for(const f of [.16,.76])drum(at,z+f*2.57*r,r+.015,.06,iron)
}
for (const [a,r] of [[64,2.45],[104,2.385],[129,2.327],[124,1.436]]) barrel(polar(r,a),floor[0],.408)
function coffer(at,z,a){
  box(at,z,1.34,.628,.576,a,oak)
  box(at,z+.572,1.416,.674,.077,a,dark)
  for(const x of [-.463,.463])box(shift(at,x,0,a),z+.039,.056,.688,.635,a,iron)
  box(shift(at,0,-.323,a),z+.408,.19,.032,.197,a,iron)
}
coffer(polar(2.35,352),floor[0],82)
coffer(polar(2.27,191),floor[1],268)
coffer(polar(2.28,68),floor[2],158)
const indigo={...lime,colour:'#3d5c74'}
const madder={...lime,colour:'#9e4232'}
const bed=[.48,1.91]
box(bed,1.78,2.01,1.205,.466,-11,dark)
box(bed,2.246,1.99,1.163,.212,-11,lime)
box(shift(bed,.234,0,-11),2.45,1.56,1.207,.061,-11,madder)
for(const s of [-1,1]){
  drum(shift(bed,s*.961,.592,-11),1.78,.061,1.183,oak)
  drum(shift(bed,s*.961,-.592,-11),1.78,.062,.813,oak)
}
box(shift(bed,-.717,0,-11),2.46,.43,.868,.121,-11,lime)
for (const [x,y,a] of [[1.23,-.95,24],[.165,-1.94,14]]){
  drum([x,y],6.89,.176,.437,dark)
  drum([x,y],7.327,.277,.069,oak)
}
box([1.36,.28],6.89,1.037,.67,.833,14,dark)
box([1.36,.28],7.723,1.63,.91,.081,14,oak)
box([1.579,.27],7.804,.569,.943,.028,14,indigo)
drum([1.41,.25],7.832,.143,.24,straw,.022)
// Covered lobby against the north-east door. A short rise fits between
// the two circles of masonry. Keep the pit and stair clear of one another.
const tread=.327,up=floor[1]/10
for(let i=0;i<10;i++)box(polar(6.62,45,-.851-(9-i)*tread),i*up,tread+.005,1.13,up,135,oak)
for(const r of [6.128,7.061]){
  rake(ray(45,r,-.031,-3.94),ray(45,r,1.648,-.81),.142,.201,dark)
  rake(ray(45,r,.954,-3.866),ray(45,r,2.699,-.79),.092,.101,oak)
  for(const i of [0,5,9])member(45,r,i*up+.13,.111,.109,1.02,oak,-.851-(9-i)*tread)
}
member(45,6.521,1.592,1.499,1.815,.188,dark)
for(const sign of [-1,1]){
  member(45,7.193,-.258,.183,.192,4.47,dark,.675*sign)
  member(45,6.445,4.022,.148,1.94,.166,oak,sign*.684)
  rake(ray(45,5.812,.57,.59*sign),ray(45,7.134,1.624,.59*sign),.15,.145,oak)
}
put('roof',polar(6.484,45),4.166,2.134,2.028,1.11,45,slate)
for(const s of [-1,1]){
  rake(ray(45,5.766,4.167,.96*s),ray(45,5.766,5.318),.152,.167,soffit)
}
// The second-floor door is offset from the gable. Beam seats bridge the
// gap to the raised western walk. Railings and full extent are uncertain.
const high=6.89
member(180,7.47,high-.165,1.94,3.54,.165,oak,-.204)
for(const s of [-1,1]){
  const t=-.204+s*.864
  member(180,7.44,high-.367,.209,3.69,.203,dark,t)
  for(const r of [6.03,8.186])member(180,r,high,.146,.147,2.41,dark,t)
  for(const z of [.531,1.14,2.301])member(180,7.13,high+z,.14,2.874,.146,oak,t)
  rake(ray(180,5.664,high+2.41,t+s*.202),ray(180,5.664,high+3.31,-.2),.159,.176,pale)
}
put('roof',polar(7.072,180,-.204),high+2.395,3.222,2.41,.918,180,slate)

// Beam slots circle the crown. Behind the open gallery the timber deck
// carries the central cone. Part of the wall head is ragged in both seasons.
drum(origin,16.66,5.61,.693,ash,2.57)
for(let i=0;i<12;i++){
  const a=i*30
  member(a,4.751,17.35,2.421,1.596,.421+vary(.03,.29),ash)
  member(a+15,5.862,17.358,.242,2.398,.24,dark)
  member(a+15,6.88,17.524,.169,.17,2.021,oak)
  rake(ray(a+15,5.52,15.99),ray(a+15,6.942,17.461),.194,.163,oak)
  member(a,6.844,18.613,3.811,.127,.108,dark)
}
drum(origin,17.77,5.68,.39,lost,2.49)
drum(origin,17.597,7.022,.157,oak,1.823)
drum(origin,17.751,7.034,.692,oak,.117)
drum(origin,19.463,7.083,.183,dark,1.408)
put('cone',origin,19.646,14.58,14.58,1.591,0,slate)
put('cone',origin,19.684,11.51,11.51,5.014,0,slate)
drum(origin,24.41,.083,.873,dark)

// From here on, wall levels refer to the raised c.1250 curtain. The west
// and south retain substantial lengths of it, the north and east much less.
const walk=6.89
function merlons(a,b,z,out,pitch=2.42){
  const {angle,length,pt}=span(a,b)
  bar(pt(0,out),pt(length,out),z,.52,.683,lost,.048)
  const n=Math.max(1,Math.round(length/pitch))
  for(let j=0;j<n;j++)box(pt((j+.5)*length/n,out),z+.68,length/n*.568,.583,.978,angle,lost)
}
function fabric(a,b,z,h,d,base=-1.59,chips=2,stone=wall){
  const {length,angle,pt}=span(a,b)
  if(z>base)bar(a,b,base,d,z-base,stone,.046)
  if(h>z)bar(a,b,z,d,h-z,lost,.05)
  for(let i=0;i<chips;i++){
    const width=length/chips*vary(.65,1.14)
    // Show a crumbled course on the high surviving stretches of
    // curtain. Retain the isolated tipped pieces at the lower breaks.
    const centre=pt((i+.51)*length/chips,vary(-.18,.18)*d), depth=d*vary(.47,.95)
    const height=vary(.22,.467), direction=angle+vary(-4,4), pitch=round(vary(-7,7))
    const finish=z>3 && width<=4 ? {...ruin,broken:true} : {...ruin,pitch}
    box(centre,z-.137,width,depth,height,direction,finish)
  }
}
function stroke(a,b,d,station,side=1,top=walk,base=-1.5){
  const {length,pt}=span(a,b)
  let start=0
  for(const [end,z,n] of station){
    const next=length*(end??1)
    fabric(pt(start),pt(next),z,top,d,base,n)
    start=next
  }
  if(side)merlons(a,b,top,side*(d/2-.238),d===1.397?3.12:2.42)
}
const NW=[-9.22,5.88],K=[-4.14,9.13],C=[4.56,9.568]
const NE=[8.16,6.53],E=[10.36,2.39]
const northPier=pit(-.21,2.415),southPier=pit(-.21,-2.415)
stroke(NW,K,1.61,[[.32,1.24],[.76,.24],[null,.57]])
stroke(K,C,1.59,[[.35,.38],[.72,.17,1],[null,.37]])
stroke(C,NE,1.58,[[.28,.75],[.65,1.24],[null,1.925]])
stroke(NE,E,1.61,[[.34,1.786],[.72,1.203],[null,.678]])
stroke(E,northPier,1.65,[[.47,.53],[null,.61]])
stroke(southPier,[4.283,-12.31],1.51,[[.27,.282],[.66,1.532],[null,2.331]],-1)
// Offset west stack and blocked solar hearth. Place the exterior offset
// beneath the new parapet and leave a real traversed loop high above.
const W=-9.28
stroke([W,-8.615],NW,1.79,[[.079,1.314],[.133,4.449],[.266,6.483],[.74,6.89,8],[.855,4.321],[.921,2.418],[null,.651]],0)
merlons([W,-8.615],[W,-1.569],walk,.649)
merlons([W,1.123],NW,walk,.649)
box([-10.43,-.23],-2.78,.848,3.172,8.12,0,wall)
box([-10.332,-.23],5.34,.653,2.662,1.553,0,wall)
box([-10.329,-.2],6.714,.739,2.733,.195,0,pale)
for(const sign of [-1,1]){
  box([-10.015,-.21+sign*.826],6.89,1.027,1.42,.976,0,wall)
  box([-10.167,-.21+sign*.647],7.825,.816,.912,.369,0,wall)
}
bar([W-.921,-6.151],[W-.921,2.644],4.93,.116,.117,pale)
bar([W-.921,-8.761],[W-.921,-6.12],4.93,.116,.117,dress)
// Re-open the later stack to a narrow slit in the past parapet as well.
// The blocked arch within it belongs to the former solar on this face.
function blocked(p,a,w,z,h,head){
  const u=v=>shift(p,v,0,a)
  box(p,z,w,.166,h+head,a,brick)
  for(const sign of [-1,1])box(u(sign*(w-.177)*.5),z,.178,.311,h,a,soffit)
  put('arch',p,z+h,w,.318,head,a,pale)
  box(p,z-.1,w+.084,.316,.118,a,soffit)
}
blocked([-8.36,-.23],90,2.49,1.311,1.415,.573)
blocked([-8.36,-4.23],90,1.44,1.725,1.371,.71)
// A later oven now obstructs the old southern stair. A second stair base
// farther north lies against the inside of the thirteenth-century wall.
box([-7.717,-6.79],-.56,1.613,2.093,1.27,0,ruin)
put('arch',[-6.933,-6.78],.412,1.073,.47,.401,90,ruin)
box([-6.906,-6.76],.009,.05,.801,.574,0,{...ruin,colour:'#593e32'})
for(let n=0;n<5;n++)box([-7.87,.785+.303*n],-.17,1.05,.305,.332+.149*n,0,wall)
const SW=[-8.865,-8.66]
drum(SW,-2.03,1.559,2.662,{...wall,sides:8},.768)
drum(SW,.632,1.556,5.688,{...lost,sides:8},.768)
put('cone',SW,6.32,3.278,3.278,1.561,0,{...slate,sides:8})
// Hall and chamber scars. The rubble stops short of the dressed stones.
// They are blocked in both eras. Short alternating chevrons indicate
// the earlier work that the thirteenth-century builders cut across.
const hallY=-8.946
stroke([-9.225,hallY],[-2.284,hallY],1.973,[[.193,1.536],[.31,4.747],[.724,5.994],[null,6.232]],-1)
for(const [x,width] of [[-6.24,1.162],[-3.829,1.943]]){
  blocked([x,hallY+.986],0,width,1.941,1.236,.731)
  for (const sign of [-1,1]){
    const off=sign*(width*.5-.117)
    drum([x+off,hallY+1.149],1.892,.065,1.312,pale)
    box([x+off,hallY+1.126],3.082,.245,.224,.17,0,soffit)
    for(let k=0;k<6;k++)
      rake([x+off+sign*(k%2?.061:-.061),hallY+1.241,1.955+.184*k],
        [x+off+sign*(k%2?-.061:.061),hallY+1.241,2.139+.184*k],.092,.086,pale)
  }
  blocked([x,hallY-.988],0,width*.596,2.184,1.017,.472)
}
blocked([-4.286,hallY+.991],0,1.127,.041,1.065,.543)
bar([-7.199,hallY-1.012],[-2.505,hallY-1.012],4.93,.134,.114,pale)

// Kitchen at the south. Two splayed slits and a curved fireplace survive
// in the canted wall. The later east doorway and a short vaulted passage
// open onto the bailey end of the narrow inner court.
const ky=-12.664,kx=.76
const sides=[[-2.722,-10.338],[-2.568,-12.11],[-.761,-12.624],[2.49,-12.64],[4.016,-12.048],[4.233,-10.802]]
fabric(sides[0],sides[1],4.49,walk,1.517,-2.386,3)
fabric(sides[1],[-1.558,ky],4.87,walk,1.512,-2.638,2)
fabric([3.165,ky],sides[4],4.449,walk,1.573,-2.324,2)
fabric(sides[4],sides[5],3.221,walk,1.566,-2.461,2)
fabric([-2.744,-10.71],[-2.729,hallY],4.843,walk,1.227,-1.91,3)
box([kx,-10.794],-.679,5.961,3.358,.728,0,wall)
for(const sign of [-1,1]){
  const x=kx+1.81*sign
  box([x,ky],-2.422,.983,1.595,3.804,0,wall)
  fabric([x-.49,ky],[x+.49,ky],4.632,walk,1.595,2.721,2)
  for(const edge of [-1,1]){
    const p=[x+edge*.549,ky+.125]
    box(p,1.382,.249,1.6,1.339,-edge*16.36,soffit)
    box([x+edge*.351,ky-.56],1.382,.334,.402,1.339,0,pale)
  }
  put('arch',[x,ky-.53],2.455,.537,.64,.284,0,pale)
}
// The deep recess is built of five tangent faces around a shallow bow.
for(let j=0;j<5;j++){
  const a=204+j*33,p=shift([kx,-11.91],1.123,0,a)
  box(p,.013,.967,.529,1.496,a+90,soot)
}
box([kx,ky-.583],-2.63,2.732,.663,7.68,0,wall)
for(const s of [-1,1]) {
  box([kx+1.006*s,ky+.113],-2.234,.46,1.431,3.634,0,wall)
  box([kx+.74*s,-11.844],.034,.199,.264,1.397,0,soffit)
}
put('arch',[kx,-12.387],1.398,2.324,1.183,1.251,0,pale)
box([kx,ky],2.649,2.699,1.648,4.222,0,wall)
box([kx,ky-.928],5.048,2.45,.459,1.862,0,wall)
for(const z of [3.174,3.886])for(let i=-1;i<=1;i++)
  box([kx+i*.553,ky-.94],z,.142,.043,.146,0,soot)
box([kx,ky-.968],4.93,2.743,.359,.143,0,pale)
for(const sign of [-1,1])
  rake([kx+sign*.531,ky-.966,4.192],[kx,ky-.966,4.731],.089,.094,pale)
bar([-2.476,ky+.42],[4.133,ky+.42],6.78,2.59,.112,lost)
merlons([-2.288,ky-.08],[4.148,ky-.08],walk,-.507)
box([kx,-11.333],.044,2.35,1.81,.094,0,soot)
for(const a of [-25,27])box([kx,-11.483],.145,.921,.176,.159,a,dark)
bar([-.343,-11.288],[1.82,-11.288],1.308,.036,.047,iron)
for(const x of [-.329,1.797])box([x,-11.297],.133,.041,.041,1.215,0,iron)
const pot={...iron,colour:'#b47247'}
drum([kx,-11.321],.439,.266,.347,pot,.038)
drum([kx,-11.321],.766,.293,.051,iron,.034)
box([kx,-11.321],.696,.495,.062,.061,0,iron)
box([kx,-11.32],.794,.026,.026,.542,0,iron)
// Revise the north wall in line with the later Cadw phasing.
fabric([-2.71,-8.19],[-.042,-8.31],1.133,3.467,1.025,-1.18,4)
fabric([1.56,-8.348],[3.825,-8.38],2.044,3.467,1.025,-1.18,2)
for(const x of [.031,1.491])box([x,-8.33],-.79,.162,1.087,2.731,0,pale)
put('arch',[kx,-8.33],1.938,1.636,1.026,.662,0,dress)
box([kx,-8.33],2.6,1.645,1.026,.867,0,lost)
for(const s of [-1,1])rake([kx+s*.79,-7.794,1.942],[kx,-7.794,2.635],.139,.128,dress)
fabric([4.191,-8.031],[4.191,-9.33],1.514,3.572,.856,-1.38,2)
put('arch',[4.191,-10.08],1.823,1.731,.854,.734,90,dress)
box([4.191,-10.08],2.557,.853,1.748,1.264,0,lost)
put('arch',[4.996,-10.088],1.802,1.839,1.398,.73,90,lost)
bar([4.46,-9.222],[5.814,-9.222],0,.281,2.404,lost)
bar([4.331,-10.933],[5.47,-10.933],0,.254,2.377,lost)
sideRoof([.78,-8.244],[.78,-12.091],3.339,4.517,6.986,.214)
for(const x of [-1.583,.54,2.663])sideRoof([x,-8.244],[x,-12.091],3.196,4.374,.184,.174,oak)

// The inner gate. Its buried tip pit sits beneath a short level section
// of deck, separate from the sloping trestles out across the wet ditch.
const inner=-2.221,face=2.87
const gt=(x,y,z)=>[...pit(x,y),z]
for(const s of [-1,1]){
  const y=s*2.157
  fabric(pit(inner,y),pit(.68,y),s>0?.718:1.01,8.72,2.116,-2.22,3)
  fabric(pit(.68,y),pit(face,y),s>0?1.26:.72,8.72,2.118,-2.43,3)
  box(pit(0,s*1.038),-1.871,2.02,.233,1.895,approach,wall)
  box(pit(s*1.461),-1.838,1.114,2.294,1.889,approach,wall)
  box(pit(inner+.172,s*1.031),-.119,.309,.268,2.335,approach,dress)
  box(pit(face-.242,s*1.173),-1.88,.51,.363,4.174,approach,dress)
  put('door',pit(inner+.694,s*.922),.067,1.014,.103,2.236,approach,oak)
  for(const z of [.461,1.827])box(pit(inner+.694,s*.922),z,1.04,.139,.085,approach,iron)
  box(pit(.152,s*1.007),.014,2.104,.155,.124,approach,oldOak)
  box(pit(face-.11,s*1.067),4.334,.236,1.796,3.522,approach,lost)
}
put('arch',pit(inner+.238),2.207,2.214,.542,1.092,approach+90,dress)
put('arch',pit(face-.28),2.279,2.41,.666,1.17,approach+90,dress)
box(pit(.318),3.288,4.132,2.371,1.114,approach,lost)
box(pit(.329),3.45,5.088,2.536,1.113,approach,lost)
box(pit(inner+.225),4.563,.449,2.368,4.155,approach,lost)
box(pit(face-.198),4.562,.446,.712,.638,approach,lost)
box(pit(face-.183),6.507,.395,2.529,2.213,approach,lost)
put('arch',pit(face-.193),6.223,.497,.424,.286,approach+90,dress)
box(pit(.347),7.857,5.087,6.396,.412,approach,lost)
for(const s of [-1,1]){
  merlons(pit(inner,2.98*s),pit(face,2.98*s),8.72,0,2.01)
  merlons(pit(s<0?inner+.24:face-.221,-2.89),pit(s<0?inner+.24:face-.221,2.89),8.72,0,1.94)
}
put('roof',pit(.239),8.213,4.159,5.629,1.941,approach,slate)
for(let i=0;i<7;i++)
  box(pit(-1.634,2.949+.286*i),-.35,1.073,.293,.494+i*.157,approach,wall)
box(pit(.007),.042,1.852,2.108,.102,approach,oak)
for(let i=0;i<8;i++){
  box(pit(.234*i-.819),.022,.139,2.069,.059,approach,oldOak)
}
// Modern and medieval railings share a speculative gradient. A break
// in the temporary deck at the foot of the gate suggests the tipping leaf.
const start=2.028, end=16.698
const gradient=(x)=>.159-(x-start)*3.28/(end-start)
const bridge=(x,y,lift)=>gt(x,y,gradient(x)+lift)
for (const s of [-1,1]){
  rake(bridge(start,.788*s,-.194),bridge(end,.788*s,-.194),.257,.226,{...oldOak,phase:'both',pastColour:oak.colour})
  rake(bridge(start,.934*s,1.018),bridge(end,.934*s,1.018),.094,.114,{...oldOak,phase:'both',pastColour:dark.colour})
  rake(bridge(start,.93*s,.46),bridge(end,.93*s,.46),.073,.085,oldOak)
}
const treadway={material:'timber',colour:'#887467',pastColour:'#9c7357'}
for(let i=0;i<16;i++) {
  const u=change(start,end,i/16),v=change(start,end,(i+1)/16)
  rake(bridge(u,0,-.075),bridge(v-.01,0,-.075),2.011,.151,treadway)
  if(i<12 || !(i%2)) box(pit(u),gradient(u)-.037,.076,1.716,.097,approach,oldOak)
}
for (const x of [2.44,5.332,8.63,11.73,14.37,16.605]){
  const floor=gradient(x)
  for(const s of [-1,1]){
    const p=pit(x,.934*s)
    const ground=min(floor-.438,level(...p)-.208)
    box(p,ground,.156,.177,floor+1.097-ground,approach,treadway)
    if(x>4&&x<12)rake(gt(x,.859*s,ground+.377),gt(x,-.827*s,floor-.353),.14,.163,treadway)
  }
  box(pit(x),floor-.45,.24,2.244,.157,approach,treadway)
}

// Radford's small inset provides approximate directions and lengths for the
// three outer curtains. Build the kinked southern limb around the culvert.
const northTower=[60,40],eastTower=[52,-27]
const ramp=yard+4.891
const flank=(a,b,bays,top=ramp,side=1)=>stroke(a,b,1.397,bays.map(([end,z])=>[end,z,1]),side,top,-5.658)
flank(NE,[17,22.55],[[.286,1.27],[.61,-.193],[null,-1.504]],3.463)
flank([17,22.55],[38.572,33.157],[[.25,-1.682],[.592,-2.563],[null,-2.919]],2.313)
flank([38.572,33.157],northTower,[[.337,-1.991],[.609,-1.643],[.797,.11],[null,.731]])
const toe=[16.332,-22.235],toe2=[31.918,-26.616]
const neck=span(sides[4],toe)
const culvert=neck.pt(8.252)
flank(sides[4],neck.pt(7.25),[[.316,2.487],[.691,1.732],[null,.733]],3.66,-1)
put('arch',culvert,-3.381,2.21,1.423,1.036,neck.angle,pale)
fabric(neck.pt(7.21),neck.pt(9.324),.732,3.66,1.414,-2.345,2)
merlons(neck.pt(7.213),neck.pt(9.326),3.66,-.411)
flank(neck.pt(9.316),toe,[[.393,.681],[null,-.28]],3.66,-1)
for(const u of [6.419,9.973]){
  box(neck.pt(u,-.974),-5.24,1.161,1.331,5.489,neck.angle,wall)
  sideRoof(neck.pt(u,-1.608),neck.pt(u,-.64),.196,.777,1.207,.256,pale)
}
flank(toe,toe2,[[.28,-1.061],[.633,-1.886],[null,-1.23]],2.555,-1)
flank(toe2,[49.552,-26.954],[[.287,-1.443],[.538,-.729],[.77,-.111],[null,1.302]],ramp,-1)
for(const x of [35.292,40.685,46.443]){
  const bottom=-5.01,top=x<36?-1.762:x<43?-1.088:-.317
  box([x,-27.645],bottom,1.19,1.24,top-bottom,-1,wall)
  rake([x,-28.19,top],[x,-27.134,top+.38],1.217,.183,pale)
}
// East gate position unknown. The farm is represented only by anonymous
// masses that screen parts of the curtain. Omit private layouts.
const far=span(eastTower,northTower),gap=31.74
flank(far.pt(2.44),far.pt(13.71),[[.42,.646],[.687,-.945],[null,-1.362]],ramp,-1)
flank(far.pt(53.08),northTower,[[.23,-2.161],[.766,.351],[null,.875]],ramp,-1)
for (const [a,b] of [[13.701,gap-1.67],[gap+1.67,53.115]]){
  bar(far.pt(a),far.pt(b),yard-.81,1.396,ramp-yard+.81,lost)
  merlons(far.pt(a),far.pt(b),ramp,-.443,2.896)
}
put('arch',far.pt(gap),yard+2.431,3.53,1.43,1.779,far.angle,dress)
bar(far.pt(gap-1.687),far.pt(gap+1.687),yard+4.21,1.4,.688,lost)
merlons(far.pt(gap-1.68),far.pt(gap+1.68),ramp,-.44,1.62)
for(const s of [-1,1])box(far.pt(gap+1.584*s),yard-.698,.305,1.541,3.136,far.angle,dress)
function roundTower(p,a) {
  const loc=(r,t=0)=>shift(p,r,t,a)
  drum(p,-4.83,3.724,1.748,wall)
  const z=yard+6.937
  for(let i=1;i<14;i++){
    const angle=a+360*i/14
    const m=2.773+.846*sin(i*.84)+.367*cos(i*2.16)
    const adjacent=i===1||i===13
    const side=shift(p,adjacent?3.064:2.777,0,angle)
    box(side,yard,adjacent?1.433:1.647,adjacent?.942:1.531,m,angle+90,wall)
    box(side,yard+m,adjacent?1.433:1.651,adjacent?.942:1.53,z-m-yard,angle+90,lost)
    box(side,yard+m-.127,1.255,.838,vary(.23,.597),angle+vary(80,100),ruin)
    if(i%2===1)box(shift(p,3.254,0,angle),z+.527,1.416,.562,.868,angle+90,lost)
  }
  for(const s of [-1,1]){
    box(loc(2.803,.734*s),yard,.316,1.588,2.708,a+90,pale)
    rake([...loc(3.578,.637*s),yard+1.839],[...loc(3.578),yard+2.743],.158,.139,pale)
  }
  put('arch',loc(2.825),yard+1.912,1.342,1.586,.796,a+90,pale)
  box(loc(2.768),yard+2.708,1.651,1.542,z-yard-2.708,a+90,lost)
  drum(p,z,3.573,.536,lost,.6)
  drum(p,z-.157,2.876,.165,oak)
  put('cone',p,z,5.947,5.947,2.427,0,slate)
}
roundTower(eastTower,144)
drum(northTower,-4.738,3.356,3.379,wall,1.36)
drum(northTower,-1.36,3.361,6.215,lost,1.362)
drum(northTower,4.85,3.384,.604,lost,.524)
put('cone',northTower,4.862,5.613,5.613,2.814,0,slate)
for(let j=0;j<7;j++){
  const a=360*j/7
  box(shift(northTower,3.118,0,a),5.427,1.136,.565,.78,a+90,lost)
  box(shift(northTower,2.736,0,a+5),-1.54,1.94,1.24,vary(.31,.731),a+85,ruin)
}

// Working roofs along the lost curtain. The past service structures keep
// the north side and leave a crooked lane from the east gate.
const grey={...ruin,material:'slate',colour:'#657074'}
for(const [p,a,w,d,h] of [[far.pt(19,2.528),far.angle,17.44,7.936,3.916],
  [far.pt(44.828,2.04),far.angle,16.12,7.57,4.72],[[30.67,23.2],23.5,21.16,7.4,3.73],
  [[28.96,-17.791],-12.9,13.74,5.5,3.61],[[45.461,31.71],16.53,9.3,7.74,2.48]]){
  box(p,yard-1.88,w,d,h+1.88,a,{...ruin,colour:'#a89478'})
  put('roof',p,yard+h,w+.68,d+.694,d*.312,a,grey)
}
for(const [x,y,a,w,d] of [[40.1,26.415,22,15.2,6.84],[27.191,19.792,24,10.081,7.57],[49.21,11,83,12.93,5.28]]) {
  const p=[x,y]
  box(p,yard-.696,w,d,3.282,a,dark)
  put('roof',p,yard+2.58,w+.51,d+.83,d*.475,a,straw)
  put('door',shift(p,-1,-d*.5-.071,a),yard,1.671,.141,2.127,a,oak)
  for(const f of [-.453,.134,.464])
    box(shift(p,f*w,-d*.5-.031,a),yard-.271,.165,.172,2.891,a,oak)
  box(shift(p,0,-d*.5-.095,a),yard+2.364,w,.195,.184,a,oak)
}
for(const [x,y] of [[37,20],[38.21,20.18],[33.24,18.12]])barrel([x,y],yard,.534)
for(const [a,b,w] of [[far.pt(gap),[44.21,1.32],3.144],[[44.24,1.293],[37.31,-7.62],3.32],
  [[37.32,-7.62],outside,2.837],[[37.332,-7.168],[34.258,17.616],1.807]])
  bar(a,b,yard-.19,w,.252,track,.589)
for(const [a,b,w] of [[pit(inner),[6.741,-4.08],1.514],[[7.065,-4.212],[7.405,2.39],1.233],
  [[6.96,-4.107],[5.137,-9.094],1.298],[[3.83,-10.19],[5.547,-10.156],1.461]])
  bar(a,b,-.162,w,.211,track,.23)

for(const [key,eye,look] of [
  ['green',[121,-62,48],[23,9,1.43]],
  ['angle',[38.78,-17.424,-1.384],[50.234,-25.66,-.87]],
  ['pit',gt(19,0,-.931),gt(1.4,0,1.48)],
  ['bend',[8.662,-1.27,1.989],[8.126,-.284,2.095]],
  ['vents',[kx,-7.581,1.448],[kx,-8.766,1.387]],
  ['scars',[-7.433,-1.786,2.199],[-6.306,-4.771,2.318]],
  ['hood',ray(135,-2.683,3.291),ray(135,-1.771,3.302)],
  ['down',ray(225,3.851,3.691,.38),ray(225,3.809,2.963,.88)],
  ['store',ray(75,-2.037,-1.193,.462),ray(75,-.581,-1.128,.376)],
  ['crossing',[1.509,.221,8.537],[-1.32,.24,8.33]],
  ['parapet',[-18.45,4.76,12.379],[-10.184,-.619,6.454]],
  ['overhead',[-1.42,-1.15,13.33],ray(45,.674,13.635,.131)],
  ['crown',[-46.16,-34.82,38.19],[8.15,3.53,9.693]]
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
// Confirm the main subjects remain visible. Also check through-openings
// from chamber to exterior on both sides of the automatic portrait offset.
for(const phase of ['past','present']) for(const bias of [1,426/390]) {
  for(const [key,target] of [
    ['green',[6,0,14.131]],['angle',[51.97,-26.958,-1.984]],
    ['pit',gt(1.279,0,1.029)],['bend',ray(45,6.566,3.14,-.611)],
    ['bend',ray(45,6.222,4.02,-.81)],['bend',ray(45,6.766,1.292,-2.17)],
    ['vents',[kx,-11.002,.642]],['vents',[kx-1.862,-13.539,1.842]],['vents',[kx+1.862,-13.539,1.842]],
    ['scars',[-6.24,-7.623,2.564]],['scars',[-3.829,-7.62,2.564]],
    ['scars',[-6.877,-7.432,2.58]],['scars',[-2.953,-7.332,2.899]],
    ['hood',ray(135,2.345,1.998)],['hood',ray(135,2.295,4.869)],
    ['hood',ray(135,3.471,2.831)],['down',ray(225,3.959,2.584,1.513)],
    ['down',ray(245,3.927,1.58)],['down',ray(257,3.915,.912,.072)],
    ['store',ray(75,6.119,.542)],['crossing',ray(180,6.1,8.39,-.379)],
    ['parapet',[-10.88,-.23,5.125]],['parapet',[-10.68,-.217,7.915]],['overhead',ray(45,6.04,14.313)],
    ['crown',ray(225,7.714,17.38)]
  ]) clearRay(key,phase,target,bias)
}

// Test the margins of each phone crop in projection as well as depth.
// Controls occupy part of the upper right and bottom centre of the view.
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
for(const bias of [1,426/390]){
  clearRay('store','past',ray(75,2.032,-1.991,-.211),bias)
  for(const [key,target] of [
    ['bend',ray(45,5.892,5.318)],['bend',ray(45,6.766,1.292,-2.17)],
    ['vents',[kx-1.851,-13.558,1.955]],['vents',[kx+1.851,-13.558,1.955]],
    ['vents',[kx,-11.028,.455]],['scars',[-6.894,-7.759,2.282]],
    ['scars',[-2.801,-7.763,2.564]],['hood',ray(135,2.55,1.861)],
    ['hood',ray(135,3.03,5.242)],['down',ray(225,3.874,2.584,1.147)],
    ['down',ray(241,3.915,1.78,.072)],['down',ray(257,3.915,.912,.072)],
    ['store',ray(75,5.81,.386)],
    ['store',ray(75,2.222,-2.224,.1)],['parapet',[-10.455,-.196,4.48]]
  ])visible(key,target,bias)
}
for (const phase of ['past','present']) {
  for(const [a,z,t=0] of [[75,.38],[165,.38],[225,3.32],[315,3.32],[45,2.91],
    [180,8.27,.52],[180,8.27,-.32],[270,8.637,.051],[45,13.19,.063],[180,13.19,.063]]) {
    segment('Tower bay '+a,phase,place(ray(a,0,z,t)),place(ray(a,6.23,z,t)))
  }
  for(const s of [-1,1])segment('Kitchen slit',phase,
    place([kx+s*1.81,-10.61,1.841]),place([kx+s*1.81,-13.752,1.841]))
  segment('Entry stair',phase,place(ray(45,3.8,3.131)),place(ray(45,3.8,3.131,-1.796)))
  segment('Descent',phase,place(ray(225,3.8,2.917)),place(ray(225,3.8,2.917,1.956)))
  segment('Inner gateway',phase,place(gt(-2.8,0,1.28)),place(gt(4,0,1.28)))
  segment('Culvert',phase,place([...neck.pt(8.25,1.28),-3.243]),place([...neck.pt(8.25,-1.28),-3.243]))
}
// Compare the hand-set dimensions with independent rounded controls.
// These tests do not imply measured registration or known floor heights.
assert(abs(towerR*2-38*.3048)<.02 && abs(insideR*2-20*.3048)<.02,'Clark tower diameters')
assert(abs(towerR-insideR-9*.3048)<.01,'Wall thickness')
assert(abs(distance(eastTower,northTower)-67)<1,'Bailey inset')
assert(abs(level(8,0)-level(31,-6)-3.1)<.1,'Motte rise')
assert(level(...pit(0))< -1.49 && level(...pit(8))<moat,'Separate pits')
assert(level(...pit(17))>moat && level(...pit(3))>moat,'Bridge abutments')
assert(abs(high-walk)<.01,'Bridge and wall walk')
assert(floor.length===5 && floor[0]<0 && floor[1]>0,'Four levels in tower')
assert(parts.length<=1500 && views.length===13,'Site budget')
assert(grid.heights.every(Number.isFinite),'Terrain')
const chapters=parseGuide(readFileSync(file('guide.md'),'utf8'))
const record=siteRecord(fileURLToPath(file('')).replace(/[\\/]$/,''))
assert(record.chapters.every(c=>c.sources.length>=3),'Chapter sources')
assert.deepEqual(views.map(v=>v.key),chapters.map(c=>c.key))
const scene={finish:'castle',terrain:true,ground:'#929962',parts,views,groves}
checkScene(scene,chapters)
checkTerrain(grid)
for(const [name,data] of [['terrain.json',grid],['scene.json',scene]]) {
  const text=JSON.stringify(data)+'\n'
  if(process.argv.includes('--check')) {
    assert.equal(text===readFileSync(file(name),'utf8').replaceAll('\r\n','\n'),true,'Regenerate '+name)
  } else writeFileSync(file(name),text)
}
console.log('Tretower Castle',parts.length,'parts,',views.length,'views,',grid.heights.length,'terrain samples')
