// Count completed viewer draws over wall time. Ignore the first frame of a
// quality transition. Never add a synchronous WebGL read in the render loop.
export function meter(renderer,live){
 const output=document.querySelector('#stats'),check=document.querySelector('#meter')
 const title=output.querySelector('strong'),line=output.querySelector('div')
 const short=live.gpu.replace(/^ANGLE \([^,]+, /,'').split(/ Direct3D| \(0x|, Apple|, Metal/)[0]
 output.querySelector('small').textContent=short
 let last=0,count=0,start=0,fps=0,mode=''
 const state={gpu:live.gpu}
 window.performanceStats=()=>({...state,...live.status(),fps:performance.now()-last<1350?fps:0})
 function update(){
  output.hidden=!check.checked
  const s=window.performanceStats()
  title.textContent=(s.fps?s.fps.toFixed(1)+' FPS':performance.now()-last>=1350?'Still':'Measuring')+'  /  '+(s.mode||'Full')
  line.textContent=s.width+' × '+s.height+'  ·  '+(s.triangles/1e6).toFixed(2)+'M triangles  ·  '+s.draws+' draws'+(s.temporal?'  ·  Blend':'')
 }
 function toggle(){check.checked=!check.checked;update()}
 check.checked=new URLSearchParams(location.search).get('stats')==='1'
 check.addEventListener('change',update)
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='p'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.target.matches('input,select,textarea'))toggle()
 })
 setInterval(()=>{if(!output.hidden&&!document.hidden)update()},400)
 setTimeout(update,20)
 function frame(moving,auto){
  const now=performance.now(),canvas=renderer.domElement
  const next=auto?moving?'Travel':'Motion':'Full'
  if(next!==mode||now-last>1350||!start){count=0;start=now;fps=0;mode=next}
  else count++
  last=now
  Object.assign(state,{mode,width:canvas.width,height:canvas.height,triangles:renderer.info.render.triangles,draws:renderer.info.render.calls})
  if(count<5||now-start<900)return false
  fps=count*1000/(now-start)
  count=0;start=now
 }
 return {frame}
}
