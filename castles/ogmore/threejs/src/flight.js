import {Euler,Vector3} from 'three'

// Fly from the current eye. Keep the orbit target ahead of the camera,
// including when a pinch changes the distance to the point in view.
export function flight({camera,control,canvas,height,resize,request,busy,mode,resume,floor=4.85}){
 const button=document.querySelector('#fly')
 const pressed=new Set(),pad=new Map()
 const angles=new Euler(0,0,0,'YXZ'),forward=new Vector3(),right=new Vector3(),motion=new Vector3()
 const min=new Vector3(),max=new Vector3()
 let active=false,distance=8,drag=null,touch=null,frame=0,start=0,settle=0
 function stop(){
  pressed.clear();pad.clear();drag=touch=null
  cancelAnimationFrame(frame);frame=0
  clearTimeout(settle);settle=0
  if(active&&!busy())resize?.()
 }
 function toggle(on,restore=false){
  if(active===on)return
  stop()
  control.enabled=!on
  if(on)document.activeElement?.blur()
  active=on
  if(on){
   // Some wide establishing shots (Chepstow and Kenfig) start beyond
   // the normal flight limits. Don't jump inwards on the first drag.
   min.set(-190,-Infinity,-190).min(camera.position)
   max.set(190,155,190).max(camera.position)
   distance=camera.position.distanceTo(control.target)
   angles.setFromQuaternion(camera.quaternion,'YXZ')
   angles.z=0
  }
  button.setAttribute('aria-pressed',String(on))
  document.body.classList.toggle('flying',on)
  mode(on)
  if(!on&&restore)resume?.()
 }
 function update(){
  const p=camera.position.clamp(min,max)
  p.y=Math.max(height(p.x,-p.z)+.75,floor,p.y)
  camera.quaternion.setFromEuler(angles)
  control.target.copy(p).addScaledVector(camera.getWorldDirection(forward),Math.max(control.minDistance,distance))
  if(resize){
   resize(true)
   clearTimeout(settle)
   settle=setTimeout(()=>{settle=0;if(active&&!busy())resize()},300)
  }
  request()
 }
 function travel(x,y,z){
  camera.getWorldDirection(forward)
  right.set(-forward.z,0,forward.x).normalize()
  motion.copy(forward).multiplyScalar(z).addScaledVector(right,x)
  motion.y+=y
  camera.position.add(motion)
  update()
 }
 function advance(now){
  frame=0
  if(!active||busy()){stop();return}
  const all=new Set([...pressed,...pad.values()])
  const key=k=>Number(all.has(k))
  const up=all.has('e')||all.has('arrowup')||(all.has(' ')&&!all.has('shift'))
  const down=all.has('q')||all.has('arrowdown')||(all.has(' ')&&all.has('shift'))
  const x=key('d')-key('a'),y=Number(up)-Number(down),z=key('w')-key('s')
  if(!(x||y||z))return
  const step=Math.max(0,Math.min(.105,(now-start)*.001))*(key('shift')&&!key(' ')?11:3.6)/Math.hypot(x,y,z)
  if(!step){frame=requestAnimationFrame(advance);return}
  start=now
  travel(x*step,y*step,z*step)
  frame=requestAnimationFrame(advance)
 }
 function run(){
  if(!frame){start=performance.now()-18;advance(start+18)}
 }
 button.onclick=()=>{if(!busy())toggle(!active,true);button.blur()}
 const blocked=e=>busy()||e.target.matches('input,select,textarea,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey
 window.addEventListener('keydown',e=>{
  if(blocked(e))return
  const k=e.key.toLowerCase()
  if(k==='f'&&!e.repeat)toggle(!active,true)
  if(!active)return
  if(k==='escape')toggle(false,true)
  if(k===' '&&e.target.closest('button,a,summary'))return
  if(['a','d','w','s','q','e','shift','arrowup','arrowdown',' '].includes(k)){
   e.preventDefault()
   if(!pressed.has(k)){pressed.add(k);run()}
  }
 })
 window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()))
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',stop)
 function look(dx,dy){
  const scale=camera.fov*Math.PI/180/innerHeight*1.32
  angles.y-=dx*scale
  angles.x=Math.max(-1.52,Math.min(1.52,angles.x-dy*scale))
  update()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!active||busy()||drag)return
  drag=e
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active||busy()||drag?.pointerId!==e.pointerId)return
  look(e.clientX-drag.clientX,e.clientY-drag.clientY)
  drag=e
 })
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.pointerId)drag=null})
 // Sample both fingers together. Separate pointer moves can make a
 // parallel drag look like a pinch until the second finger catches up.
 function sample(touches){
  const [a,b]=touches
  if(!a||touches.length>2)return null
  if(!b)return {x:a.clientX,y:a.clientY,kind:'pan'}
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
   span:Math.max(16,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function rebase(e){
  touch=active&&!busy()?sample(e.targetTouches):null
 }
 canvas.addEventListener('touchstart',rebase,{passive:true})
 canvas.addEventListener('touchend',rebase)
 canvas.addEventListener('touchcancel',()=>{touch=null})
 canvas.addEventListener('touchmove',e=>{
  if(!active||busy()){touch=null;return}
  const next=sample(e.targetTouches)
  if(!touch||!next)return
  const dx=next.x-touch.x,dy=next.y-touch.y
  const p=camera.projectionMatrix.elements
  if(!touch.kind){
   // Lock the gesture after a few CSS pixels to reject fingertip jitter.
   const spread=Math.abs(next.span-touch.span),slide=Math.hypot(dx,dy)
   if(Math.max(spread,slide)<5)return
   touch.kind=spread>slide?'zoom':'look'
  }
  next.kind=touch.kind
  if(touch.kind==='pan'){
   // Drag the ground under the finger. Limit the foreshortening
   // correction near the horizon and leave altitude to the flight pad.
   const scale=2*distance/(canvas.clientHeight*p[5])
   right.set(1,0,0).applyQuaternion(camera.quaternion)
   forward.set(right.z,0,-right.x)
   camera.position.addScaledVector(right,-dx*scale)
    .addScaledVector(forward,dy*scale/Math.max(.5,-Math.sin(angles.x)))
   update()
  }else if(touch.kind==='zoom'){
   // Keep the point under the pinch centre there as the fingers move.
   // The projection includes the current field of view and lens offset.
   const rect=canvas.getBoundingClientRect()
   // Flight can inspect details closer than the orbit camera allows.
   const depth=Math.max(.5,Math.min(control.maxDistance,distance*touch.span/next.span))
   const dz=distance-depth
   const x=2*(touch.x-rect.left)/rect.width-1+p[8]
   const y=1-2*(touch.y-rect.top)/rect.height+p[9]
   motion.set((dz*x-2*depth*dx/rect.width)/p[0],(dz*y+2*depth*dy/rect.height)/p[5],-dz)
   camera.position.add(motion.applyQuaternion(camera.quaternion))
   distance=depth
   update()
  }else look(dx,dy)
  touch=next
 },{passive:true})
 canvas.addEventListener('wheel',e=>{
  if(!active||busy())return
  e.preventDefault()
  travel(0,0,Math.max(-2,Math.min(2,-e.deltaY*(e.deltaMode ? .22 : .012))))
 },{passive:false})
 for(const b of document.querySelectorAll('[data-fly]')){
  b.onpointerdown=e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId)
   pad.set(e.pointerId,b.dataset.fly);run()
  }
  b.onlostpointercapture=e=>pad.delete(e.pointerId)
  b.onclick=e=>{if(e.detail===0){const k=b.dataset.fly;travel(+(k==='d')-(k==='a'),+(k==='e')-(k==='q'),+(k==='w')-(k==='s'))}}
 }
 return ()=>toggle(false)
}
