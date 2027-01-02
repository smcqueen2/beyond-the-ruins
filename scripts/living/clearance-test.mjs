// Sample working clearances against the actual static triangles and both
// terrain meshes. Occupants use conservative body boxes, not their clothes
// or moving fingers. Raised work floors are part of the architecture.
// Run with one or more ward ids to restrict the sweep, or no arguments
// for all shared castles. See trade-test.mjs for the indoor stall joints.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {relief} from '../wards/relief.mjs'
import {walkEye} from '../wards/resident-views.mjs'
import {entranceFor} from '../wards/entrances.mjs'
import {passage} from '../wards/passage.mjs'
import {marks,shot} from '../wards/shots.mjs'
import {errands,journey,linenPeriod} from './errands.mjs'
import {watches} from './falcon-watch.mjs'
import {station as linenStation} from './linen-visit.mjs'
import {cast} from './cast.mjs'
import {roadTargets} from './road-sightlines.mjs'
import {attention,watchPoint} from './riding-party.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const here=join(root,'scripts/wards')
const og=join(root,'castles/ogmore/threejs'),require=createRequire(join(og,'package.json'))
const T=require('three')
const {Box3,Vector3,Triangle,Ray,Texture}=T
// Use the same esbuild adapters as resident-sightlines-test.mjs. Retain
// company placement, but replace heavy art assets with named origins.
const code=await require('esbuild').build({
 stdin:{resolveDir:here,contents:[
 "export {construct} from './fabric.js'",
 "export {buildingWorks} from '../../castles/llanblethian/works.js'",
 "export {landscape} from './landscape.js'",
 "export {scene,tex,V} from '@og/model.js'",
 "export {locate} from './life.js'",
 "export {scenes,hash,company,riding,crossing,crossesRoute,viewpoints} from '../living/company.js'"
 ].join('\n')},
 alias:{'@og':join(og,'src')},platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
 plugins:[{name:'clearance',setup(api){
   api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(here,'level.js')}))
   api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
   api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
   api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
   api.onLoad({filter:/[\\/]wards[\\/]life\.js$/},async({path})=>{
     // Resolve the existing performers without importing their WebGL rigs.
     const source=await readFile(path,'utf8')
     return {contents:'export '+source.slice(source.indexOf('function locate('),source.indexOf('export function population('))}
   })
   api.onLoad({filter:/[\\/]living[\\/]company\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {hash,company,crossing,crossesRoute}'}))
   api.onLoad({filter:/[\\/]living[\\/]guild-work\.js$/},()=>({contents:'export function workstation(){}'}))
   api.onLoad({filter:/[\\/]living[\\/]hearth\.js$/},()=>({contents:'export function hearth(){}'}))
   api.onLoad({filter:/[\\/]living[\\/](people|stud|travelling|trade|poultry)\.js$/},()=>({contents:[
   "function make(T,key){const group=new T.Group();group.name=key;return {group,root:group,saddle:new T.Group(),bench:new T.Group(),update(){}}}",
   "export function person(T,opts){return make(T,'person:'+opts.role)}",
   "export function porterLoad(){throw Error('Route clearance must not pose a hand')}",
   "export function eyeLevel(){return 1.63}",
   "export function makeHorse(T,opts){return make(T,'horse:'+opts.mode)}",
   "export function poultry(T){return make(T,'Poultry')}",
   "export function stableRoom(T){return new T.Group()}",
   "export function travelling(T){return make(T,'items')}",
   "export function trade(T,opts){return make(T,'trade:'+opts.kind)}"
   ].join('\n')}))
 }}]
})
const initialize=new Function('module','require',code.outputFiles[0].text)
const ids=Object.keys(cast).filter(id=>!['ogmore','coity','newcastle'].includes(id))
const profiles=JSON.parse(await readFile(join(here,'routes.json'),'utf8'))
const round=x=>Number(x.toFixed(3))
const box=new Box3(),src=new Triangle(),local=new Triangle()
const A=(p,a,b)=>(p.x-a.x)*b.cos-(p.z-a.z)*b.sin
const B=(p,a,b)=>(p.x-a.x)*b.sin+(p.z-a.z)*b.cos
function clip(p,q,entry){
 const {mid,cos,sin}=entry
 const dx=p.x-mid.x,dz=p.z-mid.z
 q.set(dx*cos-dz*sin,p.y-mid.y,dx*sin+dz*cos)
}
// Maximum clearance along the four horizontal separating axes.
function overlap(a,b){
 if(Math.abs(a.mid.y-b.mid.y)>=a.high+b.high)return Infinity
 if(a.flag==='flock'||b.flag==='flock'){
   const [p,q]=a.flag==='flock'?[a,b]:[b,a]
   return Math.hypot(Math.max(0,Math.abs(A(p.mid,q.mid,q))-q.width),
     Math.max(0,Math.abs(B(p.mid,q.mid,q))-q.depth))-p.width
 }
 let gap=-Infinity
 for(const [p,q] of [[a,b],[b,a]]){
   const c=Math.abs(p.cos*q.cos+p.sin*q.sin),d=Math.abs(p.sin*q.cos-p.cos*q.sin)
   gap=Math.max(gap,Math.abs(A(p.mid,q.mid,p))-p.width-q.width*c-q.depth*d,
     Math.abs(B(p.mid,q.mid,p))-p.depth-q.depth*c-q.width*d)
 }
 return gap
}
// The guide uses the same camera path in both renderers. Compare its eye
// with each terrain's occupant heights separately. Include every position
// on each errand, as the guide and performers have independent clocks.
function reviewGuide(site,targets,warn){
 const points=marks(site),gate=passage(site)
 const objects=targets.filter(p=>p.shape==='structure')
 const maxHeight=Math.max(...targets.map(p=>Math.max(...p.levels)+p.top))+.3
 const eye=new Vector3(),ahead=new Vector3()
 function probe(name,position,radius,items=targets){
   if(position.y>maxHeight)return
   for(const p of items){
     if(Math.abs(position.x-p.mid.x)>p.span+radius||Math.abs(position.z-p.mid.z)>p.span+radius)continue
     const x=Math.abs(A(position,p.mid,p)),z=Math.abs(B(position,p.mid,p))
     const horizontal=p.shape==='round'?Math.max(0,Math.hypot(x,z)-p.width):
       Math.hypot(Math.max(0,x-p.width),Math.max(0,z-p.depth))
     if(horizontal>=radius)continue
     for(const [mode,base] of p.levels.entries()){
       const gap=Math.hypot(horizontal,Math.max(0,base+p.bottom-position.y,position.y-base-p.top))
       if(gap<radius)warn('guide '+name+' / '+p.key+' '+(mode?'compact':'desktop'),radius-gap,
         ['eye',round(position.x),round(-position.z),round(position.y),
          'object',round(p.mid.x),round(-p.mid.z),round(base),'gap',round(gap)])
     }
   }
 }
 function fixed(name,{eye:[x,n,h],look:[u,v,l]}){
   totals.fixedViews++
   eye.set(x,h,-n)
   probe(name,eye,.22)
   // The near plane is at .08 m. Check the first metre for all subjects
   // and the rest of the centre line for structures and loaded vehicles.
   const length=Math.hypot(x-u,n-v,h-l)
   for(let d=.2;d<=length;d+=.1){
     ahead.set(u,l,-v).sub(eye).multiplyScalar(d/length).add(eye)
     probe(name+' sightline',ahead,.06,d<=1?targets:objects)
   }
 }
 function sweep(name,move,steps){
   totals.transitions++
   for(let j=0;j<=steps;j++){
     const {eye:[x,n,h],opacity=1}=move.sample(j/steps)
     if(opacity===0)continue
     totals.guideSamples++
     probe(name,eye.set(x,h,-n),.28)
   }
 }
 fixed('entrance',points[0])
 fixed('inside gate',gate.pose(1))
 sweep('enter gate',{sample:gate.pose},Math.ceil(gate.distance*16))
 sweep('inside to first stop',shot(gate.pose(1),points[1],null),32)
 for(const [key,,eye,look] of site.views.slice(site.landmarks))fixed(key,{eye,look})
 for(const [i,[key]] of site.views.slice(0,site.landmarks).entries()){
   const from=points[i],to=points[i+1],profile=profiles[site.id][key]
   fixed(key,to)
   assert.notEqual(profile,undefined,'Missing guide transition '+site.id+'/'+key)
   const [x,n,h]=from.eye,[u,v,l]=to.eye,[lift,bow]=profile||[0,0]
   // Same lengths as wards/routes.mjs, with a smaller sampling interval.
   // Doorway shots fade between two short pushes, not a path through walls.
   const span=1.5*Math.hypot(x-u,n-v)+4*Math.abs(bow)+Math.abs(h-l)+4*lift
   sweep('approach '+key,shot(from,to,profile),profile?Math.ceil(span*16)+2:32)
 }
}
const totals={sites:0,routes:0,poses:0,scenes:0,boxTests:0,sightlines:0,portraits:0,benches:0,pots:0,passengers:0,workshops:0,meetings:0,road:0,glances:0,care:0,fixedViews:0,transitions:0,guideSamples:0}
const requested=process.argv.slice(2)
for(const id of requested)assert.ok(ids.includes(id),'Unknown shared site '+id)
let issues=0
for(const id of ids){
 if(requested.length&&!requested.includes(id))continue
 const dir=new URL('../../castles/'+id+'/',import.meta.url)
 const sceneSpec=(await import(new URL('scene.mjs',dir))).default
 const site={...sceneSpec,id,landmarks:sceneSpec.views.length,entrance:entranceFor(id)}
 const grid=JSON.parse(await readFile(new URL('evidence/terrain/grid.json',dir),'utf8'))
 const bytes=await readFile(new URL('evidence/terrain/context.bin',dir))
 const sample=relief(grid,Uint8Array.from(bytes).buffer)
 const lib={}
 initialize(lib,require)
 const {construct,landscape,scene,tex,V,scenes,hash,company,riding,crossing,crossesRoute,locate,viewpoints}=lib.exports
 for(const key of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[key]=new Texture()
 construct(site)
 if(id==='llanblethian')lib.exports.buildingWorks(site)
 const meshes=scene.children.filter(m=>m.isMesh&&(!m.userData.option||m.userData.option==='building-works'))
 const lands=[false,true].map(mode=>landscape(site,mode,sample))
 // Two-metre bins bound the triangle tests even for distant town streets.
 const all=[],alerts=new Map(),buckets=new Map(),targets=[]
 const [a,b,c,d,,level=0]=site.paths[0]
 const length=Math.hypot(c-a,d-b),inset=Math.min(.22,1/length)
 const walk={eye:walkEye(id,site.paths[0]),look:[(a+c)/2,(b+d)/2,level+1.04],path:site.paths[0]}
 function warn(key,score,msg){
  if((alerts.get(key)?.score??-Infinity)<score)alerts.set(key,{score,msg})
 }
 // Visible equipment can project beyond the body used for a walking
 // clearance. Use wider outlines here, including shafts, cargo and rider.
 function target(key,mid,yaw,width,depth,top,levels,bottom=0,shape='body'){
   targets.push({key,mid,cos:Math.cos(yaw),sin:Math.sin(yaw),width,depth,top,levels,bottom,shape,
     span:Math.hypot(width,depth)})
 }
 function store(item){
  const {bounds}=item
  for(let i=Math.floor(bounds.min.x/2);i<=Math.floor(bounds.max.x/2);i++)for(let j=Math.floor(bounds.min.z/2);j<=Math.floor(bounds.max.z/2);j++){
   const b=8192*i+j
   if(!buckets.has(b))buckets.set(b,[])
   buckets.get(b).push(item)
  }
 }
 function add(name,key,mid,yaw,width,depth,low,top,flag='fixed',hidden){
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  const center=mid.clone();center.y+=(low+top)/2
  const high=(top-low)/2
  const extent=new Vector3(width,high,depth)
  const obb=new Box3(extent.clone().negate(),extent)
  const half=new Vector3(width*Math.abs(cos)+depth*Math.abs(sin),high,width*Math.abs(sin)+depth*Math.abs(cos))
  const bounds=new Box3(center.clone().sub(half),center.clone().add(half))
  const item={name,key,mid:center,cos,sin,width,depth,high,bounds,obb,flag,hidden}
  all.push(item)
  if(flag!=='legacy')store(item)
 }
 function checkLand(name,q,yaw,w,d,tolerance,floor){
   if(floor!==undefined)return
   let worst=0
   for(const {height} of lands){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const base=height(q.x,-q.z)
    for(const i of [-w,0,w])for(const j of [-d,0,d]){
     const h=height(q.x+i*c+j*s,-q.z+i*s-j*c)
     const range=Math.abs(h-base)
     if(range>worst)worst=range
    }
   }
   if(worst>tolerance)warn('grade '+name,worst,[round(q.x),round(-q.z),round(worst)])
 }
 function ray(name,eye,look){
   const root=V(...eye),target=V(...look)
   store({name,ray:new Ray(root,target.clone().sub(root).normalize()),length:root.distanceTo(target),bounds:new Box3().setFromPoints([root,target])})
   totals.sightlines++
 }
 const plans=scenes(id,lands[0].height)
 function exclusions(shot){
   const set=new Set()
   for(const [i,plan] of plans.entries()){
     const reach=plan.carriage?3.65:plan.kind==='talk'?1.1:2.05
     if(crossing(shot,plan.origin[0],plan.origin[1],reach))set.add(plan.kind+(i+1))
   }
   for(const [i,route] of errands[id].entries())if(crossesRoute(shot,route))set.add(route[0]+(i+1))
   if(id==='chepstow'&&crossing(shot,linenStation.x,linenStation.n,.55))set.add('server')
   return set
 }
 const ride=riding(id,lands[0].height)
 const watch=ride&&lands.map(({height})=>watchPoint(scenes(id,height)))
 if(ride)add('exercise','exercise camera',V(...ride.eye),0,.13,.13,-.105,.105,'camera')
 totals.sites++
 for(const [i,plan] of plans.entries()){
   totals.scenes++
   const name=plan.kind+(i+1),group=new T.Group()
   const floor=cast[id][i+4][4]
   group.position.copy(V(...plan.origin));group.rotation.y=plan.angle
   if(plan.kind==='workshop'){
     // Reserve the sides for shavings, spare timbers, mallet and hoop.
     // The test includes the whole bench and standing worker in one box.
     add(name,name+'/bench',group.position,plan.angle,1,1,.056,2.01)
     const levels=lands.map(l=>l.height(group.position.x,-group.position.z))
     target(name,group.position,plan.angle,1,1,2.01,levels,.056,'structure')
     checkLand(name,group.position,plan.angle,1,1,.055,floor)
     for(const x of [-.5,0,.5]){
       for(const [z,y] of [[.26,.76],[-.4,1.2],[-.4,1.68]])ray(name,plan.eye,plan.at(x,z,y))
     }
   }
   if(plan.kind==='kitchen'){
     // The cook is checked by the normal actor path. Include both
     // sides of the equipment and keep the visitor out of the steam.
     const centre=V(...plan.at(0,.20,0))
     add(name,name+'/pot and board',centre,plan.angle,1.055,.858,.055,1.19)
     target(name,centre,plan.angle,1.08,.88,1.22,lands.map(l=>l.height(group.position.x,-group.position.z)),0,'structure')
     checkLand(name,group.position,plan.angle,1.02,.87,.066,floor)
   }
   if(plan.kind==='hound'){
     add(name,name,group.position,plan.angle,.475,.885,.036,1.12,'hound')
     checkLand(name,group.position,plan.angle,.147,.389,.055,floor)
     target(name,group.position,plan.angle,.49,.91,1.15,lands.map(l=>l.height(group.position.x,-group.position.z)),0)
   }else if(plan.kind==='poultry'){
     add(name,name,group.position,0,1.35,1.35,.04,.7,'flock')
     checkLand(name,group.position,0,.95,.95,.11,floor)
     target(name,group.position,0,1.35,1.35,.7,lands.map(l=>floor??l.height(group.position.x,-group.position.z)),0,'round')
   }else company(T,group,plan,{lite:false})
   group.updateMatrixWorld(true)
   for(const child of group.children){
    const [type,kind]=child.name.split(':')
    const mid=child.getWorldPosition(new Vector3()),yaw=plan.angle+child.rotation.y
    const label=name+'/'+kind
    const levels=lands.map(l=>floor??l.height(mid.x,-mid.z))
    if(type==='person'){
     if(kind==='falconer'){
       const perch=V(...plan.at(-.285,.298,0))
       add(name,label+'/glove',perch,yaw,.302,.315,.97,1.82)
       target(label+'/glove',perch,yaw,.326,.345,1.92,levels,.91)
     }
     add(name,label,mid,yaw,.285,.265,.085,1.77)
     target(label,mid,yaw,.39,.41,1.96,levels)
     checkLand(label,mid,yaw,.17,.17,.07,floor)
    }else if(type==='trade'){
     const [w,d,h]=kind==='stable'?[1.25,1.68,1.32]:kind==='garden'||kind==='glasshouse'?[1.24,.8,plan.tall?2.4:1.38]:kind==='smith'?[1.12,.74,1.12]:[1.28,.91,2.52]
     target(label,mid,yaw,w+.08,d+.09,h+.075,levels,0,'structure')
     if(plan.indoors){
       // The upper stall rails stop short of the projecting window linings.
       add(name,label,mid,yaw,w,d,.08,.685)
       const above=mid.clone().addScaledVector(new Vector3(Math.sin(yaw),0,Math.cos(yaw)),.281)
       add(name,label,above,yaw,w,1.207,.685,h)
     }else add(name,label,mid,yaw,w,d,.08,h)
     checkLand(label,mid,yaw,w,d,.078,floor)
    }else if(type==='horse'){
     const dir=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
     target(label,mid.clone().addScaledVector(dir,.16),yaw,kind==='pack'?.68:.51,1.46,2.18,levels)
     if(kind==='mount')target(label+'/rider',mid,yaw,.52,.54,2.86,levels,1.15)
     add(name,label,mid.clone().addScaledVector(dir,.237),yaw,kind==='pack'?.56:.405,1.214,.114,2.085)
     checkLand(label,mid,yaw,.24,.731,.075,floor)
     if(['carriage','cart'].includes(kind)){
      const l=kind==='carriage'?4.31:3.76
      const q=mid.clone().addScaledVector(dir,-(l+1.536)/2)
      target(label+'/cargo',q,yaw,.98,(l-1.536)/2+.15,kind==='cart'?1.85:2.42,levels,0,'structure')
      target(label+'/shafts',mid.clone().addScaledVector(dir,-.64),yaw,.57,1.16,1.23,levels,.48,'structure')
      add(name,label+'/wheels',q,yaw,.91,(l-1.536)/2,.12,kind==='cart'?1.59:2.31)
      checkLand(label+'/wheels',q,yaw,.84,kind==='cart'?.22:.93,.061,floor)
     }
    }
   }
   const eye=V(...plan.eye)
   add(name,name+'/eye',eye,0,.132,.132,-.1,.105,'camera')
   ray(name,plan.eye,plan.look)
 }
 for(const [i,route] of errands[id].entries()){
   totals.routes++
   const [role,x,n,X,N]=route,horse=role==='rider'
   const seed=hash(id+'/route/'+i)
   const name=role+(i+1),size=horse?X*2*Math.PI:Math.hypot(X-x,N-n)
   const count=Math.ceil(size/.14)
   const sign=seed%2?1:-1
   for(let j=0;j<=count;j++){
    const t=j/count,a=t*2*Math.PI
    const u=horse?x+X*Math.cos(a):x+t*(X-x),v=horse?n+X*Math.sin(a):n+t*(N-n)
    const yaw=horse?(sign===1?a+Math.PI:a):Math.atan2(X-x,n-N)
    const lo=lands[0].height(u,v),hi=lands[1].height(u,v)
    const mid=V(u,v,Math.min(lo,hi))
    const diff=Math.abs(lo-hi)
    const front=new Vector3(Math.sin(yaw),0,Math.cos(yaw))
    if(horse){
     target(name,mid.clone().addScaledVector(front,.16),yaw,.53,1.47,2.18,[lo,hi])
     target(name+'/rider',mid,yaw,.52,.54,2.86,[lo,hi],1.15)
     add(name,name,mid.clone().addScaledVector(front,.256),yaw,.45,1.231,.107,2.056+diff,'route')
     add(name,name+'/rider',mid,yaw,.432,.424,1.247,2.734+diff,'route')
     ray('exercise',ride.eye,[u,v,lo+1.32])
     for(const [mode,h] of [lo,hi].entries()){
       if(!attention(watch[mode],{x:u,n:v,yaw},h))continue
       ray('patrol '+id+' '+mode,[u,v,h+2.34],watch[mode])
       totals.glances++
     }
    }else{
     target(name,mid,yaw,.405,role==='porter'?.51:.475,1.96,[lo,hi])
     add(name,name,mid,yaw,.311,role==='porter'?.49:.362,.085,1.77+diff,'route')
    }
    checkLand(name,mid,yaw,horse?.23:.147,horse?.751:.293,horse?.097:.085)
    totals.poses++
   }
 }
 if(id==='chepstow'){
   const {x,n,yaw}=linenStation,levels=lands.map(l=>l.height(x,n))
   const mid=V(x,n,Math.min(...levels))
   add('server','server',mid,yaw,.285,.265,.085,1.77+Math.abs(levels[0]-levels[1]))
   target('server',mid,yaw,.39,.41,1.96,levels)
   checkLand('server',mid,yaw,.17,.17,.07)
 }
 if(plans.some(p=>p.indoors)){
   // Conservative outlines around the ten shutter linings in stableRoom.
   const yaw=-Math.PI/18,centre=V(29.3,9.9,1.896)
   for(const side of [-1,1]){
     for(const x of [-6.075,-2.025,2.025,6.075,0]){
       const delta=x?new Vector3(x,0,1.8*side):new Vector3(7.05*side,0,0)
       const mid=delta.applyAxisAngle(new Vector3(0,1,0),yaw).add(centre)
       target('shutter',mid,yaw,x?.86:.61,x?.61:.86,2.59,[centre.y,centre.y],.69,'structure')
     }
   }
 }
 reviewGuide(site,targets,warn)
 // The close cameras are independent of the body proxies. Include
 // both camera volumes and sightlines on both terrain profiles.
 for(const [mode,{height}] of lands.entries()){
   const close=viewpoints(scenes(id,height))
   const subject=watches[id]?.[0]
   if(subject){
     const bird=scenes(id,height).find(plan=>plan.kind==='falcon')
     const index=errands[id].findIndex(([role])=>role===subject)
     const route=errands[id][index],seed=hash(id+'/route/'+index)
     assert(!crossesRoute(bird,route),id+' hides the subject of the falcon study')
     // Cover the entire passage, including both turns and the stretch
     // outside the bird's attention window. The rider sits above the rail.
     for(let j=0;j<=60;j++){
       const {x,n}=journey(route,j*.71,seed)
       ray('falcon to '+subject,bird.at(-.28,.37,1.59),[x,n,height(x,n)+(subject==='rider'?2.1:1.47)])
     }
   }
   if(id==='kenfig'){
     const {eye,follow}=close.find(v=>v.key==='daily-exchange')
     const tag=mode?'compact':'desktop'
     add('market','exchange '+tag,V(...eye),0,.22,.22,-.16,.16,'camera')
     // Check both faces, basket rim and lifted fruit at the stop, then
     // sample the full pan to the stall and back around the corner.
     for(const [x,n,h] of [[29.24,26.4,1.59],[30,25.55,1.62],
       [29.36,26.07,1.14],[29.645,25.94,1.354]]){
       ray('inspection '+tag,eye,[x,n,height(x,n)+h])
     }
     for(let i=0;i<62;i++)ray('exchange '+tag,eye,follow(i*.4))
   }
   if(id==='chepstow'){
     const {eye,track}=close.find(v=>v.key==='daily-exchange')
     const tag=mode?'compact':'desktop'
     for(const [x,n,h] of [[linenStation.x,linenStation.n,1.59],[82.25,5.2,1.62],
       [81.9,5.10,1.10],[81.76,5.19,1.33]]){
       ray('service '+tag,eye,[x,n,height(x,n)+h])
     }
     for(const [x,n] of [[87.87,6.84],[90.33,7.33]]){
       ray('return '+tag,track(linenPeriod/2).eye,[x,n,height(x,n)+1.57])
     }
     for(let i=0;i<256;i++){
       const shot=track(i*linenPeriod/256)
       add('linen','exchange '+tag,V(...shot.eye),0,.22,.22,-.16,.16,'camera')
       ray('exchange '+tag,shot.eye,shot.look)
     }
   }
   for(const {key,source,eye,look} of close){
     if(!source)continue
     const index=plans.findIndex(p=>p.key===source)
     const plan=plans[index]
     const name=key+(mode?' compact':' desktop')
     const owner=plan.kind+(index+1)
     add(owner,name,V(...eye),0,.19,.19,-.14,.14,'camera')
     ray(name,eye,look)
     if(plan.carriage){
       for(const target of roadTargets(close[index]))ray(name,eye,target)
       totals.road++
       continue
     }
     if(plan.kind==='mount'){
       const {at}=close[index]
       const guide=plan.role==='groom'?[-1.47,.06]:[-1.69,-.12]
       // The helmet, between the reins, and both sides of the meeting
       // must remain clear of the walls at both terrain resolutions.
       for(const [x,z,h] of [[0,0,2.36],[-.3,.2,1.94],[-1.08,.77,1.47],[...guide,1.58]]){
         for(const rise of [-.18,0,.15])ray(name,eye,at(x,z,h+rise))
       }
       totals.meetings++
       continue
     }
     const stable=plan.kind==='stable'
     const side=plan.indoors&&index!==0?-1:1
     const targets=stable?[[0,1.36],[-.82,.87],[side*1.51,plan.indoors?.03:.86],[side*1.159,plan.indoors?.32:.793]]:
       [[-1.075,.77],[.29,.45],plan.role==='groom'?[-1.47,.06]:[-1.69,-.12]]
     const {at}=close[index]
     for(const [x,z] of targets)for(const h of [1.09,1.46,1.72])ray(name,eye,at(x,z,h))
     totals.care++
   }
   const tags=['portrait','craft']
   const station=plans.findIndex(p=>p.kind==='workshop')
   if(station>=0)tags.push('mallet')
   const wagon=plans.findIndex(p=>p.kind==='carriage')
   if(wagon>=0)tags.push('passenger')
   if(plans.some(p=>p.kind==='kitchen'))tags.push('pot')
   for(const tag of tags){
     const view=close.find(p=>p.key==='daily-'+tag)
     assert.ok(view,id+' '+tag)
     const key=tag+' '+(mode?'compact':'desktop')
     // The carriage contains its own camera, like the saddle view.
     const owner=tag==='mallet'?'workshop'+(station+1):tag==='passenger'?'carriage'+(wagon+1):tag
     add(owner,key,V(...view.eye),0,.22,.22,-.16,.16,'camera')
     ray(key,view.eye,view.look)
     if(tag==='mallet')totals.workshops++
     else if(tag==='passenger')totals.passengers++
     else if(tag==='pot')totals.pots++
     else if(tag==='portrait')totals.portraits++
     else totals.benches++
   }
 }
 const [ex,en,eh]=walk.eye
 const hiddenForWalk=exclusions(walk)
 for(let j=0;j<=50;j++){
   const k=inset+(1-2*inset)*j/50
   const x=a+(c-a)*k,n=b+(d-b)*k
   add('walker','walker',V(x,n,level),Math.atan2(c-a,b-d),.32,.341,.09,1.76,'legacy')
   const e=V(ex+x-(a+c)/2,en+n-(b+d)/2,eh)
   add('walker','walker eye',e,0,.12,.12,-.1,.1,'legacy',hiddenForWalk)
 }
 // Match the order in population(), including the views used to choose
 // open ground for the original sword lesson and basket delivery.
 for(const {height} of lands){
  const s={...site,views:[...site.views,['household-walk',null,walk.eye]]}
  const yard=locate(s,height,3.12)
  if(yard){
    const [x,n]=yard,eye=[x+3.96,n-.62,1.53]
    s.views.push(['practice-yard',null,eye])
    add('legacy','lesson',V(x,n,0),0,1.16,2.13,.08,1.81,'legacy')
    add('legacy','lesson eye',V(...eye),0,.13,.13,-.1,.1,'legacy',exclusions({eye,look:[x,n,1.05]}))
  }
  const stall=locate(s,height,1.61,yard)
  if(stall){
    const [x,n]=stall,eye=[x+1.84,n-2.49,1.36]
    add('legacy','carrier',V(x,n,0),0,.47,.51,.08,1.77,'legacy')
    add('legacy','carrier eye',V(...eye),0,.13,.13,-.1,.1,'legacy',exclusions({eye,look:[x,n,1.01]}))
  }
 }
 for(let i=0;i<all.length;i++){
  const p=all[i]
  for(let j=0;j<i;j++){
    const q=all[j]
    if(p.name===q.name||!p.bounds.intersectsBox(q.bounds))continue
    const look=tag=>tag.flag==='camera'||tag.flag==='legacy'
    if(look(p)&&look(q))continue
    if(p.hidden?.has(q.name)||q.hidden?.has(p.name))continue
    const gap=overlap(p,q)
    if(gap<-.01)warn(p.key+' / '+q.key,-gap,[round(p.mid.x),round(-p.mid.z),round(gap)])
  }
 }
 const hit=new Vector3()
 for(const mesh of meshes){
   const p=mesh.geometry.attributes.position,ix=mesh.geometry.index.array
   for(let i=0;i<ix.length;i+=3){
    const {a,b,c}=src
    a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2])
    box.min.copy(a).min(b).min(c);box.max.copy(a).max(b).max(c)
    if(box.min.y>4.8||box.max.y<-.5)continue
    for(let i=Math.floor(box.min.x/2);i<=Math.floor(box.max.x/2);i++)for(let j=Math.floor(box.min.z/2);j<=Math.floor(box.max.z/2);j++){
      const list=buckets.get(8192*i+j)
      if(!list)continue
      for(const entry of list){
       if(!entry.bounds.intersectsBox(box))continue
       if(entry.ray){
         const {name,ray,length}=entry
         if(ray.intersectTriangle(a,b,c,false,hit)){
           const dist=ray.origin.distanceTo(hit)
           if(dist>.002&&dist<length-.026)warn('ray '+name,length-dist,[round(hit.x),round(-hit.z),round(hit.y),round(dist)])
         }
         continue
       }
       clip(a,local.a,entry);clip(b,local.b,entry);clip(c,local.c,entry)
       totals.boxTests++
       if(entry.obb.intersectsTriangle(local))warn('fixed '+entry.key,box.max.y,[round(entry.mid.x),round(-entry.mid.z),mesh.material.surfaceId,...box.min.toArray().map(round),...box.max.toArray().map(round)])
      }
    }
   }
 }
 for(const [kind,{msg}] of alerts){
   console.log(id,kind,...msg)
   issues++
 }
}
console.log(totals)
assert.ok(totals.routes&&totals.sites&&totals.scenes)
assert.equal(issues,0,'Unexpected overlap, terrain variation or blocked sightline')
