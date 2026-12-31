import {localEnglish} from '../../narration/player.js'

// A recording, local speech and timed reading all follow the same visible
// transcript. Never send guide text to a remote voice.
export function listening(button,notice,continuous,transcript,advance,player,track) {
  let synth,voice,current,timer,session,failed
  try { synth = window.speechSynthesis } catch { /* Timed reading is still available. */ }
  function recording() {
    const url = track()
    return url!==failed && url
  }
  function label() {
    const playing = !!session, url = recording(), audible = url || voice
    button.setAttribute('aria-pressed',playing)
    button.querySelector('span').textContent = playing ? 'Stop' : audible ? 'Listen' : 'Play tour'
    button.title = playing ? 'Stop playback' : url ? 'Listen to the Storyteller recording' : voice ?
      'Listen using an installed voice on this device' : 'Advance automatically without speech'
    continuous.parentElement.hidden = !audible || !!session?.timed
  }
  function update() {
    // A transient failure applies to this view only. Returning can retry it.
    failed = null
    label()
  }
  function voices() {
    voice = window.SpeechSynthesisUtterance && localEnglish(synth)
    label()
  }
  function stop() {
    clearTimeout(timer)
    session = null
    player.stop()
    notice.textContent = ''
    if (current) {
      current = null
      try { synth.cancel() } catch { /* Window closed. */ }
    }
    label()
  }
  function start(run) {
    const text = transcript()
    label()
    function next() {
      if (session!==run) return
      if (!advance(()=>{if (session===run) start(run)})) stop()
    }
    if (run.timed) {
      notice.textContent = 'Timed reading'
      timer = setTimeout(next,Math.max(8000,2000+text.split(/\s+/).length*450))
      return
    }
    function ended() {
      if (session!==run) return
      if (continuous.checked) timer = setTimeout(()=>continuous.checked ? next() : stop(),1250)
      else stop()
    }
    const url = recording()
    if (!url) return read(text,ended)
    player.play(url,ended,()=>{
      if (session!==run) return
      failed = url
      read(text,ended)
    })
  }
  function read(text,ended) {
    if (!voice) {
      stop()
      notice.textContent = 'Narration unavailable. Choose Play tour for timed reading.'
      return
    }
    let item
    function unavailable() {
      if (current!==item) return
      current = null
      voice = null
      stop()
      notice.textContent = 'Voice unavailable. Choose Play tour for timed reading.'
    }
    try {
      item = current = new SpeechSynthesisUtterance(text)
      item.onerror = unavailable
      item.voice = voice
      item.lang = voice.lang
      item.onend = ()=>{
        if (current!==item) return
        current = null
        ended()
      }
      synth.speak(item)
    } catch {
      if (!item) item = current
      unavailable()
    }
  }
  // A timed reading stays silent even if later stops have recordings.
  button.onclick = ()=>{
    if (session) return stop()
    notice.textContent = ''
    session = {timed:!voice && !recording()}
    start(session)
  }
  synth?.addEventListener?.('voiceschanged',voices)
  addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  voices()
  return {stop,update}
}
