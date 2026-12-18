import {datum} from './river.js'

// Illustrative high water, above the ditch floor and below the ward.
// One continuous reflective plane intersects the existing terrain.
export function tide(water,request,frame){
 const buttons=document.querySelectorAll('[data-tide]')
 let job=0,high=false
 function set(up,animate=true){
  cancelAnimationFrame(job)
  high=up
  for(const button of buttons){
   button.textContent=up?'Low tide':'High tide'
   button.title=up?'Return to low water':'Flood the moat at an illustrative high tide'
  }
  document.body.dataset.tide=up?'high':'low'
  const from=water.position.y,to=up?6.12:datum,start=performance.now()
  const duration=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?Math.abs(to-from)*1900:0
  function move(now){
   const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1
   water.position.y=from+(to-from)*t*t*(3-2*t)
   request()
   if(t<1)job=requestAnimationFrame(move)
  }
  move(start)
 }
 for(const button of buttons)button.onclick=()=>{
  set(!high)
  document.getElementById('layers').open=false
  frame(high)
 }
 set(false,false)
 return ()=>set(false,false)
}
