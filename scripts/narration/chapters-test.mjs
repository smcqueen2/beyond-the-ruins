// Run in its own Node process. No real audio, speech or network.
import assert from 'node:assert/strict'
import {chapters as coity} from '../../castles/coity/threejs/src/stories.js'
import {chapters as newcastle} from '../../castles/newcastle/threejs/src/chapters.mjs'
import {chapterNarrator} from './chapters.js'
import {readings} from './chapters-build.mjs'
import {hostedNarration} from './standalone.mjs'
import {transcriptHash} from '../narration.mjs'

assert.equal(transcriptHash(['one  two', ' three ']),transcriptHash(['one two','three']))
assert.notEqual(transcriptHash(['one two','three']),transcriptHash(['one','two three']))

function start({chapters,follow=false,local=false,embedded=false,missing=false}) {
  const audio = {
    play(){return Promise.resolve()},
    pause(){},
    removeAttribute(key){delete this[key]},
    load(){this.currentTime=0}
  }
  const buttons = Array.from({length:follow ? 2 : 1},()=>({setAttribute(key,value){this[key]=value}}))
  const spoken = []
  globalThis.document = Object.assign(new EventTarget(),{getElementById:()=>audio})
  globalThis.window = new EventTarget()
  if (local) {
    window.SpeechSynthesisUtterance = globalThis.SpeechSynthesisUtterance = class {
      constructor(text){this.text=text}
    }
    window.speechSynthesis = {
      getVoices:()=>[{lang:'en-GB',localService:false},{lang:'en-US',localService:true}],
      speak(line){spoken.push(line)}, cancel(){spoken.push('cancel')}
    }
  }
  const tracks = Object.fromEntries(chapters.map(({key})=>[key,{url:'data:audio/mpeg;base64,AAAA',shortEnd:10}]))
  const site = chapters===coity ? 'coity' : 'newcastle'
  const line = 'window.TOUR_NARRATION='+JSON.stringify(tracks)+';\n'
  const hosted = hostedNarration(site,line)
  assert(!hosted.includes('base64'))
  if (!missing) window.TOUR_NARRATION = embedded ? tracks : JSON.parse(hosted.slice('window.TOUR_NARRATION='.length,-2))
  const state = {index:0,brief:true}
  const voice = chapterNarrator({
    buttons,follow,short:()=>!follow && state.brief,chapter:()=>chapters[state.index]
  })
  assert.equal(audio.src,undefined)
  assert.equal(buttons[0].hidden,false)
  return {audio,buttons,spoken,state,voice}
}

// The recording remains available without speech APIs. Coity carries the
// listener's preference over a walk, but never a delayed failure callback.
{
  const {audio,buttons:[listen,more],state,voice} = start({chapters:coity,follow:true})
  listen.onclick()
  assert.equal(audio.src,'../../../assets/narration/coity/entrance.mp3')
  assert.equal(more['aria-pressed'],'true')
  const delayed = audio.onerror
  voice.pause()
  assert.equal(audio.src,undefined)
  state.index++
  voice.visit()
  delayed()
  assert.equal(audio.src,'../../../assets/narration/coity/west.mp3')
  more.onclick()
  assert.equal(listen['aria-pressed'],'false')
  voice.visit()
  assert.equal(audio.src,undefined)
}
for (const embedded of [true,false]) {
  const {audio,buttons:[listen],state} = start({chapters:newcastle,embedded})
  listen.onclick()
  audio.currentTime = 10
  audio.ontimeupdate()
  assert.equal(listen['aria-pressed'],'false')
  state.brief = false
  listen.onclick()
  audio.currentTime = 11
  audio.ontimeupdate()
  assert.equal(audio.src,embedded ? 'data:audio/mpeg;base64,AAAA' : '../../../assets/narration/newcastle/ruins.mp3')
  audio.onended()
  assert.equal(listen.textContent,'Listen')
}
for (const missing of [true,false]) {
  const {audio,buttons:[listen],spoken} = start({chapters:newcastle,missing,local:true})
  listen.onclick()
  if (!missing) audio.onerror()
  assert.equal(audio.src,undefined)
  assert.equal(spoken[0].voice.localService,true)
  for (const line of spoken) line.onend()
  const [intro] = readings(newcastle)
  assert.equal(spoken.map(line=>line.text).join(' '),intro.parts.slice(0,-2).join(' '))
  assert.equal(listen['aria-pressed'],'false')
  listen.onclick()
  if (!missing) audio.onerror()
  const stale = spoken.at(-1)
  window.dispatchEvent(new Event('pagehide'))
  stale.onend()
  assert.equal(spoken.at(-1),'cancel')
}
console.log('Coity and Newcastle · recording controls, short and expanded readings, cancellation and offline speech')
