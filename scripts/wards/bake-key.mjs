import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
export const hash=data=>createHash('sha256').update(data).digest('hex')
export async function key(id,scenePath){
  const files=[
    'castles/'+id+'/scene.mjs','castles/'+id+'/evidence/terrain/grid.json',
    ...['bake.mjs','bake-geometry.mjs','cycles.py','fabric.js','arches.js','props.js','tower.mjs','landscape.js','relief.mjs'].map(f=>'scripts/wards/'+f),
    ...['model.js','rig.json','architecture.js','masonry.js'].map(f=>'castles/ogmore/threejs/src/'+f)
  ]
  const hashes=await Promise.all(files.map(async f=>hash((await readFile(scenePath && f===files[0] ? scenePath : join(root,f),'utf8')).replaceAll('\r\n','\n'))))
  return hash(hashes.join(''))
}
