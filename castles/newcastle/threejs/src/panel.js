// The scene remains the same size when reading a source or comparing eras.
// In portrait we frame the stop in the area above the collapsed reading card.
export function panel() {
  const get = id=>document.getElementById(id);
  const settings=get('layers'), full=get('full'), reader=get('reader');
  const stops=get('stops'), notes=get('notes');
  const chapter=get('chapter');
  function fade() {
    chapter.classList.toggle('more',chapter.scrollTop+chapter.clientHeight+2<chapter.scrollHeight);
  }
  const size = new ResizeObserver(fade);
  for (const el of [chapter, get('opening'), get('tour')]) size.observe(el);
  chapter.addEventListener('scroll',fade);
  for (const [trigger, dialog] of [['all',stops],['read',notes]]) {
    get(trigger).onclick=()=>{
      dialog.showModal();
      dialog.scrollTop=0;
    };
    dialog.querySelector('.dialog-head button').onclick=()=>dialog.close();
    dialog.addEventListener('click',event=>{
      if(event.target===dialog){
        const r=dialog.getBoundingClientRect();
        if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
      }
    });
  }
  const body=document.body;
  function hide(quiet) {
    settings.open=false;
    body.classList.toggle('quiet',quiet);
    get(quiet?'reveal':'hide').focus({preventScroll:true});
  }
  get('hide').onclick=()=>hide(true);
  get('reveal').onclick=()=>hide(false);
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      full.hidden=true;
    }
  };
  document.addEventListener('fullscreenchange',()=>{
    full.title=document.fullscreenElement?'Exit full screen':'Full screen';
    full.setAttribute('aria-label',full.title);
  });
  document.addEventListener('pointerdown',event=>{
    if(!settings.contains(event.target)) settings.open=false;
  });
  document.addEventListener('keydown',event=>{
    if(event.altKey || event.metaKey || event.ctrlKey || stops.open || notes.open || body.dataset.era==='building') return;
    if(event.key==='Escape' && (settings.open || body.classList.contains('quiet') || reader.classList.contains('expanded'))) {
      if (settings.open) {
        settings.open=false;
        settings.querySelector('summary').focus();
      } else if (body.classList.contains('quiet')) hide(false);
      else get('expand').click();
      event.stopImmediatePropagation();
    }
    if(event.target.matches('input,select,textarea') || event.repeat) return;
    if(event.key.toLowerCase()==='h') hide(!body.classList.contains('quiet'));
  },true);
  return function changePanel() {
    const orbit=get('opening').hidden && get('tour').hidden;
    document.querySelector(orbit?'.caption':'.reading-tools').append(get('era'));
  };
}

export function frameCamera(camera, stage, view) {
  const reading = view==='entrance' || !document.getElementById('tour').hidden;
  const width=stage.clientWidth, height=stage.clientHeight;
  const portrait=width<=760 && height>510;
  const aspect=width/height;
  let fov = view==='entrance' ? 69 : aspect<1 ? 58 : 47;
  let x=0,y=0;
  if(reading && portrait) {
    const area = height*.55;
    const fit = Math.min(1, width/area);
    const angle = view==='entrance' ? 58 : 49;
    fov = 360/Math.PI * Math.atan(Math.tan(angle*Math.PI/360)*height/area);
    y=height*(.164-.027*fit);
  } else if (reading) {
    x=-width*(view==='overview' ? .067 : .112);
    y=height*.037;
    if (view==='overview') fov=55;
  } else if (view==='walker' && portrait) {
    // Allow room for the standing figure's feet above the orbit caption.
    fov=66;
    y=.047*height;
  }
  camera.fov=fov;
  camera.setViewOffset(width,height,x,y,width,height);
}
