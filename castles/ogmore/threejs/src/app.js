import {pasture} from './pasture.js'
import {retinue} from './retinue.js'
import {liveRenderer} from './live.js'
import {meter} from './meter.js'
import {clusterFacing} from './facing.js'
import * as lodging from './lodging.js'
import {drawbridge} from './drawbridge.js'
import {createTour} from './tour.js'
import {passages} from './passage.js'
import {walkStop} from './walk.js'
import {dressYard} from './yard.js'
import {footbridge} from './footbridge.js'
import {restoration} from './restoration.js'
import {detailedHousehold,steelLight} from './watchman.js'
import {yardDust} from './footfalls.js'
import {contacts} from './contact.js'
import {household} from './household.js'
import {helmView} from './helm.js'
import {cycle,nextContact} from './drill.js'
import {followPair,practiceFraming} from './follow-pair.js'
import {ramparts,walkerPath,progress as patrolProgress} from './patrols.js'
import {tide} from './tide.js'
import {flight} from './flight.js'
import studies from './study-views.json'
import days from './day-views.json'
import {daylight} from './daylight.js'
import waters from './river-views.json'
import {surfaces,washStrength} from './surfaces.js'
import {groundFinish} from './ground-finish.js'
import detailViews from './detail.json'
import {setVariant,loadBake,switchPass,install,probeBall,current as giMode,fallback} from './hybrid.js'
import siteViews from './site-views.json'
import rig from './rig.json'
import {finishes} from './finishes.js'
import {weather} from './weather.js'
import {studio,additions} from './session.js'
import {finish} from './finish.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {load,flush,scene,tex,V,pi} from './model.js'
import {castle} from './castle.js'
import {scenes,delivery,viewpoints,settlement} from '../../../../scripts/living/company.js'
import {sharePortrait} from '../../../../scripts/living/people.js'
import {landscape,height,surfaceHeight} from './land.js'
import {riverRange} from './river-range.js'
const $=q=>document.querySelector(q)
const views=rig.cameras.concat(additions.slice(0,3),siteViews,detailViews.slice(0,-1),waters.slice(0,-1),days,studies)
const bridgeView=views.length
views.push(['Drawbridge',[-5.27,-22.55,11.92],[-7.95,-11.4,10.18],49])
// Append these viewpoints to keep the tour and existing deep links stable.
const firstResident=views.length
views.push(
 ['Ward walker',[5.56,3.18,9.80],[2.62,2.2,9.63],48,'walker'],
 // Leave the linen hood clear of the tour switch even on a short
 // landscape screen. The hands and the basket stay in frame at rest.
 ['Basket delivery',[-.18,14.87,9.48],[-1.24,17.76,9.19],49,'carrier'],
 ['Shepherd and flock',[-26.4,-22.54,9.64],[-22.84,-20.38,9.02],58,'shepherd'],
 ['Gate watchman',[-6.19,-9.71,10.54],[-3.19,-7.93,10.32],48,'watchman'],
 ['Gatehouse lookout',[-4.11,-9.86,19.95],[-2.33,-7.51,17.52],53,'lookout'],
 ['Wall archer',[3.35,-11.27,15.17],[5.79,-13.25,14.63],48,'archer'],
 ['South wall bowman',[14.81,-12.14,15.18],[17.81,-11.14,14.66],48,'bowman'],
 ['Curtain watch',[9.65,-11.12,15.72],[10.9,-14.57,14.75],51,'sentry'],
 ['At pasture',[-28.55,-19.67,9.82],[-24.48,-18.38,8.9],47,'flock'],
 ['Sword practice',[4.47,.98,9.82],[7.49,2.67,9.74],48,'drill'],
 ['Shield practice',[4.23,2.58,9.78],[7.52,2.62,9.72],48,'partner'],
 ['Follow the exchange',[4.47,4.29,10],[7.49,2.67,9.74],48,'exchange'],
 ['Sword lesson up close',[5.69,3.34,10.01],[7.49,2.84,10.16],46,'lesson'],
 ['Through the helm',[7.55,3.51,10.31],[7.42,1.68,9.84],68,'helm']
)
const firstGround=views.length
views.push(
 ['Across the yard',[4.8,12,10.42],[6.5,4,8.95],59,'yard'],
 ['Wheel tracks',[-26.7,-38,10.22],[-21,-28,8.85],58,'tracks'],
 ['Facing the palisade',[-21,-28,10.21],[-30,-43,8.79],55,'palisade']
)
const firstLife=views.length,life=scenes('ogmore',surfaceHeight),porter=delivery(life)
for(const {key,label,eye,look} of viewpoints(life))views.push([label,eye,look,key===porter.key?84:50,key])
const modes=rig.lights.map(([name,d,...rest])=>[name,V(...d).normalize(),...rest])
const dir=modes[0][1]
// The checked offline model keeps its original data-URL loader. Online,
// hand out the texture objects immediately and wait for pixels before drawing.
function loadMaterials(loaded){
 const loader=new T.TextureLoader()
 const images=Object.entries(ASSETS).filter(([key])=>key!=='land')
 return Promise.all(images.map(([key,url])=>new Promise((resolve,reject)=>{
  const t=tex[key]=loader.load(url,texture=>{loaded(texture);resolve()},undefined,reject)
  if(key!=='banks'&&!key.endsWith('nor_gl'))t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 })))
}
async function start(){
 let renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 document.body.prepend(renderer.domElement)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=rig.exposure;renderer.info.autoReset=false
 let camera=new T.PerspectiveCamera(40,1,...rig.clips)
 let control=new OrbitControls(camera,renderer.domElement)
 control.minDistance=2;control.maxDistance=152;control.maxPolarAngle=pi*.584;control.zoomSpeed=.8
 const online=!ASSETS.banks.startsWith('data:')
 const progress=$('#loading progress')
 function loaded(texture){
  if(!online)return
  renderer.initTexture(texture)
  if(progress.hasAttribute('value'))progress.value++
 }
 const bake=await loadBake(loaded)
 if(online){
  progress.max=Object.keys(ASSETS).length-1+(bake?(bake.extra?2:4):0)
  progress.value=0
 }
 const materials=online?loadMaterials(loaded).catch(error=>({error})):await load()
 performance.mark('ogmore-layout')

 $('#phase').textContent='Building the walls, courtyard and riverbanks'
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 await paint()
 tex.banks.colorSpace=T.NoColorSpace;tex.banks.flipY=false;tex.banks.wrapS=tex.banks.wrapT=T.ClampToEdgeWrapping;tex.banks.needsUpdate=true
 const sky=tex['kloppenheim_03_puresky-tonemapped']
 const alignSky=daylight(scene,sky)
 const clouds=scene.getObjectByName('Sky').material.uniforms.cloudDrift
 const light=new T.HemisphereLight(rig.skyColor,rig.groundColor,modes[0][4])
 const sun=new T.DirectionalLight(modes[0][2],modes[0][3])
 sun.position.copy(dir).multiplyScalar(98);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-54,right:54,bottom:-53,top:53,near:10,far:186})
 sun.shadow.radius=1.65;sun.shadow.mapSize.set(rig.shadowSize,rig.shadowSize);sun.shadow.bias=-.00014;sun.shadow.normalBias=.041
 scene.add(light,sun)
 castle({turning:true,entry:lodging})
 performance.mark('ogmore-landscape')
 await paint()
 let water=landscape(dir);flush()
 riverRange(water)
 lodging.levelEntrance(scene)
 dressYard(scene)
 const turnBridge=drawbridge(scene)
 performance.mark('ogmore-finishes')
 $('#phase').textContent='Adding stonework and preparing the light maps'
 await paint()
 const reconstruction={value:1}
 finishes(scene,sky);surfaces(scene,tex,true);groundFinish(scene,tex,reconstruction);clusterFacing(scene)
 performance.mark('ogmore-geometry-ready')
 install(scene)
 const moveProbe=probeBall(scene)
 let mode=0,session
 function lightAt(next){
  live.invalidate()
  mode=next;switchPass(undefined,mode)
  steelLight.value=mode
  const [label,direction,color,power,fill,yaw]=modes[mode]
  $('#light span').textContent=label
  sun.position.copy(direction).multiplyScalar(98);sun.color.setHex(color);sun.intensity=power
  light.intensity=fill;alignSky(mode,direction)
  water.material.uniforms.sunColor.value.copy(sun.color).multiplyScalar(power/4.14)
  water.material.uniforms.sunDirection.value=direction.clone()
  renderer.shadowMap.needsUpdate=true
 }
 $('#light').onclick=()=>{lightAt((mode+1)%modes.length);pose(elapsed);request()}
 const pass=finish(renderer,scene,camera,sun)
 const activity=retinue(scene,household(scene),pasture)
 activity(0)
 const modern=footbridge(scene)
 const live=liveRenderer(renderer,scene,camera,sun,water,pass)
 const daily=settlement(T,scene,life,{urls:window.RESIDENTS,tex,compact:live.modest,
  lite:new URLSearchParams(location.search).has('lite'),register:live.register,redraw:()=>{live.invalidate();request()}})
 const status=meter(renderer,live)
 const people=detailedHousehold(scene,live,activity.layer,loaded=>{
  renderer.shadowMap.needsUpdate=true
  if(loaded&&session?.active)render()
  else request()
 },sharePortrait)
 const shade=contacts(scene,live),dust=yardDust(scene,live)
 window.addEventListener('pagehide',e=>{if(!e.persisted){shade.dispose();dust.dispose()}})
 let sceneTime=0,featured,portrait=false
 function actors(){
  pass.helm.value=tracking==='helm'&&!session?.active?1:0
  pass.focus.value=portrait&&!session?.active&&activity.layer.visible&&document.body.dataset.era==='castle'?camera.position.distanceTo(control.target):0
  // The yard frames both fighters at ground level. Keep the foreground
  // sharp, while requesting the same pair as the practice view.
  const subject=current===firstGround?'drill':featured
  const detailed=people.begin(camera,renderer.domElement.height,subject,pass.focus.value>0)
  shade.start()
  if(activity.layer.visible)activity(sceneTime,positionOnArc,detailed,people.resident,people.graze,shade.stamp)
  daily(camera,sceneTime,activity.layer.visible&&document.body.dataset.era==='castle')
  shade.finish()
  dust.pose(sceneTime,document.body.dataset)
  const pair=playing&&pass.focus.value&&pass.grade.value&&practiceViews.includes(featured)
  pass.expose(sceneTime,pair&&document.body.dataset.partner==='full'&&document.body.dataset.drill==='full'?speed:0)
 }
 const render=()=>{actors();live.reset();renderer.info.reset();pass()}
 let movingView=false
 const air=weather(scene,renderer,water)
 const pose=t=>{air(t);clouds.at(t);sceneTime=t}
 const era=restoration(scene,modern,reconstruction,()=>{
  live.invalidate()
  renderer.shadowMap.needsUpdate=true
  request()
 })
 // Compile against the same linear render target used by the scene pass.
 // This queues the shaders together while images are still arriving.
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
 renderer.setRenderTarget(target)
 const compiled=renderer.compileAsync(scene,camera)
 renderer.setRenderTarget(null)
 target.dispose()
 performance.mark('ogmore-shaders-queued')
 const [result]=await Promise.all([materials,bake?.ready,compiled])
 if(result?.error)throw Error('A material could not be downloaded')
 progress.removeAttribute('value')
 performance.mark('ogmore-textures-ready')
 if(bake?.extra&&!fallback()){
  const advanced=$('.advanced')
  const more=async()=>{
   if(!advanced.open)return
   advanced.removeEventListener('toggle',more)
   const label=$('#light span'),before=label.textContent
   $('#light').disabled=$('#studio').disabled=true
   label.textContent='Loading lighting…'
   try{await bake.extra();label.textContent=before}
   catch{label.textContent='Extra lighting unavailable';return}
   $('#light').disabled=$('#studio').disabled=false
  }
  advanced.addEventListener('toggle',more)
 }
 const southView=studies.slice(13).some(v=>'#'+v[4]===location.hash)
 const initial=Number(new URLSearchParams(location.search).get('light')??(southView?2:0))
 lightAt([0,1,2,3].includes(initial)?initial:0);pose(0)
 const style=()=>{
  live.invalidate()
  sun.shadow.radius=$('#soft').checked?1.65:.72
  renderer.shadowMap.needsUpdate=true
  $('#raw').checked=!$('#grade').checked
  pass.grade.value=$('#grade').checked?1:0
  pass.mist.value=$('#mist').checked?1:0
 }
 style()
 let playing=false,elapsed=0,lastTime=null,job=0,drawnAt=-1
 function tick(now){
  job=0
  if(!playing||session?.active||document.hidden)return
  if(lastTime!==null&&now>lastTime){
   elapsed+=Math.min(.75,(now-lastTime)*.001)*speed
   lastTime=now
   pose(elapsed)
   if(!walk.active&&!dirty&&now!==drawnAt)draw(now)
  }
  if(lastTime===null)lastTime=now
  job=requestAnimationFrame(tick)
 }
 function resume(){
  lastTime=null
  if(!job&&playing&&!document.hidden&&!session?.active)job=requestAnimationFrame(tick)
 }
 function toggle(){
  playing=!playing
  $('#motion').setAttribute('aria-pressed',String(playing))
  $('#motion').title=playing?'Pause scene motion':'Play scene motion'
  $('#motion').setAttribute('aria-label',$('#motion').title)
  resize();resume()
 }
 let motionChosen=false
 $('#motion').onclick=()=>{motionChosen=true;toggle()}
 const practiceViews=['drill','partner','exchange','lesson','helm']
 let speed=1,outside='lesson'
 function setSpeed(rate){
  speed=rate
  const pace=$('#pace')
  pace.textContent=rate+'×'
  pace.classList.toggle('slow',rate!==1)
  pace.setAttribute('aria-label','Playback speed '+pace.textContent)
  resume()
 }
 function seek(seconds,run){
  elapsed=seconds
  live.invalidate()
  pose(elapsed)
  if(playing!==run)toggle()
  else resume()
  request()
 }
 $('#pace').onclick=()=>setSpeed(speed===1?.5:speed===.5?.25:1)
 $('#restartPractice').onclick=()=>seek(0,true)
 $('#strike').onclick=()=>seek(nextContact(elapsed),false)
 $('#angle').onclick=()=>tour.custom(views.findIndex(v=>v[4]===(featured==='helm'?outside:'helm')))
 document.addEventListener('visibilitychange',()=>{resume();if(!document.hidden)request()})
 const motionSize=$('#motionSize')
 motionSize.options[0].textContent='Auto · '+(live.modest?1024:1600)
 let current=0,dirty=true,tracking
 const draw=(stamp,force=false)=>{
  if(session?.active){dirty=false;return}
  if(!force)drawnAt=stamp
  const p=camera.position
  let panning=false,bank=0
  // Drag, zoom and flight release the camera.
  // Leave the feet above the practice strip in landscape on a phone.
  const {room,drop}=practiceFraming(innerHeight,camera.aspect,tracking==='exchange')
  const near=tracking===porter.carry?.29:rig.clips[0]
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  if(tracking===porter.carry){
   const {eye,look}=tracking(sceneTime)
   p.copy(V(...eye))
   control.target.copy(V(...look))
   panning=true
  }else if(tracking==='helm'){
   bank=helmView(sceneTime,p,control.target)
   panning=true
  }else if(tracking==='exchange'){
   followPair(sceneTime,p,control.target,room,drop)
   panning=true
  }else if(portrait&&(featured==='drill'||featured==='partner'||featured==='lesson')){
   const [eye,aim]=views[current].slice(1,3)
   // Fit the two shoulders on narrow screens. Leave the close lens
   // alone when a user takes the camera or chooses another shot.
   const span=2*camera.aspect*Math.tan(camera.fov*Math.PI/360)
   const distance=Math.hypot(eye[0]-aim[0],eye[1]-aim[1])
   const fit=featured==='lesson'?Math.max(1,3.12/(distance*span)):room
   p.x=aim[0]+fit*(eye[0]-aim[0])
   p.z=-aim[1]-fit*(eye[1]-aim[1])
  }else if(tracking){
   const {frame:a,end:b,seconds,rest,offset}=tracking
   const q=patrolProgress(sceneTime+offset,seconds,rest)
   panning=control.target.x!==a.x+q*(b.x-a.x)
   control.target.x=a.x+q*(b.x-a.x)
   control.target.z=-a.y-q*(b.y-a.y)
   const [eye,aim]=views[current].slice(1,3)
   p.x=control.target.x+eye[0]-aim[0]
   p.z=control.target.z-eye[1]+aim[1]
  }
  p.y=Math.max(p.y,height(p.x,-p.z)+.75,water.position.y+.41)
  camera.lookAt(control.target)
  if(bank)camera.rotateZ(bank)
  if(dirty){camera.updateMatrixWorld();tour.project(camera)}
  const optimise=!force&&!$('#native').checked&&$('#auto').checked&&(playing||movingView)
  if(optimise){actors();renderer.info.reset();live.draw(movingView||panning,tracking==='helm'||tracking==='exchange')}
  else render()
  if(!force)status.frame(movingView,optimise)
  dirty=false
 }
 const request=()=>{if(!dirty){dirty=true;requestAnimationFrame(t=>{if(dirty)draw(t)})}}
 // Keep a consistent lens through the shot. Ease just the vertical offset
 // as the reading pane gives way to the smaller travel controls.
 function frameTour(width,height,weight=1){
  // The groom stands at the far side of the feeding horse. The guard
  // and rider need more room on the opposite side for their exchange.
  const meeting=views[current][4]==='daily-meeting'
  if((meeting||views[current][4]==='daily-rail')&&width/height<.63){
   const extra=Math.max(0,(meeting?.546:.503)*height/width-1)
   const shift=meeting?.065:-.033
   camera.setViewOffset(width,height,width*(shift-extra/2),-height*extra/2,width*(1+extra),height*(1+extra))
  }else if(width<=780&&height>510&&tracking===porter.carry){
   const extra=T.MathUtils.clamp(.583*height/width-1,.08,.46)
   camera.setViewOffset(width,height,-width*extra/2,height*(.105*(1+extra)-extra/2),width*(1+extra),height*(1+extra))
  }else if(width<=780&&height>510&&tour.active&&!document.body.classList.contains('flying')){
   const extra=.38*(1-T.MathUtils.smoothstep(width/height,.55,1.15))
   const shift=.13*weight*(1+extra)
   camera.setViewOffset(width,height,-width*extra/2,height*(shift-extra/2),width*(1+extra),height*(1+extra))
  }else if(camera.view?.enabled)camera.clearViewOffset()
  else camera.updateProjectionMatrix()
 }
 function resize(moving=false){
  if(session?.active)return
  movingView=moving===true||walk.active
  const native=document.querySelector('#native').checked
  // A turn, drag or wheel gesture never renegotiates an animated canvas.
  // A paused still and an exported PNG retain their original limits.
  const budget=+motionSize.value||(live.modest?1024:1600)
  motionSize.disabled=native||!$('#auto').checked
  // CSS follows phone rotation. Only resize the drawing buffer here.
  const canvas=renderer.domElement
  const {clientWidth:width,clientHeight:height}=canvas
  if(!width||!height)return
  const ratio=native?Math.min(Math.max(devicePixelRatio,1.2),2,2560/width,1700/height)
   :$('#auto').checked&&(playing||movingView)?Math.min(devicePixelRatio,budget/width,Math.max(810,budget*.8)/height)
   :Math.min(devicePixelRatio,1.75,2300/width,1850/height)
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(width,height,false)
  camera.aspect=width/height
  const lens=walkLens??views[current][3]
  // In landscape the tour switch can cover a hood or helmet, and the
  // lower navigation can obscure a planted foot on the same frame.
  const single=['bowman','archer','watchman','walker','carrier'].includes(featured)
  const margin=single?.13*(1-T.MathUtils.smoothstep(height,320,480))*T.MathUtils.smoothstep(camera.aspect,1,1.4):0
  camera.fov=Math.min(86,lens*Math.max(1+margin,Math.pow(1.46/camera.aspect,.62)))
  frameTour(width,height);request()
 }
 // The bridge moves on demand, independently of wind and water playback.
 // Rebuild the cached architecture and sun shadows only as the angle changes.
 const bridgeActions=document.querySelectorAll('button[data-bridge]')
 let raised=false,positionOnArc=0,bridgeFrame=0
 function setBridge(up,animate=true){
  cancelAnimationFrame(bridgeFrame)
  raised=up
  document.body.dataset.bridge=up?'raised':'lowered'
  for(const button of bridgeActions){
   button.querySelector('span').textContent=up?'Lower bridge':'Raise bridge'
   button.title=(up?'Lower':'Raise')+' the drawbridge (B)'
  }
  const from=positionOnArc,to=+up,start=performance.now()
  const duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?3700*Math.abs(to-from):0
  function move(now){
   const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1
   positionOnArc=from+(to-from)*t*t*(3-2*t)
   turnBridge(positionOnArc)
   document.body.dataset.bridgeAngle=(84*positionOnArc).toFixed(2)
   live.invalidate()
   renderer.shadowMap.needsUpdate=true
   request()
   bridgeFrame=t===1?0:requestAnimationFrame(move)
  }
  move(start)
 }
 for(const b of bridgeActions)b.onclick=()=>{setBridge(!raised);$('#layers').open=false}
 const resetTide=tide(water,request,high=>{
  if(document.body.dataset.mode!=='tour'||!['entrance','defences'].includes(document.body.dataset.stop))return
  if(!high){select(current);return}
  camera.position.copy(V(-38,-45,32))
  control.target.copy(V(0,-3,8))
  control.update();resize()
 })
 const range=$('#range'),compare=$('#compare'),timber=$('[data-part=lodging]')
 let walkLens
 const walk=passages({height,
  begin(bridge){
   clearTimeout(settling)
   control.enabled=false
   resetTide()
   if(bridge&&(raised||bridgeFrame))setBridge(false,false)
   live.invalidate()
   resize(true)
  },
  frame({eye,aim,fov},progress,now){
   camera.position.copy(V(...eye))
   control.target.copy(V(...aim))
   walkLens=fov
   camera.fov=Math.min(86,fov*Math.max(1,Math.pow(1.46/camera.aspect,.62)))
   frameTour(innerWidth,innerHeight,1-.6*Math.sin(Math.PI*progress)**2)
   // The guide owns this animation frame, even with scene motion paused.
   if(now!==undefined)draw(now)
   else request()
  },
  end(){control.enabled=true}
 })
 function onTour(){
  if(!document.body.dataset.ready)return
  daily.startTour()
  if(!motionChosen&&!playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle()
 }
 const tour=createTour(select,era,walk,onTour,daily.walkSound)
 // Show the appropriate feature markers again after closing the reading pane,
 // even when the camera is stationary and scene motion has been turned off.
 new ResizeObserver(request).observe($('.narrative'))
 const leaveFlight=flight({mode:flying=>{if(flying){portrait=false;tracking=null;setSpeed(1)}tour.mode(flying)},resume:tour.resume,camera,control,canvas:renderer.domElement,height,resize:travel=>{if(!travel||!movingView)resize(travel)},request,busy:()=>walk.active||!!session?.active||$('#explore').open})
 $('#native').onchange=$('#auto').onchange=()=>{live.invalidate();resize()}
 document.querySelectorAll('.tools select').forEach(el=>el.addEventListener('change',()=>el.blur()))
 $('#studio').addEventListener('click',()=>{tour.leaveEra();resetTide();if(bridgeFrame)setBridge(raised,false);leaveFlight();$('#layers').open=false})
 function select(i){
  leaveFlight()
  tour.enterEra()
  live.invalidate()
  current=(i+views.length)%views.length
  featured=current>=firstResident&&current<firstGround?views[current][4]:undefined
  const practice=practiceViews.includes(featured)
  $('#practice').hidden=!practice
  if(!practice&&speed!==1)setSpeed(1)
  if(practice&&featured!=='helm')outside=featured
  portrait=!!featured&&featured!=='shepherd'&&featured!=='flock'
  const [title,p,t]=views[current]
  tracking=views[current][4]===porter.key?porter.carry:featured==='helm'||featured==='exchange'?featured:featured==='walker'?walkerPath:ramparts.find(route=>route.bow&&route.id===views[current][4])
  const mark=walkStop(tour.framing?.key,height,innerWidth/innerHeight)
  if(mark)resetTide()
  walkLens=mark?.fov
  camera.position.copy(V(...(mark?.eye??p)));control.target.copy(V(...(mark?.aim??t)))
  control.update();resize()
  $('#name').textContent=title
  $('#count').textContent=String(current+1).padStart(2,'0')+' / '+views.length
  $('#viewpoint').value=current
  if(current>=firstLife){
   const hash='#'+views[current][4]
   if(location.hash!==hash)history.replaceState(null,'',hash)
  }
  document.body.dataset.view=current
  $('#sideBridge').hidden=current!==bridgeView
  comparison()
 }
 const viewpoint=$('#viewpoint')
 for(let [name,start,end] of [['River and banks',23,34],['Gate mechanism',bridgeView,bridgeView+1],['South range',55,bridgeView],['Masonry and riverbanks',42,55],['Life at Ogmore',36,42],['Household',firstResident,firstGround],['Daily life',firstLife,views.length],['Paths and courtyard',firstGround,firstLife],['Palisade',34,36],['Castle',0,9],['Outer ward',9,15],['Architectural details',15,23]]){
  const group=document.createElement('optgroup')
  group.label=name
  for(let i=start;i<end;i++)group.append(new Option(views[i][0],i))
  viewpoint.append(group)
 }
 viewpoint.onchange=()=>{tour.custom(+viewpoint.value);viewpoint.blur()}
 control.addEventListener('change',request)
 // OrbitControls sends a complete start/end pair for every wheel event.
 // Settle once at the end of the gesture, including trackpad momentum.
 let settling
 control.addEventListener('start',()=>{portrait=false;tracking=null;clearTimeout(settling);if(!movingView)resize(true)})
 control.addEventListener('end',()=>{
  clearTimeout(settling)
  settling=setTimeout(()=>{if(control.enabled&&movingView)resize()},280)
 })
 $('#prev').onclick=()=>select(current-1)
 $('#next').onclick=()=>select(current+1)
 $('#reset').onclick=()=>select(current)
 $('#save').onclick=()=>{
  const ratio=renderer.getPixelRatio()
  renderer.setPixelRatio(Math.min(2560/innerWidth,1700/innerHeight));draw(0,true)
  const a=document.createElement('a');a.download='Ogmore-'+views[current][0]+'.png';a.href=renderer.domElement.toDataURL();a.click()
  renderer.setPixelRatio(ratio);request()
 }
 $('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 $('#reveal').onclick=$('#hide').onclick=()=>document.body.classList.toggle('clean')
 window.addEventListener('keydown',e=>{
  if($('#explore').open||e.defaultPrevented)return
  if(walk.active){walk.key(e);return}
  if(session?.active){
   if(e.key==='Escape')$('#back').click()
   return
  }
  if(e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key.toLowerCase()==='b'&&!e.repeat&&document.body.dataset.era==='castle')setBridge(!raised)
  if(e.key.toLowerCase()==='r'&&!e.repeat){range.selectedIndex=(range.selectedIndex+1)%range.length;updateLayers()}
  if(e.key=='h'||e.key=='H')$('#hide').click()
  if(e.key=='Escape')document.body.classList.remove('clean')
  if(document.body.classList.contains('flying'))return
  if(e.key==='ArrowRight')tour.step(1,current)
  if(e.key==='ArrowLeft')tour.step(-1,current)
  if(/^[1-9]$/.test(e.key))tour.custom(+e.key-1)
 })
 window.addEventListener('resize',resize)
 const preview={'#river':8,'#flags':7,'#approach':6,'#banners':7}
 siteViews.forEach((v,i)=>preview['#'+v[4]]=9+i)
 detailViews.slice(0,-1).forEach((v,i)=>preview['#'+v[4]]=15+i)
 ;['stronghold','crossing','entrance','inner','great-hall','aerial'].forEach((name,i)=>preview['#'+name]=i)
 waters.slice(0,-1).forEach((v,i)=>preview['#'+v[4]]=23+i)
 days.forEach((v,i)=>preview['#'+v[4]]=36+i)
 studies.forEach((v,i)=>preview['#'+v[4]]=42+i)
 preview['#drawbridge']=bridgeView
 for(let i=firstResident;i<views.length;i++)preview['#'+views[i][4]]=i
 // A second local scene link can change only the fragment while the
 // first view is still open. Leave guided passages and the studio alone.
 window.addEventListener('hashchange',()=>{
  const i=preview[location.hash]
  if(i>=firstLife&&!walk.active&&!session?.active)tour.custom(i)
 })
 const initialBridge=new URLSearchParams(location.search).get('bridge')
 setBridge(initialBridge?initialBridge==='raised':location.hash==='#drawbridge',false)
 tour.start(preview[location.hash])
 // Link directly to an exchange without changing the tour numbering
 // or the user's chosen playback state on subsequent camera switches.
 const params=new URLSearchParams(location.search)
 if(practiceViews.includes(featured)){
  const start=Number(params.get('round'))
  if(start===2||start===3){elapsed=(start-1)*cycle;pose(elapsed)}
  if(params.get('play')==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   // Give the two players time to load before the first swing.
   const view=featured
   const input=new AbortController()
   const cancel=()=>input.abort()
   const wait=new MutationObserver(check)
   const expiry=setTimeout(begin,8000)
   input.signal.addEventListener('abort',()=>{wait.disconnect();clearTimeout(expiry)})
   for(const event of ['pointerdown','keydown','wheel'])window.addEventListener(event,cancel,{signal:input.signal,passive:true})
   function begin(){
    cancel()
    if(!playing&&featured===view&&!session?.active)toggle()
   }
   function check(){
    const {drill,partner}=document.body.dataset
    if((drill==='full'&&partner==='full')||drill==='failed'||partner==='failed'||params.get('residents')==='lite')begin()
   }
   wait.observe(document.body,{attributes:true,attributeFilter:['data-drill','data-partner']})
   check()
  }
 }
 $('#phase').textContent='Lighting the castle and preparing your first view'
 await paint()
 performance.mark('ogmore-first-draw')
 const readyAt=performance.now()
 draw()
 session=window.phase1=studio({renderer,camera,control,lightAt,render,water,scene,readyAt,pose,close:()=>{pose(elapsed);lightAt(0);select(current);resume()}})
 const refresh=()=>{live.invalidate();if(session.active)render();else request()}
 $('#raw').onchange=()=>{$('#grade').checked=!$('#raw').checked;style();refresh()}
 const choose=i=>{switchPass(i,mode);refresh()}
 const ball=t=>{moveProbe(t);refresh()}
 for(let el of document.querySelectorAll('.gi'))el.onchange=()=>choose(+el.value)
 const probe=document.querySelector('#probe')
 probe.disabled=!!fallback()
 const position=document.querySelector('#position')
 probe.onchange=()=>{position.hidden=!probe.checked;ball(probe.checked?+position.value:null)}
 position.oninput=()=>ball(+position.value)
 document.querySelector('#back').addEventListener('click',()=>{probe.checked=false;position.hidden=true;ball(null)})
 const grey=new T.MeshStandardMaterial({color:0xb9b9b9,roughness:.93,side:T.DoubleSide})
 const built=[]
 scene.traverse(o=>{if(o.material?.surfaceId<=22)built.push([o,o.material])})
 const clay=on=>{
  for(const [o,material] of built)o.material=on?grey:material
  renderer.shadowMap.needsUpdate=true
  $('#clay').checked=on;$('#capture .gi').hidden=on;refresh()
 }
 $('#clay').onchange=e=>clay(e.target.checked)
 $('#back').addEventListener('click',()=>{if($('#clay').checked)clay(false)})
 const menu=$('#layers'),hint=$('#layerHint'),initialHint=hint.textContent
 const items=[...menu.querySelectorAll('[data-part]')]
 function comparison(){
  const stop=document.body.dataset.stop
  compare.hidden=stop!=='cellar'&&stop!=='south'
  compare.textContent=stop==='cellar'?(timber.checked?'Hide timber':'Show timber'):
   range.value==='none'?'Rebuild rooms':'Remove rooms'
 }
 compare.onclick=()=>{
  if(document.body.dataset.stop==='cellar')timber.checked=!timber.checked
  else range.value=range.value==='none'?'built':'none'
  updateLayers()
 }
 const updateLayers=()=>{
  comparison()
  if(!session.active)resize()
  const hidden=new Set(items.filter(input=>!input.checked).map(input=>input.dataset.part))
  if(range.value!=='built')hidden.add('rangeRoof')
  if(['base','none'].includes(range.value))hidden.add('rangeWalls')
  if(range.value==='none')hidden.add('rangeBase')
  for(const o of scene.children)if(o.userData.option)o.visible=!hidden.has(o.userData.option)
  era.layersChanged()
  style()
  washStrength.value=$('#wash').checked?1:0
  const variant=hidden.has('rangeRoof')||hidden.has('lodging')||hidden.has('house')||hidden.has('yard')
  setVariant(variant)
  hint.textContent=variant?'Using live lighting to clear shadows from hidden structures. Restore all to use the baked light.':initialHint
  renderer.shadowMap.needsUpdate=true
  probe.disabled=variant||!!fallback()
  if(variant){probe.checked=false;position.hidden=true;moveProbe(null)}
  refresh()
 }
 menu.onchange=e=>{if(!e.target.matches('#viewpoint,.gi,#continuous,#castle-sound input'))updateLayers()}
 $('#save').addEventListener('click',()=>{menu.open=false})
 const state=new URLSearchParams(location.search).get('range')
 if(['open','base','none'].includes(state)){range.value=state;updateLayers()}
 $('#restore').onclick=()=>{resetTide();setBridge(false,false);range.value='built';motionSize.value='0';for(const el of menu.querySelectorAll('input:not(#castle-sound input)'))el.checked=el.defaultChecked;resize();updateLayers()}
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.open=false})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false})
 window.lab={choose,ball,clay,current:giMode,fallback}
 const detail={'#bridge':2,'#exit':8,'#window':13,'#iron':14,'#vault':15,'#deck':16,'#walk':17}
 siteViews.forEach((v,i)=>detail['#fixed-'+v[4]]=18+i)
 detailViews.forEach((v,i)=>detail['#fixed-'+v[4]]=24+i)
 detail['#glide']=24+detailViews.length-1
 waters.slice(0,-1).forEach((v,i)=>detail['#fixed-'+v[4]]=33+i+(i>=10?1:0))
 detail['#current']=43
 detail['#stillness']=47
 days.forEach((v,i)=>detail['#fixed-'+v[4]]=47+i)
 studies.forEach((v,i)=>detail['#fixed-'+v[4]]=53+i)
 if(detail[location.hash])session.take(detail[location.hash])
 if((tour.active||current>=firstLife&&params.get('play')!=='0'||['','#offices','#offices-gate','#offices-doors','#south-aerial','#breeze','#edge','#waterline','#reeds','#hearth','#ewenny','#wakes','#downstream','#flow','#river','#flags','#banners'].includes(location.hash))&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle()
 if(location.hash==='#gate')session.take()
 if(location.hash==='#threshold')session.take(7)
 if(!session.active&&!location.hash.startsWith('#tour-')&&new URLSearchParams(location.search).get('fly')==='1')$('#fly').click()
 performance.mark('ogmore-ready')
 document.body.dataset.ready='yes';$('#loading').remove()
 if(!session.active&&document.body.dataset.mode==='tour')onTour()
}
start().catch(e=>{
 console.error(e)
 const panel=$('#loading')
 panel.replaceChildren('Could not load the 3D scene. Check WebGL 2 support.',panel.querySelector('.plainGuide'),panel.querySelector('.home'))
})
