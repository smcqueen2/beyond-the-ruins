import {localEnglish,narration} from './player.js'
import {readings} from './chapters-build.mjs'

// Coity stays opted in across visits. Newcastle plays just the paragraphs
// visible when the listener started this stop, including notes if expanded.
export function chapterNarrator({buttons,chapter,follow=false,short=()=>false}) {
  const player = narration(document.getElementById('narration'))
  const tracks = window.TOUR_NARRATION ?? {}
  let enabled = false, utterance, synth
  try {
    synth = window.speechSynthesis
    synth?.getVoices() // Some browsers populate this list asynchronously.
  } catch { /* Recordings still work when voice enumeration is restricted. */ }

  function label(text) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed',String(enabled))
      button.textContent = text
      button.title = enabled ? text : 'Listen to this stop in a synthetic voice'
    }
  }
  function pause() {
    player.stop()
    if (utterance) {
      utterance = null
      try { synth.cancel() } catch { /* Window closed. */ }
    }
  }
  function stop() {
    pause()
    enabled = false
    label('Listen')
  }
  function ended() {
    if (!follow) stop()
  }
  function unavailable() {
    stop()
    label('Audio unavailable')
  }

  // Use short utterances with an installed English voice if the recording
  // is unavailable or the chapter has changed since it was recorded.
  function fallback(parts) {
    const sentences = parts.join(' ').split(/(?<=[.!?])\s+/)
    function speak(voice,i) {
      try {
        const line = utterance = new SpeechSynthesisUtterance(sentences[i])
        line.voice = voice
        line.lang = voice.lang
        line.rate = .94
        line.onend = ()=>{
          if (utterance !== line) return
          utterance = null
          if (i+1 < sentences.length) speak(voice,i+1)
          else ended()
        }
        line.onerror = ()=>{if (utterance === line) unavailable()}
        synth.speak(line)
      } catch { unavailable() }
    }
    try {
      const voice = localEnglish(synth)
      if (voice) speak(voice,0)
      else unavailable()
    } catch { unavailable() }
  }
  function visit() {
    pause()
    if (!enabled) return
    const [{key,parts}] = readings([chapter()])
    const track = tracks[key]
    const brief = short()
    const device = ()=>fallback(brief ? parts.slice(0,-2) : parts)
    if (track) player.play(track.url,ended,device,brief ? track.shortEnd : undefined)
    else device()
  }
  for (const button of buttons) {
    button.hidden = !(Object.keys(tracks).length || synth && window.SpeechSynthesisUtterance)
    button.onclick = ()=>{
      if (enabled) return stop()
      enabled = true
      label(follow ? 'Mute guide' : 'Stop voice')
      visit()
    }
  }
  label('Listen')
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if (document.hidden) stop()})
  return {visit,pause,stop}
}
