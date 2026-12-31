// No browser, MP3s, clock delays or real audio output.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {narration} = createRequire(import.meta.url)('./player.js')

const audio = {
  play() { this.paused = false },
  pause() { this.paused = true },
  removeAttribute(key) { delete this[key] },
  load() { this.currentTime = 0 }
}
let ends = 0, failures = 0
const player = narration(audio)
const play = (url,end)=>player.play(url,()=>ends++,()=>failures++,end)
const idle = ()=>{
  assert.equal(player.busy,false)
  assert.equal(audio.paused,true)
  assert.equal(audio.src,undefined)
}
assert.equal(audio.src,undefined)
const pending = Promise.withResolvers()
audio.play = ()=>pending.promise
play('first.mp3')
const {onended,onerror,ontimeupdate} = audio
audio.play = ()=>{}
play('second.mp3',3.5)
pending.reject(Error('Cancelled'))
await Promise.resolve()
onended()
onerror()
ontimeupdate()
assert.equal(audio.src,'second.mp3')
assert.equal(player.busy,true)
audio.currentTime = 3.49
audio.ontimeupdate()
assert.deepEqual([ends,failures],[0,0])
audio.currentTime = 3.5
audio.ontimeupdate()
idle()
play('last.mp3')
audio.onended()
idle()
assert.deepEqual([ends,failures],[2,0])

play('missing.mp3')
const stale = audio.onended
audio.onerror()
stale()
idle()
audio.play = ()=>{throw Error('Blocked')}
play('blocked.mp3')
idle()
audio.play = ()=>Promise.reject(Error('Blocked'))
play('rejected.mp3')
await Promise.resolve()
idle()
assert.deepEqual([ends,failures],[2,3])

const {setTimeout,clearTimeout} = globalThis
try {
  const timers = new Set()
  globalThis.setTimeout = callback=>{timers.add(callback);return callback}
  globalThis.clearTimeout = callback=>timers.delete(callback)
  audio.play = ()=>{}
  play('stall.mp3')
  const [initial] = timers
  audio.currentTime = 1
  audio.ontimeupdate()
  assert(!timers.has(initial),'Progress should reset the deadline')
  const [stalled] = timers
  audio.ontimeupdate()
  assert(timers.has(stalled),'Repeated timestamps must not mask a stall')
  stalled()
  idle()
  play('stopped.mp3')
  player.stop()
  assert.equal(timers.size,0)
  assert.deepEqual([ends,failures],[2,4])
} finally {
  Object.assign(globalThis,{setTimeout,clearTimeout})
}
console.log('Narration player · lazy playback, cutoffs, stale events, cancellation, failures and stalls')
