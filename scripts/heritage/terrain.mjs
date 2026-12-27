import assert from 'node:assert/strict'
import { readFile, writeFile, lstat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkTerrain } from './model.mjs'

// Read an ESRI ASCII Grid in projected metres. Both the input and generated
// height arrays run from north to south, west to east, at cell centres.
export function cropTerrain(ascii, {crs, east, north, size, step, datum, source, licence}) {
  const rows = ascii.trim().split(/\r?\n/)
  const fields = Object.create(null)
  let i = 0
  while (/^[a-z]/i.test(rows[i]?.trim() || '')) {
    const [name,value,...extra] = rows[i++].trim().split(/\s+/)
    assert(!extra.length && Number.isFinite(Number(value)), 'Invalid ASCII Grid header')
    fields[name.toLowerCase()] = Number(value)
  }
  const {ncols:w, nrows:h, cellsize:cell, nodata_value:noData} = fields
  const x0 = fields.xllcenter ?? (fields.xllcorner + cell/2)
  const y0 = (fields.yllcenter ?? (fields.yllcorner + cell/2)) + (h-1)*cell
  assert(cell > 0 && Number.isFinite(x0) && Number.isFinite(y0) &&
    Number.isInteger(w) && w > 1 && Number.isInteger(h) && h > 1 &&
    w*h <= 10_000_000 && h === rows.length - i, 'Provide a small projected ASCII Grid with ncols, nrows, cellsize and a lower left origin')
  assert(Number.isInteger(size) && size >= 3 && size <= 257 && size % 2 === 1 &&
    step > 0 && [east,north,step].every(Number.isFinite), 'Choose an odd size from 3–257, a centre in metres and positive spacing')
  const cache = new Map()
  function row(j) {
    if (!cache.has(j)) {
      const nums = rows[j+i].trim().split(/\s+/).map(Number)
      assert.equal(nums.length, w, 'Wrong column count in row ' + j)
      cache.set(j,nums)
    }
    return cache.get(j)
  }
  function sample(x,y) {
    const a = (x-x0)/cell, b = (y0-y)/cell
    assert(a >= 0 && b >= 0 && a <= w-1 && b <= h-1, 'Requested crop extends outside the elevation raster')
    const left = Math.floor(a), top = Math.floor(b)
    const dx = a-left, dy = b-top
    const mix = (u,v,t) => t === 0 ? u : u+(v-u)*t
    function across(j) {
      const r = row(j)
      const z = [r[left],r[Math.ceil(a)]]
      assert(z.every(v => Number.isFinite(v) && v !== noData), 'Missing elevation in crop. Choose a valid area or use flat ground.')
      return mix(z[0],z[1],dx)
    }
    return mix(across(top),across(Math.ceil(b)),dy)
  }
  const height = datum ?? sample(east,north)
  const half = (size-1)/2, heights = []
  for (let j=0; j<size; j++) for (let k=0; k<size; k++)
    heights.push(Number((sample(east+(k-half)*step, north+(half-j)*step)-height).toFixed(3)))
  return checkTerrain({size,step,heights,crs,east,north,datum:height,source,licence})
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input,out,crs,east,north,size,step,source,licence,datum] = process.argv.slice(2)
  assert(licence && input && out && process.argv.length <= 12,
    'Usage: node scripts/heritage/terrain.mjs input.asc sites/<id>/terrain.json EPSG:code east north size step "source" "licence" [datum]')
  const stat = await lstat(input)
  assert(stat.isFile() && stat.size < 96*1024*1024, 'Use a local ASCII Grid smaller than 96 MiB')
  const grid = cropTerrain(await readFile(input, 'utf8'), {
    crs,east:+east,north:+north,size:+size,step:+step,source,licence,
    datum:datum === undefined ? undefined : +datum
  })
  await writeFile(out, JSON.stringify(grid)+'\n', {flag:'wx'})
  console.log('Wrote ' + out + '. Set "terrain": true in scene.json and check model contacts against the new surface.')
}
