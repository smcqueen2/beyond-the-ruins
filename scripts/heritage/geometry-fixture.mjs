// Test the same local viewer modules and Three.js version used by build.mjs.
// The entry points below are project code. No submitted scene data is executed.
import {createRequire} from 'node:module'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
export const T = require('three')
const bundle = require('esbuild').buildSync({
  stdin:{
    contents:`
      export {arrises} from './arrises.js'
      export {dressJoinery,finishJoinery} from './carpentry.js'
      export {meadow} from './meadow.js'
      export {woodland} from './woodland.js'
      export {movePlants} from './plant-wind.js'
      export {recesses} from './recesses.js'
    `,
    resolveDir:import.meta.dirname
  },
  bundle:true, write:false, platform:'node', format:'cjs', external:['three']
})
const lib = {}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
export const {arrises,dressJoinery,finishJoinery,meadow,woodland,movePlants,recesses} = lib.exports
