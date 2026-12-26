// Compare the same camera, lighting and scene clock on both household levels.
import {launch} from './browser.mjs'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const mode=process.argv[2]||'full'
assert.ok(['full','lite'].includes(mode))
const dir='work/people-'+mode
await mkdir(dir,{recursive:true})
const views=[
 ['walker','ward',[3.39,4.51,9.99],[2.62,2.2,9.63],0],
 ['walker','stride',[5.47,5.56,9.74],[2.856,4.93,9.58],4],
 ['walker','turn',[2.28,7.38,10.12],[3.30,9.81,9.64],12.6],
 ['carrier','basket',[4.45,19.39,9.43],[3.62,17.14,9.15],0],
 ['carrier','lower',[5.96,16.51,9.54],[3.62,17.14,9.08],3],
 ['carrier','ground',[5.41,18.98,9.32],[3.62,17.14,8.89],5],
 ['carrier','lift',[3.35,19.73,9.36],[3.62,17.14,9.04],9],
 ['shepherd','pasture',[-23.64,-17.25,9.34],[-23.15,-19.8,9.03],0],
 ['shepherd','flock',[-26.98,-19.28,9.05],[-24.25,-18.06,8.77],4],
 ['shepherd','return',[-22.1,-21.78,9.55],[-23.29,-19.61,9.04],11]
]
await launch(async({page,get,take})=>{
 const status=id=>page.getAttribute('body','data-'+id)
 for(const [id,key,eye,target,time] of views){
  await page.evaluate(c=>{phase1.rig.cameras[2]=c},[key,eye,target,48])
  const args=[2,0,0,[1280,720],time]
  await take(...args)
  await page.waitForFunction(([id,mode])=>document.body.dataset[id]===mode,[id,mode],{timeout:9000})
  const state=await take(...args)
  const data=await get()
  await sharp(data).webp({quality:93}).toFile(dir+'/'+key+'.webp')
  console.log(key,await status(id),state.drawCalls,state.triangles)
 }
 await take(5,0,0,[1280,720])
 for(const id of ['carrier','walker','shepherd'])assert.equal(await status(id),'lite')
},{initialHash:'?residents='+mode+'#tour-entrance'})
