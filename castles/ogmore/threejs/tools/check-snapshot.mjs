import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const entries = (await readFile('SHA256SUMS', 'utf8')).trimEnd().split(/\r?\n/)
for (const entry of entries) {
  const [expected, path] = entry.split('  ')
  const digest = createHash('sha256').update(await readFile(path)).digest('hex')
  assert.equal(digest, expected, 'Checksum mismatch for ' + path)
}
console.log('Verified ' + entries.length + ' snapshot files.')
