import fs from 'node:fs/promises'
import sharp from 'sharp'
await fs.mkdir('review/finish',{recursive:true})
for(const key of ['raw','soft','mist','banner']){
 for(const tag of key==='banner'?['fixed','rolling']:['normal','alternate']){
  const name=key+'-'+tag
  await sharp('work/'+name+'.png').webp({lossless:true}).toFile('review/finish/'+name+'.webp')
 }
}
