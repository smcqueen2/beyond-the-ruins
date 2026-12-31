// The visible transcript is the only speech source. Do not send text
// to a remote synthesiser if the device has no installed English voice.
export function listening(button,notice,continuous,transcript,advance) {
  let synth,voice,current,timer,playing=false
  try { synth = window.speechSynthesis } catch { /* Timed reading is still available. */ }
  function label() {
    button.setAttribute('aria-pressed',playing)
    button.querySelector('span').textContent = playing ? 'Stop' : voice ? 'Listen' : 'Play tour'
    button.title = playing ? 'Stop playback' : voice ?
      'Listen using an installed voice on this device' : 'Advance automatically without speech'
    continuous.parentElement.hidden = !voice
  }
  function voices() {
    let installed = []
    try {
      if (window.SpeechSynthesisUtterance)
        installed = synth?.getVoices().filter(v=>v.localService && /^en(-|$)/i.test(v.lang)) || []
    } catch { /* Some browsers restrict enumeration. */ }
    voice = installed.find(v=>v.lang.toLowerCase()==='en-gb') || installed[0]
    label()
  }
  function stop() {
    clearTimeout(timer)
    playing = false
    notice.textContent = ''
    if (current) {
      current = null
      try { synth.cancel() } catch { /* Window closed. */ }
    }
    label()
  }
  function start(speaker=voice) {
    const text = transcript()
    playing = true
    label()
    function next() {
      if (!playing) return
      if (!advance(()=>{if (playing) start(speaker)})) stop()
    }
    if (!speaker) {
      notice.textContent = 'Timed reading · No local voice available'
      timer = setTimeout(next,Math.max(8000,2000+text.split(/\s+/).length*450))
      return
    }
    const item = current = new SpeechSynthesisUtterance(text)
    item.voice = speaker
    item.lang = speaker.lang
    item.onend = ()=>{
      if (current!==item) return
      current = null
      if (continuous.checked) timer = setTimeout(next,1250)
      else stop()
    }
    item.onerror = ()=>{
      if (current!==item) return
      current = null
      stop()
      notice.textContent = 'The voice is unavailable. You can still read this stop.'
    }
    try { synth.speak(item) } catch { item.onerror() }
  }
  button.onclick = ()=>playing ? stop() : start()
  synth?.addEventListener?.('voiceschanged',voices)
  addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  voices()
  return stop
}
