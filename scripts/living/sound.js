import {sinceStrike} from './forge-clock.mjs'

// Each web viewer provides a slot in its own settings panel. Standalone
// downloads have no neighbouring audio library and must work disconnected.
export function castleSound(groups,enabled,{base='../../../assets/audio/',toolbar}={}){
  const panel=document.getElementById?.('castle-sound')
  if(!panel||!window.AudioContext||window.WARD_ARCHIVE||!/^https?:$/.test(location.protocol))return
  const settings=panel.closest('details')
  const button=document.createElement('button')
  button.type='button'
  button.id='sound-toggle'
  button.setAttribute('aria-label','Background sound')
  button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 4L5.5 9H2v6h3.5l5.5 5z"/>
    <path class="muted-icon" d="M16 9.5l5 5m0-5l-5 5"/>
    <path class="playing-icon" d="M15.5 8a6 6 0 0 1 0 8M18.5 5a10 10 0 0 1 0 14"/>
  </svg>`
  if(toolbar)toolbar.append(button)
  else settings.before(button)
  const row=(id,label,volume)=>`
    <label><input type="checkbox" id="castle-${id}" autocomplete="off">${label}</label>
    <input id="${id}-volume" type="range" min="0" max="100" value="${volume}" aria-label="${label} volume" disabled>`
  panel.innerHTML=`
    <style>
      #sound-toggle{color:var(--gold);border-radius:50%}
      #sound-toggle[aria-pressed=true]{background:var(--gold);color:#102522}
      #sound-toggle[aria-pressed=true] .muted-icon,#sound-toggle[aria-pressed=false] .playing-icon{display:none}
      #sound-toggle:focus-visible{outline:2px solid white;outline-offset:1px}
      #castle-sound{display:grid;grid-template-columns:auto minmax(68px,1fr);align-items:center;
        gap:0 14px;flex:none;padding:8px 0 12px;border-block:1px solid #ffffff38;color:#fff6e1}
      #castle-sound label{display:flex;align-items:center;gap:8px;min-height:40px;font:14px/1.25 system-ui;cursor:pointer}
      #castle-sound input{accent-color:var(--gold);cursor:pointer;margin:0}
      #castle-sound input[type=checkbox]{width:18px;height:18px}
      #castle-sound input[type=range]{width:100%;min-width:0;height:36px}
      #castle-sound input:disabled{opacity:.55;cursor:default}
      #castle-sound input:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
      #castle-sound small{grid-column:1/-1;margin-top:6px;font:13px/1.45 system-ui;color:#d4dbd5}
      #castle-sound small:empty{margin:0}
    </style>
    ${row('music','Folk music',35)}
    ${enabled?row('ambience','Ambience',45):''}
    <small role="status"></small>
    <audio id="castle-score" preload="none" loop hidden></audio>`
  panel.hidden=false
  const get=id=>panel.querySelector('#'+id)
  const music=get('castle-music'),ambience=get('castle-ambience')
  const layers=[music,ambience].filter(Boolean)
  const volume=get('music-volume'),level=get('ambience-volume')
  const score=get('castle-score'),notice=panel.querySelector('[role=status]')
  const narration=document.getElementById('narration')
  let synth
  try{ synth=window.speechSynthesis }catch{ /* Recorded guides still work. */ }
  const smith=groups.find(g=>g.plan.kind==='smith')
  const horses=groups.filter(g=>g.plan.horse)
  const voices=groups.filter(g=>g.plan.guest)
  const hint=enabled?'Ambience follows the household in the rebuilt castle.':''
  notice.textContent=hint
  let ctx,master,song,life,crowd,loop,watch,ducked,release
  let walkUrl,walk
  let occupied=false,camera,lastTime,horseIn=9
  const samples=new Map()

  function gain(output,value=0){
    const node=ctx.createGain()
    node.gain.value=value
    node.connect(output)
    return node
  }
  function fade(node,value,seconds=.06){
    node.gain.setTargetAtTime(value,ctx.currentTime,seconds)
  }
  // Lower both layers together, leaving the visitor's mix and playback intact.
  function duck(){
    const recording=narration&&!narration.loop&&!narration.paused&&!narration.ended&&
      !narration.error&&narration.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA
    const speaking=!!(recording||synth?.speaking&&!synth.paused)
    if(speaking===ducked)return
    ducked=speaking
    fade(master,speaking ? .55 : 1,speaking ? .045 : .38)
  }
  function unlock(){
    if(!ctx){
      ctx=new AudioContext()
      master=gain(ctx.destination,1)
      song=gain(master)
      life=gain(master)
      crowd=gain(life)
      for(const event of ['playing','waiting','pause','ended','emptied','error']){
        narration?.addEventListener(event,duck)
      }
    }
    return ctx.resume()
  }

  async function sample(name,url=base+name+'.mp3'){
    if(samples.has(name))return
    samples.set(name,null)
    try{
      const response=await fetch(url)
      if(!response.ok)throw Error()
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
      samples.set(name,buffer)
      if(name==='court'||name==='walk')mix()
    }catch{
      samples.delete(name)
      if(name!=='walk')notice.textContent='Some castle sounds could not load. Switch ambience off and on to retry.'
    }
  }
  function playLoop(buffer,output){
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.loop=true
    source.connect(output)
    source.start()
    return source
  }
  // Ogmore's river accompanies a narrated walk even without the household.
  // Keep it below the music and recheck the walk after an asynchronous load.
  function mixWalk(musicGain){
    if(walkUrl&&(musicGain||ambience?.checked)){
      const buffer=samples.get('walk')
      if(!buffer)return sample('walk',walkUrl)
      if(!walk){
        const channel=gain(master)
        walk={channel,source:playLoop(buffer,channel)}
      }
      // Retain the listener's ambience level even when the courtyard is off.
      const water=level ? .55*level.value/100 : .25
      const ceiling=musicGain ? .7*musicGain : .25
      fade(walk.channel,Math.min(.25,water,ceiling),.15)
    }else if(walk){
      fade(walk.channel,0,.035)
      walk.source.stop(ctx.currentTime+.2)
      walk=null
    }
  }
  let player,retry
  // A browser may reject play() or leave resume() pending until a gesture.
  // Keep music selected in either case. A first tap on Mute must stay quiet.
  function waitForGesture(){
    retry?.abort()
    retry=new AbortController()
    const resume=event=>{
      if(!event.isTrusted||document.hidden||document.querySelector('#analytics-dialog[open]')||button.contains(event.target)||
        music.labels[0].contains(event.target))return
      toggle(music)
    }
    for(const type of ['pointerup','keydown','click']){
      document.addEventListener(type,resume,{capture:true,signal:retry.signal})
    }
    return retry
  }
  function musicError(){
    music.checked=false
    score.pause()
    mix()
    notice.textContent='Music unavailable. Select it again to retry.'
  }
  score.onerror=musicError
  function playMusic(){
    if(!player){
      player=ctx.createMediaElementSource(score)
      player.connect(song)
    }
    if(!score.src||score.error)score.src=base+'folk.mp3'
    return score.play()
  }
  function mix(){
    const active=layers.some(box=>box.checked)
    button.setAttribute('aria-pressed',String(active))
    button.title=active?'Mute background sound':'Play background sound'
    volume.disabled=!music.checked
    if(!music.checked||document.hidden)retry?.abort()
    if(level)level.disabled=!ambience.checked
    if(!ctx)return
    const audible=ambience?.checked&&occupied
    const musicGain=music.checked?volume.value/100:0
    fade(song,musicGain)
    fade(life,audible?level.value/100:0)
    mixWalk(musicGain)
    clearTimeout(release)
    if(audible&&!loop&&samples.get('court')){
      loop=playLoop(samples.get('court'),crowd)
    }else if(!audible){
      // Reuse the same source if the visitor switches back during the fade.
      release=setTimeout(()=>{
        loop?.stop()
        loop=null
        if(!music.checked&&!ambience?.checked)ctx.suspend().catch(()=>{})
      },350)
    }
    if(!document.hidden&&active){
      duck()
      // Device voices have no media element and may speak without another draw.
      if(synth)watch??=setInterval(duck,150)
    }else{
      clearInterval(watch)
      watch=null
    }
  }
  async function toggle(box){
    notice.textContent=hint
    if(!box.checked){
      if(box===music)score.pause()
      mix()
      return
    }
    let attempt
    try{
      // Resume and start the media element within the same user gesture.
      let ready=unlock()
      if(box===music){
        attempt=waitForGesture()
        ready=Promise.all([ready,playMusic()])
      }
      else{
        sample('court')
        if(horses.length)sample('horse')
        if(smith)sample('anvil')
        if(occupied)position()
      }
      mix()
      await ready
      attempt?.abort()
    }catch(error){
      if(box===music){
        if(attempt?.signal.aborted)return
        if(attempt&&error.name==='NotAllowedError'){
          notice.textContent='Interact with the tour to start the music.'
          return
        }
        return musicError()
      }
      box.checked=false
      mix()
      notice.textContent='Sound unavailable. Select it again to retry.'
    }
  }
  // The shortcut remembers a custom mix for this visit. Clearing both
  // checkboxes in Settings makes the next press start both layers again.
  let restore=layers,chosen=false
  button.onclick=()=>{
    chosen=true
    const playing=layers.filter(box=>box.checked)
    if(playing.length)restore=playing
    for(const box of restore){
      box.checked=!playing.length
      toggle(box)
    }
  }
  for(const box of layers)box.onchange=()=>{
    chosen=true
    restore=layers
    toggle(box)
  }
  mix()
  volume.oninput=mix
  if(level)level.oninput=mix
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      score.pause()
      ctx?.suspend().catch(()=>{})
    }else if(music.checked){
      toggle(music)
    }else if(ambience?.checked){
      ctx?.resume().catch(()=>{})
    }
    mix()
  })

  // Manoeuvring around the courtyard changes the balance. Off-screen
  // sound is intentional. Measure from the nearest relevant group in metres.
  function distance(group){
    return camera.position.distanceTo(group.bounds.center)
  }
  function nearest(list){
    let best
    for(const entry of list)if(!best||distance(entry)<distance(best))best=entry
    return best
  }
  let previousRange
  function position(){
    const range=distance(nearest(voices)||groups[0])
    if(Math.abs(range-previousRange)<.2)return
    previousRange=range
    fade(crowd,.46/(1+(range/26)**2),.22)
  }
  function cue(name,group,amount,rate){
    const buffer=samples.get(name)
    if(!buffer||amount<.007)return
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.playbackRate.value=rate
    const speaker=gain(life,amount)
    if(ctx.createStereoPanner){
      const offset=group.bounds.center.clone().sub(camera.position).normalize()
      const pan=ctx.createStereoPanner()
      pan.pan.value=.75*offset.applyQuaternion(camera.quaternion.clone().invert()).x
      source.connect(pan).connect(speaker)
    }else source.connect(speaker)
    source.start()
  }
  function update(view,time,visible,tracking){
    camera=view
    const dt=time-lastTime
    lastTime=time
    if(occupied!==visible){
      occupied=visible
      mix()
    }
    if(!ambience?.checked||!ctx||!occupied||document.hidden)return
    position()
    // No duplicate strikes on a still frame, time jumps or tab resume.
    if(!(dt>0&&dt<.5))return
    if(smith&&sinceStrike(time)<dt&&!smith.blocked.includes(tracking)){
      cue('anvil',smith,.23/(1+(distance(smith)/15)**2),.81+.06*Math.random())
    }
    const horse=nearest(horses)
    if(horse&&distance(horse)<38&&!horse.blocked.includes(tracking)){
      horseIn-=dt
      if(horseIn<=0){
        cue('horse',horse,.49/(1+(distance(horse)/18)**2),.92+.1*Math.random())
        horseIn=48+Math.random()*45
      }
    }
  }
  update.startTour=()=>{
    if(chosen)return
    chosen=true
    music.checked=true
    if(document.hidden)mix()
    else toggle(music)
  }
  update.walkSound=url=>{
    if(walkUrl===url)return
    walkUrl=url
    mix()
  }
  update.stop=()=>{
    chosen=true
    walkUrl=undefined
    for(const box of layers)box.checked=false
    score.pause()
    mix()
  }
  return update
}
