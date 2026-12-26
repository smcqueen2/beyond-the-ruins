import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {relief,groundAt} from './relief.mjs'

const grid={size:3,step:4,datum:10,bearing:0,noData:-32768}
const values=new Int16Array([90,130,100,95,100,120,100,115,120])
const height=relief(grid,values.buffer)
assert.equal(height(0,0),0)
assert.equal(height(0,2),1.5)
assert.equal(height(2,0),1)
assert.equal(height(8,0),null)
const east=relief({...grid,bearing:90},values.buffer)
assert.ok(Math.abs(east(0,2)-1)<1e-4)
values[1]=grid.noData
assert.equal(height(0,2),null)
const p=groundAt([0,1],[0,0,0,1,0,0,0,0,-1,1,4,-1],Array(8).fill(0),()=>[-1,0,9])
for(const [x,y,z] of [[0,0,0],[1,1,4],[.5,.5,2],[.25,.75,1],[.75,.25,1],[1.5,.5,-1]]){
  assert.equal(p(x,y)[0],z)
}
const root=new URL('../../castles/',import.meta.url)
let count=0
for(const folder of await readdir(root,{withFileTypes:true})){
  if(!folder.isDirectory())continue
  const dir=new URL(folder.name+'/',root)
  if(!(await readdir(dir)).includes('scene.mjs'))continue
  const meta=JSON.parse(await readFile(new URL('evidence/terrain/grid.json',dir),'utf8'))
  const data=await readFile(new URL('evidence/terrain/context.bin',dir))
  assert.equal(createHash('sha256').update(data).digest('hex'),meta.sha256)
  assert.equal(meta.crs,'EPSG:27700')
  assert.equal(meta.step,4)
  assert.equal(meta.units,'decimetres')
  const sample=relief(meta,Uint8Array.from(data).buffer)
  assert.ok(Number.isFinite(sample(0,0)),folder.name)
  let good=0
  for(let i=0;i<data.length;i+=2)if(data.readInt16LE(i)!==meta.noData)good++
  assert.equal(good,meta.valid)
  count++
}
assert.ok(count>0)
console.log('Terrain grids, rotated samples, voids and triangle contact passed for',count,'sites.')
