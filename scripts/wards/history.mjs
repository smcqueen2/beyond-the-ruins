import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Narrative is a separate input to the reader and viewer, never to Cycles.
export function history(moduleURL) {
  const text = readFileSync(new URL('guide.md', moduleURL), 'utf8').replaceAll('\r\n', '\n')
  const result = Object.create(null)
  for (const section of text.trim().split(/^## /m)) {
    if (!section.trim()) continue
    const [key, ...paragraphs] = section.trim().split('\n')
    assert(/^[a-z0-9-]+$/.test(key) && !(key in result), 'Expected a unique ## stop-id in ' + moduleURL)
    result[key] = paragraphs.join(' ').trim()
  }
  return result
}
