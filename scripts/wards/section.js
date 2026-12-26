import * as T from 'three'

// A horizontal architectural section through the proposed model. The cut
// is deliberately regular. A broken silhouette could imply a ruin survey.
export function section(scene,renderer,redraw,reduced){
  const cut=new T.Plane(new T.Vector3(0,-1,0),100)
  const box=new T.Box3(),planes=[cut]
  for(const object of scene.children){
    if(!object.isMesh)continue
    object.geometry.computeBoundingBox()
    box.union(object.geometry.boundingBox)
    object.material.clippingPlanes=planes
    object.material.clipShadows=true
  }
  renderer.localClippingEnabled=true
  let portion=1,play=0
  const range=document.querySelector('#slice')
  const ramp=document.querySelector('#raise')
  const toggle=document.querySelector('#section')
  const label=document.querySelector('#elevation')
  const low=.84,high=box.max.y+.16
  function paint(fraction){
    portion=fraction
    cut.constant=low+(high-low)*fraction
    range.value=String(Math.round(fraction*100))
    label.textContent=fraction===1?'Full height':cut.constant.toFixed(1)+' m'
    document.body.toggleAttribute('data-section',fraction!==1||!!play)
    document.body.dataset.era=fraction===1?'castle':play?'building':'section'
    ramp.textContent=play?'Pause build':fraction===1?'Cut down':'Rebuild'
    toggle.textContent=fraction===1?'Cut away':'Restore'
    redraw()
  }
  function stop(){cancelAnimationFrame(play);play=0}
  function run(from,to){
    stop()
    if(reduced){paint(to);return}
    const start=performance.now()
    const animate=now=>{
      const t=Math.min(1,(now-start)/(Math.abs(to-from)*3900+360))
      if(t>=1)play=0
      else play=requestAnimationFrame(animate)
      paint(t>=1?to:from+(to-from)*t*t*(3-2*t))
    }
    play=requestAnimationFrame(animate)
  }
  toggle.onclick=()=>{
    document.querySelector('details').open=false
    if(portion===1)run(1,0)
    else run(portion,1)
  }
  ramp.onclick=()=>{
    if(play){stop();paint(portion)}
    else run(portion,portion===1?0:1)
  }
  range.oninput=()=>{stop();paint(+range.value/100)}
  paint(1)
  return {get whole(){return portion===1},reset(){stop();paint(1)}}
}
