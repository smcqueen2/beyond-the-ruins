// In-page functions, serialised by Playwright. Sample WebGL directly so that
// neither text nor the controls can make a blank frame appear to pass.
export function observe() {
  const get=HTMLCanvasElement.prototype.getContext
  const contexts=new WeakMap()
  let lost=false
  HTMLCanvasElement.prototype.getContext=function(kind,options){
    if(kind!=='webgl2') return get.call(this,kind,options)
    const gl=get.call(this,kind,{...options,preserveDrawingBuffer:true})
    if(!gl||contexts.has(this))return gl
    const stat={calls:0,triangles:0,paints:0}
    contexts.set(this,stat)
    this.addEventListener('webglcontextlost',()=>{lost=true})
    // Count all passes. Ogmore composites its scene onto a single quad.
    // Keep the direct pass separately for comparison with older reviews.
    let visible=true,queued=false
    const bind=gl.bindFramebuffer
    gl.bindFramebuffer=function(target,buffer){
      if(target!==gl.READ_FRAMEBUFFER) visible=!buffer
      return bind.call(this,target,buffer)
    }
    for(const [name,index,instances] of [['drawArrays',2],['drawElements',1],
      ['drawArraysInstanced',2,3],['drawElementsInstanced',1,4]]){
      const draw=gl[name]
      gl[name]=function(...args){
        if(args[0]===gl.TRIANGLES){
          if(!queued){
            queued=true
            stat.calls=stat.triangles=stat.screenCalls=stat.screenTriangles=0
            stat.paints++
            // Browsers run microtasks between animation callbacks. Keep all
            // draws in a synchronous renderer invocation together.
            queueMicrotask(()=>{queued=false})
          }
          stat.calls++
          const count=args[index]/3*(instances?args[instances]:1)
          stat.triangles+=count
          if(visible){stat.screenCalls++;stat.screenTriangles+=count}
        }
        return draw.apply(this,args)
      }
    }
    return gl
  }
  const surface=new OffscreenCanvas(64,40)
  const ctx=surface.getContext('2d',{willReadFrequently:true})
  const scaled=document.createElement('canvas')
  const mini=scaled.getContext('2d',{willReadFrequently:true})
  window.tourSample=(thumbnail=false)=>{
    const canvas=[...document.querySelectorAll('canvas')].filter(c=>contexts.has(c)&&c.clientWidth)
      .sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
    if(!canvas)throw Error('No visible WebGL canvas')
    const {width,height}=canvas, gl=canvas.getContext('webgl2')
    ctx.clearRect(0,0,64,40)
    let thumb
    if(thumbnail){
      scaled.width=innerWidth<innerHeight?112:200
      scaled.height=Math.round(scaled.width*height/width)
      mini.drawImage(canvas,0,0,scaled.width,scaled.height)
      thumb=scaled.toDataURL('image/jpeg',.76).split(',')[1]
    }
    ctx.drawImage(thumbnail?scaled:canvas,0,0,64,40)
    const rgba=ctx.getImageData(0,0,64,40).data, pixels=[]
    let sum=0,square=0
    for(let i=0;i<rgba.length;i+=4){
      const y=Math.round(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])
      pixels.push(y)
      sum+=y
      square+=y*y
    }
    const average=sum/pixels.length
    const deviation=Math.sqrt(Math.max(0,square/pixels.length-average**2))
    const problems=[]
    if(lost||gl.isContextLost())problems.push('context lost')
    if(deviation<8)problems.push('flat canvas')
    if(document.documentElement.scrollWidth>innerWidth+1)problems.push('page overflow')
    for(const era of ['ruin','castle']){
      const b=document.querySelector('#tour-era [data-era='+era+']')
      const r=b.getBoundingClientRect()
      if(!r.height||r.x< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) problems.push('unreachable '+era)
    }
    return {width,height,thumb,...contexts.get(canvas),key:location.hash.slice(1),
      active:document.querySelector('#tour-era [aria-pressed=true]')?.dataset.era,
      average:+average.toFixed(1),deviation:+deviation.toFixed(1),problems,pixels}
  }
}

export async function settle(){
  const frame=()=>new Promise(done=>requestAnimationFrame(done))
  await frame()
  await frame()
  const end=performance.now()+15000
  while(document.body.dataset.household==='loading' && performance.now()<end)await frame()
  await frame()
}

export function platform(){
  const entries=performance.getEntriesByType('resource')
  const canvas=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
  const gl=canvas.getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    bytes:entries.reduce((a,b)=>a+b.encodedBodySize,0),resources:entries.length,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    finish:document.body.dataset.finish,bake:document.body.dataset.bake}
}

// Exercise the viewer's own daylight control at the opening camera. Detect
// drift after restoring it, while allowing minor motion and rasterisation.
export async function daylight(){
  const control=document.querySelector('#daylight, #light')
  if(!control || control.disabled)return null
  const select=control.tagName==='SELECT'
  const name=()=>select?control.selectedOptions[0].textContent.trim():control.textContent.trim()
  const step=async()=>{
    if(select){
      control.selectedIndex=(control.selectedIndex+1)%control.options.length
      control.dispatchEvent(new Event('change',{bubbles:true}))
    }else control.click()
    for(let i=0;i<3;i++)await new Promise(r=>requestAnimationFrame(r))
  }
  const base=name(),first=window.tourSample()
  const diff=p=>+(p.reduce((sum,v,i)=>sum+Math.abs(v-first.pixels[i]),0)/p.length).toFixed(2)
  await step()
  const alternate=name(),other=window.tourSample()
  for(let n=0;n<8&&name()!==base;n++)await step()
  const end=window.tourSample()
  return {base,alternate,delta:diff(other.pixels),returnDelta:diff(end.pixels),
    returned:base===name()&&end.key===first.key&&end.active===first.active,
    problems:[...other.problems,...end.problems]}
}
