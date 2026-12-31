import {evidenceURL} from './evidence.mjs'

// The viewer supplies the first stop's reading position, and owns travel,
// narration and era changes. Keep this aside out of the spoken paragraphs.
export function household(anchor, pause, entry = embedded()) {
  if (!entry || !anchor) return () => {}
  const {name, role, story, shield, blazon, provenance, portrait, portraitNote, portraitSource, sources} = entry
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)

  const button = document.createElement('button')
  button.type = 'button'
  button.id = 'household-card'
  button.hidden = true
  button.setAttribute('aria-haspopup','dialog')
  button.innerHTML = '<span class="insignia"></span><span><b></b><small></small></span><span aria-hidden="true">›</span>'
  button.querySelector('b').textContent = name
  button.querySelector('small').textContent = portrait
    ? (portraitSource ? 'AI impression & arms' : 'Imagined portrait & arms')
    : 'Family & coat of arms'
  anchor.after(button)

  const panel = document.createElement('dialog')
  panel.id = 'household-detail'
  panel.setAttribute('aria-labelledby','household-name')
  panel.innerHTML = `
    <div class="dismiss"><button type="button" aria-label="Close household" autofocus>×</button></div>
    <div class="insignia"></div>
    <h2 id="household-name"></h2>
    <div class="role"></div>
    <p class="biography"></p>
    <section class="arms" aria-labelledby="household-arms">
      <h3 id="household-arms">Origins of the coat of arms</h3>
      <div class="blazon"></div>
      <p></p>
    </section>
    <div class="credit"></div>
    <details><summary>Sources and credits</summary></details>`
  panel.querySelector('h2').textContent = name
  panel.querySelector('.role').textContent = role
  panel.querySelector('.biography').textContent = story
  panel.querySelector('.blazon').textContent = blazon
  panel.querySelector('.arms p').textContent = provenance

  function link(parent, [label,source]) {
    const href = evidenceURL(source)
    if (!href) return
    const a = document.createElement('a')
    a.href = href
    a.textContent = label + ' ↗'
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    parent.append(a)
  }
  const credit = panel.querySelector('.credit')
  if (portrait) {
    const heading = document.createElement('h3')
    heading.textContent = portraitSource ? 'AI impression from a historical image' : 'Imagined AI portrait'
    credit.append(heading,portraitNote)
    if (portraitSource) link(credit,['View source image · '+portraitSource[0],portraitSource[1]])
  } else {
    credit.textContent = 'The evidence points to a family, but leaves the head of the household uncertain.'
  }
  const evidence = panel.querySelector('details')
  evidence.append('The shield identifies a connection to this castle. Ownership alone cannot tell us who lived here.')
  for (const source of sources) link(evidence,source)
  link(evidence,['Illustrations and credits · Beyond the Ruins',
    'https://github.com/smcqueen2/beyond-the-ruins/tree/main/scripts/households'])
  function illustrate(src, alt) {
    const image = new Image()
    image.alt = alt
    image.src = src
    panel.querySelector('.insignia').append(image)
    const thumbnail = image.cloneNode()
    thumbnail.alt = ''
    button.querySelector('.insignia').append(thumbnail)
  }
  if (portrait) illustrate(portrait, (portraitSource ? 'AI impression of ' : 'Imagined portrait of ') + name)
  illustrate(shield, blazon)
  document.body.append(panel)
  button.onclick = () => {
    pause()
    evidence.open = false
    panel.showModal()
    panel.scrollTop = 0
  }
  // Do not pass the tour's keyboard shortcuts through a modal.
  panel.onclose = () => { evidence.open = false }
  panel.onkeydown = event => event.stopPropagation()
  panel.querySelector('button').onclick = () => panel.close()
  panel.onclick = event => {
    if (event.target !== panel) return
    const {left,top,right,bottom} = panel.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) panel.close()
  }
  document.addEventListener('webglcontextlost', () => display(false), true)
  return display
  function display(visible) {
    if (!visible && panel.open) panel.close()
    button.hidden = !visible
  }
}

function embedded() {
  const data = document.getElementById('household-data')
  return data && JSON.parse(data.textContent)
}

const css = `
  #household-card[hidden], #household-detail:not([open]) { display:none!important }
  button#household-card, dialog#household-detail {
    box-sizing:border-box; touch-action:manipulation; color:#fff5dc;
    font:normal 16px/1.45 "Segoe UI",system-ui,sans-serif; text-transform:none;
    text-align:left; letter-spacing:normal; white-space:normal;
  }
  button#household-card {
    display:flex; align-items:center; gap:11px; cursor:pointer; pointer-events:auto;
    -webkit-tap-highlight-color:transparent;
    padding:6px 12px 6px 8px; margin:0 0 12px; width:100%; min-height:50px;
    background:linear-gradient(105deg,#254c41,#122f29); color:#fff5dc;
    border:1px solid #daba795c; border-radius:12px; box-shadow:none;
  }
  #story-title + button#household-card, #reading article > h2 + button#household-card { margin-top:7px }
  button#household-card:is(:hover,:focus-visible) { background:#305749; border-color:#f6d398 }
  button#household-card:focus-visible { outline:2px solid #ffdf9d; outline-offset:-3px }
  #household-card b { display:block; font:normal 19px/1.14 Georgia,serif; color:inherit }
  #household-card small { display:block; font:500 13px/1.3 "Segoe UI",system-ui,sans-serif; color:#f7d59d; letter-spacing:normal; text-transform:none }
  #household-card span:last-child { margin-left:auto; color:#f7d59d; font:26px/1 Georgia,serif }
  :is(#household-card,#household-detail) .insignia { display:flex; flex:none; justify-content:center; align-items:center }
  :is(#household-card,#household-detail) .insignia img { display:block; height:46px; width:auto; max-width:none; filter:drop-shadow(0 2px 2px #07181070) }
  :is(#household-card,#household-detail) .insignia img:first-child:not(:only-child) {
    box-sizing:border-box; width:46px; border:1px solid #dabb77; border-radius:50%; margin-right:-10px
  }
  dialog#household-detail {
    position:fixed; inset:0; width:min(536px,94vw); max-width:none; height:fit-content;
    max-height:90vh; max-height:90dvh; overflow:auto; overscroll-behavior:contain;
    --inset:clamp(18px,5vw,30px);
    margin:auto; padding:20px var(--inset) 10px; border:1px solid #ccad71; border-radius:18px;
    background:radial-gradient(ellipse at top,#315449,transparent 65%),#102a24;
    box-shadow:0 24px 80px #0007; color-scheme:dark; pointer-events:auto
  }
  #household-detail::backdrop { background:#05140fc2 }
  #household-detail .dismiss { position:sticky; top:0; height:0; z-index:1 }
  #household-detail button {
    position:absolute; top:-14px; right:calc(6px - var(--inset)); display:grid; place-items:center; justify-content:center;
    color:#f9daa4; background:#112d27f5; border:1px solid #ccad7159; border-radius:50%; cursor:pointer;
    width:44px; height:44px; min-height:44px; font:28px/1 system-ui; padding:0
  }
  #household-detail :focus-visible { outline:2px solid #ffdf9d; outline-offset:1px }
  #household-detail .insignia { gap:20px; margin:4px 0 12px }
  #household-detail .insignia img { height:min(154px,31vw,30vh) }
  #household-detail .insignia img:first-child:not(:only-child) {
    width:min(154px,31vw,30vh); border-radius:50% 50% 5px 5px; margin-right:0; border:2px solid #dabb77
  }
  #household-detail h2 { color:#fff5dc; font:normal 30px/1.08 Georgia,serif; margin:0; text-align:center }
  #household-detail .role { color:#f7d59d; font-weight:600; font-size:15px; margin-top:6px; text-align:center }
  #household-detail p { margin:8px 0 0; font:normal 17px/1.44 Georgia,serif; color:inherit }
  #household-detail .biography { margin-top:14px }
  #household-detail .arms, #household-detail .credit {
    display:block; text-align:left; margin:14px 0 0; padding:12px 0 0; border-top:1px solid #daba795c
  }
  #household-detail h3 { font:normal 22px/1.2 Georgia,serif; margin:0 0 5px; color:#f7d59d; letter-spacing:normal }
  #household-detail .blazon { font:italic 16px/1.4 Georgia,serif; color:#f3e1bb }
  #household-detail .credit { font-size:14px; color:#d1e0d7 }
  #household-detail .credit h3 { font:600 15px/1.4 "Segoe UI",system-ui,sans-serif; margin-bottom:3px }
  #household-detail details { position:static; padding:0; margin:0; background:none; border:none; color:#f7d59d; font-size:15px }
  #household-detail summary, #household-detail a {
    position:static; display:block; box-sizing:border-box; width:auto; height:auto; min-height:44px;
    border:0; border-radius:0; background:none; color:#f7d59d; font:inherit; padding:10px 2px; cursor:pointer; overflow-wrap:anywhere
  }
  #household-detail summary { display:list-item; list-style:revert; font-weight:bold }
  #household-detail a { color:#f7d59d; text-decoration:underline; text-underline-offset:3px }
  #household-detail details a { border-top:1px solid #daba7940 }
  #household-detail .credit a { padding-bottom:6px }
  /* Keep the gate in view on compact screens with a separate scrollable reading. */
  @media(max-width:780px),(max-height:510px) {
    .narrative:has(#expand[aria-expanded=false]) #household-card:not([hidden]) + #chapter {
      max-height:clamp(74px,12dvh,120px)
    }
  }
  @media(max-width:370px),(max-height:510px) {
    button#household-card { gap:7px; padding:3px 7px; margin-bottom:7px }
    #household-card b { font-size:17px }
    #household-card small { font-size:12px }
    #household-card .insignia img { height:38px }
    #household-card .insignia img:first-child:not(:only-child) { width:38px }
  }
`
