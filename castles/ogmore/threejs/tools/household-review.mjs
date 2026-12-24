// Run from the viewer directory with a saved offline build and an output folder.
import {launch} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const [initial='Ogmore.html',out='work/after']=process.argv.slice(2)
await mkdir(out,{recursive:true})
const locationFull=process.argv.includes('--full')
await launch(async({page,take,get})=>{
 const rig=await page.evaluate(()=>phase1.rig)
 const shots={}
 const save=async(name,state)=>{
  shots[name]=state
  await sharp(await get()).webp({quality:92}).toFile(out+'/'+name+'.webp')
  console.log(name)
 }
 const size=[1280,720]
 await page.setViewportSize({width:size[0],height:size[1]})
 await page.waitForTimeout(400)
 for(const era of ['today','entrance']){
  if(era==='entrance')await page.locator('#later').click()
  if(era==='entrance'&&locationFull)await page.waitForFunction(()=>document.body.dataset.guard==='full')
  for(const light of [0,3]){
   // The tour uses a wider lens than the studio bridge shot.
   const camera=rig.cameras[2].slice()
   camera[3]=66
   await page.evaluate(c=>{phase1.rig.cameras[2]=c},camera)
   await save(era+light,await take(2,light,0,size))
   if(era==='today'){
    for(const [name,i,f] of [['side',6,47],['return',8,0],['air',5,0]]){
     await save(era+name+light,await take(i,light,f,i===6?[1280,640]:size))
    }
   }
  }
  await page.evaluate(()=>phase1.exit())
 }
 await page.evaluate(c=>{phase1.rig.cameras[2]=c},rig.cameras[2])
 for(const light of [0,3]){
  for(const [name,i,f=0] of [['bridge',2],['ward',3],['hall',4],['air',5],['in',7],['out',8],['bank',12],['river',11],['left',6],['right',6,47]]){
   await save(name+light,await take(i,light,f,i===6?[1280,640]:size))
  }
  for(const [key,p,t,fov] of [
   ['guard',[-13.5,-16.95,10.39],[-11.94,-15.51,10.33],43],
   ['back',[-9.4,-12.7,10.35],[-11.94,-15.51,10.2],45],
   ['worker',[6.6,15.3,9.68],[3.9,17.3,9],47],
   ['stall',[2.35,21.1,9.93],[3.9,17,9],49],
   ['steps',[-15.4,-19.35,10.38],[-3.3,-7.6,10.87],53]
  ]){
   await page.evaluate(c=>{phase1.rig.cameras[2]=c},[key,p,t,fov])
   await save(key+light,await take(2,light,0,size))
  }
  await page.evaluate(c=>{phase1.rig.cameras[2]=c},rig.cameras[2])
 }
 for(const pass of [0,1,2,3]){
  await page.evaluate(i=>lab.choose(i),pass)
  await save('pass'+pass,await take(7,0,0,size))
 }
 await writeFile(out+'/shots.json',JSON.stringify({rig,shots,viewport:size,dpr:1,environmentTime:0,layers:'default'},null,2))
},{initial,initialHash:locationFull?'?guard=full':''})
