// Build-time only. A guide edit must never leave an old recording speaking
// different words to the ones in the reading pane.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

export const recordings = JSON.parse(readFileSync(new URL('../docs/narration.json', import.meta.url), 'utf8'))
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
// Preserve boundaries for Ogmore's highlighting and Newcastle's short reading.
export const transcriptHash = parts => sha256(parts.map(p=>p.trim().replace(/\s+/gu,' ')).join('\n'))

export function hasNarration(id,key,parts) {
  const track = recordings[id]?.[key]
  return !!track && track.text === transcriptHash(parts)
}

export function narrationEnds(id,key) {
  return recordings[id]?.[key]?.ends
}
