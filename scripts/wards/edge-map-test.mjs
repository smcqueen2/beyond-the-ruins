import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {gunzipSync} from 'node:zlib'
import {arrises,edgeMap} from './edge-map.mjs'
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

// One long capped panel under a row of three shorter ones. Include
// the isolated middle pier, which shares no endpoint with the sill.
function panels(angle,upper){
  const g=new T.BufferGeometry(),pos=[],index=[]
  function face(points){
    const i=pos.length/3
    pos.push(...points.flat())
    index.push(i,i+1,i+2)
    if(points.length===4)index.push(i,i+2,i+3)
  }
  function panel(x,u,z=0,above=true,h=1){
    const y=above?h:h-1
    face([[x,y,z],[u,y,z],[u,y+1,z],[x,y+1,z]])
    const lid=[[x,h,z],[u,h,z],[u,h,z-1]]
    face(above?lid.reverse():lid)
  }
  panel(0,4,0,false)
  for(const part of upper)panel(...part)
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.rotateY(angle)
  g.computeVertexNormals()
  return arrises(g).filter(d=>d!==65535).length
}
for(const a of [0,.61,Math.PI/4,Math.PI/2,2.54]){
  assert.equal(panels(a,[]),7)
  assert.equal(panels(a,[[0,1],[1.5,2.5],[3,4]]),0)
  assert.equal(panels(a,[[1.5,2.5],[5,6]]),7)
  // Distinct parallel planes, rows at another height, same-side
  // lids, end-to-end neighbours, and small dressings stay exposed.
  for(const part of [[1,2,.004],[1,2,0,true,1.02],[1,2,0,false],[4,6],[2,2.1]]){
    assert.equal(panels(a,[part]),14)
  }
}

function windowPier(angle,lower=1,depth=0,opposite=true){
  const g=new T.BufferGeometry(),pos=[],index=[]
  function face(points){
    const i=pos.length/3
    pos.push(...points.flat())
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  function wall(lo,hi,right,z,reverse=false){
    const [x,u]=right?[0,1]:[-1,0]
    const front=[[x,lo,z],[u,lo,z],[u,hi,z],[x,hi,z]]
    const side=[[0,lo,z],[0,hi,z],[0,hi,z-1],[0,lo,z-1]]
    if(!right)side.reverse()
    if(reverse){face(side);face(front)}
    else {face(front);face(side)}
  }
  wall(0,4,false,0)
  wall(0,lower,opposite,depth,true)
  wall(4-lower,4,opposite,depth)
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.rotateY(angle)
  g.computeVertexNormals()
  const d=arrises(g)
  return Array.from({length:6},(_,i)=>d.slice(16*i,16*i+16).filter(n=>n!==65535).length)
}
for(const a of [0,.97,Math.PI/2,2.19]){
  assert.deepEqual(windowPier(a),[0,4,4,0,0,4])
  for(const spec of [[.1],[1,.003],[1,0,false]]){
    assert.deepEqual(windowPier(a,...spec),[4,4,4,4,4,4])
  }
}
console.log('Stone edge lighting, corner metres, hidden and curved joins, repeatable compression passed')
