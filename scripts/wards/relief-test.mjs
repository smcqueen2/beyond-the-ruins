import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {relief,groundAt} from './relief.mjs'
import {wetMargins,openEnd} from './margins.mjs'

const wet=wetMargins({water:[0,0,90,-6,20],pool:[[[98,-2],[102,-2],[102,2],[98,2]],1]})
assert.ok(wet(10,2,-6))
assert.ok(!wet(10,2,-4))
assert.ok(wet(100,0,.5))
assert.ok(wet(100,0,1.52))
assert.ok(!wet(100,0,1.52,.14))
assert.ok(!wet(140,0,-15),'low valley beyond a raised moat')
const road=[-25,0,55,0,3]
const platform={radius:[30,25],gates:[],paths:[road]}
assert.ok(openEnd(platform,road,55,0))
assert.ok(!openEnd(platform,road,5,0))
platform.gates.push([-25,0,4,6])
assert.ok(!openEnd(platform,road,-25,0))
platform.paths.push([55,0,70,0,3,0,0,'bridge'])
assert.ok(!openEnd(platform,road,55,0))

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
  const {default:site}=await import(new URL('scene.mjs',dir))
  const covered=wetMargins(site)
  if(site.water){
    const [x,y,angle,z]=site.water
    const t=angle*Math.PI/180
    assert.ok(covered(x+Math.sin(t),y-Math.cos(t),z-.2),folder.name)
  }
  if(folder.name==='tenby'){
    assert.ok(covered(200,0,-20),'Tenby bay')
    assert.ok(!covered(-132,-7,-9),'Tenby approach')
    assert.ok(openEnd(site,site.paths.find(p=>p[0]===-132),-132,-7))
  }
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
