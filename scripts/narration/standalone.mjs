import {readFileSync} from 'node:fs'
import {hasNarration,narrationEnds} from '../narration.mjs'
import {readings} from './chapters-build.mjs'

// Coity and Newcastle each ship a single offline HTML. Keep their recordings
// in one separate assignment so the hosted JS can use the shared MP3s.
export function standaloneNarration(id,chapters) {
  const tracks = {}
  for (const {key,parts} of readings(chapters)) {
    if (!hasNarration(id,key,parts)) continue
    const ends = narrationEnds(id,key)
    // Newcastle's last two paragraphs are only read in the expanded panel.
    if (id==='newcastle' && (ends?.length!==parts.length || !(ends.at(-3)>0))) continue
    const file = new URL(`../../assets/narration/${id}/${key}.mp3`,import.meta.url)
    tracks[key] = {url:'data:audio/mpeg;base64,'+readFileSync(file,'base64')}
    if (id==='newcastle') tracks[key].shortEnd = ends.at(-3)
  }
  return 'window.TOUR_NARRATION='+JSON.stringify(tracks)+';\n'
}

export function hostedNarration(id,bundle) {
  // Older offline viewers have no narration assignment.
  return bundle.replace(/^window\.TOUR_NARRATION=(\{[^\n]*\});$/m,(_,json)=>{
    const tracks = JSON.parse(json)
    for (const [key,track] of Object.entries(tracks)) {
      track.url = `../../../assets/narration/${id}/${key}.mp3`
    }
    return 'window.TOUR_NARRATION='+JSON.stringify(tracks)+';'
  })
}
