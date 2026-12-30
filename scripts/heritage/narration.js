// Read the same text as the visible guide. Only offer a voice identified
// by the browser as installed locally, never the browser's online default.
export function narration(button, notice, articles) {
  let synth
  try { synth = window.speechSynthesis } catch { return () => {} }
  if (!button || !synth || !window.SpeechSynthesisUtterance) return () => {}
  let speaker, current
  const label = button.querySelector('span')
  function update() {
    const lang = articles[0].lang.toLowerCase()
    const primary = lang.split('-')[0]
    let voices = []
    try {
      voices = synth.getVoices().filter(v=>v.localService && v.lang?.toLowerCase().split('-')[0]===primary)
    } catch { /* A restricted browser can deny voice enumeration. */ }
    speaker = voices.find(v=>v.lang.toLowerCase()===lang) || voices[0]
    button.hidden = !speaker && !current
    button.parentElement.classList.toggle('audible', !button.hidden)
  }
  function clear() {
    current = null
    button.setAttribute('aria-pressed','false')
    label.textContent = 'Listen'
    update()
  }
  function stop() {
    notice.textContent = ''
    if (!current) return
    clear()
    try { synth.cancel() } catch { /* The document may have closed. */ }
  }
  button.onclick = () => {
    if (current) return stop()
    const page = articles.find(a=>!a.hidden)
    if (!speaker || !page) return
    notice.textContent = ''
    const heading = page.querySelector('h2').textContent
    const words = page.querySelector('p').textContent
    const item = new SpeechSynthesisUtterance(heading + '\n\n' + words)
    item.voice = speaker
    item.lang = speaker.lang
    item.onend = () => { if (current === item) clear() }
    item.onerror = () => {
      if (current !== item) return
      clear()
      notice.textContent = 'This device could not read the stop aloud. The text is below.'
    }
    current = item
    button.setAttribute('aria-pressed','true')
    label.textContent = 'Stop'
    try { synth.speak(item) } catch { item.onerror() }
  }
  synth.addEventListener?.('voiceschanged',update)
  addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
  update()
  return stop
}
