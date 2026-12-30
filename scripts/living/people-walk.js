import {hinge} from '../../castles/ogmore/threejs/src/joints.js'
import motion from '../../castles/ogmore/threejs/src/household-motion.json'

// Retarget Ogmore's closed CMU gait to a route in metres. Sample in
// distance, including while slowing for the last step. No frame counters
// or retained transforms, so pausing and changing detail do not shift feet.
const {PI,sin,cos,min,max,abs}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
function sample(values,t){
  const count=values.length-1,x=t*count,i=Math.floor(x),f=x-i
  const a=values[(i+count-1)%count],b=values[i],c=values[(i+1)%count],d=values[(i+2)%count]
  return (a*(1-f)**3+b*(4-6*f*f+3*f**3)+c*(1+3*f+3*f*f-3*f**3)+d*f**3)/6000
}

export function stride(T,look,bones,pose,{distance=0,speed=0,length,ground,pivot=0}={}){
  const size=look.size
  const pairs=length>0?max(1,Math.round(length/(size*1.024))):Infinity
  const cycle=length>0?pairs*max(0,min(1,distance/length)):distance/(size*1.024)
  const span=length>0?length/(size*pairs):1.024
  const half=u=>u*(1.5+u*(8-24*u))
  const beat=cycle<.25&&length>0?half(cycle):cycle>pairs-.25?pairs+.5-half(pairs-cycle):cycle+.25
  const phase=beat-Math.floor(beat)
  const weight=length>0?ease(min(distance,length-distance)/.29):ease(abs(speed)/.52)
  const v=(...p)=>new T.Vector3(...p)
  const gait=key=>weight*sample(motion.gait[key],phase)
  const bank=-gait('bank'),yaw=gait('strideYaw'),rhythm=sin(2*PI*phase)
  const turning=min(1,abs(pivot)/PI),dir=Math.sign(pivot),lead=sin(PI*turning)
  const transfer=dir*lead*sin(7*PI*turning+.35)
  const sway=-.026*weight*rhythm-.048*gait('shift')-.039*transfer
  const lean=.042*weight+gait('lean'),twist=1.41*gait('yaw')-.49*yaw+.125*lead*dir
  const roll=-gait('roll')-.061*transfer
  pose.turn+=.39*lead*dir
  let lift=.005*weight+.045*gait('height')
  const feet=[]
  for(const sign of [-1,1]){
    const offset=sign<0?0:.5
    const k=Math.floor(beat+offset),p=beat+offset-k
    const anchor=n=>length>0?min(pairs,max(0,n-offset)):n-offset
    const a=anchor(k),b=anchor(k+1)
    const target=a+(b-a)*ease(2*p-1)
    const z=(target-cycle)*span
    const air=p>.5?sin((2*p-1)*PI):0
    const range=sign>0&&(k===0||k===pairs)&&length>0?.73:1
    let swing=range*(.067*sample(motion.clearance,p)+.027*air)*ease((p-.5)*30)*ease((1-p)*20)
    const toe=cue(p,.437,.532,.537,.675),heel=cue((p+.12)%1,0,.092,.092,.165)
    const rock=weight*range*(.246*toe-.182*heel),contact=rock>0?.17:-.082
    const pitch=rock+range*.29*air*sin((2*p-1)*PI*2)
    let bearing=0
    if(turning>0&&turning<1){
      // Rotate the local foot frame against the ongoing change in heading.
      // Between lifts the shoe holds both its position and world angle.
      let planted=0
      for(let j=sign*dir>0?0:1;j<7;j+=2){
        const q=turning*7-j
        const next=j>=5?PI:(j+1.5)*PI/7
        planted+=(next-planted)*ease(q)
        if(q>0&&q<1)swing+=.053*sin(PI*q)**2
      }
      bearing=dir*planted-pivot
    }
    const ankle=v(sign*.103,.08+swing+contact*sin(rock)-.08*(1-cos(rock)),
      z+.08*sin(rock)+contact*(1-cos(rock))).applyAxisAngle(v(0,1,0),bearing)
    const surface=(x,z)=>ground?ground(x*size,z*size)/size:0
    const height=surface(ankle.x,ankle.z)
    // Seat the outline on the local grade. At heel strike the front
    // rolls down, at toe-off the heel rises around the front contact.
    const c=cos(bearing),s=sin(bearing)
    const at=(x,z)=>surface(ankle.x+x*c+z*s,ankle.z+z*c-x*s)
    const along=(at(0,.18)-at(0,-.076))/.256,side=(at(.049,0)-at(-.049,0))/.098
    const grade=-Math.atan(along),across=Math.atan(side)
    const gx=c*side+s*along,gz=c*along-s*side
    ankle.y+=height+.002
    const hip=v(.103*sign,0,0).applyEuler(new T.Euler(0,yaw,bank,'YZX'))
    hip.add(v(sway,.84,0))
    const limit=ankle.y+Math.sqrt(max(0,.769**2-(ankle.z-hip.z)**2-(ankle.x-hip.x)**2))-hip.y
    const blend=max(0,.028-abs(lift-limit))
    lift=min(lift,limit)-blend*blend/.112
    feet.push({sign,hip,ankle,pitch:pitch+grade,bearing,across,height,gx,gz,rock,swing,arc:weight*sample(motion.swing,p)})
  }
  const move=(bone,origin,point)=>bone.position.copy(origin).applyQuaternion(bone.quaternion).negate().add(point)
  const pelvis=bones[0]
  pelvis.rotation.set(0,.63*yaw,.51*bank,'YZX')
  move(pelvis,v(0,1,0),v(sway,1+lift,0))
  for(const foot of feet){
    const {sign,hip,ankle,pitch,across}=foot
    hip.y+=lift
    const knee=hinge(hip,ankle,.406,.366,v(.064*sign,0,1))
    const i=sign<0?10:13
    const thigh=bones[i],calf=bones[i+1],boot=bones[i+2]
    const x=sign*.103
    thigh.quaternion.setFromUnitVectors(v(0,-.4,.019).normalize(),knee.clone().sub(hip).normalize())
    calf.quaternion.setFromUnitVectors(v(0,-.36,-.019).normalize(),ankle.clone().sub(knee).normalize())
    boot.rotation.set(pitch,foot.bearing,across,'YXZ')
    move(thigh,v(x,.84,0),hip)
    move(calf,v(x,.44,.019),knee)
    move(boot,v(x,.08,0),ankle)
    foot.knee=knee
    const hand=sign<0?pose.left:pose.right
    hand[0]+=sway
    hand[1]+=lift
    if(look.role==='porter'){
      // Both hands share a rigid load. Slight counterturn at the hip.
      hand[2]+=.016*weight
    }else if(sign<0&&['archer','pilgrim','groom'].includes(look.role)){
      hand[1]+=.067*weight
      // Walking weight is zero at a turn. Lift the staff early, carry
      // it across the pivot and plant it as the last foot settles.
      if(look.role==='pilgrim')hand[1]+=.067*(1-(1-lead)**3)
      hand[2]+=.065*foot.arc
      hand[3]=(hand[3]||0)+.115*foot.arc
    }else{
      const arc=.188*foot.arc
      hand[0]+=(.258*sign+sway-hand[0])*weight
      hand[1]+=(.799+lift+.95*arc**2-hand[1])*weight
      hand[2]+=(.065+arc-hand[2])*weight
      hand[3]+=(1.32-.26*foot.arc-hand[3])*weight
    }
  }
  return {feet,phase,weight,lean,roll,lift,sway,twist,nod:.6*gait('neck')}
}
