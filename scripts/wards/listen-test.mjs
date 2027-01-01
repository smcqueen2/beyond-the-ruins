import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {legacy} from '../community/content.mjs'
import {readings,wardSite} from './readings.mjs'
const {listening,spokenTitle} = createRequire(import.meta.url)('./reading.js')

assert.equal(spokenTitle('Well or cistern?'),'Well or cistern?')
assert.equal(spokenTitle('The inner ward'),'The inner ward.')
assert.equal(spokenTitle('The inner ward.'),'The inner ward.')

for(const row of legacy.filter(r=>r.preview?.endsWith('/Explore.html')&&r.status==='ready')){
  const source=await wardSite(row)
  const stops=readings(source)
  assert.equal(stops.length,source.views.length+3)
  assert.equal(new Set(stops.map(s=>s.key)).size,stops.length,row.id+' duplicate recording key')
  assert.deepEqual(stops[0].parts,[row.name+' today.',source.entrance.text])
  assert.equal(stops[1].parts.at(-1),row.summary)
  for(const [i,[key,title,,,text]] of source.views.entries()){
    const heading=title.endsWith('?') ? title : title+'.'
    assert.deepEqual(stops[i+2],{key,parts:[heading,text,source.history[key]]},row.id+' '+key)
  }
  assert.equal(stops.at(-1).key,'inside')
}

const audio = {play(){},pause(){},load(){},removeAttribute(key){delete this[key]}}
const button = {setAttribute(key,value){this[key]=value}}, notice={}, enabled={checked:false}
const controls = {'#listen':button,'#voices':enabled,'#narration':audio,'#speech':notice}
const site = {id:'harlech',recordings:['ruins','restored','inside']}
const advances=[], spoken=[]
const narrator = archive=>listening(site,archive,key=>controls[key],delay=>advances.push(delay))
globalThis.window={}
const guide=narrator()
guide.read('ruins','Today')
assert.equal(button.hidden,false,'A recording works without speech synthesis')
assert.equal(button['aria-pressed'],'false')
assert.equal(audio.src,undefined,'No preload without opt-in')
assert.deepEqual(advances.splice(0),[undefined],'A silent stop uses its reading time')
enabled.checked=true
guide.read('restored','At the entrance')
assert.equal(button['aria-pressed'],'true')
assert.equal(audio.src,'../../../assets/narration/harlech/restored.mp3')
const previous=audio.onended
guide.read('inside','Inside the entrance')
previous()
assert.equal(audio.src,'../../../assets/narration/harlech/inside.mp3')
assert.equal(guide.busy,true)
assert.equal(advances.length,0)
audio.onended()
assert.equal(guide.busy,false)
assert.deepEqual(advances.splice(0),[1100])

const embedded='data:audio/mpeg;base64,dGVzdA=='
const offline=narrator({recordings:{ruins:embedded}})
offline.read('ruins','Today')
assert.equal(audio.src,embedded)
offline.read('restored','At the entrance')
assert.equal(audio.src,undefined,'An offline copy must not fetch missing files')
assert.match(notice.textContent,/unavailable/)
assert.deepEqual(advances.splice(0),[undefined])

const remote={lang:'en-GB',localService:false}, british={lang:'en-GB',localService:true}
window.speechSynthesis={
  getVoices:()=>[remote,{lang:'en-US',localService:true},british],
  speak:item=>spoken.push(item),cancel(){}
}
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
const fallback=narrator()
fallback.read('ruins','Today')
assert.equal(spoken.length,0)
audio.onerror()
assert.equal(spoken[0].text,'Today')
assert.equal(spoken[0].voice,british)
fallback.read('household-walk','Life at the castle')
spoken[0].onend()
assert.equal(advances.length,0,'Changing views cancels the old continuation')
assert.equal(spoken[1].text,'Life at the castle')
spoken[1].onerror()
spoken[1].onend()
assert.deepEqual(advances.splice(0),[undefined])
window.speechSynthesis.getVoices=()=>[remote]
fallback.read('household-walk','Life at the castle')
assert.equal(spoken.length,2,'No remote speech')
assert.equal(fallback.busy,false)
assert.deepEqual(advances.splice(0),[undefined])
console.log('Ward narration · opt-in, entrance walk, offline, installed voice and timed reading')
