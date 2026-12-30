import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Vector3} from 'three'

// A ray sampled from the depth buffer must return to the same texel in
// both the broad search and refinement. Exercise the offsets for the
// landscape and portrait reading panels and the unobstructed free camera.
const source=await readFile(new URL('../src/finish.js',import.meta.url),'utf8')
const puddle=source.slice(source.indexOf('vec3 puddle('),source.indexOf('${exposureShader}'))
assert.match(puddle,/centre=\.5-scale\*projectionInv\[3\]\.xy/)
assert.equal(puddle.match(/st=centre\+scale\*q\.xy/g)?.length,3)
let checked=0
for(const [width,height,x,y,zoom] of [
  [1152,720,-.105,.045,.84],[960,540,-.18,.045,.84],[390,844,0,.134,.59],
  [360,640,0,.236,.52],[1280,800,0,0,1]
]){
  const camera=new PerspectiveCamera(48,width/height,.13,2350)
  camera.zoom=zoom
  camera.setViewOffset(width,height,width*x,height*y,width,height)
  const inv=camera.projectionMatrixInverse,e=inv.elements
  const sx=.5/e[0],sy=.5/e[5],cx=.5-sx*e[12],cy=.5-sy*e[13]
  for(const u of [.015,.21,.57,.94])for(const v of [.07,.33,.74,.988]){
    for(const distance of [.14,1.6,11,24,90]){
      const depth=new Vector3(0,0,-distance).applyMatrix4(camera.projectionMatrix).z
      const p=new Vector3(2*u-1,2*v-1,depth).applyMatrix4(inv)
      const errorX=width*(cx+sx*p.x/-p.z-u)
      const errorY=height*(cy+sy*p.y/-p.z-v)
      assert.ok(Math.hypot(errorX,errorY)<1e-7)
      checked++
    }
  }
}
console.log(checked,'puddle rays returned to the same screen coordinates across five lens settings.')
