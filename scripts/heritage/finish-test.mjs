import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

// Exercise the material factory against the installed Three.js shaders,
// without a browser, image decoder, network or site-specific assets.
const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{contents:"export {castleFinish} from './finish.js'",resolveDir:import.meta.dirname},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
const library = {}
class TextureLoader {
  async loadAsync() { return new T.Texture() }
}
new Function('module','require','document','fetch',bundle.outputFiles[0].text)(
  library,id=>id==='three' ? {...T,TextureLoader} : require(id),
  {body:{hasAttribute:()=>false}},async path=>{
    if (path==='surfaces/pointing.bin') return {ok:true,arrayBuffer:async()=>new ArrayBuffer(192*192)}
    assert.equal(path,'surfaces/pointing-small.bin')
    return {ok:false}
  })

const minerals = ['stone','coursed','dressing','facing','plaster']
const finishes = [...minerals,'slate','timber','glass','metal']
for (const [fabric,mobile] of [[true,false],[true,true],[false,false]]) {
  const finish = await library.exports.castleFinish(finishes.map(material=>({material})),mobile,null,null,fabric)
  assert.equal(typeof finish.joints,fabric && !mobile ? 'function' : 'undefined')
  for (const name of finishes) {
    const material = finish.make(name,'#eee3ce')
    const physical = fabric && !mobile && minerals.includes(name)
    assert.equal(!!material.isMeshPhysicalMaterial,physical,name)
    if (physical) {
      assert(material.diffuseRoughness>0 && material.diffuseRoughness<=1)
      assert.equal(material.diffuseRoughnessMap,null)
    }
    const shader = {...T.ShaderLib[physical ? 'physical' : 'standard'],uniforms:{}}
    material.onBeforeCompile(shader)
    const fragment = shader.fragmentShader
    if (name==='glass') assert(fragment.includes('vec3 ray = reflect(sight,paneNormal)'))
    if (name==='metal') assert.match(fragment,/float oxide =[^]*metalnessFactor = mix/)
    // Only the walls with mapped joints have a recessed bed. Individual
    // cut stones have real edges and must never acquire a second pattern.
    const bedded = name==='stone' || name==='coursed'
    assert.equal(fragment.includes('float recess = nearStone*stoneRelief*shoulder'),bedded,name)
    if (bedded) {
      assert(fragment.includes('float shoulder = 4.*joint*(1.-joint)'))
      assert(fragment.includes('diffuseColor.rgb *= (1.-recess)'))
      assert.equal(fragment.match(/texture2D\(normalMap,/g)?.length,2)
      assert.equal(fragment.match(/texture2D\(map,/g)?.length,2)
    }
    if (!['stone','coursed','facing'].includes(name)) continue
    assert.equal(fragment.includes('float moss = ruin*exposure'),fabric)
    assert.equal(fragment.includes('float coat ='),fabric && name!=='coursed')
    assert.equal(fragment.includes('material.diffuseRoughness *='),fabric)
    assert.deepEqual(Object.keys(shader.uniforms).sort(),name==='coursed' ? ['grit','ruin'] : ['ruin'])
    finish.era('present')
    assert.equal(shader.uniforms.ruin.value,1)
    finish.era('past')
    assert.equal(shader.uniforms.ruin.value,0)
  }
}
console.log('PASS mineral light response, material hooks, phase masks and compact fallbacks')
