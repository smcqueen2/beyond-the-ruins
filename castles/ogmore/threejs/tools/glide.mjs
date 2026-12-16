import {launch} from './browser.mjs'
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const path='work/breeze'
await fs.mkdir(path,{recursive:true})
const id=hash(await fs.readFile('Ogmore.html'))
const images=[]
await launch(async({page,get,take})=>{
 assert.equal(await page.evaluate(()=>lab.current()),1)
 for(let frame=0;frame<144;frame++){
  const index=47
  const shot=await take(index,0,frame,[1920,1080])
  assert.equal(shot.title,'Ewenny breeze')
  if(frame)assert.deepEqual(shot.position,images[0].position)
  const raw=await get()
  const file=String(frame).padStart(3,'0')+'.png'
  images.push({frame,index,position:shot.position,hash:hash(raw)})
  await fs.writeFile(path+'/'+file,raw)
  if(frame%12===0)console.log('Six-second hold',frame)
 }
},{intelOnly:process.argv.includes('--intel')})
assert.equal(new Set(images.map(v=>v.hash)).size,144)
await fs.writeFile('reports/breeze.json',JSON.stringify({id,images},null,2))
