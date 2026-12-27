import assert from 'node:assert/strict'
import {breakers} from './breakers.mjs'

// Emulate the nonuniform axes and translated elevations of the two grids.
for(const cells of [100,154]){
  const half=cells+40,n=half*2+1
  const axis=Array.from({length:n},(_,i)=>{
    const t=Math.abs(i-half)
    return Math.sign(i-half)*(112*Math.min(t/cells,1)+.53*Math.max(t-cells,0)**2)
  })
  const sample=(f,rocks)=>breakers({count:n*n,getX:i=>axis[i%n],getZ:i=>-axis[Math.floor(i/n)],getY:i=>f(axis[i%n],axis[Math.floor(i/n)])-15},n,-15,rocks)
  for(const off of [7.64,112.05,147.02]){
    const east=sample(x=>.42*(off-x))
    const west=sample(x=>.42*(off+x))
    const north=sample((x,y)=>.42*(off-y))
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const expected=Math.min(64,Math.max(0,axis[x]-off))
      const k=x+n*y
      assert(Math.abs(east[k]-expected)<.0001)
      assert.equal(north[y+n*x],east[k])
      assert.equal(west[n-x-1+n*y],east[k])
    }
  }
  const d=sample((x,y)=>6-Math.hypot(x,y))
  for(let i=0;i<d.length;i++){
    const r=Math.hypot(axis[i%n],axis[Math.floor(i/n)])
    if(r<=6)assert.equal(d[i],0)
    else if(r<=36)assert(Math.abs(d[i]-(r-6))<.09*(r-6)+.11)
    else assert(d[i]>28&&d[i]<=64)
  }
  assert(sample(()=>1).every(t=>t===0))
  assert(sample(()=>-1).every(t=>t===64))
  const rock=[[[-4,-7],[4,-7],[4,7],[-4,7]],-22,-8,'rock']
  const stack=sample(()=>-12,[rock])
  const submerged=sample(()=>-12,[[rock[0],-22,-17,'rock']])
  const dry=sample(()=>-12,[[rock[0],-12,-8,'rock']])
  const monolith=sample(()=>-12,[[rock[0],-22,-8,'stone']])
  assert([submerged,dry,monolith].every(d=>d.every(t=>t===64)))
  for(let i=0;i<n;i++){
    const reach=stack[half*n+i]
    assert(Math.abs(reach-Math.min(64,Math.max(0,Math.abs(axis[i])-5.35)))<.0001)
  }
  console.log(n,n,'stacks, dry, offshore, radial and 9 linear profiles checked')
}
