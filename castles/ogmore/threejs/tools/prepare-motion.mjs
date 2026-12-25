// Extract task-specific curves. The viewer does not ship full BVH files.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js'

function take(name,expected){
 const data=readFileSync('work/'+name+'.bvh')
 if(createHash('sha256').update(data).digest('hex')!==expected)throw Error('Wrong capture '+name)
 const {skeleton,clip}=new BVHLoader().parse(data.toString())
 const pelvis=skeleton.bones[0],player=new T.AnimationMixer(pelvis)
 player.clipAction(clip).play()
 const point=id=>skeleton.getBoneByName(id).getWorldPosition(new T.Vector3())
 const diff=(a,b)=>point(a).sub(point(b))
 return frame=>{
  player.setTime(frame/120)
  const forward=diff('LeftUpLeg','RightUpLeg').cross(new T.Vector3(0,1,0)).normalize()
  const spine=diff('Neck','Hips')
  const shoulders=diff('LeftArm','RightArm'),hips=diff('LeftUpLeg','RightUpLeg')
  const neck=diff('Head','Neck')
  const bend=diff('LeftHand','LeftForeArm').angleTo(diff('LeftForeArm','LeftArm'))
  return {roll:Math.atan2(shoulders.y,shoulders.x),yaw:Math.atan2(shoulders.z,shoulders.x),
   bank:Math.atan2(hips.y,hips.x),strideYaw:Math.atan2(hips.z,hips.x),
   neck:Math.atan2(neck.z,neck.y),bend,
   shift:pelvis.position.x,height:pelvis.position.y,lean:Math.atan2(spine.dot(forward),spine.y),
   swing:diff('LeftHand','RightHand').dot(forward),clearance:diff('LeftFoot','RightFoot').y}
 }
}
const box=take('115_06','b9da524c185c1d8175df685d7b7013720a2a662bb1eaa96b1c1556456ab56431')
const walk=take('02_01','cf56db43157acc3d200b3d4215523f54d354a8926bea67e1f6c8031bd335ba7e')
const range=(a,b,n=32)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
const quantize=x=>Math.round(x*1000)
function bend(a,b){
 const frames=range(a,b).map(box)
 const curve=key=>frames.map(p=>{
  const rest=frames[0][key]
  const u=T.MathUtils.clamp((p[key]-rest)/(frames.at(-1)[key]-rest),0,1)
  return quantize(u)
 })
 return {hip:curve('height'),torso:curve('lean')}
}
// Both bend curves run from standing to the floor. The return is played backwards.
const down=bend(40,100),up=bend(166,100)
const stride=range(9,140).map(walk)
const swing=stride.map(p=>quantize(p.swing/7))
const clearance=stride.map(p=>quantize(Math.max(0,p.clearance/2.8)))
swing[32]=swing[0]
clearance[32]=clearance[0]
// Remove drift between successive heel strikes (especially the root's
// travel through the capture volume). Leave both halves asymmetric.
function periodic(key){
 const drift=stride[32][key]-stride[0][key]
 const values=stride.map((p,i)=>p[key]-drift*i/32)
 const mean=values.slice(0,32).reduce((a,b)=>a+b)/32
 return values.map(x=>quantize(x-mean))
}
const gait=Object.fromEntries(['roll','yaw','bank','strideYaw','lean','height','neck','bend','shift']
 .map(key=>[key,periodic(key)]))
const data={down,up,swing,clearance,gait}
writeFileSync('src/household-motion.json',JSON.stringify(data)+'\n')
