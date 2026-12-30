import assert from 'node:assert/strict'
import {arrises} from './geometry-fixture.mjs'

const block = {type:'box', material:'stone', size:[2,1,1], at:[0,0,5], rotate:30}
const neighbour = {...block,at:[Math.sqrt(3),1,5]}
const above = {...block,at:[0,0,6],phase:'present'}
const below = {...block,at:[0,0,4]}
const free = arrises([block,below])
const a = free(block)
a.computeBoundingBox()
assert.deepEqual(a.boundingBox.min.toArray(),[-1,-.5,-.5])
assert.deepEqual(a.boundingBox.max.toArray(),[1,.5,.5])
const {position,normal} = a.attributes
assert.equal(position.count,60)
for (let i=0;i<position.count;i++) {
  const [x,y,z] = [normal.getX(i),normal.getY(i),normal.getZ(i)]
  assert(x*position.getX(i)+y*position.getY(i)+z*position.getZ(i)>0)
  // The viewer projects texture coordinates by dominant normal.
  assert(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>.90)
}
const east = g => Math.max(...g.attributes.position.array.filter((v,i)=>i<18 && i%3===0))
assert(east(a)<1)
assert.equal(east(arrises([block,neighbour])(block)),1)
assert.equal(arrises([block,above])(block),undefined)
assert(arrises([block,above])({...block,phase:'past'}))
for (const change of [{pitch:3},{material:'timber'},{broken:true},{type:'arch'}]) {
  assert.equal(free({...block,...change}),undefined)
}
console.log('PASS exposed stone edges, shared faces, extents, UVs and phases')
