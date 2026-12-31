// Run in a separate Node process. No audio, browser, network or real timers.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const {listening} = createRequire(import.meta.url)('./listen.js')
const {narration} = createRequire(import.meta.url)('../../narration/player.js')
const local = {lang:'en-GB',localService:true}
const other = [{lang:'en-GB',localService:false},{lang:'fr-FR',localService:true}]
class Utterance {
  constructor(text) { this.text = text }
}

// Keep the reading delay and camera arrival separate. A user can stop
// playback between the two, and the browser can deliver late speech events.
function check(voices,run,tracks=[]) {
  const pending = new Map(), spoken = [], arrivals = []
  const synth = Object.assign(new EventTarget(),{
    getVoices:()=>voices,
    speak:item=>spoken.push(item),
    cancel() {}
  })
  const page = new EventTarget(), label = {}, notice = {}
  const audio = {
    paused:true,
    play(){this.paused=false},
    pause(){this.paused=true},
    removeAttribute(name){delete this[name]},
    load(){}
  }
  const continuous = {checked:true,parentElement:{}}
  const button = {
    querySelector:()=>label,
    setAttribute(name,value) { this[name] = String(value) }
  }
  let serial = 0
  const mocks = {
    window:Object.assign(page,{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance}),
    addEventListener:page.addEventListener.bind(page),
    document:new EventTarget(),
    SpeechSynthesisUtterance:Utterance,
    setTimeout(callback,delay) {
      assert(delay>0)
      pending.set(++serial,callback)
      return serial
    },
    clearTimeout:id=>pending.delete(id)
  }
  function tick() {
    assert.equal(pending.size,1,'Expected one reading or continuation timer')
    const [[id,callback]] = pending
    pending.delete(id)
    callback()
  }
  function idle(text) {
    assert.equal(button['aria-pressed'],'false')
    assert.equal(label.textContent,text)
    assert.equal(pending.size,0)
  }
  const previous = new Map(Object.keys(mocks).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  try {
    Object.assign(globalThis,mocks)
    const {stop,update} = listening(button,notice,continuous,()=>'Stop '+(arrivals.length+1),done=>{
      arrivals.push(done)
      return true
    },narration(audio),()=>tracks[arrivals.length])
    run({click:()=>button.onclick(),stop,update,tick,idle,spoken,synth,arrivals,continuous,notice,audio})
  } finally {
    for (const [key,descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  }
}

check(other,({click,tick,idle,synth,spoken,arrivals,notice})=>{
  idle('Play tour')
  click()
  synth.getVoices = ()=>[...other,local]
  synth.dispatchEvent(new Event('voiceschanged'))
  tick()
  arrivals[0]()
  assert.match(notice.textContent,/Timed reading/)
  assert.equal(spoken.length,0,'A late voice must not turn on sound')
  click()
  idle('Listen')
  click()
  assert.equal(spoken[0].voice,local)
  assert.equal(spoken[0].text,'Stop 2')
})

for (const failure of ['constructor','speak','error event']) {
  check([local],({click,tick,idle,synth,spoken,arrivals,notice})=>{
    if (failure==='constructor') {
      window.SpeechSynthesisUtterance = globalThis.SpeechSynthesisUtterance = class {
        constructor() { throw Error('Voice unavailable') }
      }
    }
    if (failure==='speak') synth.speak = ()=>{throw Error('Playback unavailable')}
    click()
    if (failure==='error event') {
      spoken[0].onerror()
      spoken[0].onend() // a stale completion must not schedule the next stop
    }
    idle('Play tour')
    assert.match(notice.textContent,/Play tour/)
    assert.equal(arrivals.length,0)
    click()
    tick()
    assert.equal(arrivals.length,1,'Timed reading should work after '+failure)
  })
}

check([local],({click,tick,idle,spoken,arrivals,continuous})=>{
  click()
  spoken[0].onend()
  continuous.checked = false
  tick()
  idle('Listen')
  assert.equal(arrivals.length,0,'Unchecking Continue must cancel the queued advance')
})

check([local],({click,stop,tick,idle,spoken,arrivals})=>{
  click()
  spoken[0].onend()
  tick()
  arrivals[0]()
  assert.equal(spoken[1].text,'Stop 2')
  spoken[1].onend()
  tick()
  stop()
  arrivals[1]()
  idle('Listen')
  assert.equal(spoken.length,2,'A cancelled journey must not restart speech')
})

check([local],({audio,click,stop,tick,idle,spoken,arrivals})=>{
  idle('Listen')
  assert.equal(audio.src,undefined,'Recordings should be requested only on Listen')
  click()
  assert.equal(audio.src,'first.mp3')
  assert.equal(spoken.length,0,'A recording takes precedence over local speech')
  const oldEnd = audio.onended, oldError = audio.onerror
  stop()
  assert(audio.paused)
  idle('Listen')
  click()
  oldError()
  oldEnd()
  assert.equal(spoken.length,0)
  assert.equal(audio.src,'first.mp3')
  audio.onended()
  assert.equal(arrivals.length,0)
  tick()
  assert.equal(audio.src,undefined,'Wait for the camera before reading the next stop')
  arrivals[0]()
  assert.equal(audio.src,'second.mp3')
  audio.onerror()
  assert.deepEqual([spoken[0].voice,spoken[0].text],[local,'Stop 2'])
  stop()
  idle('Listen')
},['first.mp3','second.mp3'])

check(other,({audio,click,tick,idle,spoken,arrivals,notice,continuous,update})=>{
  idle('Listen')
  assert.equal(continuous.parentElement.hidden,false,'Continue works without a local voice')
  click()
  audio.onerror()
  idle('Play tour')
  assert.match(notice.textContent,/Play tour/)
  assert.equal(spoken.length,0,'Never use remote speech')
  update()
  idle('Listen')
  click()
  assert.equal(audio.src,'first.mp3','A fresh visit can retry a failed recording')
  audio.onerror()
  click()
  tick()
  arrivals[0]()
  assert.equal(audio.src,undefined,'Timed playback must remain silent even with a recording')
  click()
  idle('Listen')
  continuous.checked = false
  click()
  assert.equal(audio.src,'second.mp3')
  audio.onended()
  idle('Listen')
  click()
  window.dispatchEvent(new Event('pagehide'))
  idle('Listen')
  assert(audio.paused)
},['first.mp3','second.mp3'])

console.log('Tour playback · recordings, late voices, silent reading, failed speech and cancelled continuations')
