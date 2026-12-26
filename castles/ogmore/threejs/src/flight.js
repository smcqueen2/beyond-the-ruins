import {Euler,Vector3} from 'three'

// Fly from the current eye, including a user-adjusted orbit. The previous
// orbit distance is restored along the new heading, without jumping back.
export function flight({camera,control,canvas,height,resize,request,busy,mode,resume,floor=4.85}){
 const button=document.querySelector('#fly')
 const pressed=new Set(),pad=new Map()
 const angles=new Euler(0,0,0,'YXZ'),forward=new Vector3(),right=new Vector3(),motion=new Vector3()
 let active=false,distance=8,drag=null,frame=0,start=0,settle=0
 function stop(){
  pressed.clear();pad.clear();drag=null
  cancelAnimationFrame(frame);frame=0
  clearTimeout(settle);settle=0
  if(active&&!busy())resize()
 }
 function toggle(on,restore=false){
  if(active===on)return
  stop()
  control.enabled=!on
  if(on)document.activeElement?.blur()
  active=on
  if(on){
   distance=camera.position.distanceTo(control.target)
   angles.setFromQuaternion(camera.quaternion,'YXZ')
   angles.z=0
  }
  button.setAttribute('aria-pressed',String(on))
  document.body.classList.toggle('flying',on)
  mode(on)
  if(!on&&restore)resume()
 }
 function update(){
  const p=camera.position
  p.x=Math.max(-190,Math.min(190,p.x))
  p.z=Math.max(-190,Math.min(190,p.z))
  p.y=Math.min(155,Math.max(height(p.x,-p.z)+.75,floor,p.y))
  camera.quaternion.setFromEuler(angles)
  control.target.copy(p).addScaledVector(camera.getWorldDirection(forward),distance)
  resize(true)
  clearTimeout(settle)
  settle=setTimeout(()=>{settle=0;if(active&&!busy())resize()},300)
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
 button.onclick=()=>{toggle(!active,true);button.blur()}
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
 canvas.addEventListener('pointerdown',e=>{
  if(!active||busy()||drag)return
  drag=e
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active||busy()||drag?.pointerId!==e.pointerId)return
  const scale=camera.fov*Math.PI/180/innerHeight*1.32
  angles.y-=(e.clientX-drag.clientX)*scale
  angles.x=Math.max(-1.52,Math.min(1.52,angles.x-(e.clientY-drag.clientY)*scale))
  drag=e;update()
 })
 canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.pointerId)drag=null})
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