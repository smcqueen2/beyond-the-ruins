import assert from 'node:assert/strict'
import {T,meadow} from './geometry-fixture.mjs'

// A closed court, a diagonal track, one pool in each era, and a steep bank.
const surface = x => .075*x + Math.max(0,x-27)
const grid = {step:1,size:81,heights:Array.from({length:81*81},(_,i)=>surface(i%81-40))}
const views = [{eye:[0,-16,2],look:[0,0,1]}]
const parts = [
  ...[-1,1].flatMap(sign=>[
    {type:'wall',at:[sign*8,0,-1],size:[1,17,4]},
    {type:'wall',at:[0,sign*8,-1],size:[17,1,4]}
  ]),
  {type:'box',at:[0,-17,0],size:[36,2,.3],rotate:45,material:'path'},
  {type:'floor',at:[-19,0,1],size:[10,46,.5],material:'water',phase:'past'},
  {type:'floor',at:[19,0,3],size:[10,46,.5],material:'water',phase:'present'}
]

function inspect(mobile) {
  const scene = new T.Scene(), layers = []
  meadow(scene,grid,parts,views,mobile,layers)
  assert.deepEqual(layers.map(o=>o.userData.phase),['past','present'])
  assert.equal(scene.children.length,3)
  const roots = new Set()
  for (const mesh of scene.children) {
    assert(mesh.receiveShadow && !mesh.castShadow)
    assert(mesh.material.transparent && !mesh.material.depthWrite && mesh.material.forceSinglePass)
    const {position:p} = mesh.geometry.attributes
    for (let i=0;i<p.count;i+=4) {
      const x = (p.getX(i)+p.getX(i+2))/2, y = -(p.getZ(i)+p.getZ(i+2))/2
      assert(x<27 && (Math.abs(x)>8 || Math.abs(y)>8))
      if (Math.abs(x+y+17)<18*Math.SQRT2) assert(Math.abs(y+17-x)>Math.SQRT2)
      if (Math.abs(y)<23 && Math.abs(Math.abs(x)-19)<5) {
        assert.equal(mesh.userData.phase,x<0 ? 'present' : 'past')
      }
      for (const foot of [i,i+2]) {
        assert(p.getY(foot)<surface(p.getX(foot)))
        assert(p.getY(foot+1)>surface(p.getX(foot+1)))
      }
      roots.add([x,y,mesh.userData.phase].join(','))
    }
  }
  assert(roots.size>100 && roots.size<=(mobile ? 2300 : 7200))
  return roots
}

const full = inspect(false), small = inspect(true)
for (const root of small) assert(full.has(root))
console.log('PASS meadow ground contact, slope, angled track, closed court, both water levels and phone placement')
