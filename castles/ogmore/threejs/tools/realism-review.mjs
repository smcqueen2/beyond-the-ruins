// Fixed cameras for the Ogmore material, river and household review.
// Run from the viewer directory with the offline build and an output directory.
import {launch} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const [initial='Ogmore.html',out='work/realism',...only]=process.argv.slice(2)
const views=[
 ['castle',0],['bridge',2],['hall',4],['courtyard',3],['windows',24],['door',26],['gate',7],['timber',14],
 ['slopes',41],['crossing',1],['bank',36],['path',39],['bend',34],['above',5],
 ['ward', [ [3.39,4.51,9.99],[2.62,2.2,9.63],48 ],0,'walker'],
 ['basket',[[-.18,14.87,9.48],[-1.24,17.76,9.19],49],0,'carrier'],
 ['guard',[[-6.19,-9.71,10.54],[-3.19,-7.93,10.32],48],0,'guard'],
 ['face',[[-5.38,-9.07,11.07],[-3.19,-7.93,10.91],23],0,'guard'],
 ['pasture',[[-26.98,-19.28,9.05],[-24.25,-18.06,8.77],48],4,'flock'],
 ['ewe',[[-24.45,-18.93,8.86],[-25,-17,8.6],36],4.42,'flock'],
 ['grazing',[[-28.55,-19.67,9.82],[-24.48,-18.38,8.9],47],.75,'flock'],
 ['wakes',35,1.5],['current',44,1.5],['river',33],['gravel',42],
 ['stair',61],['joints',55],['entrance',9],['edge',56],['reeds',60],['front',63],
 ['cloud',0,0,null,3],['overcast',7,0,null,3],['soft',35,1.5,null,3],
 ['morning',1,0,null,1],['sun',2,0,null,2]
]
await mkdir(out,{recursive:true})
await launch(async({page,get,take})=>{
 const shots={}
 const original=await page.evaluate(()=>phase1.rig.cameras[2])
 for(const [key,camera,time=0,actor,light=0] of views){
  if(only.length&&!only.includes(key))continue
  const custom=Array.isArray(camera)
  if(custom||camera===2)await page.evaluate(c=>{phase1.rig.cameras[2]=c},custom?[key,...camera]:original)
  const args=[custom?2:camera,light,0,[1280,720],time]
  console.log('Framing',key)
  await take(...args)
  if(actor)await page.waitForFunction(id=>document.body.dataset[id]==='full',actor,{timeout:15000})
  const {position,target,fov,drawCalls,triangles,allocatedTextures,gpu}=await take(...args)
  assert.equal(await page.evaluate(()=>lab.current()),1)
  shots[key]={position,target,fov,time,light,drawCalls,triangles,allocatedTextures,gpu}
  await sharp(await get()).webp({quality:94}).toFile(out+'/'+key+'.webp')
  console.log(key,drawCalls,triangles)
 }
 await writeFile(out+'/shots.json',JSON.stringify(shots,null,2)+'\n')
},{initial,initialHash:'?residents=full#tour-entrance'})
