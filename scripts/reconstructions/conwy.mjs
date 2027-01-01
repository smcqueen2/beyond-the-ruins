import { pane } from './glazing.mjs'
import { setting } from './relief/setting.mjs'
// Conwy, c.1350. Run with Node 24. Evidence, dimensional limits and phases in sites/conwy/README.md.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {parseGuide} from '../community/content.mjs'
import {checkScene,checkTerrain} from '../heritage/model.mjs'

const glazing=[]
const output = file => new URL('../../sites/conwy/' + file, import.meta.url)
const parts = [], views = []
const rad = Math.PI/180, round = n => Math.round(n*1000)/1000
const bearing = 5
const court = 15
const shift = ([x,y],u,v,a=0) => [x + u*Math.cos(a*rad) - v*Math.sin(a*rad), y + u*Math.sin(a*rad) + v*Math.cos(a*rad)]
const place = ([x,y,z]) => [...shift([0,0],x,y,bearing),z+court].map(round)
const rubble = {material:'stone',colour:'#a9a69e',pastColour:'#eee3ce'}
const trim = {material:'coursed',colour:'#d0ab91'}
const foundation = {material:'stone',colour:'#97928a'}
const timber = {material:'timber',colour:'#996947',phase:'past'}
const lead = {material:'metal',colour:'#75808a',phase:'past'}
const earth = {material:'earth',colour:'#b79a74',phase:'past'}
const lost = {material:'stone',colour:rubble.pastColour,phase:'past'}
const worn = {material:'path',colour:'#a68d6a',phase:'past'}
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
function wall(a,b,bottom,top,depth,openings=[],surface=rubble,{drum=false,reverse=drum}={}) {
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
      if (!drum) for (const side of [-1,1]) block(pt(u+side*(w*.5-.09)),sill,.18,depth+.07,spring-sill,angle,archStone)
    }
    if (panes) {
      const width = w-(rise && !drum ? .36 : 0)
      // The existing framed glass ends at the spring. Finish just the head,
      // bedding the base within the top rail. Never select a new opening.
      if (rise) glazing.push(pane(place([...pt(u),spring-.06]),bearing+angle+(reverse?180:0),w,.06,rise))
      put('window',pt(u),sill,width,.1,spring-sill,angle,{material:'glass',colour:'#657679',phase:'past'})
      if(w>1.65) block(pt(u),sill,.12,.24,spring-sill,angle,{...trim,phase:'past'})
      if (!drum && w>=1.5) block(pt(u),sill-.16,w+.22,depth+.28,.16,angle,trim)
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
const north = [[-57,26],[-49,22],[41,20],[46,19],[50,17],[57,9],[62,5]]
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
  // Vary the weathered foot of the cliff but retain a continuous bearing
  // surface behind the parapets. A narrow tongue carries the water stair.
  const cut=clamp((x-45.7)/.82)*clamp((49.73-x)/1.13)*clamp((y-13.7)/1.3)
  const bed = court-Math.max(0,spur)*Math.max(1.02,1.62+irregular*.27)
  const rock = Math.min(bed,court-cut*Math.max(0,y-13.7)*.93)
  const toe = court-3.7-Math.max(0,y-17.6)*.72-Math.max(0,14-y)*1.06-1.45*Math.abs(x-47.6)
  // The north bank runs north-west, away from the Stockhouse Tower. Keep
  // a broad open reach east of the confluence, not a ring of distant hills.
  const inland = 40-x-.69*y+irregular*1.45+Math.sin(.1*y)*1.6
  const townRise = 8.9+clamp((-x-44)/99)*12+1.13*Math.cos(y/14)+.5*Math.sin(x/6)
  const town = clamp(inland/23)*townRise*clamp((y+34+.12*x+irregular)/10)-1.7
  const upper = clamp((-y-54-.18*x+irregular*1.27)/23)*clamp((109-x+.19*y+irregular*1.6)/84)
  const ridge = 8+clamp((-y-52)/85)*(14+6*Math.sin(x/29)+5*Math.cos(y/13))
  const far = upper*ridge-1.3
  return Math.max(-1.2,rock,toe,town,far)
}
const grid = {
  size:241,step:1.5,crs:'EPSG:27700',east:278376,north:377455,datum:0,
  source:'Beyond the Ruins · indicative bedrock and bank after Cadw CN004 and the site plan. Local heights are illustrative.',
  licence:'CC BY-SA 4.0',heights:[]
}
// Leave the tidal reach clear of the embankment aligned north-east
// from the eastern bridgehead. This landscape omits the modern bridges.
setting(grid,'conwy',(x,y)=>coast(...shift([0,0],x,y,-bearing)),{
  start:133,end:285,
  shape(x,y,far) {
    const smooth=t=>clamp(t)**2*(3-2*clamp(t))
    const crossing=smooth((x-125)/85)*smooth((460-x)/95)*smooth((118-Math.abs(y-.53*x+40))/65)
    return far*(1-crossing)-crossing*1.4
  }
})
put('floor',[0,0],-15.43,2278,2278,.23,-bearing,{material:'water',colour:'#507a80'})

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
  const n=14, width=12*Math.tan(Math.PI/n)+.014
  for (let i=0;i<n;i++) {
    const angle = 22.5*facing+360*i/n
    const fc = shift(c,5.1,0,angle)
    const windows=[]
    if ([0,4,7].includes(i)) {
      const sill = i===4 ? 6.8 : 13.5
      windows.push([width/2,1.23,sill,sill+1.85,.67,true])
    } else if (i===5 || i===9) {
      const z=i===5 ? 3.65 : 9.7
      windows.push([width/2,.2,z,z+1.82])
    }
    wall(shift(fc,0,-width/2,angle),shift(fc,0,width/2,angle),2.79,high,1.8,windows,rubble,{drum:true})
  }
  circle(c,high,6.21,.24,rubble,2.1)
  circle(c,high+.24,6.13,.72,rubble,.8)
  for (let i=0;i<12;i++) {
    const a = 30*i+7, xy=shift(c,5.7,0,a)
    block(xy,high+.96,1.67,.83,1.08,a+90,rubble)
  }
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
  wall(a,b,-1,z,depth,openings,rubble,{reverse:side<0})
  battlements(a,b,z,side,finish)
}
stretch([-39.1,13],[-20,12],1.12,[[5,.22,5,6.7],[13.5,.22,4.4,6.1]])
stretch([-10,12],[7,11.5],1.12,[[4,.22,4.4,6.1],[13,.22,5,6.7]])
stretch([17,11.5],[35.5,11.5],1.12,[[4,.22,4.8,6.4],[13,.22,4.1,5.7]])
// Interrupt the earlier parapet line where the machicolated walk projects.
wall([-41,-5.6],[-41,10],-1,curtain,3.8,[[8.6,3.56,0,3.1,2.05]])
battlements([-41,-5.6],[-41,-.38],curtain,1.52)
battlements([-41,6.38],[-41,10],curtain,1.52)
for(const y of [1.57,4.43]) {
  put('door',[-40.36,y],.08,1.57,.14,3.06,0,timber)
  for(const z of [.54,2.51]) block([-40.36,y],z,1.47,.18,.107,0,{material:'metal',phase:'past'})
}
for (let y=.15;y<6.5;y+=1.14) {
  block([-43.1,y],8.46,.87,.52,.84,0,trim)
  block([-43.25,y],9.3,1.4,.54,1,0,trim)
}
// Leave slots between the supports behind the new projecting breastwork.
battlements([-43.54,-.48],[-43.54,6.52],curtain,0,lost,2.4)
for(const y of [-.31,6.41]) block([-42.98,y],10.2,1.48,.61,.88,0,lost)
for (let y=1.61;y<4.6;y+=.44) block([-41.95,y],3.95,.14,.14,1.35,0,timber)
block([-41.95,3],4.22,.18,3,.13,0,timber)
bar([-51,-10],[-52,4],-1,1.37,6.25)
bar([-52,4],[-54.6,16],-1,1.37,6.25)
bar([-51,-10],[-47.5,-10],-1,1.37,6.25)
bar([-54.6,16],[-55.5,24],-1,1.4,6.25)
stretch([-55.5,24],[-49.7,24],.45,[[2.9,2.76,0,2.9,1.6]],5.25,1.55)
bar([-49.7,24],[-48.5,18],-4,1.27,9.25)
for (const loc of [[-51,-10],[-52,3],[-54.6,16],[-55.5,24],[-49.7,24]]) {
  circle(loc,-5.78,1.67,11.17)
  circle(loc,5.39,1.89,.43,trim)
  circle(loc,5.82,1.78,1.14,rubble,.57)
}
for (const [a,b] of [[[-51,-10],[-52,3]],[[-52,3],[-54.6,16]]]) battlements(a,b,5.25,.3)
block([-52.6,22],-5.5,5.92,7,5.52,0,foundation)
for(let x=-53.52;x<-51.6;x+=.46) block([x,23.83],3.44,.112,.12,1.16,0,timber)
block([-52.6,23.83],3.67,2.3,.125,.133,0,timber)
block([-52.6,28.75],-.25,3.08,7,.25,0,{material:'timber',colour:'#785637',pastColour:timber.colour})
for (const x of [-53.85,-51.35]) {
  block([x,28.8],.86,.13,7.15,.16,0,timber)
  for (const y of [25.45,28.8,32.1]) block([x,y],0,.15,.15,.95,0,timber)
}
// A solid ramp landing fits the deep gap under the timber bridge. The
// inclined cap meets its first supporting block at the bridge threshold.
for(let i=0;i<9;i++) block([-52.6,33.24+i*2],-12,4.1,2.01,10.99-i*.94,0,foundation)
const rampAngle=round(-Math.atan(.47)/rad)
block([-52.6,40.83],-5.31,20.38,4.1,1.11,90,{...foundation,pitch:rampAngle})

// The two junctions of the borough walls. Limit the NW reach to the turret
// altered for Telford's road. A faceted arc leaves its gorge open to the town.
const townStone = {material:'stone',colour:'#939089'}
function townWall(a,b,z,material=townStone) {
  bar(a,b,-12,1.79,z+12,material)
  battlements(a,b,z,a[1]<0 ? .46 : -.46,material,3.35)
}
townWall([-51,-10],[-68,-8],3.48)
townWall([-68,-8],[-96,-8.7],5.11)
townWall([8,17],[-16,51],1.1,{...townStone,phase:'past'})
const turret = [-17.84,53.6]
for(let i=0;i<6;i++) {
  const a=125.22-i*30, b=a-30
  const corner=k=>shift(turret,3.18,0,k)
  bar(corner(a),corner(b),-13.3,1.23,16.4,townStone,.45)
}
block(turret,.78,5.29,2.72,.32,125.22,timber)
townWall([-19.7,56.25],[-34.5,77.1],1.1)

// A few roof groups suggest scale on the Castle Street axis. These silhouettes
// stand for built frontage only. There is no evidence of specific plots here.
for(const [row,starts] of [[1,[0,10,21,35,49,60]],[-1,[1,13,25,41,54,68]]]) {
  for(const [i,u] of starts.entries()) {
    const c=shift([-54,47],u,11*row,125)
    const z=coast(...c)-court+3.76+.71*Math.sin(i*3.5+row)
    const angle=125+Math.cos(i+row)*2, width=9.7+Math.cos(u)*1.48, d=6.2+.49*Math.sin(u)
    block(c,z-8,width,d,8,angle,{material:'stone',colour:['#bfb39a','#ab9b86','#978e7e'][i%3]})
    put('roof',c,z,width+.56,d+.56,2.6+.45*Math.cos(u),angle,{material:'slate',colour:['#636670','#695f58','#76757a'][i%3]})
    if (i%3===1) block(shift(c,width*.43,.4,angle),z,1.2,.92,3.62,angle,townStone)
  }
}

// Worn ways run only where underlying turf is level. Alternate top heights
// slightly to avoid flicker where the grass margins merge at junctions.
const routes = [
  [[-52.54,21.75],[-50.9,15.02],2.74],
  [[-51.04,15.67],[-47.46,2.71],2.92],
  [[-48.4,3],[-29.82,3],2.88],
  [[-30.63,3.02],[-17.16,.82],3.27],
  [[-18.12,.93],[3.35,-1.08],3.74],
  [[-24.6,2.84],[.85,2.07],2.83],
  [[-12.35,.48],[-7.85,-8.48],2.43],
  [[8,-1],[16.3,-1],2.28],
  [[15.84,-1.01],[29.76,-2.1],2.21],
  [[15.72,-1.18],[18.74,2.49],1.92],
  [[30.02,-2.18],[45.4,-2.18],2.02],
  [[44.88,-2.55],[47.34,12.39],2.19]
]
for (const [i,[a,b,d]] of routes.entries()) {
  const {length,angle,pt}=span(a,b)
  for(let j=0;j<=10;j++) for(const side of [-.5,0,.5])
    assert(coast(...pt(j*length/10,d*side))>=court-.049,'Unsupported path '+i)
  block(pt(length/2),-.049,length,d,.086+i*.003,angle,worn)
}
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
  for (let u=-w/2+w/Math.round(w/3.1); u<w/2-.001; u+=w/Math.round(w/3.1)) {
    block(point(u,-depth/2),0,.49,.5,.41,angle,foundation)
    block(point(u,-depth/2),.41,.22,.23,2.92,angle,timber)
  }
  put('roof',center,3.53,w+.47,depth+.7,1.84,angle,{material:'slate',phase:'past'})
  block(center,5.27,w+.59,.25,.17,angle,timber)
}
service(-25,1.6,7.08,6.68,-2)
for(const y of [-1.64,7.74]) service(-38.97,-34.17,y,4.19,90)
for(let i=0;i<9;i++) {
  const post=shift([-11.7,7.08],-13.3+i*26.6/9,-3.34,-2)
  block(shift(post,.49,0,-2),2.74,1.33,.16,.13,-2,{...timber,pitch:41})
  block(shift(post,26.6/9-.49,0,-2),2.74,1.33,.16,.13,-2,{...timber,pitch:-41})
}
// A timber partition and two feed boxes define the open stable bays.
for(const i of [3,6]) {
  const point=(x,y)=>shift([-11.7,7.08],-13.3+i*26.6/9+x,y,-2)
  block(point(0,-1.45),.09,.14,3.72,1.16,-2,timber)
  block(point(0,-1.45),1.25,.21,3.82,.12,-2,timber)
  block(point(1.43,-2.64),.09,2.32,.63,.61,-2,timber)
  block(point(1.43,-2.64),.7,2.11,.44,.04,-2,{...earth,colour:'#6b5338'})
}
for(const [x,y] of [[-20,4.7],[-20.74,4.8],[-20.42,5.4],[-7,4.54],[-6,4.67]]) {
  circle([x,y],0,.35,.9,timber)
  for(const z of [.15,.68]) circle([x,y],z,.371,.064,{material:'metal',phase:'past'})
}
console.log('Approach and service court',parts.length)

// South range. Keep the centre of each hall window open right through the curtain.
stretch([-38,-12.5],[-20.6,-18.15],-1.05,[[4,1.54,2.6,5.36,.9,true],[6.2,.19,.27,1.69],[8.5,1.54,2.6,5.36,.9,true],[10.7,.19,.27,1.69],[13,1.54,2.6,5.36,.9,true]])
stretch([-12,-20.1],[7.25,-15.16],-1.05,[[3.4,1.54,2.6,5.36,.9,true],[6.4,.19,.27,1.69],[9.5,1.54,2.6,5.36,.9,true],[12.15,.19,.27,1.69],[14.5,1.54,2.6,5.36,.9,true]])
// Close the two angled curtain ends against the Prison Tower. Its circular
// face alone would leave triangular shafts of daylight beside the chimney.
bar([-20.94,-18.94],[-11.72,-19.29],-1,2.31,11.3)
block([-16.8,-17.55],.008,9.17,2.14,.088,-4,timber)
wall([-35,-4],[-21,-8],-.2,7.75,1.23,[[5,2,2,5.15,1.46,true]])
wall([-21.1,-8],[-9,-9],-.2,7.75,1.23,[[4,2.24,2,5.12,1.5,true]])
wall([-9.3,-9],[3,-5.6],-.2,7.75,1.23,[[1.58,1.91,0,2.67,1.4],[6.07,2.2,2,5.15,1.46,true]])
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
  for(let u=1;u<length;u+=2.67) for(const side of [-1,1])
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
// Timber fascia follows each turn. It meets the plate where the lead drips.
for(const [a,b] of [[[-35,-4],[-21,-8]],[[-21,-8],[-9,-9]],[[-9,-9],[3,-5.6]]]) {
  const {length,angle,pt}=span(a,b)
  block(pt(length/2,.65),7.42,length+.25,.18,.33,angle,timber)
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
  block(hallSpot(0,offset),.95,7.51,.64,.016,-6,{material:'plaster',colour:'#dec89b',phase:'past'})
  for(const u of [-2.81,-.35,1.62,2.92]) {
    circle(hallSpot(u,offset+.1),.966,.17,.047,{material:'earth',colour:'#b87955',phase:'past'})
    circle(hallSpot(u-.24,offset-.04),.966,.071,.144,{material:'metal',colour:'#a38967',phase:'past'})
  }
}
// Great hall fireplace against the Prison Tower. A raked hood is simplified here.
const hearth = [-16.54,-17.68]
block(hearth,0,3.21,1.35,.26,0,trim)
block([-16.54,-17.98],.24,2.5,.44,1.8,0,{material:'stone',colour:'#423931'})
for(const dx of [-1.34,1.34]) block(shift(hearth,dx,0),.26,.42,.97,1.67,0,trim)
block(hearth,1.93,3.3,1.2,.46,0,trim)
put('roof',hearth,2.39,1.07,3.08,1.77,90,trim)
block(hearth,3.24,1.52,.98,4.48,0,rubble)
for(const y of [.09,.33]) block(shift(hearth,0,y),.26,1.59,.19,.18,0,{...timber,colour:'#60392b'})
block(shift(hearth,.16,.19),.44,1.09,.185,.164,9,timber)
console.log('Hall range',parts.length)


// Middle gate, bridge and well. A shallow interruption in the rock is sufficient
// for the bridge comparison. The full measured depth of the well is not drawn.
stretch([12,-11],[12,8.4],0,[[10,2.4,0,2.46,.8]])
wall([8,-4],[8,1.7],-1,6.2,1.14,[[3,2.5,0,2.46,.8],[4.45,.19,3.96,5.51]])
for(const y of [-3.5,1.23]) bar([8,y],[11,y],-1,.94,7.2)
for(const x of [7.34,10.43]) {
  block([x,-1],2.53,.32,2.73,.33,0,trim)
  for(const y of [-2.04,.04]) block([x,y],2.33,.34,.46,.23,0,trim)
}
block([9.3,-1.14],4.25,3.8,4.8,1.98)
battlements([8,-4],[8,1.7],6.2,.1)
circle([4.87,1.47],-.12,1.32,1.09,foundation,.41)
circle([4.87,1.47],.97,1.38,.18,trim,.49)
circle([4.87,1.47],.015,.91,.016,{material:'metal',colour:'#172332'})
for (const x of [3.83,5.92]) block([x,1.47],1.15,.14,.17,1.25,0,timber)
block([4.87,1.47],2.4,2.53,.18,.17,0,timber)
block([4.87,1.47],1.1,.039,.038,1.32,0,timber)
block([6.19,1.47],2.01,.097,.12,.48,0,timber)
block([6.32,1.47],2.01,.32,.117,.095,0,timber)
circle([4.87,1.47],.59,.232,.36,timber,.035)
for(const z of [.635,.87]) circle([4.87,1.47],z,.24,.051,{material:'metal',phase:'past'},.06)
for(const side of [-1,1]) block([4.87+side*.1,1.47],1.018,.33,.031,.031,0,{...timber,pitch:side*-47})
block([4.87,1.47],1.1,.046,.043,.05,0,timber)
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
wall([39,-10],[39,9],4.24,10.3,3,[[3,1.41,5.7,7.62,.39,true],[6.7,1.41,5.7,7.62,.39,true],[10.4,1.41,5.7,7.62,.39,true],[14.1,1.41,5.7,7.62,.39,true]],rubble,{reverse:true})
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
    for(const j of [0,5,11,16]) block(pt(j,side),rise*(j+1),.125,.125,.94,angle,timber)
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
// Position the surviving upper flight within the neck of the barbican. The
// lost outer flight, ground and tidal landing are a single conjectural solution.
const riser=.241, first=14.43, tread=.382, last=60
const stairSurface={...foundation,phase:'past'}
for (let i=0;i<=last;i++) {
  const z=-i*riser
  block([47.42,first+i*tread],-16.6,1.91,tread+.002,16.6+z,0,i<11?foundation:stairSurface)
}
const landingY=first+(last+.5)*tread
block([47.42,landingY+.98],-16.6,3.13,1.97,16.6-last*riser,0,stairSurface)
for(const x of [46.14,48.7]) circle([x,landingY+1.56],-16.7,.175,2.88,timber)
assert(15.2-last*riser>.35 && 15.2-last*riser<1,'Tidal landing freeboard')
assert(47.42-.955>tower.chapel[0]+6-.05,'Water stair clips tower')
console.log('Castle total',parts.length)
assert(parts.length<=1500,'Part budget exceeded')

for (const [key,eye,look] of [
  ['rock',[76,-115,66],[.67,-.87,5.56]],
  ['approach',[-51.67,37.01,2.48],[-52.59,23.7,3.19]],
  ['passage',[-51.56,9.6,5.23],[-49.66,7.89,5.75]],
  ['service',[-30.32,-1.31,1.87],[-23.59,1.96,2.27]],
  ['hall',[-32.35,7.05,15.64],[-22.73,-1.78,10.41]],
  ['arches',[-10.65,-12.47,1.73],[-12.43,-12.85,2.035]],
  ['well',[-.92,-4.68,3.76],[2.84,-2.3,2.55]],
  ['court', [24.11,11.35,13.96],[24.26,-1.9,4.26]],
  ['chapel',[22.18,21.2,34.92],[39.8,13.3,17.91]],
  ['river',[85,82,30.86],[45,12,.82]]
]) {
  views.push({key,eye:place(eye),look:place(look)})
}
// Preserve a clear starting position when the viewer moves the eye back
// for portrait screens. Test solid boxes in either era at common aspect ratios.
for (const {key,eye,look} of views) for (const bias of [1,1.1,1.25,1.4]) {
  const point = eye.map((v,i)=>v+(bias-1)*(v-look[i]))
  for(const part of parts) {
    if (part.type!=='box' || part.pitch) continue
    const [x,y,z]=point.map((v,i)=>v-part.at[i])
    const [u,v]=shift([0,0],x,y,-part.rotate)
    const [w,d,h]=part.size
    assert(Math.abs(u)>w/2+.06 || Math.abs(v)>d/2+.06 || z<-.06 || z>h+.06,'Blocked '+key+' camera')
  }
}
const chapters = parseGuide(readFileSync(output('guide.md'),'utf8'))
const keys = chapters.map(c=>c.key)
assert.deepEqual(keys,views.map(v=>v.key))
// Colour and scale references for distant ground, outside the castle and town.
const groves = [
  [-117,-105,28,8],[-93,-94,27,7],[-63,-108,30,8],[-20,-99,30,7],[12,-119,30,8],
  [-122,-65,15,5],[-62,-75,15,5],[-12,-77,21,6],[22,-96,13,5],[39,-110,12,5],[51,-127,13,6],
  [-134,21,20,7],[-117,8,16,5],[-143,77,26,8],[-129,117,18,7],[-87,131,19,5],
  [-97,22,9,4.7],[-84,13,8,5.6],[-74,33,9,4.8],[-37,50,6,4.6],[-55,80,6,5.2]
]
// Illustrative woodland on the outer relief, shared by both eras.
groves.push(
  [-18,-221,59,10],[-124,-263,69,11],[-48,-295,98,12],[129,-296,54,9],
  [167,-334,77,11],[-217,-257,56,10],[-299,-295,75,13],[-338,-238,59,10],
  [-433,-291,100,11],[-299,157,58,8],[-355,220,82,10],[-372,295,59,10],
  [-252,284,65,9],[-270,379,79,12],[-410,412,92,13],[-469,143,74,11],
  [-508,41,78,10],[-394,-131,50,11],[-236,34,38,6]
)
const scene={finish:'castle',terrain:true,ground:'#969965',parts,glazing,views,groves}
checkTerrain(grid)
checkScene(scene,chapters)
for (const [file,record] of [['terrain.json',grid],['scene.json',scene]]) {
  const json = JSON.stringify(record)+'\n'
  if (process.argv.includes('--check')) {
    assert.equal(readFileSync(output(file),'utf8').replaceAll('\r\n','\n')===json,true,file+' needs regenerating')
  } else writeFileSync(output(file),json)
}
