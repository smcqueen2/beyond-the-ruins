import {narration} from './narration.js'

const $ = id => document.getElementById(id)

// Leave the basic controls in place for independent models and single stops.
export function guidedTour(articles, navigate, fly, invalidate) {
  const dialog = $('explore')
  if (!dialog) return
  const body = document.body, expand = $('expand')
  const pane = $('pane')
  const marks = dialog.querySelectorAll('circle')
  const site = document.querySelector('h1').textContent
  let current = 0
  function open(section, kicker, heading) {
    stop()
    $('heading').textContent = heading
    $('kicker').textContent = kicker
    for (const panel of dialog.querySelectorAll(':scope > div')) panel.hidden = panel.id !== section
    dialog.showModal()
    dialog.scrollTop = 0
  }
  function finish() {
    open('ending', 'End of the tour', site)
  }
  function next() {
    if (current === articles.length-1) {
      finish()
      return false
    }
    navigate(current+1)
    return true
  }
  const stop = narration($('listen'), $('speech'), articles, $('play'), next)
  // Put the chapter, including any encounter, before the footer controls
  // in both reading and tab order. Without JS the plain articles stay visible.
  $('tour').append(...$('navigation').querySelectorAll('.actions,.row'))
  const read = document.createElement('button')
  read.id = 'read'
  read.setAttribute('aria-controls','pane')
  $('listen').after(read)
  function enlarge(on) {
    body.toggleAttribute('data-reading',on)
    invalidate()
    read.setAttribute('aria-expanded',String(on))
    read.textContent = on ? 'Castle' : 'Expand'
    read.title = on ? 'Show castle (Esc)' : 'Expand chapter'
  }
  enlarge(false)
  read.onclick = () => {
    enlarge(!body.hasAttribute('data-reading'))
    if (body.hasAttribute('data-reading')) pane.focus({preventScroll:true})
  }
  pane.addEventListener('click',e => {
    if (e.target.closest('#encounter')) enlarge(false)
  })
  const fade = () => pane.classList.toggle('more',pane.scrollHeight-pane.scrollTop>pane.clientHeight+2)
  const observer = new ResizeObserver(fade)
  observer.observe(pane)
  observer.observe($('reading'))
  observer.observe(pane.querySelector('details'))
  pane.addEventListener('scroll',fade,{passive:true})
  $('sources').onclick = () => {
    const article = articles[current]
    const links = article.querySelectorAll('.records,.guide')
    $('references').replaceChildren(...Array.from(links,link=>link.cloneNode(true)))
    open('evidence','Sources for stop '+(current+1),article.querySelector('h2').textContent)
  }
  $('replay').onclick = () => navigate(0)
  $('fly').onclick = () => {
    dialog.close()
    fly()
    $('flight').focus()
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }

  // The marker locates the subject of a stop, not a suggested walking route.
  function point(i) {
    marks.forEach((mark,j)=>mark.classList.toggle('selected',i===j))
  }
  if ($('plan')) {
    for (const [i,article] of articles.entries()) {
      const button = document.createElement('button')
      const number = document.createElement('span')
      number.textContent = String(i+1).padStart(2,'0')
      button.append(number,article.querySelector('h2').textContent)
      button.onclick = () => navigate(i)
      button.onfocus = button.onpointerenter = () => point(i)
      $('stops').append(button)
    }
    $('plan').onclick = () => {
      point(current)
      open('itinerary',site,'Tour stops')
      $('stops').children[current].focus()
    }
  }
  // Preserve the current viewpoint and chapter when maximising the canvas.
  function clean(on) {
    if (on) enlarge(false)
    body.toggleAttribute('data-clean',on)
    const label = on ? 'Show controls' : 'Hide controls'
    expand.title = label+' (H)'
    expand.setAttribute('aria-label',label)
  }
  expand.onclick = () => {
    stop()
    clean(!body.hasAttribute('data-clean'))
  }
  addEventListener('keydown',e => {
    if (!body.classList.contains('active') || dialog.open || e.defaultPrevented ||
        e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return
    if (e.key === 'Escape' && body.hasAttribute('data-reading')) {
      enlarge(false)
      read.focus()
      e.preventDefault()
    } else if (e.key === 'Escape' && body.hasAttribute('data-clean')) {
      clean(false)
      e.preventDefault()
    } else if (e.code === 'KeyH' && !e.repeat) {
      expand.click()
      expand.focus()
    } else if (e.target.tagName !== 'CANVAS' && !body.hasAttribute('data-flight')) {
      if (e.key === 'ArrowLeft' && current) navigate(current-1)
      else if (e.key === 'ArrowRight') next()
      else return
      e.preventDefault()
    }
  })
  const progress = $('track')
  articles.forEach(()=>progress.append(document.createElement('i')))
  $('jump').onpointerdown = stop
  return {
    stop, next,
    mode(flying) {
      body.toggleAttribute('data-flight',flying)
      if (flying) enlarge(false)
      clean(false)
      dialog.close()
    },
    visit(index) {
      current = index
      const buttons = $('stops')?.children
      for (const [i,tick] of Array.from(progress.children).entries()) {
        tick.classList.toggle('filled',i <= index)
        if (!buttons) continue
        if (i === index) buttons[i].setAttribute('aria-current','step')
        else buttons[i].removeAttribute('aria-current')
      }
      pane.scrollTop = 0
      $('next').textContent = index+1 < articles.length ? 'Next →' : 'Finish'
    }
  }
}
