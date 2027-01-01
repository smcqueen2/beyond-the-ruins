import {localEnglish,narration} from '../narration/player.js'

// All strings are plain text. Narration uses the same paragraphs as the
// visitor, without speaking URLs or the controls that surround the reading.
export function spokenTitle(title){
  return /[.!?]$/.test(title) ? title : title+'.'
}

export function write(el,parts){
  el.replaceChildren(...parts.map(part=>{
    if(typeof part==='string')return part
    const a=document.createElement('a')
    a.textContent=part.text
    a.href=part.href
    a.target='_blank'
    a.rel='noopener noreferrer'
    a.title='Open source in a new tab'
    return a
  }))
}

export function caption(el,chapter,fallback,detail){
  const paragraphs=chapter?.paragraphs||[[fallback],[detail||'']]
  write(el.querySelector('p'),paragraphs[0])
  write(el.querySelector('.detail'),paragraphs[1]||[])
}

export function guideURL(key){
  return (window.WARD_ARCHIVE?window.WARD_ARCHIVE.home+'castles/'+window.WARD_ARCHIVE.site.id+'/threejs/':'')+'Guide.html#'+key
}

// The visitor opts in once. A missing or stale recording can still use an
// installed English voice. Never send historical text to a remote voice.
export function listening(site,archive,$,advance){
  const player=narration($('#narration'))
  const button=$('#listen'),enabled=$('#voices'),notice=$('#speech')
  let synth,current
  try{
    synth=window.speechSynthesis
    synth?.getVoices() // Some browsers populate the list asynchronously.
  }catch{ /* Recorded and timed readings still work. */ }
  function stop(){
    player.stop()
    notice.textContent=''
    if(current){
      current=null
      try{synth.cancel()}catch{ /* Speech may no longer be available. */ }
    }
  }
  function read(key,text){
    stop()
    const url=site.recordings?.includes(key)&&(archive?archive.recordings?.[key]:
      '../../../assets/narration/'+site.id+'/'+key+'.mp3')
    button.hidden=enabled.disabled=!url&&!synth
    button.textContent=enabled.checked?'Mute':'Listen'
    button.title=enabled.checked?'Mute tour narration':url?'Listen to the synthetic Storyteller recording':'Listen using an installed English voice'
    button.setAttribute('aria-pressed',String(enabled.checked))
    if(!enabled.checked)return advance()
    // Leave a short beat at the end of a spoken stop before the camera moves.
    const ended=()=>advance(1100)
    function unavailable(){
      notice.textContent='Narration unavailable. You can read this stop above.'
      advance()
    }
    function fallback(){
      try{
        const voice=localEnglish(synth)
        if(!voice)return unavailable()
        const item=current=new SpeechSynthesisUtterance(text)
        item.voice=voice
        item.lang=voice.lang
        item.onend=()=>{if(current===item){current=null;ended()}}
        item.onerror=()=>{if(current===item){current=null;unavailable()}}
        synth.speak(item)
      }catch{
        current=null
        unavailable()
      }
    }
    if(url)player.play(url,ended,fallback)
    else fallback()
  }
  return {read,stop,get busy(){return player.busy||!!current}}
}
