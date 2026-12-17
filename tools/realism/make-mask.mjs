// Make colour-independent surface data from the credited Ogmore CC0 sources.
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const base = new URL('../../castles/ogmore/threejs/', import.meta.url)
const sharp = createRequire(new URL('package.json', base))('sharp')
const credits = JSON.parse(await readFile(new URL('assets/credits.json', base)))
const size = 512
async function channel(name, blur = 0) {
  const file = name + '-Diffuse.jpg'
  const bytes = await readFile(new URL('assets/' + file, base))
  assert.equal(createHash('md5').update(bytes).digest('hex'),
    credits.find(c => c.name === name).files[file].md5, file)
  const image = sharp(bytes).greyscale().resize(size, size)
  if (blur) image.blur(blur)
  const pixels = await image.raw().toBuffer()
  // Fit each source to a common numeric interval. No lighting or joints.
  const sorted = Buffer.from(pixels).sort()
  const percentile = p => sorted[Math.floor(p * pixels.length)]
  const mid = percentile(.5)
  const scale = 196 / (percentile(.98) - percentile(.02))
  return pixels.map(v => Math.min(255, Math.max(0, Math.round(128 + (v - mid) * scale))))
}
const rock = await channel('rock_pitted_mossy')
const lime = await channel('white_plaster_rough_01')
const beds = await channel('rock_pitted_mossy', 6)
const data = Buffer.alloc(size * size * 3)
for (let i = 0; i < rock.length; i++) {
  data[3*i] = rock[i]
  data[3*i+1] = lime[i]
  data[3*i+2] = beds[i]
}
const raw = { width:size, height:size, channels:3 }
const target = new URL('mineral-mask.webp', import.meta.url)
if (process.argv.includes('--check')) {
  const actual = await sharp(await readFile(target)).raw().toBuffer()
  assert(actual.equals(data), 'Mask differs from the credited inputs and generator')
  console.log('Verified all mask channels')
} else {
  await writeFile(target, await sharp(data, { raw }).webp({ lossless:true }).toBuffer())
}
