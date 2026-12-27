// Both MP4s are downsampled from the original frames, with no audio track.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readdirSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {fps} from './film-camera.mjs'

const cwd=fileURLToPath(new URL('../../../../_build/homepage/',import.meta.url))
const duration=32*fps
const frames=new Set(readdirSync(cwd+'frames'))
for(let i=0;i<duration+fps;i++){
  const name=String(i).padStart(4,'0')+'.png'
  assert(frames.has(name),'Missing '+name)
}

const input=start=>['-framerate',String(fps),'-start_number',String(start),'-i','frames/%04d.png']
const encode=(file,args)=>{
  execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-xerror','-nostdin','-y',...args,file],{cwd,stdio:'inherit'})
  const bytes=statSync(cwd+file).size
  console.log(file,bytes,'bytes')
  assert(bytes>0&&bytes<=25*1024*1024,'Check the Pages asset limit')
}

// Preserve the end of the camera move. The very last output frame is the
// frame immediately preceding the opening shot, not a duplicate of it.
const grade="curves=master='0/0 0.22/0.185 0.55/0.56 0.85/0.88 1/1',vibrance=intensity=0.14"
const colour='format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709'
const fade='[0:v]format=gbrp[film];[1:v]format=gbrp[lead];'+
  `[film][lead]xfade=transition=fade:duration=${(fps-1)/fps}:offset=${duration/fps-1}`
const resize=width=>`scale=${width}:${width/2}:flags=lanczos:out_color_matrix=bt709,${colour}`
const loop=(file,crf,rate,buffer)=>[
  '-map','['+file+']','-an','-frames:v',String(duration),'-c:v','libx264','-preset','slow',
  '-crf',String(crf),'-maxrate',rate,'-bufsize',buffer,'-movflags','+faststart'
]

encode('ogmore-ruins.webp',['-i','frames/0000.png','-vf',`format=gbrp,${grade},scale=1280:640:flags=lanczos,format=rgb24`,
  '-frames:v','1','-c:v','libwebp','-quality','83','-compression_level','6'])
const desktop='ogmore-hero-tour.mp4'
encode('ogmore-hero-mobile.mp4',[...input(0),...input(duration),
  '-filter_complex_threads','3','-filter_complex',
  `${fade},${grade},split[wide][small];[wide]${resize(1536)}[desktop];[small]${resize(768)}[mobile]`,
  ...loop('desktop',19,'2250k','3400k'),desktop,...loop('mobile',23,'680k','1050k')])
assert(statSync(cwd+desktop).size<=25*1024*1024,'Desktop file exceeds the Pages asset limit')
console.log(desktop,statSync(cwd+desktop).size,'bytes')
