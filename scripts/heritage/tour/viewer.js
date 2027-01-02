import * as T from 'three'
import {architecture,position} from '../architecture.js'
import {tourEra} from '../../tour-era.js'
import {castleSound} from '../../living/sound.js'
import {narration} from '../../narration/player.js'
import {flight} from '../../../castles/ogmore/threejs/src/flight.js'
import {viewpoint} from './camera.js'
import {listening} from './listen.js'

const $ = id=>document.getElementById(id)
const {body} = document
const canvas = $('stage').querySelector('canvas')
const articles = [...$('reading').querySelectorAll('article')]
const stops = articles.map(a=>({key:a.dataset.key,title:a.querySelector('h2').textContent}))
const placements = JSON.parse(body.dataset.visits)
const route = JSON.parse(body.dataset.route)
const name = document.querySelector('h1').textContent
const queries = new URLSearchParams(location.search)
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth<730
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const dialog = $('explore')
let failed = false, sound, comparison, playback
$('retry').onclick = ()=>location.reload()
const liteURL = ()=>'?lite'+(queries.has('explore') ? '&explore=1' : '')+location.hash
$('lite').href = liteURL()
$('lite').hidden = queries.has('lite')

function fallback(error) {
  if (failed) return
  failed = true
  if (error) console.error(error)
  playback?.stop()
  comparison?.hide()
  sound?.stop()
  dialog.close()
  body.className = ''
  $('layers').open = false
  $('eras').hidden = true
  for (const id of ['stage','passage','pad','reveal']) $(id).hidden = true
  $('fallback').hidden = $('retry').hidden = false
  $('lite').hidden = queries.has('lite')
  $('lite').href = liteURL()
  $('fallback').querySelector('progress').hidden = true
  $('message').textContent = 'The 3D view is unavailable. Read the tour below or try again.'
  for (const a of articles) {
    a.hidden = false
    for (const p of a.querySelectorAll('p,.encounter')) p.hidden = false
  }
}

async function start(environment,visits,activity) {
  body.classList.add('loading')
  $('fallback').querySelector('progress').hidden = false
  const context = canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
  if (!context) return fallback()
  canvas.addEventListener('webglcontextlost',()=>fallback())
  const renderer = new T.WebGLRenderer({canvas,context,antialias:true})
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  const exposure = body.hasAttribute('data-newport') ? 1 : 1.1
  const model = await architecture(scene,mobile,environment)
  if (failed) return
  body.dataset.finish = model.textured ? 'castle' : 'lite'
  $('stage').hidden = false
  const lens = viewpoint(canvas,model,request,route,placements)
  const {camera,control} = lens
  const household = visits(scene,model,mobile,request,placements)
  const guests = placements.map(p=>({plan:{guest:true},bounds:{center:position(p.at)}}))
  sound = castleSound(guests,!!household,{base:'../../assets/audio/'})
  const people = $('people'), menu = $('layers')
  const demo = activity?.(reduced,request,model,{scene,renderer,mobile,lens,travel})
  let reflect = model.reflect
  people.parentElement.hidden = !household
  let index = 0, flying = false, visiting = false, motion = !reduced.matches
  let lastReduced = reduced.matches
  let frame = 0, previous, clock = 0, era, restored, journey, rate = 1, capture = false

  function request() {
    if (!frame && !failed && !document.hidden) frame = requestAnimationFrame(draw)
  }
  // The lighter Newport renderer still has traffic in the present. Other
  // lighter scenes have no ambient movement and can rest between inputs.
  const presentMotion = ()=>era==='present' && demo?.animatePresent
  function paint(amount) {
    // Keep the same close-up during an era comparison. Only the residents leave.
    restored = amount
    era = amount>=.5 ? 'past' : 'present'
    $('motion').hidden = !model.time && !household && !presentMotion()
    model.era(era,amount,demo?.state)
    demo?.show(stops[index].key,amount===1)
    renderer.shadowMap.needsUpdate = true
    // A few chapters explicitly ask for the ruin first. Make the visit
    // discoverable there without placing a historical figure in the ruin.
    const key = stops[index].key
    const invite = amount===0 && route.present.includes(key)
    $('visit').hidden = !visiting && !((amount===1 || invite) && household &&
      people.checked && placements.some(p=>p.key===key))
    if (!visiting && !$('visit').hidden)
      $('visit').textContent = invite ? 'Meet in the past' : 'Meet the household'
    request()
  }
  // Article 0 is the modern introduction. The first guide chapter follows it.
  comparison = tourEra($('eras'),paint,{after:articles[1].querySelector('h2'),pause:()=>playback?.stop()})
  $('eras').querySelector('[data-era=ruin]').id = 'present'
  $('eras').querySelector('[data-era=castle]').id = 'past'

  function draw(now) {
    frame = 0
    if (failed) return
    const interval = previous ? (now-previous)/1000 : 0
    const dt = Math.min(.12,interval)
    previous = now
    try {
      // Edge can expose a new motion preference to the animation frame
      // before the media query change event. Honour it in the same frame.
      syncMotion()
      if (journey) {
        const j = journey
        j.elapsed += dt*1000*rate
        const t = Math.min(1,j.elapsed/j.duration)
        if (t===1) finish()
        else {
          $('distance').value = t
          j.tick(t)
          if (j.activity) paint(restored)
          else if (j.start!==j.end) paint(T.MathUtils.lerp(j.start,j.end,T.MathUtils.smoothstep(t,.04,.9)))
        }
      }
      if (demo?.update(now)) paint(restored)
      const animate = motion && !dialog.open
      if (animate) clock += dt
      if (model.time) model.time.value = clock
      if (presentMotion()) demo.animatePresent(clock)
      const transit = !capture && !!(journey || lens.moving || comparison.moving || flying && demo?.inFlight())
      const pixels = demo?.budget?.(interval,transit,!!journey?.activity) ??
        (transit ? (mobile ? 410000 : 920000) : (mobile ? 1150000 : 3500000))
      const occupied = restored===1 && people.checked
      const moving = household?.update(camera,era,clock,animate,occupied)
      if (household?.shadowDirty) renderer.shadowMap.needsUpdate = true
      sound?.(camera,clock,occupied)
      const w = canvas.clientWidth, h = canvas.clientHeight
      const ratio = Math.min(devicePixelRatio,mobile ? 1.6 : 2,Math.sqrt(pixels/(w*h)))
      if (Math.floor(w*ratio)!==canvas.width || Math.floor(h*ratio)!==canvas.height)
        renderer.setDrawingBufferSize(w,h,ratio)
      renderer.toneMappingExposure = exposure + 1.1*(model.shelter?.(era,camera.position) || 0)
      const mirrors = demo?.surfaces?.({camera,time:clock,progress:restored,tier:model.tier,
        moving:transit,reduced:reduced.matches,reflect}) ?? reflect
      if (model.contact) model.contact(renderer,scene,camera,era,mirrors)
      else mirrors?.(renderer,scene,camera,era)
      renderer.render(scene,camera)
      if (capture) {
        const link = document.createElement('a')
        link.download = body.dataset.tour+'-'+stops[index].key+'-'+era+'.png'
        link.href = canvas.toDataURL()
        link.click()
        capture = false
      }
      if (journey || moving || animate && (model.time || presentMotion())) request()
    } catch (error) { fallback(error) }
  }

  const current = ()=>articles[index]
  const chapter = ()=>current().querySelector('.chapter')
  function more() {
    const el = chapter()
    el.classList.toggle('more',el.scrollHeight-el.scrollTop>el.clientHeight+2)
  }
  for (const a of articles) a.querySelector('.chapter').onscroll = more
  function expand(on) {
    $('expand').setAttribute('aria-expanded',on)
    $('expand').querySelector('span').textContent = on ? 'Collapse' : 'Expand'
    body.classList.toggle('expanded',on)
    more()
    if (visiting && !on && !flying) {lens.resize(false);request()}
  }
  $('expand').onclick = ()=>expand(!body.classList.contains('expanded'))
  function visit(on) {
    visiting = on
    body.classList.toggle('visiting',on)
    const el = current()
    for (const p of el.querySelectorAll('.chapter>p')) p.hidden = on
    const extra = el.querySelector('.encounter')
    if (extra) extra.hidden = !on
    $('visit').setAttribute('aria-pressed',on)
    $('visit').textContent = on ? 'Back to stop' : 'Meet the household'
    chapter().scrollTop = 0
    playback.update()
    more()
  }
  function reset() {
    const key = stops[index].key
    lens.set(key,visiting && household.view(key))
  }
  $('visit').onclick = ()=>{
    playback.stop()
    expand(false)
    if (!visiting && restored===0) {
      comparison.show(false)
      paint(1)
    }
    visit(!visiting)
    reset()
    paint(restored)
  }
  people.onchange = ()=>{
    if (visiting) {playback.stop(); visit(false); reset()}
    paint(restored)
  }
  const advance = done=>{
    if (index===stops.length-1) {openDialog('endTour'); return false}
    go(index+1,done)
    return true
  }
  playback = listening($('listen'),$('speech'),$('continuous'),()=>{
    const paragraphs = current().querySelectorAll(visiting ? '.encounter :is(h3,small,p)' : '.chapter>p')
    return [stops[index].title,...[...paragraphs].map(p=>p.textContent)].join('\n\n')
  },advance,narration($('narration')),()=>{
    const section = visiting ? current().querySelector('.encounter') : current()
    return section.dataset.narration
  })

  const bars = [], choices = []
  const markers = [...$('itinerary').querySelectorAll('circle')]
  function mark(i) {
    markers.forEach((m,n)=>m.classList.toggle('highlight',n===i))
  }
  for (const [i,{title}] of stops.entries()) {
    const label = (i ? i+'. ' : 'Introduction · ')+title
    const bar = document.createElement('button')
    bar.title = label
    bar.setAttribute('aria-label',label)
    bar.onclick = ()=>go(i)
    $('bars').append(bar)
    bars.push(bar)
    const choice = document.createElement('button')
    choice.textContent = label
    // Keep the activity title readable in the itinerary. The numbered
    // destination and guide URL remain intact even on lighter graphics.
    const encounter = articles[i].querySelector('.encounter h3')
    if (encounter && household) {
      const hint = document.createElement('span')
      hint.textContent = 'Meet the household · '+encounter.textContent
      choice.append(hint)
    }
    choice.onclick = ()=>{ dialog.close(); go(i) }
    choice.onfocus = choice.onpointerenter = ()=>mark(i)
    $('stops').append(choice)
    choices.push(choice)
  }
  function openDialog(panel) {
    playback.stop()
    menu.open = false
    $('kicker').textContent = panel==='history' ? 'Sources and transcript' : name
    $('heading').textContent = {history:stops[index].title,itinerary:'All stops',endTour:route.conclusion}[panel]
    for (const id of ['history','itinerary','endTour']) $(id).hidden = panel!==id
    if (panel==='history') {
      const evidence = current().querySelector('.evidence').cloneNode(true)
      evidence.querySelector('summary').remove()
      const transcript = document.createElement('h3')
      transcript.textContent = 'Transcript'
      const lines = [...current().querySelectorAll('.chapter>p,.encounter,.guide')].map(p=>p.cloneNode(true))
      lines.forEach(p=>p.hidden=false)
      $('history').replaceChildren(...evidence.childNodes,transcript,...lines)
    }
    mark(index)
    dialog.showModal()
    dialog.scrollTop = 0
  }
  dialog.onclose = request
  $('close').onclick = ()=>dialog.close()
  $('read').onclick = ()=>openDialog('history')
  $('all').onclick = ()=>openDialog('itinerary')
  $('replay').onclick = ()=>{dialog.close(); go(0)}
  $('depart').onclick = ()=>{dialog.close(); $('fly').click()}

  function opensInRuins(i) { return !i || route.present.includes(stops[i].key) }
  function qualityLink() {
    const params = []
    if (!queries.has('lite')) params.push('lite')
    if (flying) params.push('explore=1')
    $('quality').href = 'Explore.html'+(params.length ? '?'+params.join('&') : '')+'#'+stops[index].key
    $('quality').textContent = queries.has('lite') ? 'Use full graphics' : 'Use lighter graphics'
  }
  function arrive(i) {
    index = i
    demo?.reset?.()
    const {key} = stops[i]
    body.dataset.stop = key
    articles.forEach((a,n)=>{
      a.hidden = n!==i
      for (const b of [bars[n],choices[n]]) {
        if (n===i) b.setAttribute('aria-current','step')
        else b.removeAttribute('aria-current')
      }
    })
    $('stop').textContent = i ? 'Stop '+i+' of '+(stops.length-1) : 'Introduction'
    $('prev').hidden = !i
    $('next').querySelector('span').textContent = !i ? 'Step beyond the ruins' :
      i===stops.length-1 ? 'Finish tour' : 'Next stop'
    if (location.hash!=='#'+key) history.replaceState(null,'','#'+key)
    qualityLink()
    visit(false)
    const ruin = opensInRuins(i)
    comparison.show(ruin,!i ? ()=>go(1) : undefined,i===1)
    reset()
    paint(ruin ? 0 : 1)
  }
  function finish() {
    if (!journey) return
    const {to,done,focus,activity} = journey
    journey = null
    canvas.style.opacity = ''
    body.classList.remove('travelling')
    $('passage').hidden = true
    control.enabled = true
    if (activity) {
      activity.tick(1)
      paint(restored)
      activity.button.focus({preventScroll:true})
      return
    }
    arrive(to)
    if (focus) $('next').focus({preventScroll:true})
    done?.()
  }
  function go(to,done,instant=false) {
    if (to<0 || to>=stops.length || failed) return
    const origin = document.activeElement
    if (!done) playback.stop()
    if (dialog.open) dialog.close()
    menu.open = false
    if (flying) leaveFlight()
    if (journey) {journey.done = null; finish()}
    expand(false)
    if (instant || reduced.matches || $('instant').checked || to===index) {
      arrive(to)
      if (origin?.matches('button') && !origin.getClientRects().length)
        $('next').focus({preventScroll:true})
      done?.()
      return
    }
    if (visiting) visit(false)
    comparison.hide()
    journey = {...lens.journey(stops[to].key),to,done,elapsed:0,start:restored,end:opensInRuins(to) ? 0 : 1,
      focus:document.activeElement.matches('button')}
    depart(stops[to].title)
  }
  // The same speed, skip and reduced-motion behaviour applies to a trip
  // within a stop. It keeps the current article, era and bookmark.
  function travel(activity) {
    playback.stop()
    expand(false)
    menu.open = false
    journey = {...activity,activity,elapsed:0,focus:true}
    if (reduced.matches || $('instant').checked) return finish()
    depart(activity.title)
  }
  function depart(title) {
    control.enabled = false
    body.classList.add('travelling')
    $('destination').textContent = title
    $('distance').value = 0
    $('passage').hidden = false
    if (journey.focus) $('skipWalk').focus()
    request()
  }
  function speed(value) {
    rate = value
    for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed',+b.dataset.speed===rate)
  }
  speed(1)
  for (const b of document.querySelectorAll('[data-speed]')) b.onclick = ()=>speed(+b.dataset.speed)
  $('skipWalk').onclick = finish
  $('next').onclick = ()=>advance()
  $('prev').onclick = ()=>go(index-1)
  function bookmark() {
    const i = stops.findIndex(s=>'#'+s.key===location.hash)
    go(Math.max(0,i),undefined,true)
  }

  // Each model has its own datum. A lower limit above the Pembroke
  // cavern or Carew waterline would jump the eye on the first key press.
  const floor = Math.min(-.85,...model.views.map(v=>v.eye[2]-.75),route.entrance.eye[2]-.75)
  const leaveFlight = flight({camera,control,canvas,request,floor,
    height:(x,north)=>model.terrainHeight({x,z:-north}),
    busy:()=>!!journey || dialog.open || menu.open || failed,
    mode(on) {
      playback.stop()
      flying = on
      qualityLink()
      menu.open = false
      $('guide').setAttribute('aria-pressed',!on)
      expand(false)
      if (on) {
        comparison.hide()
        lens.resize(true)
        paint(1)
      } else {
        // Reset view briefly leaves flight to rebase the controls. Start
        // the music only if the visitor actually returned to the tour.
        queueMicrotask(()=>{if (!flying && !failed) sound?.startTour()})
      }
    },
    resume:()=>arrive(index)
  })
  $('resume').onclick = $('guide').onclick = ()=>go(index)
  $('home').onclick = ()=>{
    const returnToFlight = flying
    menu.open = false
    go(index)
    if (returnToFlight) $('fly').click()
  }
  $('save').onclick = ()=>{menu.open=false;capture=true;request()}
  $('light').onchange = e=>{model.light(+e.target.value);renderer.shadowMap.needsUpdate=true;request()}
  function play(on) {
    motion = on
    $('motion').setAttribute('aria-pressed',on)
    $('motion').title = on ? 'Pause scene motion' : 'Play scene motion'
    $('motion').setAttribute('aria-label',$('motion').title)
    request()
  }
  $('motion').onclick = ()=>play(!motion)
  function syncMotion() {
    if (lastReduced===reduced.matches) return
    lastReduced = reduced.matches
    if (lastReduced) {play(false); finish()}
  }
  reduced.addEventListener('change',syncMotion)
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { $('full').hidden = true }
  }
  document.onfullscreenchange = ()=>{
    $('full').title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
    $('full').setAttribute('aria-label',$('full').title)
  }
  function clean(hide) {
    body.classList.toggle('clean',hide)
    $('reveal').hidden = !hide
    menu.open = false
    if (hide) canvas.focus()
    else {
      $('hide').focus()
      if (visiting && !flying) {lens.resize(false);request()}
    }
  }
  $('hide').onclick = ()=>clean(true)
  $('reveal').onclick = ()=>clean(false)
  document.addEventListener('pointerdown',e=>{if (!menu.contains(e.target)) menu.open=false})
  document.addEventListener('focusin',e=>{if (!menu.contains(e.target)) menu.open=false})
  addEventListener('keydown',e=>{
    if (failed || dialog.open || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key==='Escape' && menu.open) {menu.open=false;menu.querySelector('summary').focus();return}
    if (e.target.matches('input,select,textarea')) return
    if (journey) {
      if (e.key==='Escape') finish()
      else if (['1','2','4'].includes(e.key)) speed(+e.key)
      return
    }
    if (e.repeat) return
    if (e.key.toLowerCase()==='h' || e.key==='Escape' && $('reveal').hidden===false) clean($('reveal').hidden)
    if (flying || menu.open || body.classList.contains('clean')) return
    if (e.key==='ArrowRight') advance()
    if (e.key==='ArrowLeft' && index) go(index-1)
  })
  function size() {
    if (failed) return
    finish()
    lens.resize(flying)
    more()
    request()
  }
  addEventListener('resize',size)
  addEventListener('hashchange',bookmark)
  document.addEventListener('visibilitychange',()=>{previous=0;request()})
  body.classList.add('active')
  camera.aspect = canvas.clientWidth/canvas.clientHeight
  bookmark()
  if (queries.has('explore')) $('fly').click()
  play(motion)
  cancelAnimationFrame(frame)
  // A direct link to medieval Newport would compile the full range twice.
  // Paint the sky reflection first, then add the mirror after first paint.
  if (demo?.deferMirror && restored===1 && reflect) {
    reflect = null
    requestAnimationFrame(()=>setTimeout(()=>{
      reflect = model.reflect
      request()
    },350))
  }
  draw(performance.now())
  if (failed) return
  $('fallback').hidden = true
  body.classList.remove('loading')
  more()
  if (!flying) sound?.startTour()
}

export function runTour(environment,visits,activity) {
  start(environment,visits,activity).catch(fallback)
}
