import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {gunzipSync} from 'node:zlib'
import {edgeMap} from './edge-map.mjs'
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')

// A vertical arris with a one-metre front and a two-metre return.
// Extra coincident faces, flat seams and the curved parapet are controls.
function fixture(type,rise=1){
  const g=new T.BufferGeometry(),pos=[],index=[]
  function quad(...points){
    const i=pos.length/3
    pos.push(...points.flat())
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  const b=[1,0,0],c=[1,rise,0]
  quad([0,0,0],b,c,[0,rise,0])
  const z=type==='inside'?2:-2
  if(type==='flat')quad(c,b,[2,0,0],[2,rise,0])
  else if(type!=='open')quad(c,b,[1,0,z],[1,rise,z])
  if(type==='triple')quad(c,b,[2,0,0],[2,rise,0])
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  const model=[{geometry:g,material:{surfaceId:0},userData:{}}]
  const encoded=edgeMap(model)
  assert.deepEqual(edgeMap(model),encoded)
  assert.equal(encoded.count,g.attributes.position.count)
  const raw=gunzipSync(Buffer.from(encoded.data,'base64'))
  assert.deepEqual(Array.from(g.index.array),index)
  assert.deepEqual(Array.from(g.attributes.position.array),pos.map(Math.fround))
  const d=new Uint16Array(raw.buffer,raw.byteOffset,raw.length/2)
  assert.equal(d.length,4*encoded.count)
  return d
}
const d=fixture('outer')
assert.deepEqual([d[1],d[5],d[9],d[13]],[512,0,0,512])
assert.deepEqual([d[16],d[20],d[24],d[28]],[0,0,1024,1024])
assert.equal(d.filter(x=>x!==65535).length,8)
for(const kind of ['inside','flat','open','triple'])assert(fixture(kind).every(x=>x===65535))
for(const height of [.62,1.08])assert(fixture('outer',height).every(x=>x===65535))
assert.equal(edgeMap([]),undefined)
console.log('Stone edge lighting, corner metres, hidden and curved joins, repeatable compression passed')
