// Put the loading screen in the initial HTML, before the scene or its bundle.
// Keep this function self-contained. It also runs inside the offline viewers.
function bootstrap(){
  const panel=document.getElementById('loading')
  const find=selector=>panel.querySelector(selector)
  const phase=find('#phase'),bar=find('progress')
  let done=false,failed=false
  function progress(value,message){
    if(done||failed)return
    bar.value=Math.max(bar.value,Math.min(1,value))
    if(message)phase.textContent=message
  }
  function stopListening(){
    window.removeEventListener('error',exception)
    window.removeEventListener('unhandledrejection',rejection)
  }
  function ready(){
    if(failed||done)return
    done=true
    stopListening()
    panel.remove()
  }
  function fail(error,reason='startup'){
    if(failed)return
    failed=true
    stopListening()
    console.error('3D viewer',reason,error)
    panel.dataset.error=reason
    if(!panel.isConnected)document.body.prepend(panel)
    find('.heading').textContent=panel.dataset.name
    bar.hidden=true
    const messages={
      download:'The 3D viewer could not download. Check your connection and try again.',
      assets:'Some scene files could not load. Check your connection and try again.',
      graphics:'The browser could not display the 3D scene. Try the lighter version or close other tabs and retry.',
      startup:'The 3D scene could not start. Please try again.'
    }
    phase.textContent=messages[reason]||messages.startup
    find('.recovery').hidden=false
    find('.retry').onclick=()=>location.reload()
    const light=find('.light'),url=new URL(location.href)
    light.hidden=url.searchParams.has('lite')
    url.searchParams.set('lite','1')
    light.href=url.href
    if(light.hidden&&reason==='graphics')phase.textContent='The browser could not display the 3D scene. Close other tabs and retry in a browser with WebGL 2.'
    const still=find('img'),compare=find('.compare')
    function show(era){
      const restored=era==='castle'
      const caption=restored?'Reconstruction':'Present day'
      still.onload=()=>{
        still.alt=panel.dataset.name+' · '+caption
        find('.still-label').textContent=caption+' · Still image'
        find('.stills').hidden=false
        compare.textContent=restored?'Show present day':'Show reconstruction'
        compare.onclick=()=>show(restored?'ruin':'castle')
      }
      still.onerror=()=>{find('.stills').hidden=true}
      still.src=window.WARD_ARCHIVE?.stills?.[era]||'../../../assets/entrances/'+panel.dataset.slug+'-'+era+'.webp'
    }
    show('ruin')
  }
  function exception(e){fail(e.error||e.message)}
  function rejection(e){fail(e.reason)}
  window.addEventListener('error',exception)
  window.addEventListener('unhandledrejection',rejection)
  // A context can also be lost after a successful first frame, e.g. on resume.
  document.addEventListener('webglcontextlost',e=>fail(e,'graphics'),true)
  window.journey={progress,ready,fail,paint:()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))}
}

function panel(name,slug){
  if(!/^[a-z0-9-]+$/.test(slug))throw Error('Invalid scene identifier')
  const title=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  return `<style>
body:has(> #loading){overflow:hidden!important}
body > #loading ~ :not(script,style){visibility:hidden!important;pointer-events:none!important}
#loading{position:fixed;inset:0;display:grid;place-items:center;overflow:auto;background:#14221f;font:24px Georgia,serif;color:#f6d398;z-index:2147483647;text-align:center;line-height:1.25}
#loading [hidden]{display:none!important}
#loading .content{width:min(90vw,600px);padding:22px 0}
#loading p{font:15px/1.5 system-ui;color:white;margin:15px auto;max-width:32em}
#loading progress{display:block;margin:22px auto;width:min(80vw,320px);height:5px;accent-color:#f6d398}
#loading .building{display:inline-block;vertical-align:middle;width:1em;height:1em;border:3px solid currentColor;border-right-color:transparent;border-radius:50%;animation:journey-turn 1s linear infinite;margin-right:.6em}
@keyframes journey-turn{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){#loading .building{animation:none}}
#loading a,#loading button{display:inline-block;color:#f6d398;font:600 14px/2 system-ui;text-decoration:none;margin:3px 8px;padding:5px 0}
#loading a:hover,#loading a:focus{text-decoration:underline}
#loading button{cursor:pointer;background:#f6d398;color:#14221f;border:0;padding:7px 17px;border-radius:8px}
#loading .light{text-decoration:underline}
#loading img{display:block;height:auto;width:auto;max-width:100%;max-height:37vh;margin:auto;border-radius:8px}
#loading .still-label{display:block;font:14px/2 system-ui;color:white}
#loading .compare{background:transparent;color:#f6d398;border:1px solid currentColor}
#loading .recovery{margin:8px 0}
@media(max-height:500px) and (min-width:530px){
  #loading[data-error] .content:has(.stills:not([hidden])){display:grid;grid-template-columns:45% 55%;align-items:center}
  #loading[data-error] .stills{grid-area:1/1/5/2}
  #loading[data-error] .content{padding:6px 0}
  #loading[data-error] p{margin:4px auto}
  #loading[data-error] .recovery{margin:0}
}
</style>
<div id="loading" data-slug="${slug}" data-name="${title}">
<div class="content">
<div role="status">
<div class="heading"><span class="building" aria-hidden="true"></span>Building ${title}…</div>
<progress aria-label="Preparing the 3D scene"></progress>
<p id="phase">Loading the landscape, stonework and light maps</p>
</div>
<noscript>Enable JavaScript to explore this scene.</noscript>
<div class="stills" hidden><img alt=""><span class="still-label" aria-live="polite"></span><button type="button" class="compare"></button></div>
<div class="recovery" hidden><button type="button" class="retry">Retry</button><a class="light">Try lighter 3D</a></div>
<a class="home" href="../../../index.html#explore">← All ruins</a>
<a class="plainGuide" href="../../../ruin.html?castle=${slug}">Read the history →</a>
</div>
</div>`
}

export function loader(name,slug){
  return panel(name,slug)+'<script data-journey>('+bootstrap.toString()+')()</script>'
}

// The --local development build leaves the tracked HTML placeholders intact.
export function localLoader(id){
  document.body.innerHTML=panel(document.title.split(' · ')[0],id)
  bootstrap()
}
