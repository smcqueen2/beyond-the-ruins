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
  }
  for (const dialog of [stops,notes,get('finish')]) {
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
    if(event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]') || body.dataset.era==='building') return;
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
}

export function applyLens(camera, stage, { fov, x, y }) {
  const width = stage.clientWidth, height = stage.clientHeight;
  camera.fov = fov;
  camera.setViewOffset(width, height, width * x, height * y, width, height);
}
