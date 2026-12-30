import assert from 'node:assert/strict'
import { heightAt, planting } from './groves.mjs'
import { tracks } from './tracks.mjs'

// Diagonal courses have opposing slopes. Keep the roots on the same
// triangles as the viewer, including near the edge of each square.
const terrain = {step:1,size:101,heights:Array.from({length:101*101},(_,i)=>i%2 ? .4 : 0)}
assert.ok(Math.abs(heightAt(terrain,.25,-.25)-.2)<1e-8)
assert.ok(Math.abs(heightAt(terrain,.75,-.5)-.3)<1e-8)
assert.equal(heightAt(terrain,51,0),-Infinity)
const groves = [[0,0,43,7],[14,0,30,8],[-21,5,27,7],[0,0,29,5]]
const views = [{eye:[-50,-7,2],look:[50,-7,2]}]
const parts = [
  {material:'water',at:[22,0,0],size:[21,90,2],phase:'past'},
  {material:'stone',at:[-19,0,0],size:[8,50,16],phase:'present'},
  {material:'path',at:[0,8,0],size:[100,4,1],rotate:45},
]
const trees = planting(terrain,groves,views,parts,false)
const phone = planting(terrain,groves,views,parts,true)
assert(trees.length>15 && phone.length>10)
assert.deepEqual(planting(terrain,groves,views,parts,false),trees)
const mobileSeeds = new Set(phone.map(r=>r[4]))
assert.deepEqual(trees.filter(r=>mobileSeeds.has(r[4])),phone)
for (const [i,[x,y,z,h]] of trees.entries()) {
  assert.equal(z,heightAt(terrain,x,y))
  assert(Math.abs(y+7)>=.8*h+3)
  assert(Math.abs(x-22)>10.5 || Math.abs(y)>45)
  assert(Math.abs(x+19)>=4+h*.46 || Math.abs(y)>=25+h*.46)
  assert(Math.abs(y-8-x)>Math.SQRT2*2)
  for (const [a,b,,k] of trees.slice(0,i)) assert(Math.hypot(a-x,b-y)>=.155*(k+h))
}

// A T-junction across eras and a pitched, diagonal track. Where a route
// does not exist in one era, its coverage must never cross into that era.
const path = (at,size,phase,rotate=0,pitch=0)=>({at,size,phase,rotate,pitch,material:'path'})
for (const compact of [false,true]) {
  const paths = [
    path([0,0,1],[22,3,.17],'past'), path([0,0,1],[3,18,.17],'present'),
    path([33,0,1],[22,3,1],'both',45,21)
  ]
  const {field,n,x0,y0,width} = tracks(paths,compact)
  assert(field.length===2*n*n && n<=(compact ? 512 : 896))
  const read = (x,y) => {
    const i = Math.floor((x-x0)*n/width), j = Math.floor((y0-y)*n/width)
    const k = 2*(i+j*n)
    return [field[k],field[k+1]]
  }
  assert.deepEqual(read(0,0),[255,255])
  assert.deepEqual(read(5,0),[255,0])
  assert.deepEqual(read(0,5),[0,255])
  assert.deepEqual(read(6,5),[0,0])
  assert.deepEqual(read(38,5),[255,255])
  assert.deepEqual(read(38,-5),[0,0])
  assert.deepEqual(field,tracks([...paths].reverse(),compact).field)
  assert.equal(tracks([],compact),undefined)
  assert.equal(tracks(Array(97).fill(paths[0]),compact),undefined)
  assert.equal(tracks([path([0,0,0],[1000,1,1])],compact),undefined)
}
console.log('PASS woodland roots, sightlines, era clearance, overlapping paths and mobile budgets')
