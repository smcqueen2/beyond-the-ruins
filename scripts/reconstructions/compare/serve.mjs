import {access} from 'node:fs/promises'
import {join} from 'node:path'
import {root} from '../../community/content.mjs'
import {serve} from '../../community/server.mjs'

const folder = join(root, '_build/overnight-preview')
const path = '/castle-review/compare.html'
await access(join(folder, path))
const server = await serve(folder, Number(process.env.PORT || 8920))
console.log('Local castle review at http://127.0.0.1:'+server.address().port+path)
