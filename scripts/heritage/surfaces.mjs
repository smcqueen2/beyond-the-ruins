import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { courses } from './coursed.mjs'

const ogmore = fileURLToPath(new URL('../../castles/ogmore/threejs/', import.meta.url))
// Only these repository assets can be packaged. No authored file paths or remote URLs.
const sources = {
  stone:'old_stone_wall', slate:'roof_slates_03', timber:'medieval_wood',
  grass:'leafy_grass', earth:'stony_dirt_path', rock:'rock_pitted_mossy',
  plaster:'white_plaster_rough_01', sky:'kloppenheim_03_puresky'
}
const credits = JSON.parse(await readFile(join(ogmore,'assets/credits.json'),'utf8'))
export const surfaceCredits = Object.values(sources).map(name => credits.find(c => c.name === name))

export async function packSurfaces(out, includeCourses = true) {
  // The CLI also imports this module before setup has installed dependencies.
  const sharp = createRequire(join(ogmore, 'package.json'))('sharp')
  await mkdir(out, {recursive:true})
  // Frozen CC0 Old Stone Wall samples. Never derive geometry from a
  // future texture grade or codec. See pointing-reference.mjs.
  for (const [file,digest] of [
    ['pointing.bin','1a79170a4f700ec0b72aa4500e84f114fd8d1ab5cf007a2266784468a6ecce0c'],
    ['pointing-small.bin','33fdabd6674be7b8144697648d7edbb7d70cd54c76fa2b25119309773e58d6c9']
  ]) {
    const data = await readFile(new URL('./pointing/'+file,import.meta.url))
    assert.equal(data.length,192*192)
    assert.equal(createHash('sha256').update(data).digest('hex'),digest,file)
    await writeFile(join(out,file),data)
  }
  if (includeCourses) {
    // Generate once for a catalogue. Only views using this material request it.
    const width = 1280
    const {diffuse,normal} = courses(width)
    for (const [name,data] of [['coursed',diffuse],['coursed-n',normal]]) {
      for (const compact of [true,false]) {
        await sharp(data,{raw:{width,height:width,channels:3}})
          .resize(compact ? width/2 : width)
          .jpeg({quality:data===normal ? 86 : 84,chromaSubsampling:data===normal ? '4:4:4' : '4:2:0'})
          .toFile(join(out,name+(compact ? '-small' : '')+'.jpg'))
      }
    }
  }
  for (const [kind, name] of Object.entries(sources)) {
    const record = credits.find(c => c.name === name)
    for (const [file, meta] of Object.entries(record.files)) {
      assert([name+'-Diffuse.jpg',name+'-nor_gl.jpg',name+'-tonemapped.jpg'].includes(file))
      const bytes = await readFile(join(ogmore,'assets',file))
      assert.equal(bytes.length,meta.size,file)
      assert.equal(createHash('md5').update(bytes).digest('hex'),meta.md5,file)
      const normal = file.endsWith('-nor_gl.jpg')
      const path = kind + (normal ? '-n' : '')
      // The same two sets serve every opted-in site. Phones request only the small set.
      for (const compact of [true, false]) {
        const width = (kind === 'sky' ? 3072 : kind === 'stone' ? 2048 : 1024) / (compact ? 2 : 1)
        await sharp(bytes).resize({width,withoutEnlargement:true})
          .jpeg({quality:normal ? 90 : 86,chromaSubsampling:normal ? '4:4:4' : '4:2:0'})
          .toFile(join(out,path+(compact ? '-small' : '')+'.jpg'))
      }
    }
  }
}
