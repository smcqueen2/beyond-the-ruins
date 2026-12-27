// Run after scripts/build-pages.sh. See the root README for review and encoding.
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {openViewer} from './banner-viewer.mjs'
import {fps,spline} from './film-camera.mjs'

const output=fileURLToPath(new URL('../../../../_build/homepage/',import.meta.url))
const preview=process.argv.includes('--preview')
const frames=join(output,preview?'preview':'frames')
const width=preview?960:2048
const dissolve=fps
const duration=32*fps

// Seconds, eye and aim in local east/north/elevation, vertical field of view,
// horizontal framing shift. Keep the action clear of the lower-left title card.
// The first second is a moving lead-in reserved for the loop dissolve.
const shots=[
  {id:'ogmore',start:-1,rebuild:[1.15,4.8],camera:spline([
    [-1,-57,-38,20, -4,2,13, 30,.095],
    [2,-50,-41,21, -4,2,14, 31,.105],
    [5,-41,-44,24, -4,2,16.7, 33,.12],
    [7.5,-32,-45,28, -4,2,16.6, 35,.12]
  ],.8,.9)},
  {id:'ogmore',start:7.5,camera:spline([
    [7.5,24,-58,36, 3,-6,11.5, 43,.1],
    [9.75,10,-57,42, 1,-6,11, 43,.1],
    [12,-5,-54,47, -1,-5,10, 42,.1]
  ],.8,.86)},
  {id:'ogmore',start:12,camera:spline([
    [12,-3.3,-23.5,12.6, -8.3,-11.7,11.25, 42,.1],
    [14.25,-7.85,-23.4,12.1, -8.1,-11.7,10.93, 41,.105],
    [16.5,-12.8,-21.8,11.6, -7.7,-11.4,10.64, 40,.11]
  ],.8,.8)},
  {id:'harlech',start:16.5,rebuild:[17.25,20.45],camera:spline([
    [16.5,76,-125,28, -3,2,3, 30,.11],
    [19.5,98,-108,45, -3,2,3, 30,.11],
    [22.5,109,-84,65, -3,2,1.2, 30,.11]
  ],.9,.85)},
  {id:'raglan',start:22.5,camera:spline([
    [22.5,-18,-104,11.5, 11,-33,11.8, 36,.1],
    [24.5,-2,-105,14.5, 12,-34,11.8, 36,.105],
    [26.5,15,-103,18, 13,-35,12, 36,.11]
  ],.78,.86)},
  {id:'criccieth',start:26.5,camera:spline([
    [26.5,99,55,50, -6,-2,0, 35,.09],
    [29.5,84,81,66, -6,-2,-1, 34,.095],
    [32,65,100,79, -6,-2,-2, 34,.1]
  ],.82,.85)}
]

function ease(t,start,end){
  const u=Math.min(1,Math.max(0,(t-start)/(end-start)))
  return u*u*(3-2*u)
}

function sample(shot,frame){
  const t=frame/fps
  const [x,y,z,a,b,c,fov,pan]=shot.camera(t)
  // Hold high water through the cut. Match the tour's tide and bridge durations.
  return {eye:[x,y,z],aim:[a,b,c],fov,pan,seconds:t+4,light:0,
    progress:shot.rebuild?ease(t,...shot.rebuild):1,
    tideLevel:ease(t,7.92,11.207),bridge:1-ease(t,12.32,16.02)}
}

await mkdir(frames,{recursive:true})
const browser=await chromium.launch({channel:process.env.OGMORE_BROWSER||'msedge',
  args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
try{
  let viewer
  for(const [i,shot] of shots.entries()){
    if(process.env.BANNER_SITE && process.env.BANNER_SITE!==shot.id)continue
    if(shot.id!==shots[i-1]?.id){
      await viewer?.close()
      viewer=await openViewer(browser,shot.id,width)
    }
    const from=shot.start*fps,to=(shots[i+1]?.start??32)*fps
    await viewer.capture(sample(shot,to-1),true)
    await viewer.capture(sample(shot,from),true)
    for(let frame=from;frame<to;frame++){
      if(preview&&frame%fps!==0&&frame!==from&&frame!==to-1)continue
      const data=await viewer.capture(sample(shot,frame))
      const index=frame<0?frame+duration+dissolve:frame
      await writeFile(join(frames,String(index).padStart(4,'0')+'.png'),data)
      if(frame%fps===0)console.log(shot.id,frame/fps,'s')
    }
  }
}finally{await browser.close()}
