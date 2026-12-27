import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import definition from '../../castles/swansea/scene.mjs'
import {generate} from './bake-geometry.mjs'
import {groundAt} from './relief.mjs'
import {coursing} from './coursing.mjs'

const terrain=new URL('../../castles/swansea/evidence/terrain/',import.meta.url)
const grid=JSON.parse(await readFile(new URL('grid.json',terrain),'utf8'))
const site={...definition,id:'swansea'}
const {objects,land}=generate(site,grid,await readFile(new URL('context.bin',terrain)))
const soil=land.attributes.position
const axis=Array.from({length:Math.sqrt(soil.count)},(_,i)=>soil.getX(i))
const ground=groundAt(axis,soil.array,soil.array,()=>[0,0,0])
const {geometry:g,material}=objects.find(m=>m.material.surfaceId===0)
coursing(site,g,material.scaleM)
const {position:p,uv}=g.attributes,index=g.index.array
const walls=[],feet=[]
for(let i=0;i<index.length;){
  const first=index[i]
  do{i+=3}while(i<index.length&&index[i]===first)
  if(index[i-1]!==first+3||p.getX(first)<21)continue
  const lo=p.getY(first),hi=p.getY(first+2)
  if(lo===Math.fround(-2.4)&&hi===3.5)walls.push(first)
  if(lo< -4&&hi===Math.fround(-2.4))feet.push(first)
}
// Both long faces and both short returns of each curtain run.
assert.equal(walls.length,8)
const same=(i,j)=>p.getX(i)===p.getX(j)&&p.getZ(i)===p.getZ(j)
for(const i of walls){
  const j=feet.find(j=>same(i,j)&&same(i+1,j+1))
  assert.ok(j!==undefined,'suspended curtain face '+i)
  for(let k=0;k<2;k++){
    const a=i+k,b=j+3-k
    assert.equal(p.getY(a),p.getY(b))
    assert.ok(Math.hypot(uv.getX(a)-uv.getX(b),uv.getY(a)-uv.getY(b))<.0001)
  }
  for(let k=0;k<=100;k++){
    const x=p.getX(j)+(p.getX(j+1)-p.getX(j))*k/100
    const y=p.getZ(j)+(p.getZ(j+1)-p.getZ(j))*k/100
    assert.ok(ground(x,-y)[0]>p.getY(j)+.1,'exposed footing at '+x+','+(-y))
  }
}
console.log('Swansea river curtain and returns meet the bank with continuous stone courses')
