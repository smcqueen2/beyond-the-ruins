// Read the same text as the visible guide. Only offer a voice identified
// by the browser as installed locally, never the browser's online default.
export function narration(button, notice, articles, play, next) {
  let synth
  try { synth = window.speechSynthesis } catch { /* A timed text tour still works. */ }
  let speaker, current, timer, playing
  const label = button.querySelector('span')
  function update() {
    const lang = articles[0].lang.toLowerCase()
    const primary = lang.split('-')[0]
    let voices = []
    try {
      if (synth && window.SpeechSynthesisUtterance)
        voices = synth.getVoices().filter(v=>v.localService && v.lang?.toLowerCase().split('-')[0]===primary)
    } catch { /* A restricted browser can deny voice enumeration. */ }
    speaker = voices.find(v=>v.lang.toLowerCase()===lang) || voices[0]
    button.hidden = !speaker && !current
    play.title = playing ? 'Stop automatic playback' : speaker ?
      'Read this stop and the rest of the tour aloud on this device' : 'Advance automatically without speech'
  }
  function clear() {
    current = null
    button.setAttribute('aria-pressed','false')
    label.textContent = 'Listen'
    update()
  }
  function stop() {
    clearTimeout(timer)
    playing = false
    play.setAttribute('aria-pressed','false')
    play.textContent = 'Play tour'
    notice.textContent = ''
    const cancel = current
    clear()
    if (cancel) try { synth.cancel() } catch { /* The document may have closed. */ }
  }
  function read(continuous, aloud) {
    stop()
    const page = articles.find(a=>!a.hidden)
    if (!page) return
    const heading = page.querySelector('h2').textContent
    const visiting = page.querySelector('#encounter[aria-expanded="true"]')
    const words = [...page.querySelectorAll(visiting ? '[data-encounter]' : 'p:not([hidden])')].map(p=>p.textContent)
    const text = [heading,...words].join('\n\n')
    function advance() {
      if (playing && next()) read(true,aloud)
    }
    if (continuous) {
      playing = true
      play.setAttribute('aria-pressed','true')
      play.textContent = 'Stop tour'
      play.title = 'Stop automatic playback'
      // Keep a silent session silent even if voices arrive later.
      if (!aloud || !speaker) {
        notice.textContent = 'Playing without audio. Stops advance automatically.'
        timer = setTimeout(advance,Math.max(8000,2000+text.trim().split(/\s+/).length*450))
        return
      }
    }
    if (!speaker) return
    const item = new SpeechSynthesisUtterance(text)
    item.voice = speaker
    item.lang = speaker.lang
    item.onend = () => {
      if (current !== item) return
      clear()
      if (playing) timer = setTimeout(advance,1500)
    }
    item.onerror = () => {
      if (current !== item) return
      current = null
      stop()
      notice.textContent = 'This device could not read the stop aloud. The text is below.'
    }
    current = item
    button.setAttribute('aria-pressed','true')
    label.textContent = 'Stop'
    try { synth.speak(item) } catch { item.onerror() }
  }
  button.onclick = () => current || playing ? stop() : read(false,true)
  play.onclick = () => playing ? stop() : read(true,Boolean(speaker))
  synth?.addEventListener?.('voiceschanged',update)
  addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  update()
  return stop
}
