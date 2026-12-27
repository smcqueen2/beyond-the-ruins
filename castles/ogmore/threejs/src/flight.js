import {Euler,Vector3} from 'three'

// Fly from the current eye and keep the orbit target ahead on the new heading.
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
  camera.quaternion.setFromEuler(angles)
  control.target.copy(camera.position).addScaledVector(camera.getWorldDirection(forward),distance)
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
  // Enforce clearance only when travelling. Looking around must never
  // nudge the eye, even at a low preset or just outside the flight area.
  const p=camera.position.add(motion).clamp(min,max)
  p.y=Math.max(height(p.x,-p.z)+.75,floor,p.y)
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
 function look(dx,dy,scale=camera.fov*Math.PI/180/innerHeight*1.32){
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
  if(!b)return {x:a.clientX,y:a.clientY}
  return {span:Math.max(16,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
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
  if(!next.span&&!touch.span){
   // A swipe across two thirds of the short edge turns through 90°.
   // Yaw is continuous, while pitch stops short of tipping upside down.
   const scale=.75*Math.PI/Math.min(canvas.clientWidth,canvas.clientHeight)
   look(next.x-touch.x,next.y-touch.y,scale)
  }else if(next.span&&touch.span){
   // Ignore the midpoint entirely. Equal and opposite changes of scale
   // retrace the same distance, even across several separate pinches.
   if(!touch.pinching&&Math.abs(next.span-touch.span)<5)return
   next.pinching=true
   const gain=Math.max(4,Math.min(40,distance*.6))
   if(next.span!==touch.span)travel(0,0,gain*Math.log(next.span/touch.span))
  }
  touch=next
 },{passive:true})
 canvas.addEventListener('wheel',e=>{
  if(!active||busy())return
  e.preventDefault()
  travel(0,0,Math.max(-2,Math.min(2,-e.deltaY*(e.deltaMode ? .22 : .012))))
 },{passive:false})
 const buttons=document.querySelector('[data-flight-pad]')
 const directions=[
  ['q','−','Lower'],['w','↑','Forward'],['e','+','Rise'],
  ['a','←','Left'],['s','↓','Back'],['d','→','Right']
 ]
 for(const [key,symbol,label] of directions){
  const b=document.createElement('button')
  b.type='button'
  b.dataset.fly=key
  b.textContent=symbol
  b.title=label
  b.setAttribute('aria-label',label)
  buttons.append(b)
  const step=size=>travel(
   size*((key==='d')-(key==='a')),
   size*((key==='e')-(key==='q')),
   size*((key==='w')-(key==='s')))
  b.onpointerdown=e=>{
   if(!active||busy())return
   e.preventDefault();b.setPointerCapture(e.pointerId)
   // Make a brief tap visible as well as supporting continuous flight.
   if(e.pointerType==='touch')step(.4)
   pad.set(e.pointerId,key);run()
  }
  b.onlostpointercapture=e=>pad.delete(e.pointerId)
  b.onclick=e=>{
   if(e.detail===0&&active&&!busy())step(1)
  }
 }
 return ()=>toggle(false)
}
