import {local} from './placement.mjs'

const $ = id => document.getElementById(id)

function icon(button, title, active, path) {
  button.hidden = false
  button.title = title
  button.setAttribute('aria-pressed',String(active))
  button.innerHTML = '<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>'
}

// Use the existing CC0 crowd loop. Never load audio on page entry or in
// light mode. A present-day comparison or a hidden tab silences it.
function voices(placements) {
  const button = $('ambience')
  let audio, timer, volume=0, muted=false
  function update() {
    clearInterval(timer)
    if (muted || !audio || document.hidden) {
      audio?.pause()
      return
    }
    const mix = () => { audio.volume = volume * (window.speechSynthesis?.speaking ? .15 : 1) }
    mix()
    timer = setInterval(mix,200)
    audio.play().catch(error=>{
      if(error.name==='AbortError')return
      toggle(false)
      button.title='Court sound unavailable. Select to retry.'
    })
  }
  function toggle(on) {
    icon(button,on ? 'Mute courtyard' : 'Hear the courtyard',on,
      'M11 4L5 9H2v6h3l6 5z'+(on?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l5 6m0-6-5 6'))
    if (on) {
      audio = new Audio('../../assets/audio/court.mp3')
      audio.loop=true
    } else {
      audio?.pause()
      audio=null
    }
    update()
  }
  toggle(false)
  button.onclick=()=>toggle(!audio)
  document.addEventListener('visibilitychange',update)
  return {
    frame({x,y,z},era) {
      const distance=Math.min(...placements.map(({at:[a,b,h]})=>Math.hypot(a-x,b+z,h+1.4-y)))
      volume = .38/(1+(distance/13)**1.45)
      if (muted !== (era==='present')) {
        muted = !muted
        update()
      }
      button.hidden = muted
    },
    stop:()=>{ toggle(false); document.removeEventListener('visibilitychange',update) }
  }
}

export function visits(placements,reduced,invalidate,reset,stopSpeech) {
  const sound=voices(placements)
  const motion=$('motion')
  let enabled, visiting, current, note
  const button=document.createElement('button')
  button.id='encounter'
  function animate(on) {
    enabled=on
    icon(motion,on?'Pause household':'Animate household',on,on?'M8 5v14M16 5v14':'M6 4v16l13-8z')
    invalidate()
  }
  animate(!reduced.matches)
  motion.onclick=()=>animate(!enabled)
  const preference=()=>animate(!reduced.matches)
  reduced.addEventListener('change',preference)
  function display(active) {
    visiting = active
    if (note) note.hidden = !active
    button.textContent=active ? 'Back to chapter' : current?.label ?? ''
    button.setAttribute('aria-expanded',String(active))
  }
  button.onclick=()=>{
    stopSpeech()
    display(!visiting)
    reset()
    $('pane').scrollTop=0
  }
  return {
    frame(eye,era) {
      sound.frame(eye,era)
      motion.hidden=era==='present'
      return enabled
    },
    update(article,era,flight) {
      display(false)
      button.remove()
      note=null
      current=placements.find(p=>p.key===article.dataset.key)
      if (!current || era!=='past' || flight) return
      note=article.querySelector('[data-encounter]')
      article.querySelector('h2').after(button)
      display(false)
    },
    view() {
      if (!visiting) return
      return {eye:local(current,0,-3.65,1.48),look:local(current,0,0,1.11)}
    },
    stop(){
      button.remove()
      reduced.removeEventListener('change',preference)
      sound.stop()
    }
  }
}
