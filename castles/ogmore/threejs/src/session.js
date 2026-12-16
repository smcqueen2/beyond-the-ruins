import days from './day-views.json'
import waters from './river-views.json'
import details from './detail.json'
import siteViews from './site-views.json'
import rig from './rig.json'
import {height} from './land.js'
import {V,tex} from './model.js'

export const additions=[
 ['Approach',[-19.12,-20.96,10.02],[-14.7,-17.12,8.9],49],
 ['Chaworth banner',[3.7,-.6,28.5],[-5.86,-2.4,28.58],19],
 ['River level',[-49.8,39.65,5.62],[-44,28,5.84],38],
 ['Bridge bank',[-19.3,-14.5,9.8],[-15.5,-17.8,8.33],43]
]
const extraViews=[
 ['Threshold',[-7.35,-10.48,10.55],[-2.7,-6.95,11.3],55],
 ['Looking out',[2.4,-3.1,10.91],[-3.6,-7.63,11.69],56],...additions,
 ['Upper window',[-6.71,-11.58,14.17],[-3.72,-7.88,14.75],34],
 ['Oak and iron',[-2.76,-8.25,10.57],[-4.12,-6.46,10.5],53],
 ['Vault',[-4.47,-8.30,10.76],[-2.26,-6.83,12.33],67],
 ['Bridge detail',[-10.12,-12.66,10.6],[-7.76,-11.84,9.61],58],
 ['Passage walk',null,null,62],...siteViews,...details,...waters.slice(0,10),waters.at(-1),...waters.slice(10,-1),...days
]
export const walkIndex=17,walkFrames=192
export function walk(frame){
 const u=frame/(walkFrames-1),t=-6.9+11.4*(.68*u+.32*u*u*(3-2*u))
 const a=37*Math.PI/180,b=a+.09*Math.sin(u*2*Math.PI)-.16*u
 const x=-2.7+t*Math.cos(a),y=-6.95+t*Math.sin(a)
 const z=10.84-.115*.5*(t-1.7+Math.hypot(t-1.7,.45))
 return ['Passage walk',[x,y,z],[x+7*Math.cos(b),y+7*Math.sin(b),z+.71+.47*Math.sin(u*1.8*Math.PI)],62]
}
export const glideIndex=32,glideFrames=120,riverIndex=43,riverFrames=360
const hasPlayback=i=>i===walkIndex||i===glideIndex||i===riverIndex||i===47
const frames=i=>i===walkIndex?walkFrames:i===glideIndex?glideFrames:i===riverIndex?riverFrames:i===47?144:rig.motion.count
export function glide(frame){
 const u=frame/(glideFrames-1),s=.61*u+.39*u*u*(3-2*u)
 const a=37*Math.PI/180,c=Math.cos(a),b=Math.sin(a)
 const site=(x,y,z)=>[-6.2+x*c-y*b,4+x*b+y*c,z]
 const t=-6.2+10.95*s
 return ['Keep pass',site(-10.57-.79*s,t,14.58+2.14*s),site(-4.79,t+1.92-.89*s,15.14+1.29*s),49]
}
export function alongRiver(frame){
 if(frame>=240){
  const t=(frame-240)/119
  return ['River film',[-80-9*t,-25+16*t,62+10*t],[-23-4*t,16+3*t,5],46]
 }
 if(frame>=144){
  const t=(frame-144)/95
  return ['River film',[-44.92-.44*t,25.07+1.67*t,5.52-.16*t],[-41.86-.39*t,25.8+1.21*t,4.55],41]
 }
 const u=frame/143,t=.74*u+.26*u*u*(3-2*u)
 // Low travel off the downstream shoulder, ending with a clear view to the keep.
 const eye=[-51.4+t*4.48,41.45-8.68*t,5.235+.21*t]
 const aim=[-31.3+8*t,13.8-3.8*t,6.22+3.61*t]
 return ['River film',eye,aim,47]
}
const radians = Math.PI/180
export function framing(index, frame=0){
 if(index===riverIndex)return alongRiver(frame)
 if(index===glideIndex)return glide(frame)
 if(index===walkIndex)return walk(frame)
 if(index!==6)return index>6?extraViews[index-7]:rig.cameras[index]
 const m=rig.match, a=m.headingDegrees*radians,b=m.tiltDegrees*radians
 const u=frame/(rig.motion.count-1), travel=rig.motion.travelMetres*u*u*(3-2*u)
 const xyz=m.position.slice()
 xyz[0]+=Math.sin(a)*travel
 xyz[1]-=Math.cos(a)*travel
 const ray=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)]
 const target=xyz.map((x,i)=>x+ray[i]*14)
 const fov=2*Math.atan(m.sensorWidthMM*m.size[1]/(2*m.lensMM*m.size[0]))/radians
 return [m.name,xyz,target,fov]
}

export function studio({renderer,camera,control,lightAt,render,water,scene,close,readyAt,pose}){
 const canvas=renderer.domElement,gl=renderer.getContext()
 const debug=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
 const $=s=>document.querySelector(s)
 let state=null,job=0,start=0
 function stop(){
  cancelAnimationFrame(job);job=0;$('#play').textContent='▶ Play'
 }
 function tick(now){
  // The first animation timestamp may precede the button event within a paint cycle.
  const i=Math.max(state.frame,Math.min(frames(state.index)-1,Math.floor((now-start)*.024)))
  if(i!==state.frame)take(state.index,state.light,i,[960,540])
  if(i===frames(state.index)-1){stop();take(state.index,state.light,i)}
  else job=requestAnimationFrame(tick)
 }
 $('#play').onclick=()=>{
  if(job){stop();take(state.index,state.light,state.frame);return}
  if(state.frame===frames(state.index)-1)take(state.index,state.light,0)
  start=performance.now()-1000*state.frame/24
  $('#play').textContent='Ⅱ Pause';job=requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&job)stop()})
 const textures=new Set(Object.values(tex))
 scene.traverse(obj=>{
  if(obj.material)for(const v of Object.values(obj.material))if(v?.isTexture)textures.add(v)
 })
 textures.add(water.material.uniforms.normalSampler.value)
 if(scene.background)textures.add(scene.background)
 const maps=[...textures].map(t=>[t.image?.width,t.image?.height]).filter(([w,h])=>w&&h)
 const label=()=>({habitat:scene.userData.habitat,gpu,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,allocatedTextures:renderer.info.memory.textures,sourceMaps:maps,canvas:[canvas.width,canvas.height]})
 function sync(){
  // Force a read of the completed framebuffer instead of counting queued draws.
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw new Error('WebGL capture failed')
 }
 sync()
 const startup={...label(),elapsedMs:performance.now(),setupMs:readyAt}
 function take(index=6,light=0,frame=0,size=null,environmentTime=0){
  if(!Number.isInteger(index)||index<0||index>6+extraViews.length||!rig.lights[light]||
     !Number.isInteger(frame)||frame<0||frame>=frames(index)||(![6,walkIndex,glideIndex,riverIndex,47].includes(index)&&frame!==0))throw RangeError('Invalid shot')
  if(job&&state.index!==index)stop()
  $('#play').hidden=!hasPlayback(index)
  const fixed=index===6?rig.match.size:rig.referenceSize
  const [w,h]=size||fixed
  if(w*fixed[1]!==h*fixed[0]||w>4096||h>2160||w<1||h<1)throw RangeError('Invalid aspect or size')
  const [title,position,target,fov]=framing(index,frame)
  document.body.classList.add('studio');control.enabled=false
  if(!state||state.light!==light)lightAt(light)
  state={index,title,position,target,fov,aspect:w/h,light,lighting:rig.lights[light],frame,seconds:frame/rig.motion.fps,exposure:rig.exposure}
  // The river sequence advances in fixed steps. Other comparisons start at rest.
  pose(index===riverIndex||index===47?frame/24:environmentTime)
  if(renderer.getPixelRatio()!==1)renderer.setPixelRatio(1)
  if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
  canvas.style.width='min(100vw,'+(100*w/h)+'vh)';canvas.style.height='auto'
  camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.copy(V(...position));control.target.copy(V(...target))
  if(index!==6){
   // Match the original orbit rig's spherical round trip and terrain clearance.
   control.update()
   const p=camera.position
   p.y=Math.max(p.y,height(p.x,-p.z)+.75,4.8)
   state.position=[p.x,-p.z,p.y]
  }
  camera.lookAt(control.target)
  $('#shot').value=index;$('#illum').value=light;$('#time').value=frame
  $('#time').max=frames(index)-1;$('#time').value=frame
  $('#time').disabled=![6,walkIndex,glideIndex,riverIndex,47].includes(index)
  $('#tc').textContent=[6,walkIndex,glideIndex,riverIndex,47].includes(index)?'Frame '+frame+' / '+$('#time').max:w+' × '+h
  render()
  return {...state,...label()}
 }
 function exit(){
  stop()
  document.body.classList.remove('studio','clean')
  state=null;control.enabled=true;close()
 }
 function save(){
  if(job){stop();take(state.index,state.light,state.frame)}
  const a=document.createElement('a')
  a.download='Ogmore-'+state.title+'-'+rig.lights[state.light][0]+'-'+['Original','Baked','Light','Lifted'][window.lab.current()]+'-f'+state.frame+'.png'
  a.href=canvas.toDataURL();a.click()
 }
 function bench(count=24){
  const trial=(size,frames)=>{
   const stats=take(2,0,0,size)
   const delta=[],origin=camera.position.clone().sub(control.target)
   sync()
   for(let i=0;i<frames;i++){
    const begin=performance.now()
    camera.position.copy(origin).applyAxisAngle(V(0,0,1),.25*Math.sin(2*Math.PI*i/frames)).add(control.target)
    camera.lookAt(control.target);render();sync()
    delta.push(performance.now()-begin)
   }
   const sorted=delta.slice().sort((a,b)=>a-b)
   return {canvas:stats.canvas,drawCalls:stats.drawCalls,triangles:stats.triangles,samplesMs:delta,medianMs:sorted[Math.floor(frames/2)],p95Ms:sorted[Math.ceil(.95*frames)-1],throughput:frames*1000/delta.reduce((a,b)=>a+b,0)}
  }
  const orbit=trial([1040,585],count),native=trial(rig.referenceSize,count)
  take(6);sync()
  let timings=[]
  for(let j=0;j<3;j++){
   let a=performance.now();const shot=take(6,0,j);sync()
   let b=performance.now();const png=canvas.toDataURL('image/png')
   timings.push({drawMs:b-a,pngMs:performance.now()-b,canvas:shot.canvas,bytesApprox:Math.floor(png.length*.75)})
  }
  return {startup,orbit,native,timings}
 }
 rig.cameras.concat([framing(6)],extraViews).forEach(([name],j)=>$('#shot').add(new Option(name,j)))
 rig.lights.forEach(([name],j)=>$('#illum').add(new Option(name,j)))
 $('#shot').onchange=()=>take(+$('#shot').value,state.light)
 $('#illum').onchange=()=>take(state.index,+$('#illum').value,state.frame)
 $('#time').max=rig.motion.count-1
 $('#time').oninput=()=>{stop();take(state.index,state.light,+$('#time').value)}
 $('#back').onclick=exit;$('#still').onclick=save
 $('#studio').onclick=()=>take()
 return {take,bench,exit,startup,rig,sync,get active(){return !!state}}
}
