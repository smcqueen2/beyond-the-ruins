import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {build}=require('esbuild')
const T=require('three')
const dir=fileURLToPath(new URL('./',import.meta.url))
const result=await build({absWorkingDir:dir,entryPoints:['daylight.js'],bundle:true,write:false,
  nodePaths:[fileURLToPath(new URL('../../castles/ogmore/threejs/node_modules',import.meta.url))],
  platform:'node',format:'esm',minify:true})
const {envelope,skylight,cover}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const n=72,count=12
const box=(x,y,z,w,h,d)=>({geometry:new T.BoxGeometry(w,h,d).translate(x,y,z)})
const buildings=[box(0,-.5,0,20,1,20),box(-4,5,0,1,10,9),box(4,5,0,1,10,9),
  box(0,5,-4,9,10,1),box(0,5,4,9,10,1)]
const grid=envelope(buildings,n)
const volume=skylight(grid,count)
const index=(x,z)=>Math.floor((z-grid.z0)/grid.dz)*n+Math.floor((x-grid.x0)/grid.dx)
const sample=(x,z,k)=>volume[k*n*n+index(x,z)]
assert.equal(grid.field[index(0,0)],0)
assert.equal(grid.field[index(-4,1)],10)
assert.equal(grid.field[index(4,-1)],10)
assert.equal(grid.field[index(-15,15)],-Infinity)
assert.ok(sample(0,0,3)<sample(0,0,6))
assert.ok(sample(0,0,3)<sample(11,11,3))
assert.equal(sample(0,0,count-1),255)
assert.deepEqual(volume,skylight(envelope(buildings.reverse(),n),count))
const roofed=envelope([...buildings,box(0,7,0,9,.5,9)],n)
assert.equal(cover(grid,{x:0,y:2,z:0}),0)
assert.equal(cover(roofed,{x:0,y:2,z:0}),1)
assert.equal(cover(roofed,{x:0,y:8,z:0}),0)
assert.equal(cover(roofed,{x:29,y:2,z:0}),0)
console.log('Skylight passed. Enclosed, open and overhead samples',sample(0,0,3),sample(11,11,3),sample(0,0,count-1))
