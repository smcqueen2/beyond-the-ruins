import {launch} from './browser.mjs'
import fs from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const path='work/river'
await fs.mkdir(path,{recursive:true})
const id=hash(await fs.readFile('Ogmore.html'))
const images=[]
await launch(async({page,get,take})=>{
 assert.equal(await page.evaluate(()=>lab.current()),1)
 for(let frame=0;frame<360;frame++){
  const index=frame<120?44:frame<216?35:frame<288?33:10
  const shot=await take(index,0,0,[1280,720],frame/24)
  assert.ok(['Along the current','Stone wakes','By the Ewenny','Chaworth banner'].includes(shot.title))
  const raw=await get()
  const file=String(frame).padStart(3,'0')+'.png'
  images.push({frame,index,position:shot.position,hash:hash(raw)})
  await fs.writeFile(path+'/'+file,raw)
  if(frame%12===0)console.log('River film',frame)
 }
},{intelOnly:process.argv.includes('--intel')})
assert.equal(new Set(images.map(v=>v.hash)).size,360)
await fs.writeFile('reports/river.json',JSON.stringify({id,images},null,2))
