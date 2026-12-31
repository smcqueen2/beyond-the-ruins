// Shared materials use Three's shader chunks. Mixing revisions across the
// two installs can break just one standalone viewer even when bundling works.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {legacy,readJSON,root} from './community/content.mjs'

const folder=id=>join(root,'castles',id,'threejs')
const notice=readFileSync(join(folder('ogmore'),'node_modules/three/LICENSE'),'utf8')
const version=readJSON(folder('ogmore'),'package.json').dependencies.three
assert.match(version,/^0\.\d+\.\d+$/,'Pin Three.js to an exact release')
for(const id of ['ogmore','coity']) {
  const dir=folder(id)
  const manifest=readJSON(dir,'package.json')
  const lock=readJSON(dir,'package-lock.json').packages
  const installed=join(dir,'node_modules/three')
  const {REVISION}=await import(pathToFileURL(join(installed,'build/three.module.js')))
  assert.equal(manifest.dependencies?.three ?? manifest.devDependencies?.three,version,id+' Three.js dependency')
  assert.equal(lock['node_modules/three'].version,version,id+' Three.js lockfile')
  assert.equal(readJSON(installed,'package.json').version,version,id+' needs npm run setup')
  assert.equal(REVISION,version.split('.')[1],id+' Three.js module')
}
for(const {id,preview} of legacy) {
  if(preview) assert.equal(readFileSync(join(folder(id),'THREE-LICENSE.txt'),'utf8'),notice,id+' Three.js notice')
}
console.log('Both viewer installs and Three.js notices match',version)
