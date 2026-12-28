// Conwy, c.1350. Run with Node 24. Evidence, dimensional limits and phases in sites/conwy/README.md.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide} from '../community/content.mjs'
import {checkScene,checkTerrain} from '../heritage/model.mjs'

const output = file => new URL('../../sites/conwy/' + file, import.meta.url)
const parts = [], views = []
const rad = Math.PI/180, round = n => Math.round(n*1000)/1000
const bearing = 5
const court = 15
const shift = ([x,y],u,v,a=0) => [x + u*Math.cos(a*rad) - v*Math.sin(a*rad), y + u*Math.sin(a*rad) + v*Math.cos(a*rad)]
const place = ([x,y,z]) => [...shift([0,0],x,y,bearing),z+court].map(round)
const rubble = {material:'stone',colour:'#a9a69e',pastColour:'#eee3ce'}
const trim = {material:'stone',colour:'#d0ab91'}
const foundation = {material:'stone',colour:'#97928a'}
const timber = {material:'timber',colour:'#996947',phase:'past'}
const lead = {material:'metal',colour:'#75808a',phase:'past'}
const earth = {material:'earth',colour:'#b79a74',phase:'past'}
const lost = {material:'stone',colour:rubble.pastColour,phase:'past'}
const grass = {material:'grass',colour:'#93a16a'}
function put(type, xy, z, w, d, h, a=0, surface=rubble) {
  assert(Math.min(w,d,h) > .001, 'Non-positive part at ' + xy)
  parts.push({type,at:place([...xy,z]),size:[w,d,h].map(round),rotate:round(a+bearing),...surface})
}
const block = (...args) => put('box',...args)
function circle(xy,z,r,h,surface=rubble,thickness=0) {
  put(thickness ? 'ring' : 'column',xy,z,2*r,2*r,h,0,thickness ? {...surface,thickness} : surface)
}
function span(a,b) {
  const [x,y] = [b[0]-a[0],b[1]-a[1]]
  const length = Math.hypot(x,y), angle = Math.atan2(y,x)/rad
  return {length,angle,pt:(u,v=0)=>shift(a,u,v,angle)}
}
function bar(a,b,z,d,h,surface=rubble,extra=0) {
  const {length,angle,pt} = span(a,b)
  block(pt(length/2),z,length+extra,d,h,angle,surface)
}

// Each opening cuts the entire depth. Sills, jambs and the arched head are separate.
function wall(a,b,bottom,top,depth,openings=[],surface=rubble) {
  const {length,angle,pt} = span(a,b)
  let from = 0
  function panel(lo,hi,z,end) {
    if (hi>lo && end>z) block(pt((lo+hi)/2),z,hi-lo,depth,end-z,angle,surface)
  }
  for (const [u,w,sill,spring,rise=0,panes=false] of openings) {
    const left = u-w/2, right = u+w/2
    assert(from<=left && right<=length && spring+rise<=top && sill>=bottom, 'Opening at ' + [a,b,u])
    panel(from,left,bottom,top)
    panel(left,right,bottom,sill)
    if (rise) {
      const archStone=surface.phase ? {...trim,phase:surface.phase} : trim
      put('arch',pt(u),spring,w,depth+.07,rise,angle,archStone)
      for (const side of [-1,1]) block(pt(u+side*(w*.5-.09)),sill,.18,depth+.07,spring-sill,angle,archStone)
    }
    if (panes) {
      const width = w-(rise ? .36 : 0)
      put('window',pt(u),sill,width,.1,spring-sill,angle,{material:'glass',colour:'#657679',phase:'past'})
      if(w>1.5) block(pt(u),sill,.12,.24,spring-sill,angle,{...trim,phase:'past'})
      block(pt(u),sill-.16,w+.22,depth+.28,.16,angle,trim)
    }
    panel(left,right,spring+rise,top)
    from=right
  }
  panel(from,length,bottom,top)
}

function battlements(a,b,z,side=1,surface=rubble,pitch=2.72) {
  const {length,angle,pt} = span(a,b)
  const count = Math.round(length/pitch)
  block(pt(length/2,side),z,length+.1,.72,.74,angle,surface)
  for (let i=0;i<count;i++) {
    const xy = pt((i+.5)*length/count,side)
    block(xy,z+.74,length/count*.57,.74,1.08,angle,surface)
  }
}
const tower = {
  northWest:[-44,15], kitchen:[-15,14], stockhouse:[12,13.5], chapel:[40.5,13.5],
  southWest:[-42.5,-9.5], prison:[-16.5,-24], bakehouse:[12,-16], king:[42.5,-14]
}

// Indicative bedrock fitted to the plan. Keep the platforms level under foundations,
// descend towards the Conwy on the east and the smaller Afon Gyffin to the south.
const clamp = n => Math.max(0, Math.min(1,n))
const south = [[-57,-13],[-42,-16],[-17,-30],[13,-22],[43,-20],[62,-10]]
const north = [[-57,26],[-49,22],[41,20],[50,17],[62,5]]
function edge(points,x) {
  const i = points.findIndex(([u])=>x<=u)
  if (i<0) return points.at(-1)[1]
  if (i===0) return points[0][1]
  const [a,b]=points[i-1], [u,v]=points[i]
  return b+(v-b)*(x-a)/(u-a)
}
function coast(x,y) {
  if(x>3.55 && x<7.4 && Math.abs(y+1.1)<1.75) return court-2.1
  const irregular = Math.sin(.42*x+.23*y)+Math.sin(.19*x-.73*y)
  const spur = Math.max(-56-x,x-62,edge(south,x)-y,y-edge(north,x))
  const bed = court-Math.max(0,spur)*Math.max(1.3,1.88+irregular*.19)
  const hill = 9+Math.cos(x/17)*1.7+Math.sin(y/11)*1.5
  const quay = clamp((24-x-.52*y+irregular*2.1)/31)*hill
  const town = quay*clamp((y+32+.12*x+irregular)/9)-2
  const far = clamp((-y-54-.23*x+irregular*.9)/19)*clamp((36-x)/24)*(hill+18*clamp((-y-54)/100))-2
  const ridge = clamp((Math.hypot(x,y)-103+irregular)/62)*(hill*1.34+4*Math.sin(.04*x+.03*y))-2
  return Math.max(-1.2,bed,town,far,ridge)
}
const grid = {
  size:241,step:1.5,crs:'EPSG:27700',east:278376,north:377455,datum:0,
  source:'Beyond the Ruins · indicative bedrock and bank after Cadw CN004 and the site plan. Local heights are illustrative.',
  licence:'CC BY-SA 4.0',heights:[]
}
for (let j=0;j<grid.size;j++) for (let i=0;i<grid.size;i++) {
  const x=(i-120)*grid.step,y=(120-j)*grid.step
  const fade=clamp((180-Math.max(Math.abs(x),Math.abs(y)))/15)
  grid.heights.push(round(fade*coast(...shift([0,0],x,y,-bearing))))
}
put('floor',[0,0],-15.43,358,358,.23,-bearing,{material:'water',colour:'#507a80'})

// Hold footing heights and the approximate 85 m north frontage within the model.
// These are checks of internal consistency, not additional survey evidence.
assert.equal(tower.chapel[0]-tower.northWest[0],84.5)
for (const [x,y] of Object.values(tower)) for (let a=0;a<360;a+=5)
  assert(coast(...shift([x,y],6,0,a))>=court-2.8,'Unsupported drum at '+[x,y,a])

// Hollow drums. Ring courses under and above the pierced storeys keep a smooth
// circular silhouette. Open faces are tangent panels with deep vertical reveals.
for (const [id,c] of Object.entries(tower)) {
  const inner = ['stockhouse','chapel','king','bakehouse'].includes(id)
  const high = id==='prison' ? 19.05 : 19.2
  const facing = {northWest:14,kitchen:12,stockhouse:14,chapel:10,southWest:2,prison:4,bakehouse:2,king:6}[id]
  const foot = id==='bakehouse' ? {material:'stone',colour:'#b7a394',pastColour:'#b4aca0'} : foundation
  circle(c,-2.8,6.22,2.75,foot)
  circle(c,-.05,6.05,2.6,rubble,2.6)
  circle(c,2.55,6.14,.24,trim,2.58)
  const n=16, width=12*Math.tan(Math.PI/n)+.014
  for (let i=0;i<n;i++) {
    const angle = 360*i/n
    const fc = shift(c,5.1,0,angle)
    const relative = (i-facing+n)%n
    const windows=[]
    if ([0,4,8].includes(relative)) {
      const sill = relative%8 ? 6.8 : 13.5
      windows.push([width/2,1.23,sill,sill+1.85,.67,true])
    } else if (relative===6 || relative===10) {
      const z=relative===6 ? 3.65 : 9.7
      windows.push([width/2,.2,z,z+1.82])
    }
    wall(shift(fc,0,-width/2,angle),shift(fc,0,width/2,angle),2.79,high,1.8,windows)
  }
  circle(c,high,6.21,.24,rubble,2.1)
  circle(c,high+.24,6.13,.72,rubble,.8)
  for (let i=0;i<12;i++) {
    const a = 30*i+7, xy=shift(c,5.7,0,a)
    block(xy,high+.96,1.67,.83,1.08,a+90,rubble)
  }
  for (const z of [5.5,11.95,18.2]) circle(c,z,4.43,.26,timber)
  const chapel = id==='chapel'
  put('cone',c,high-.12,10,10,chapel?3.68:1.62,0,{material:'slate',colour:'#657383',phase:'past'})
  if (chapel) put('cone',c,high-.32,9.5,9.5,3.4,0,{material:'slate',colour:'#657080',phase:'present'})
  if (inner) {
    const turret = shift(c,4.27,0,{stockhouse:278,bakehouse:110,chapel:220,king:135}[id])
    circle(turret,18.9,1.84,5.73,rubble,.85)
    circle(turret,24.63,1.95,.36,trim,.87)
    circle(turret,24.99,1.86,.56,rubble,.57)
    for(let i=0;i<6;i++) block(shift(turret,1.55,0,i*60),25.55,.64,.86,.78,i*60,rubble)
    put('cone',turret,25.2,2.65,2.65,1.18,0,{material:'slate',colour:'#5d6b7c',phase:'past'})
  }
}
console.log('Outcrop and round towers',parts.length)


// West approach. Pass south through the barbican gate, then turn east between the
// two towers. Recessed crossing and open slots keep the view into the yard clear.
const curtain = 10.3
function stretch(a,b,side,openings=[],z=curtain,depth=3,finish=rubble) {
  wall(a,b,-1,z,depth,openings)
  battlements(a,b,z,side,finish)
}
stretch([-39.1,13],[-20,12],1.12,[[5,.22,5,6.7],[13.5,.22,4.4,6.1]])
stretch([-10,12],[7,11.5],1.12,[[4,.22,4.4,6.1],[13,.22,5,6.7]])
stretch([17,11.5],[35.5,11.5],1.12,[[4,.22,4.8,6.4],[13,.22,4.1,5.7]])
stretch([-41,-5.6],[-41,10],1.52,[[8.6,3.56,0,3.1,2.05]],curtain,3.8)
for (let y=.15;y<6.5;y+=1.14) {
  block([-43.1,y],8.46,.87,.52,.84,0,trim)
  block([-43.25,y],9.3,1.4,.54,1,0,trim)
}
block([-43.51,3],curtain,.89,6.9,1.6,0,lost)
for (let y=1.61;y<4.6;y+=.44) block([-41.95,y],3.95,.14,.14,1.35,0,timber)
block([-41.95,3],4.22,.18,3,.13,0,timber)
bar([-51,-10],[-52,4],-1,1.37,6.25)
bar([-52,4],[-54.6,16],-1,1.37,6.25)
bar([-51,-10],[-47.5,-10],-1,1.37,6.25)
bar([-54.6,16],[-55.5,24],-1,1.4,6.25)
stretch([-55.5,24],[-49.7,24],.45,[[2.9,2.76,0,2.9,1.6]],5.25,1.55)
bar([-49.7,24],[-48.5,18],-1,1.27,6.25)
for (const loc of [[-51,-10],[-52,3],[-54.6,16],[-55.5,24],[-49.7,24]]) {
  circle(loc,-3.35,1.67,8.74)
  circle(loc,5.39,1.89,.43,trim)
  circle(loc,5.82,1.78,1.14,rubble,.57)
}
for (const [a,b] of [[[-51,-10],[-52,3]],[[-52,3],[-54.6,16]]]) battlements(a,b,5.25,.3)
block([-52.6,22],-4,5.92,7,4.02,0,foundation)
block([-52.6,28.75],-.25,3.08,7,.25,0,timber)
block([-52.6,28.75],-.25,3,7,.25,0,{material:'timber',phase:'present'})
for (const x of [-53.85,-51.35]) {
  block([x,28.8],.86,.13,7.15,.16,0,timber)
  for (const y of [25.45,28.8,32.1]) block([x,y],0,.15,.15,.95,0,timber)
}
for (let i=0;i<22;i++) block([-52.6,32.5+i*.45],-13,3.8,.45,13-i*.36,0,foundation)
bar([-53,-10],[-64,-8],-12,1.75,15,foundation)
bar([8,18],[.4,29],-11,1.75,14,foundation)

// The kitchen, stables, and flanking guardrooms are lost above their foundations.
function service(x1,x2,y,depth,angle=0) {
  const w=x2-x1, center=[(x1+x2)/2,y]
  const point = (u,v) => shift(center,u,v,angle)
  block(center,-.03,w,depth,.12,angle,earth)
  for (const u of [-w/2,w/2]) {
    block(point(u,0),0,.54,depth,.45,angle,foundation)
    block(point(u,0),.45,.27,depth,3.12,angle,timber)
  }
  block(point(0,-depth/2),3.16,w,.31,.37,angle,timber)
  for (let u=-w/2;u<=w/2;u+=w/Math.round(w/3.1)) {
    block(point(u,-depth/2),0,.49,.5,.41,angle,foundation)
    block(point(u,-depth/2),.41,.22,.23,2.92,angle,timber)
  }
  put('roof',center,3.53,w+.47,depth+.7,1.84,angle,{material:'slate',phase:'past'})
  block(center,5.27,w+.59,.25,.17,angle,timber)
}
service(-25,1.6,7.08,6.68,-2)
for(const y of [-1.45,7.5]) service(-39,-34.2,y,4.42,90)
for(let i=0;i<9;i++) {
  const post=shift([-11.7,7.08],-13.3+i*26.6/9,-3.34,-2)
  block(shift(post,.49,0,-2),2.74,1.33,.16,.13,-2,{...timber,pitch:41})
  block(shift(post,26.6/9-.49,0,-2),2.74,1.33,.16,.13,-2,{...timber,pitch:-41})
}
for(const [x,y] of [[-20,4.7],[-20.74,4.8],[-20.42,5.4],[-7,4.54],[-6,4.67]]) {
  circle([x,y],0,.35,.9,timber)
  for(const z of [.15,.68]) circle([x,y],z,.371,.064,{material:'metal',phase:'past'})
}
console.log('Approach and service court',parts.length)

// South range. Keep the centre of each hall window open right through the curtain.
stretch([-38,-12.5],[-20.6,-18.15],-1.05,[[4,1.54,2.6,5.36,.9,true],[8.5,1.54,2.6,5.36,.9,true],[13,1.54,2.6,5.36,.9,true]])
stretch([-12,-20.1],[7.25,-15.16],-1.05,[[3.4,1.54,2.6,5.36,.9,true],[9.5,1.54,2.6,5.36,.9,true],[14.5,1.54,2.6,5.36,.9,true]])
wall([-35,-4],[-21,-8],-.2,7.75,1.23,[[5,2,2,5.15,1.46,true]])
wall([-21.1,-8],[-9,-9],-.2,7.75,1.23,[[4,2.24,2,5.12,1.5,true],[10,2.14,0,2.67,1.4]])
wall([-9.3,-9],[3,-5.6],-.2,7.75,1.23,[[5.2,2.2,2,5.15,1.46,true]])
wall([-35.3,-3.6],[-38.3,-13],0,7.75,1)
wall([2.7,-5.4],[5.9,-15.7],0,7.75,1,[[5,2.3,2,5.2,1.52,true]])
const hallRuns = [[[-36.2,-8.5],[-20.1,-13.31]], [[-20.1,-13.31],[-9.2,-14.54]], [[-9.2,-14.54],[4.24,-10.72]]]
for (const [j,[a,b]] of hallRuns.entries()) {
  const {length,angle,pt} = span(a,b)
  const d=11.52
  put('roof',pt(length/2),7.75,length+1.72,d,2.13,angle,lead)
  block(pt(length/2),9.78,length+.44,.24,.17,angle,lead)
  block(pt(length/2),0,length+.2,d-1.26,.1,angle,timber)
  block(pt(length/2),7.64,length+1.05,d-.25,.11,angle,timber)
  // Raised rolls break the lead sheets along the pitch of the roof.
  for(let u=1;u<length;u+=1.72) for(const side of [-1,1])
    block(pt(u,side*d/4),8.79,6.05,.078,.092,angle+90,{...lead,pitch:round(-side*Math.atan2(2.13,d/2)/rad)})
  const count=[3,2,3][j]
  for (let i=0;i<count;i++) {
    const u=(i+.5)*length/count
    const intact=j===0&&i===2
    put('arch',pt(u),4.15,10.63,.6,3.6,angle+90,intact?trim:{...trim,phase:'past'})
    for (const side of [-1,1]) {
      block(pt(u,4.86*side),0,.6,.92,4.15,angle,trim)
      if (!intact) block(pt(u,4.58*side),4.15,.6,1.45,.37,angle,{...trim,phase:'present'})
    }
  }
}
for(const [x,y,angle] of [[-27,-11,-16],[-23,-12.3,-16],[-8.92,-14,15],[-6.13,-13,15]]) {
  wall(shift([x,y],0,-4.93,angle),shift([x,y],0,4.93,angle),0,7.72,.48,[[5.1,1.68,.09,2.53,.87]],{...trim,phase:'past'})
}
// Long board, trestles, benches and speculative place settings at human scale.
const hallSpot=(x,y)=>shift([-16,-13.6],x,y,-6)
for(const offset of [-.11,2.31]) {
  block(hallSpot(0,offset),.83,7.72,.94,.12,-6,timber)
  for (const side of [-1,1]) {
    block(hallSpot(0,offset+side*.87),.48,7.02,.36,.09,-6,timber)
    for(const u of [-2.9,2.9]) block(hallSpot(u,offset+side*.87),.1,.23,.33,.38,-6,timber)
  }
  for(const u of [-3,0,3]) block(hallSpot(u,offset),.1,.17,.76,.73,-6,timber)
  for(const u of [-2.81,-.35,1.62,2.92]) circle(hallSpot(u,offset+.1),.95,.17,.047,{material:'earth',colour:'#b87955',phase:'past'})
}
// Great hall fireplace against the Prison Tower. A raked hood is simplified here.
const hearth = [-16.54,-17.68]
block(hearth,0,3.21,1.35,.26,0,trim)
block([-16.54,-17.98],.24,2.5,.44,1.8,0,{material:'stone',colour:'#423931'})
for(const dx of [-1.34,1.34]) block(shift(hearth,dx,0),.26,.42,.97,1.67,0,trim)
block(hearth,1.93,3.3,1.2,.46,0,trim)
block(hearth,2.39,2.68,1,.48,0,trim)
block(hearth,2.87,2.1,.85,.47,0,trim)
block(hearth,3.34,1.52,.71,4.38,0,rubble)
console.log('Hall range',parts.length)


// Middle gate, bridge and well. A shallow interruption in the rock is sufficient
// for the bridge comparison. The full measured depth of the well is not drawn.
stretch([12,-11],[12,8.4],0,[[10,2.4,0,2.46,.8]])
wall([8,-4],[8,1.7],-1,6.2,1.14,[[3,2.5,0,2.46,.8]])
for(const y of [-3.5,1.23]) bar([8,y],[11,y],-1,.94,7.2)
block([9.3,-1.14],4.25,3.8,4.8,1.98)
battlements([8,-4],[8,1.7],6.2,.1)
circle([4.87,1.47],-.12,1.32,1.09,foundation,.41)
circle([4.87,1.47],.97,1.38,.18,trim,.49)
circle([4.87,1.47],.015,.91,.016,{material:'metal',colour:'#172332'})
for (const x of [3.83,5.92]) block([x,1.47],1.15,.14,.17,1.25,0,timber)
block([4.87,1.47],2.4,2.53,.18,.17,0,timber)
block([4.87,1.47],.17,.031,.03,2.24,0,timber)
block([5.38,-1.1],-2.15,6.5,5.88,2.16,0,{...grass,phase:'present'})
block([5.38,-1.1],-.3,4.38,2.32,.4,0,timber)
for(const y of [-2.14,-.12]) {
  block([5.4,y],.95,4.52,.14,.14,0,timber)
  for(const x of [3.4,5.4,7.4]) block([x,y],.1,.12,.12,.95,0,timber)
}

// The L-shaped suite wraps the south and east sides of the royal court. The
// two-storey facades use separate passes so the visitor can see through either.
stretch([17,-13.7],[37.6,-13.7],-1,[[4,.2,5.2,6.7],[7,.2,5.3,6.8],[13,1.85,5.25,7.5,.6,true]])
wall([16.7,-4.8],[39,-4.8],-.1,4.24,1.27,[[2,2.1,0,2.3,1.09],[7,1.57,1.45,2.94,.58],[13,2,0,2.33,.76],[18,1.76,1.51,3,.55]])
wall([16.7,-4.8],[39,-4.8],4.24,9.37,1.27,[[2,1.63,4.24,6.53,.66],[5.1,1.34,5.36,7.33,.54,true],[8.56,2.04,5.29,7.6,.6,true],[12.3,2.04,5.29,7.6,.6,true],[17.65,1.98,5.3,7.65,.6,true]])
bar([17,-13.7],[17,-4.65],-.1,1,9.47)
bar([27.15,-13.7],[27.15,-4.65],-.1,.72,9.47)
for(const x of [19.1,23.42,29.78,35.6]) {
  put('arch',[x,-8.93],6.8,8.6,.61,2.57,90,x===23.42?trim:{...trim,phase:'past'})
  for (const y of [-5.53,-12.22]) block([x,y],5.83,.61,.63,.97,0,trim)
}
wall([30,-4.76],[30,10.5],0,4.24,1.22,[[2.5,2.37,0,2.42,1.11],[6.8,2.23,1.2,2.81,.61],[10.8,1.32,1.31,2.79,.47]])
wall([30,-4.76],[30,10.5],4.24,9.37,1.22,[[3,1.65,4.24,6.8,.61],[8.32,2.48,5.38,7.62,.7,true]])
wall([39,-10],[39,9],-1,4.24,3,[[7.74,2.1,0,2.48,.64]])
wall([39,-10],[39,9],4.24,10.3,3,[[3,1.41,5.7,7.62,.39,true],[6.7,1.41,5.7,7.62,.39,true],[10.4,1.41,5.7,7.62,.39,true],[14.1,1.41,5.7,7.62,.39,true]])
battlements([39,-9],[39,9],10.3,-1.33,lost)
for(let y=-8;y<9;y+=1.55) block([40.67,y],9,1,.53,1.32,0,trim)
bar([30,-.48],[39,-.48],0,.56,4.24)
for(const [p,w,d,a] of [[[27.4,-8.8],21.48,9.52,0],[[34.43,2.53],15.8,9.42,90]]) {
  block(p,4.08,w-.35,d-.9,.16,a,timber)
  put('roof',p,9.37,w+.23,d+.42,1.5,a,lead)
  block(p,10.78,w+.31,.23,.16,a,lead)
}
// Two independent timber stairs. Treads, rail and sloping stringers spring from
// the same rise and going. Leave the east passage clear below its upper end.
function stairs(foot,angle,width) {
  const n=17, rise=4.24/n, going=.41, pitch=round(Math.atan2(rise,going)/rad)
  const length=Math.hypot(going,rise)*n
  const pt=(step,side=0)=>shift(foot,step*going,side*width/2,angle)
  for(let j=0;j<n;j++) block(pt(j),rise*(j+1)-.098,.426,width,.098,angle,timber)
  for (const side of [-.9,.9]) {
    block(pt(8,side),8.5*rise-.29,length,.19,.24,angle,{...timber,pitch})
    block(pt(8,side),9*rise+.86,length,.1,.105,angle,{...timber,pitch})
    for(const j of [0,4,8,12,16]) block(pt(j,side),rise*(j+1),.125,.125,.94,angle,timber)
  }
  block(pt(16.78),4.1,.52,width,.14,angle,timber)
}
stairs([18.72,2.73],-90,2.04)
stairs([22.18,-1.97],0,1.73)

// Three turrets on the water side. Outer steps disappear in the present phase.
const waterTowers=[[50.2,14],[58,4.45],[59.3,-7.47]]
for(const p of waterTowers) {
  circle(p,-2.7,2.14,8.06)
  circle(p,5.36,2.37,.33,trim)
  circle(p,5.69,2.16,.98,rubble,.64)
}
for(const [a,b] of [[waterTowers[0],waterTowers[1]],[waterTowers[1],waterTowers[2]],[waterTowers[2],[46,-12.1]]]) stretch(a,b,-.37,[],4.84,1.28)
for(let i=0;i<31;i++) block([47.34,18.8+i*.62],-15,1.96,.62,15-i*.47,0,{...foundation,phase:'past'})
for(let i=0;i<11;i++) block([47.34,14.45+i*.39],-.1,1.96,.39,.13+i*.019,0,foundation)
console.log('Castle total',parts.length)
assert(parts.length<=1500,'Part budget exceeded')

for (const [key,eye,look] of [
  ['rock',[73,-116,75],[.81,-1.56,4.68]],
  ['approach',[-51.36,36.4,3.54],[-52.51,23.5,3.47]],
  ['passage',[-49.64,2.01,2.55],[-41.5,3.07,5.68]],
  ['service',[-29.96,-.89,2.24],[-15.84,5.35,3.27]],
  ['hall',[-31.66,4.8,14.63],[-14.36,-10.8,5.56]],
  ['arches',[-10.81,-14.72,2.35],[-21.3,-12.8,4.62]],
  ['well',[-.92,-4.68,3.76],[6.61,.09,1.35]],
  ['court', [18.93,7.45,3.1],[27.62,-3.38,5.08]],
  ['chapel',[22.18,21.2,34.92],[39.8,13.3,17.91]],
  ['river',[57.2,72.86,30.42],[47,11.42,1.4]]
]) {
  views.push({key,eye:place(eye),look:place(look)})
}
const chapters = parseGuide(readFileSync(output('guide.md'),'utf8'))
const keys = chapters.map(c=>c.key)
assert.deepEqual(keys,views.map(v=>v.key))
// Colour and scale references for distant ground, outside the castle and town.
const groves = [[-135,-102,27,7],[-75,-121,33,9],[-32,-106,24,7],[0,-141,48,8],
  [77,-119,27,7],[131,-85,34,9],[149,65,28,8],[100,117,40,8],[26,143,28,7],
  [-59,133,33,6],[-127,129,30,8],[-143,77,20,7]]
const scene={finish:'castle',terrain:true,ground:'#969965',parts,views,groves}
checkTerrain(grid)
checkScene(scene,chapters)
for (const [file,record] of [['terrain.json',grid],['scene.json',scene]]) {
  const json = JSON.stringify(record)+'\n'
  if (process.argv.includes('--check')) {
    assert.equal(readFileSync(output(file),'utf8').replaceAll('\r\n','\n')===json,true,file+' needs regenerating')
  } else writeFileSync(output(file),json)
}
