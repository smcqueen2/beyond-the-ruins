// Run after scripts/build-pages.sh. See the root README for review and encoding.
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {openViewer} from './banner-viewer.mjs'
import {spline} from './film-camera.mjs'
import {duration,fps} from './homepage-timing.mjs'

const output=fileURLToPath(new URL('../../../../_build/homepage/',import.meta.url))
const preview=process.argv.includes('--preview')
const frames=join(output,preview?'preview':'frames')
const width=preview?960:2048
const dissolve=fps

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
    [13.25,-6.2,-23.55,12.25, -8.2,-11.7,11.05, 41,.1],
    [14.5,-9.55,-23.2,11.88, -8,-11.6,10.89, 41,.1]
  ],.8,.8)},
  // Cross the tail of the lowering deck, pass left of the sentry and
  // curve towards the working household in the inner ward.
  {id:'ogmore',start:14.5,camera:spline([
    [14.5,-14.2,-16.65,11.6, -3,-7.2,11.2, 45,.075],
    [15.65,-11.02,-13.85,10.94, -1.96,-6.27,10.9, 48,.065],
    [17,-6.04,-9.24,10.68, .45,-4.48,10.76, 53,.048],
    [18,-2.88,-6.71,10.72, 2.93,-2.79,10.89, 55,.045],
    [19,.17,-4.61,10.88, 4.2,1.9,11.8, 54,.045],
    [20.5,4.25,-1.95,11.62, 4.6,11,11.05, 50,.074],
    [22.5,6.97,2.78,12.28, 1.9,12.72,9.87, 48,.083]
  ],.8,.74)},
  // Start on the arcaded south front. Keep the ruins in register while
  // Castle Square gives way to the west wall and the medieval riverbank.
  {id:'swansea',start:22.5,rebuild:[24.25,28.7],camera:spline([
    [22.5,-32,-44,6.7, -2,-10,9.05, 41,.085],
    [25,-39.5,-37.5,9.8, -3,-8.5,9, 41,.085],
    [27.75,-45.4,-24.5,17, -3,-6,8.65, 42,.095],
    [30.5,-40,-8,26, -2,-3,6.1, 43,.097]
  ],.72,.87)},
  {id:'harlech',start:30.5,rebuild:[31.25,34.45],camera:spline([
    [30.5,76,-125,28, -3,2,3, 30,.11],
    [33.5,98,-108,45, -3,2,3, 30,.11],
    [36.5,109,-84,65, -3,2,1.2, 30,.11]
  ],.9,.85)},
  // Drop under Harlech's working grille, follow the vault past the
  // stair, then climb into daylight above the mounted party.
  {id:'harlech',start:36.5,lower:[35,42.9],vault:true,camera:spline([
    [36.5,33,-.1,2.72, 23,0,3.4, 53,.068],
    [37.95,29.75,0,2.54, 20,0,3.53, 55,.053],
    [38.6,27.56,0,2.18, 17.6,0,3.92, 57,.048],
    [39.42,24.32,0,1.25, 14,0,2.44, 57,.04],
    [40.5,19.36,0,1.17, 8.36,0,1.74, 55,.042],
    [42.15,10.46,0,1.88, -1,1.15,2.06, 53,.056],
    [43.5,4.45,-.28,2.85, -1,4.05,1.45, 54,.055],
    [45,0,-.67,4.85, 3.95,5.6,.69, 53,.07],
    [46.5,-3.4,-.1,8.7, 8.6,4.1,2.4, 52,.075]
  ],.8,.82)},
  {id:'raglan',start:46.5,camera:spline([
    [46.5,-18,-104,11.5, 11,-33,11.8, 36,.1],
    [48.5,-2,-105,14.5, 12,-34,11.8, 36,.105],
    [50.5,15,-103,18, 13,-35,12, 36,.11]
  ],.78,.86)},
  {id:'criccieth',start:50.5,camera:spline([
    [50.5,99,55,50, -6,-2,0, 35,.09],
    [53.5,84,81,66, -6,-2,-1, 34,.095],
    [duration/fps,65,100,79, -6,-2,-2, 34,.1]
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
    gateOpen:shot.lower?1-ease(t,...shot.lower):1,
    // Hold a brighter exposure on the timber and iron, then adapt to
    // daylight before flying out of the tunnel into the court.
    exposure:shot.vault?1.85+.72*ease(t,37,39.5)-1.57*ease(t,40.92,42.85):undefined,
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
    const from=shot.start*fps,to=(shots[i+1]?.start??duration/fps)*fps
    await viewer.capture(sample(shot,to-1),true)
    await viewer.capture(sample(shot,from),true)
    for(let frame=from;frame<to;frame++){
      if(preview&&frame%(fps/2)!==0&&frame!==to-1)continue
      const data=await viewer.capture(sample(shot,frame))
      const index=frame<0?frame+duration+dissolve:frame
      await writeFile(join(frames,String(index).padStart(4,'0')+'.png'),data)
      if(frame%fps===0)console.log(shot.id,frame/fps,'s')
    }
  }
}finally{await browser.close()}
