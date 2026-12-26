import {walkRoute} from './walk.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

// The camera and the transition clock belong to the guide, independently of
// the household, orbit controls, speech and the free-flight simulation.
export function passages({height,begin,frame,end}){
 const panel=$('passage'),skip=$('skipWalk'),progress=$('distance')
 const speeds=Array.from(panel.querySelectorAll('[data-speed]'))
 let route,done,elapsed=0,previous=null,rate=1,job,aspect
 function speed(value){
  rate=value
  for(const b of speeds)b.setAttribute('aria-pressed',String(+b.dataset.speed===rate))
  if(route)status()
 }
 for(const b of speeds)b.onclick=()=>speed(+b.dataset.speed)
 function status(){
  const left=Math.ceil((route.seconds-elapsed)/rate)
  $('remaining').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  progress.value=elapsed
 }
 function arrive(){
  if(!route)return
  cancelAnimationFrame(job)
  const finish=done
  route=done=previous=null
  delete document.body.dataset.walking
  panel.hidden=true
  end()
  finish()
  $('later').focus({preventScroll:true})
 }
 function tick(now){
  if(!route||document.hidden)return
  // A slow frame (shader compilation, for instance) should never cut
  // suddenly to a much later view. Hidden tabs pause altogether.
  if(previous!==null)elapsed+=Math.min(100,Math.max(0,now-previous))*.001*rate
  previous=now
  if(elapsed>=route.seconds){arrive();return}
  frame(route.sample(elapsed),elapsed/route.seconds,now)
  status()
  job=requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{
  if(!route)return
  previous=null
  cancelAnimationFrame(job)
  if(!document.hidden)job=requestAnimationFrame(tick)
 })
 reduced.addEventListener('change',()=>{if(reduced.matches)arrive()})
 skip.onclick=arrive
 return {
  get active(){return !!route},
  key(e){
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
   if(['Escape','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();arrive()}
   if(['1','2','4'].includes(e.key))speed(+e.key)
  },
  play(from,to,finish){
   if(route)return
   aspect=innerWidth/innerHeight
   route=!reduced.matches&&walkRoute(from.key,to.key,height,aspect)
   if(!route){finish();return}
   const reframe=()=>{
    if(aspect===innerWidth/innerHeight)return
    aspect=innerWidth/innerHeight
    route=walkRoute(from.key,to.key,height,aspect)
   }
   window.addEventListener('resize',reframe)
   done=()=>{window.removeEventListener('resize',reframe);finish()}
   elapsed=0
   previous=null
   document.body.classList.remove('clean')
   document.body.dataset.walking=to.key
   $('destination').textContent=to.title
   progress.max=route.seconds
   speed(rate)
   panel.hidden=false
   skip.focus({preventScroll:true})
   begin(route.bridge)
   frame(route.sample(0),0)
   job=requestAnimationFrame(tick)
  }
 }
}
