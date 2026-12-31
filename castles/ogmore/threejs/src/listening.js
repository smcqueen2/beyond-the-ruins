import {paragraphs} from './stories.js'
import {localEnglish} from '../../../../scripts/narration/player.js'

const $=id=>document.getElementById(id)
const recordings=window.GUIDE_RECORDINGS??{}
export const stamp=seconds=>{
 const n=Math.round(seconds)
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
export const duration=stop=>{
 const track=recordings[stop.key]
 return track?.seconds??track?.ends.at(-1)??0
}

// One reusable media element keeps the user's playback gesture across
// stops. No recording or device voice is requested until Listen is pressed.
export function listening(advance,walkSound){
 const clip=$('narration'),seek=$('seek'),buttons=[$('listen'),$('readListen')]
 const note=document.querySelector('.recordingNote')
 let stop,track,enabled=false,state='idle',section=-1,token=0,auto,fade
 let sentences,line,utterance
 let pendingSeek,localTrack
 function releaseTrack(){
  if(localTrack)URL.revokeObjectURL(localTrack)
  localTrack=null
 }
 function highlight(){
  const rows=$('story').children
  for(let i=0;i<rows.length;i++)rows[i].classList.toggle('spoken',section===i&&!$('readListen').hidden)
 }
 function paint(){
  if(!stop)return
  const playing=state==='playing'
  const at=track&&state!=='idle'?state==='ended'?duration(stop):pendingSeek?.at??clip.currentTime:0
  const total=duration(stop)
  const label={idle:'Listen',playing:'Pause',ended:'Replay',paused:'Resume',failed:'Try audio'}[state]
  for(const b of buttons){
   b.querySelector('span').textContent=label
   b.setAttribute('aria-pressed',String(playing))
   b.title=label+' · '+stop.title
  }
  $('muteGuide').hidden=!enabled
  $('walkMute').hidden=!enabled
  $('audioTime').textContent=track&&total?(state==='idle'?stamp(total):stamp(at)+' / '+stamp(total)):''
  $('audioTime').hidden=!track||!total
  seek.hidden=!track||!total||state==='idle'
  if(!seek.hidden){
   seek.max=total
   seek.value=at
   seek.setAttribute('aria-valuetext',stamp(at)+' of '+stamp(total))
  }
  $('audioStatus').textContent=state==='failed'?'Audio unavailable. The full story is still here.':!track&&state!=='idle'?'Device voice':''
  const description=track?.synthetic?'This recording uses a synthetic voice.':
   !track&&state!=='failed'?'Listen uses your device’s voice for this stop.':''
  if(note.textContent!==description)note.textContent=description
  note.hidden=!description
  const active=playing||state==='paused'
  section=active?(track?track.ends.findIndex(end=>end>at):sentences[line]?.section):-1
  highlight()
 }
 function cancel(){
  clearTimeout(auto)
  walkSound?.()
  cancelAnimationFrame(fade)
  ++token
  pendingSeek?.controller.abort()
  pendingSeek=null
  clip.onloadedmetadata=null
  clip.onended=clip.ontimeupdate=clip.ondurationchange=clip.onplaying=clip.onerror=null
  clip.pause()
  clip.loop=false
  if(utterance){
   utterance=null
   try{window.speechSynthesis.cancel()}catch{ /* The browser closed the speech service. */ }
  }
 }
 function stopAudio(){
  enabled=false
  cancel()
  releaseTrack()
  state='idle'
  paint()
 }
 function schedule(){
  clearTimeout(auto)
  const ready=()=>state==='ended'&&enabled&&$('continuous').checked&&!document.hidden&&
   !$('explore').open&&!$('layers').open&&!document.body.classList.contains('studio')
  if(ready())auto=setTimeout(()=>{if(ready())advance()},1800)
 }
 $('explore').addEventListener('close',schedule)
 $('layers').addEventListener('toggle',schedule)
 $('studio').addEventListener('click',stopAudio)
 document.addEventListener('visibilitychange',()=>{
  if(clip.loop&&enabled){
   if(document.hidden)clip.pause()
   else clip.play().catch(()=>{})
  }
  schedule()
 })
 function ended(){
  state='ended'
  paint()
  schedule()
 }
 function fail(){
  cancel()
  state='failed'
  enabled=false
  paint()
 }
 // A broken or unsupported recording still has the same, linked transcript.
 // On devices without native pause, resume at the current sentence.
 function speak(){
  try{
   const synth=window.speechSynthesis,voice=localEnglish(synth)
   if(!voice||!window.SpeechSynthesisUtterance){fail();return}
   const current=utterance=new SpeechSynthesisUtterance(sentences[line].text)
   current.voice=voice
   current.lang=voice.lang
   current.rate=.94
   current.onend=()=>{
    if(current!==utterance)return
    utterance=null
    if(++line===sentences.length)ended()
    else{paint();speak()}
   }
   current.onerror=()=>{if(current===utterance)fail()}
   synth.speak(current)
  }catch{fail()}
 }
 function fallback(){
  track=null
  sentences=paragraphs(stop).flatMap((p,section)=>p.split(/(?<=[.!?])\s+/).map(text=>({text,section})))
  line=0
  paint()
  speak()
 }
 function play(){
  const resume=state==='paused'
  cancel()
  enabled=true
  state='playing'
  if(!track){
   if(resume){paint();speak()}else fallback()
   return
  }
  const session=token
  if(!resume){
   releaseTrack()
   clip.volume=1
   clip.src=track.url
   clip.currentTime=0
  }
  clip.onended=()=>{if(token===session)ended()}
  clip.ontimeupdate=()=>{if(token===session)paint()}
  // Untimed readings get their own seek bar once the MP3 metadata arrives.
  clip.onplaying=clip.ondurationchange=()=>{
   if(token!==session||!Number.isFinite(clip.duration)||clip.duration<=0)return
   track.seconds=clip.duration
   paint()
  }
  paint()
  const unavailable=error=>{
   if(token!==session)return
   if(error.name==='NotAllowedError'){stopAudio();return}
   cancel()
   fallback()
  }
  clip.onerror=unavailable
  clip.play().catch(unavailable)
 }
 function toggle(){
  if(state!=='playing'){play();return}
  cancel()
  enabled=false
  state='paused'
  paint()
 }
 for(const b of buttons)b.onclick=toggle
 $('muteGuide').onclick=$('walkMute').onclick=stopAudio
 // Some static hosts send the full MP3 for a byte-range request. Chromium
 // then reports a seekable range of 0..0 and every seek restarts the track.
 // Keep the original play gesture and buffer only a track the visitor seeks.
 seek.oninput=async()=>{
  if(!track)return
  if(state==='ended'){clearTimeout(auto);state='paused';enabled=false}
  const at=+seek.value
  if(pendingSeek){pendingSeek.at=at;return}
  if(localTrack||!track.url.startsWith('scene/')||
     (clip.seekable.length&&clip.seekable.end(clip.seekable.length-1)>=at)){
   clip.currentTime=at
   paint()
   return
  }
  const request=pendingSeek={at,controller:new AbortController()}
  const session=token
  try{
   const response=await fetch(track.url,{signal:request.controller.signal,cache:'force-cache'})
   if(!response.ok)throw Error('Recording unavailable')
   const audio=await response.blob()
   if(session!==token)return
   localTrack=URL.createObjectURL(audio)
   clip.onloadedmetadata=()=>{
    clip.onloadedmetadata=null
    pendingSeek=null
    clip.currentTime=Math.min(request.at,clip.duration)
    paint()
    if(state==='playing')clip.play().catch(()=>{
     if(session===token){enabled=false;state='paused';paint()}
    })
   }
   clip.src=localTrack
   clip.load()
  }catch{
   if(session!==token)return
   pendingSeek=null
   paint()
   $('audioStatus').textContent='Could not skip ahead. Try again.'
  }
 }
 window.addEventListener('pagehide',stopAudio)
 return {
  highlight,stop:stopAudio,
  pause(){
   clearTimeout(auto)
   if(state==='playing')toggle()
  },
  visit(next){
   cancel()
   releaseTrack()
   stop=next
   track=recordings[stop.key]
   state='idle'
   if(enabled)play()
   else paint()
  },
  depart(walking){
   cancel()
   releaseTrack()
   state='idle'
   paint()
   if(enabled&&walking&&recordings.riverbank){
    // On the web the river shares the background mixer with the music.
    // The standalone tour keeps its own embedded river recording.
    if(walkSound)return walkSound(recordings.riverbank.url)
    clip.src=recordings.riverbank.url
    clip.loop=true
    clip.volume=0
    clip.play().catch(()=>{}) // Optional ambience. Never block the next chapter.
    const start=performance.now()
    function rise(now){
     clip.volume=.72*Math.max(0,Math.min(1,(now-start)/550))
     if(now-start<550)fade=requestAnimationFrame(rise)
    }
    fade=requestAnimationFrame(rise)
   }
  }
 }
}
