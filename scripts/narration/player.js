// Do not let the browser send a transcript to a remote, default voice.
export function localEnglish(synth) {
  try {
    const voices = synth?.getVoices().filter(v=>v.localService && /^en(-|$)/i.test(v.lang))
    return voices?.find(v=>v.lang.toLowerCase()==='en-gb') || voices?.[0]
  } catch { return undefined }
}

// Reuse the viewer's audio element so the sound mix can follow its paused
// state. Assign the URL only in response to a request to listen.
export function narration(audio) {
  let current
  function stop() {
    if (!current) return
    clearTimeout(current.timer)
    current = null
    audio.onended = audio.onerror = audio.ontimeupdate = null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
  function play(url,onEnd,onFail,endTimeSeconds=Infinity) {
    stop()
    if (!audio || !url) return onFail(Error('Recording unavailable'))
    const clip = current = {time:0}
    // A new stop can cancel a pending play() promise or a queued callback.
    function finish(callback,error) {
      if (current!==clip) return
      stop()
      callback(error)
    }
    const fail = error=>finish(onFail,error)
    // Some devices never reject play() if loading or playback stalls.
    function watch() {
      clearTimeout(clip.timer)
      clip.timer = setTimeout(()=>fail(Error('Recording stalled')),15000)
    }
    audio.onended = ()=>finish(onEnd)
    audio.onerror = ()=>fail(audio.error || Error('Recording unavailable'))
    audio.ontimeupdate = ()=>{
      if (current!==clip) return
      if (audio.currentTime>=endTimeSeconds) return finish(onEnd)
      if (audio.currentTime>clip.time) {
        clip.time = audio.currentTime
        watch()
      }
    }
    watch()
    try {
      audio.src = url
      audio.play()?.catch(fail)
    } catch (error) {
      fail(error)
    }
  }
  return {play,stop,get busy(){return !!current}}
}
