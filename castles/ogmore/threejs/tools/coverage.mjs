// Compare rendered views and check the number of faces built, displayed and lit.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs/promises'
const json=async file=>JSON.parse(await fs.readFile(file))
const report=name=>json('reports/'+name+'.json')
const [before,after,mesh,bake,observed,openings,keep,oldCost,newCost]=await Promise.all([
 report('old'), report('new'), report('construction'),json('bake/manifest.json'),
 report('visible'),report('openings'),report('study'),report('old-cost'),report('new-cost')
])
assert.deepEqual(before,after)
assert.equal(after.length,18)
const total=Object.values(mesh.census).reduce((n,v)=>n+v.blocks,1986)
for(const n of [bake.zones.facing,observed.masonry.stones,openings.totalStones,keep.faces])assert.equal(n,total)
assert.equal(keep.bevels,total*8)
assert.equal(openings.blocked.length,0)
assert.equal(mesh.apertures.length,openings.rows.length)
assert.equal(keep.results.length,7)
const views=[]
for(const [i,{key}] of after.entries()){
 const load=side=>sharp('review/'+key+'-'+side+'.webp').removeAlpha().raw().toBuffer()
 const [a,b]=await Promise.all([load('old'),load('new')])
 assert.equal(a.length,1600*900*3)
 assert.equal(a.length,b.length)
 let changed=0,light=0,dark=0
 for(let j=0;j<b.length;j+=3){
  const y=.213*b[j]+.715*b[j+1]+.072*b[j+2]
  if(y>250)light++
  if(y<5)dark++
  if(Math.abs(b[j]-a[j])+Math.abs(b[j+1]-a[j+1])+Math.abs(b[j+2]-a[j+2])>24)changed++
 }
 const fraction=n=>+(3*n/b.length).toFixed(4)
 assert.ok(fraction(changed)>.002&&fraction(light+dark)<.5,key)
 assert.equal(oldCost[i].key,key)
 assert.equal(newCost[i].key,key)
 views.push({key,changed:fraction(changed),nearBlack:fraction(dark),nearWhite:fraction(light),extraTriangles:newCost[i].triangles-oldCost[i].triangles})
}
const summary={newStones:total-1986,westStudy:1986,total,openings:keep.results.length+openings.rows.length,views}
console.log('Stones',total,'openings',summary.openings,'matched views',views.length)
await fs.writeFile('reports/coverage.json',JSON.stringify(summary,null,2))
