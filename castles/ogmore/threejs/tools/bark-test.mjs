import assert from 'node:assert/strict'
import * as T from 'three'
import { barkTexture } from '../src/bark.js'

// One map per viewer, sampled at the scale of that site's own limb UVs.
const map = barkTexture(T)
const { data, width, height } = map.image
assert.equal(data.byteLength, 256*256*4)
assert.equal(map.wrapS, T.RepeatWrapping)
assert.equal(map.wrapT, T.RepeatWrapping)
assert.equal(map.minFilter, T.LinearMipmapLinearFilter)
assert.equal(map.generateMipmaps, true)
assert.equal(map.colorSpace, T.SRGBColorSpace)
for (const [u,v] of [[.35,.42],[.29,.19]]) {
  const other = barkTexture(T,1/u,.73/v)
  assert.deepEqual(other.image.data,data)
  assert.ok(Math.abs(other.repeat.x*u-1)<1e-7)
  assert.ok(Math.abs(other.repeat.y*v-.73)<1e-7)
}
// The long axis of the fissures follows the limb. Check that the wrap
// seam is no harsher than a step within the bark at the same distance.
let across=0,along=0,seam=0
for (let y=0; y<height; y++) for(let x=0; x<width; x++) {
  const i=4*(x+y*width)
  const jump=Math.abs(data[i]-data[4*((x+1)%width+y*width)])
  across+=jump
  along+=Math.abs(data[i]-data[4*(x+((y+1)%height)*width)])
  if (x===width-1) seam+=jump
  assert.equal(data[i+3],255)
}
assert.ok(across>1.15*along)
assert.ok(seam*width<1.5*across)
console.log({width,height,along:along/width/height,across:across/width/height,seam:seam/height})
