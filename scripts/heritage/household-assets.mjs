import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ogmore = fileURLToPath(new URL('../../castles/ogmore/threejs/',import.meta.url))
const level = fileURLToPath(new URL('../wards/level.js',import.meta.url))

// As in wards/bundle.mjs, guard clothing is fitted in the local frame.
// Never import Ogmore's global terrain or require its embedded height map.
export const householdPlugin = {
  name:'local-household',
  setup(api) {
    api.onResolve({filter:/^\.\/land\.js$/}, args =>
      args.resolveDir === join(ogmore,'src') ? {path:level} : undefined)
  }
}

// Use the same four GLBs and accompanying notices as Ogmore. A combined
// build has already staged them by digest. Standalone previews lack the
// founding tours, so take the same bytes into the local viewer directory.
export async function householdAssets(out, shared) {
  const base = '../../castles/ogmore/threejs/'
  const notice = 'WATCHMAN-LICENSE.txt'
  const staged = shared && existsSync(join(out,base,notice))
  const manifest = {notice:staged ? base+notice : notice}
  if (staged) {
    const files = await readdir(join(out,base,'scene'))
    const probe = files.find(file => /^ward-steel-[a-f0-9]{16}\.jpg$/.test(file))
    if (!probe) throw Error('Missing staged armour light map')
    manifest.light = base+'scene/'+probe
  } else {
    // The extra dot keeps this name outside the contributor photo format.
    manifest.light = 'ward-steel.runtime.jpg'
    await copyFile(join(ogmore,notice),join(out,notice))
    await copyFile(join(ogmore,'assets','ward-steel.jpg'),join(out,manifest.light))
  }
  for (const role of ['walker','carrier','shepherd','watchman']) {
    const file = role+'.glb', source = join(ogmore,'assets',file)
    if (staged) {
      const hash = createHash('sha256').update(await readFile(source)).digest('hex')
      const path = base+'scene/'+role+'-'+hash.slice(0,16)+'.glb'
      if (!existsSync(join(out,path))) throw Error('Missing staged household model '+role)
      manifest[role] = path
    } else {
      await copyFile(source,join(out,file))
      manifest[role] = file
    }
  }
  return manifest
}
