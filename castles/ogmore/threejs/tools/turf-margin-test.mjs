import assert from 'node:assert/strict'
import * as T from 'three'
import {rainGround} from '../src/rain-ground.js'
import {turfMargin} from '../src/turf-margin.js'

function variant(lite,finish){
 const m=new T.MeshStandardMaterial({map:new T.Texture()})
 const s={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
 rainGround(m,new T.Texture(),{soil:'1.',lite,turfMargin:finish})
 m.onBeforeCompile(s)
 return {key:m.customProgramCacheKey(),shader:s.fragmentShader,uniforms:Object.keys(s.uniforms)}
}

for(const lite of [false,true]){
 const base=variant(lite),grass=variant(lite,turfMargin(lite))
 assert.notEqual(base.key,grass.key)
 assert.deepEqual(base.uniforms,grass.uniforms)
 assert.doesNotMatch(base.shader,/sod[A-Z]/)
 const src=grass.shader
 // Evaluate screen gradients before any pixel can skip the soil branch.
 assert.match(src,/vec2 sodStep=vec2\(dFdx\(earthWear\),dFdy\(earthWear\)\);[^{}]*if\(earthReach>/)
 assert.equal((src.match(/textureGrad\(map,/g)??[]).length,lite?0:2)
 assert.match(src,/mix\(moss,mud,tread\)\*sodLight,earthReach/)
 assert.ok(src.indexOf('tread=mix(tread,')<src.indexOf('earthPool=smoothstep('))
}
// Ogmore can simplify only the grass above an otherwise identical bed.
assert.notEqual(variant(false,turfMargin(true)).key,variant(false,turfMargin(false)).key)

// A bank of increasing wear across the path should face into the tread
// when viewed from either side, even in the reflected view. Undo the atlas
// V flip and check against the same physical slope under foreshortening.
for(const direction of [1,-1])for(const a of [0,.4,2.8,5.3])for(const span of [.001,.01,.1]){
 const x=.004*Math.cos(a),y=.004*Math.sin(a)
 const u=span*direction*Math.sin(a),v=-span*direction*Math.cos(a)
 const dx=3*x-4*y,dy=3*u-4*v
 const sx=dx*u-dy*x,sy=dx*v-dy*y,area=x*v-y*u
 const k=Math.sign(area)/Math.sqrt(sx*sx+sy*sy+64*area*area+1e-16)
 assert.ok(Math.abs(sy*k-3/Math.sqrt(89))<1e-6)
 assert.ok(Math.abs(-sx*k+4/Math.sqrt(89))<1e-6)
}
console.log('Turf margin, lightweight texture reads and 24 projected wear slopes passed.')
