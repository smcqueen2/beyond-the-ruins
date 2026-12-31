import {household} from './households/card.js'

// The viewer owns the camera, narration, entrance and the two ends of its 3D reveal.
export function tourEra(host, paint, {after, pause, entry} = {}) {
  const display = household(after, pause, entry)
  let first = false
  const style = document.createElement('style')
  style.textContent = `
    #tour-era[hidden] { display:none!important }
    #tour-era {
      box-sizing:border-box; display:flex; align-items:center; isolation:isolate;
      width:256px; max-width:100%; padding:3px; border:1px solid #ffe8bb4d;
      background:rgba(9,27,24,.94); border-radius:28px; box-shadow:0 2px 12px #03171030;
      pointer-events:auto; white-space:nowrap; color:#ffebc6;
    }
    #tour-era button {
      flex:1 1 auto; display:flex; justify-content:center; align-items:center;
      margin:0; width:auto; min-width:0; min-height:38px; padding:0 8px;
      font:600 13px/1.2 "Segoe UI",Arial,sans-serif; letter-spacing:normal;
      text-transform:none; border:0; border-radius:24px; background:transparent;
      color:inherit; box-shadow:none; cursor:pointer; touch-action:manipulation;
      -webkit-tap-highlight-color:transparent;
      transition:background-color .24s ease, color .24s ease;
    }
    @media (hover:hover) { #tour-era button:hover { background:#345448 } }
    #tour-era button[aria-pressed=true] { background:#f6d79f; color:#11201c }
    #tour-era button:focus-visible { outline:2px solid white; outline-offset:1px }
    @media (prefers-reduced-motion:reduce) { #tour-era button { transition:none } }
  `
  document.head.append(style)
  const group = document.createElement('div')
  group.id = 'tour-era'
  group.hidden = true
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', 'Compare this tour stop')
  group.innerHTML = '<button type="button" data-era="ruin">Present day</button>' +
    '<button type="button" data-era="castle">Beyond the ruins</button>'
  host.append(group)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0, progress = 1, target = 1, enter
  function select(value) {
    target = value
    for (const button of group.children) {
      button.setAttribute('aria-pressed', String(button.dataset.era === (target ? 'castle' : 'ruin')))
    }
  }
  function cancel() {
    cancelAnimationFrame(frame)
    frame = 0
  }
  function toggle(value) {
    if (group.hidden || value === target) return
    if (value && enter) return enter()
    cancel()
    select(value)
    display(false)
    // Reverse from the current height, without jumping to a completed model.
    const start = performance.now(), from = progress
    const duration = 1550 * Math.abs(target - from)
    function tick(now) {
      const t = reduced.matches || !duration ? 1 : Math.min(1, Math.max(0, (now - start) / duration))
      progress = t === 1 ? target : from + (target - from) * t * t * (3 - 2 * t)
      frame = t === 1 ? 0 : requestAnimationFrame(tick)
      paint(progress, t === 1)
      if (t === 1) display(first && target === 1)
    }
    tick(start)
  }
  for (const button of group.children) button.onclick = () => toggle(+(button.dataset.era === 'castle'))
  return {
    show(ruin = false, onEnter, firstStop = false) {
      first = firstStop
      display(first && !ruin)
      cancel()
      enter = onEnter
      progress = ruin ? 0 : 1
      select(progress)
      group.hidden = false
    },
    hide() {
      cancel()
      display(false)
      group.hidden = true
      enter = undefined
    },
    get ruin() { return target === 0 },
    get moving() { return !!frame }
  }
}
