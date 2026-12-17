import {patch} from './swatch.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
// Left of the central slit on the stair, clear of its lintel and jambs.
const box=[487,295,195,218]
const result={}
for(const key of ['stair-old','stair-new','light-61-3']){
 const sample=await patch('review/'+key+'.webp',box)
 assert.deepEqual(sample.size,[1600,900])
 assert.ok(sample.luma[0]>0&&sample.luma[2]<255)
 result[key]=sample
 console.log(key,sample.median,sample.redToBlue,sample.contrast)
}
await fs.writeFile('reports/stone-test.json',JSON.stringify(result,null,2))
