// From threejs/, compare two fully built offline viewers, not the entry
// pages that load the rest of their scene from the production server.
import {launch} from './browser.mjs'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [before,after='Ogmore.html',out='work/ground-review']=process.argv.slice(2)
assert.ok(before,'Pass an offline Ogmore build from before the ground change')
await mkdir(out,{recursive:true})
const cameras=[
 ['tracks',[-26.7,-38,10.22],[-21,-28,8.85],58],
 ['palisade',[-21,-28,10.21],[-30,-43,8.79],55],
 ['grit',[5.1,6.15,9.54],[5.47,4.7,8.72],54],
 ['cloud',[4.8,12,10.42],[6.5,4,8.95],59,3],
 ['yard',[4.8,12,10.42],[6.5,4,8.95],59]
]
const initialHash='?residents=full#tour-entrance'
await launch(async({page,get,take,open})=>{
 const baseline={}
 for(const version of ['before','after']){
  if(version==='after')await open(after,initialHash)
  for(const [key,eye,target,fov,light=0] of cameras){
   await page.evaluate(c=>{phase1.rig.cameras[2]=c},[key,eye,target,fov])
   const args=[2,light,0,[1200,675],0]
   await take(...args)
   if(key==='tracks')await page.waitForFunction(()=>document.body.dataset.shepherd==='full')
   if(key==='yard'||key==='cloud')await page.waitForFunction(()=>document.body.dataset.walker==='full')
   if(['yard','cloud','grit'].includes(key)){
    await page.waitForFunction(()=>document.body.dataset.drill==='full'&&document.body.dataset.partner==='full')
   }
   const shot=await take(...args)
   assert.equal(await page.evaluate(()=>lab.current()),1)
   if(version==='before')baseline[key]=shot
   else{
    const old=baseline[key]
    for(const k of ['position','target','fov','gpu'])assert.deepEqual(shot[k],old[k],key+' '+k)
    assert.ok(shot.allocatedTextures<=old.allocatedTextures+1,key+' textures')
    // The main eye and the river mirror can each draw two new batches.
    assert.ok(shot.drawCalls<=old.drawCalls+4,key+' draws')
    assert.ok(shot.triangles<=old.triangles*1.04,key+' geometry')
   }
   console.log(key,version,shot.drawCalls,shot.triangles,shot.allocatedTextures)
   await sharp(await get()).webp({quality:92}).toFile(out+'/'+key+'-'+version+'.webp')
  }
 }
},{initial:before,initialHash})
