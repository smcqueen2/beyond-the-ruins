import * as T from 'three'
import {exercise,practice,practicePath,practiceTime} from './drill.js'
import {partner,receive} from './partner.js'
import {hinge} from './joints.js'
import {ewe,crown,nuzzle} from './flock.js'
import {glance,breath} from './watchman.js'
import {surfaceHeight as localGround} from './land.js'
import motion from './household-motion.json'
import {axis,plan} from './model.js'
import {sentry,ramparts,distanceFraction,walkerPath} from './patrols.js'
import {armPose,cue,signal} from './gestures.js'
import {attend,turnToWatch} from './onlookers.js'
import {landmarks} from './attention.js'

// Beside the market pottery, on the open side of the counter.
export const delivery=axis(plan.hall)[0].sub(-6.7,-8.75,.51)

// Sample the compact CMU curves by scene time or travelled distance. No
// independent animation clock, including while a model download is pending.
function sample(track,u){
 const index=T.MathUtils.clamp(u,0,1)*(track.length-1)
 const i=Math.min(Math.floor(index),track.length-2)
 return T.MathUtils.lerp(track[i],track[i+1],index-i)*.001
}

// Ease into the vertical limit of each planted leg. A hard minimum
// gives the pelvis a sharp change of velocity as a knee straightens.
function supportedLift(lift,limit){
 const blend=Math.max(0,.034-Math.abs(lift-limit))
 return Math.min(lift,limit)-blend*blend/(4*.034)
}

function stepBeat(cycle,steps,deck){
 // Preserve the captured stance anchors and match the speed of the
 // first and last half steps to the full stride at the join.
 const half=u=>deck?4*u:u*(3+u*(16-48*u))
 return cycle<.25?half(cycle):cycle>steps-.25?2*steps+1-half(steps-cycle):2*cycle+.5
}

// The closed capture has one duplicate endpoint. A periodic cubic
// B-spline keeps velocity continuous as each key goes by.
function gaitSample(track,u){
 const n=track.length-1,x=u*n,i=Math.floor(x),f=x-i
 const a=track[(i+n-1)%n],b=track[i],c=track[(i+1)%n],d=track[(i+2)%n]
 return (a*(1-f)**3+b*(4-6*f*f+3*f**3)+c*(1+3*f+3*f*f-3*f**3)+d*f**3)/6000
}

// Each shape uses a single instanced draw for the entire household. The
// figures share the scene's sun, shadows, water reflections and pause clock.
export function household(scene,posts=ramparts,surfaceHeight=localGround){
 const waving=armPose()
 let stamp
 const wool=new T.MeshStandardMaterial({roughness:1,flatShading:true})
 function batch(geometry){
  const mesh=new T.InstancedMesh(geometry,wool,geometry.type==='SphereGeometry'?240:72)
  mesh.name='Household'
  mesh.userData.option='household'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  return mesh
 }
 const round=batch(new T.SphereGeometry(.5,8,6))
 const cloth=batch(new T.CylinderGeometry(.37,.5,1,9))
 const local=new T.Object3D(),root=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color()
 // A detailed actor removes a variable number of instances. Recolour only
 // reassigned slots so the common basket, spear and sheep keep their dyes.
 const dyes=new Map([round,cloth].map(m=>[m,new Uint32Array(m.instanceMatrix.count)]))
 function colour(mesh,value){
  const slots=dyes.get(mesh)
  if(slots[mesh.count]===value)return
  slots[mesh.count]=value
  mesh.setColorAt(mesh.count,tint.setHex(value))
  mesh.instanceColor.needsUpdate=true
 }
 function part(mesh,color,x,y,z,w,h,d,pitch=0,roll=0,yaw=0){
  local.position.set(x,y,z)
  local.scale.set(w,h,d)
  local.rotation.set(pitch,yaw,roll)
  local.updateMatrix()
  colour(mesh,color)
  mesh.setMatrixAt(mesh.count++,matrix.multiplyMatrices(root.matrix,local.matrix))
 }
 function place(x,n,heading,scale,bob=0){
  root.position.set(x,surfaceHeight(x,n)+bob,-n)
  root.rotation.y=heading
  root.scale.setScalar(scale)
  root.updateMatrix()
 }
 const leather=0x51362b,skin=0xb77f60
 const vector=new T.Vector3(),unit=new T.Vector3(0,1,0)
 function limb(color,a,b,r){
  vector.subVectors(b,a)
  local.position.lerpVectors(a,b,.5)
  local.scale.set(r,vector.length()+.035,r)
  local.quaternion.setFromUnitVectors(unit,vector.normalize())
  local.updateMatrix()
  colour(round,color)
  round.setMatrixAt(round.count++,matrix.multiplyMatrices(root.matrix,local.matrix))
 }
 const v=(...args)=>new T.Vector3(...args)
 const smooth=x=>T.MathUtils.smoothstep(x,0,1)
 function sole(ankle,pivot=0){
  // Sample the actual patch under the shoe, including the slope on the
  // pasture. A planted boot keeps this bearing throughout a pivot.
  const p=ankle.clone().applyMatrix4(root.matrix)
  const angle=pivot+root.rotation.y,c=Math.cos(angle),s=Math.sin(angle)
  const at=(x,z)=>surfaceHeight(p.x+x*c+z*s,-p.z+x*s-z*c)
  return {pitch:Math.atan2(at(0,-.08)-at(0,.18),.26),bank:Math.atan2(at(.06,0)-at(-.06,0),.12)}
 }
 // At the change of grade below the lodging the toe and heel may sit
 // on different triangles. Use the fitted boot outline to take up that
 // difference before solving the knees, retaining any airborne lift.
 const outline=Array.from({length:16},(_,i)=>v(.066*Math.cos(i*Math.PI/8),-.083,.06+.143*Math.sin(i*Math.PI/8)))
 function seatBoot(ankle,pivot,pitch){
  const slope=sole(ankle,pivot)
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch+slope.pitch,pivot,slope.bank,'YXZ'))
  let adjust=0
  for(const point of outline){
   vector.copy(point).applyQuaternion(rotation).add(ankle).applyMatrix4(root.matrix)
   adjust=Math.max(adjust,surfaceHeight(vector.x,-vector.z)-vector.y)
  }
  ankle.y+=adjust/root.scale.y
  return slope
 }
 function figure(coat,hood,lift,lean,turn){
  part(cloth,coat,0,.785+lift,0,.54,.49,.412,lean*.34)
  part(cloth,coat,0,1.17+lift,.18*Math.sin(lean),.493,.49,.368,lean)
  part(cloth,leather,0,1+lift,0,.489,.056,.395)
  const neck=1.02+lift+.41*Math.cos(lean),z=.41*Math.sin(lean)
  part(cloth,hood,0,neck-.047,z,.59,.186,.436,lean)
  part(round,hood,0,neck+.14,z-.027,.318,.39,.35)
  const x=.108*Math.sin(turn),front=z+.108*Math.cos(turn)
  part(round,skin,x,neck+.139,front,.218,.269,.173)
  part(round,skin,x*1.84,neck+.129,z+1.84*(front-z),.046,.061,.061)
  for(const s of [-1,1])part(round,leather,x*1.65+s*.044,neck+.162,z+1.65*(front-z)-s*.044*Math.sin(turn),.024,.014,.014)
  part(round,hood,x*.55,neck+.266,z+.035,.298,.134,.297)
 }
 function patrol(route,t,angle,detail){
  const {id,frame:a,end:b,floor,scale,coat,seconds,rest,offset}=route
  trip(detail||null,id,t+offset,a.x,a.y,b.x-a.x,b.y-a.y,seconds,rest,coat,0x646667,scale,floor,angle,route)
 }
 // Walk a measured number of half-metre steps, then pause and turn in place.
 // During stance the foot moves backwards in local space at walking speed.
 function trip(resident,id,t,x,n,dx,dn,seconds,rest,coat,hood,scale,floor,angle,route){
  const length=Math.hypot(dx,dn),leg=seconds+rest
  const watching=!!route?.portrait
  const u=t%(2*leg),back=u>=leg,phase=u%leg
  const f=distanceFraction(phase,seconds),travel=length*f
  // Finish the string check while still facing along the planks.
  const inspectTime=rest*.55
  function pivot(p,returning){
   if(watching)return turnToWatch(route,p,returning)
   const wave=id==='guard'&&!returning,check=route?.bow&&!returning
   const tend=id==='shepherd'&&!returning
   const duration=tend?1.61:wave?2.32:check?rest*.42:.75*rest
   const delay=tend?2.1:wave?1.75:check?inspectTime:.24
   return {duration,q:T.MathUtils.clamp((p-seconds-delay)/duration,0,1)}
  }
  const pivotTime=pivot(phase,back).q
  const direction=route?.outward?route.outward*(back?-1:1):1
  const rotation=direction*Math.PI*smooth(pivotTime)
  const yaw=Math.atan2(dx,-dn)+Math.PI*(+back)+rotation
  const ratio=back?1-f:f
  place(x+dx*ratio,n+dn*ratio,yaw,scale)
  const deck=floor!==undefined,armed=deck||watching
  if(deck){
   root.position.y=floor
   root.updateMatrix()
  }
  const rig=resident?.(id,root)
  if(watching&&!rig)return
  const steps=Math.round(length/(scale*1.04)),cycle=f*steps
  const size=length/steps/scale,weight=smooth(Math.min(travel,length-travel)/.29)
  // Half-length first and last steps start and end with the feet together.
  const beat=stepBeat(cycle,steps,deck)
  const rhythm=Math.PI*beat
  const curve=deck?sample:gaitSample
  const gait=key=>weight*curve(motion.gait[key],beat/2%1)
  // Reflect the capture's left (+X) onto the garment's left (-X).
  // Hip width is fixed, and the arms and legs solve from the rotated sockets.
  const bank=-gait('bank'),yawHip=gait('strideYaw')
  const roll=-gait('roll')
  const hipAxis=v(.097,0,0).applyEuler(new T.Euler(0,yawHip,bank,'YZX'))
  let lift=.008*weight+.049*gait('height')
  const lead=Math.sin(Math.PI*pivotTime)
  const tend=id==='shepherd'?cue(u,8.12,8.92,10.12,10.78):0
  const pet=tend*nuzzle(t-5)
  // Move the pelvis over the supporting leg before lifting the other
  // shoe. Angle the shoulders the other way to keep the head stable.
  const transfer=deck?0:direction*lead*Math.sin(7*Math.PI*pivotTime+.38)
  const sway=-.026*weight*Math.sin(rhythm)-.048*gait('shift')+.014*lead*direction*Math.sin(7*Math.PI*pivotTime)
    -.046*transfer+.037*tend-.015*pet
  let twist=1.45*gait('yaw')-.49*yawHip+direction*.135*lead
  let turn=.15*Math.sin(.61*t)+.46*lead,nod=0
  if(id==='walker'){
   // Look across the ward on the first cut, then acknowledge the pair
   // on the way back. Use a wrapped bearing when crossing north.
   const glance=cue(u,.39,1.26,2.17,3.44)+cue(u,17.44,18.61,21.78,22.72)
   const bearing=Math.atan2(7.47-root.position.x,-2.65-root.position.z)-yaw
   const aim=T.MathUtils.clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing)),-1.08,1.08)
   turn=T.MathUtils.lerp(turn,aim,glance)
   twist+=.20*glance*aim
   nod=.162*cue(u,19.31,19.65,19.76,20.23)-.067*glance
  }
  if(id==='shepherd'&&!back){
   const focus=smooth((f-.31)/.48)*(1-smooth(pivotTime*3))
   const bearing=Math.atan2(-25-root.position.x,17-root.position.z)-yaw
   const look=Math.atan2(Math.sin(bearing),Math.cos(bearing))
   turn=T.MathUtils.lerp(turn,T.MathUtils.clamp(look,-.65,.65),focus)
   nod=.31*focus
  }
  const feet=[-1,1].map(s=>{
   // Interpolate only the swinging foot. A stance anchor is a fixed
   // distance down the path, even during acceleration or deceleration.
   const shift=s>0?.5:0,k=Math.floor(beat/2+shift),p=beat/2+shift-k
   const target=T.MathUtils.lerp(T.MathUtils.clamp(k-shift,0,steps),Math.min(steps,k+1-shift),smooth(2*p-1))
   const step=(target-cycle)*size
   // Stagger the half-turn. A grounded shoe holds its world angle and
   // position while the hips rotate over it and the other foot steps.
   let pivot=0,rise=0
   if(pivotTime>0&&pivotTime<1){
    const beat=pivotTime*7
    let planted=0
    for(let j=s*direction>0?0:1;j<7;j+=2){
     const q=T.MathUtils.clamp(beat-j,0,1)
     const next=j>=5?Math.PI:Math.PI*smooth((j+1.5)/7)
     planted=T.MathUtils.lerp(planted,next,smooth(q))
     if(q>0&&q<1)rise=.055*Math.sin(q*Math.PI)**2
    }
    pivot=direction*planted-rotation
   }
   const stride=(s>0&&(k===0||k===steps))?.72:1
   const air=p>.5?Math.sin((2*p-1)*Math.PI):0
   const landing=deck?1:smooth((1-p)*20)
   let swing=stride*(.068*curve(motion.clearance,p)+.027*air)*(p>.5?smooth((p-.5)*30):0)*landing+rise
   let pitch=stride*.29*air*Math.sin((2*p-1)*Math.PI*2)
   const ankle=v(s*.097,0,step).applyAxisAngle(unit,pivot)
   if(!deck&&weight){
    // Peel off the toe, then roll from the heel into flat stance.
    // Rotate about the sole contact, not about a stationary ankle.
    const toe=cue(p,.437,.532,.537,.675)
    const heel=cue((p+.12)%1,0,.092,.092,.165)
    const rock=weight*stride*(.246*toe-.182*heel)
    const axis=rock>0?.186:-.081
    ankle.z+=.08*Math.sin(rock)+axis*(1-Math.cos(rock))
    swing+=axis*Math.sin(rock)-.08*(1-Math.cos(rock))
    pitch+=rock
   }
   const point=ankle.clone().applyMatrix4(root.matrix)
   const ground=deck?0:(surfaceHeight(point.x,-point.z)-root.position.y)/scale
   // The walker's ankle sits 80 mm above the sole. Keep 2 mm of
   // clearance for the change of grade beside the keep steps.
   ankle.y=(id==='walker'?.082:.083)+swing+ground
   const slope=watching?seatBoot(ankle,pivot,pitch):null
   // Lower the pelvis on uneven ground before solving either leg.
   const hip=hipAxis.clone().multiplyScalar(s).add(v(sway,.84,0))
   const limit=ankle.y+Math.sqrt(.772**2-(ankle.z-hip.z)**2-(ankle.x-hip.x)**2)-hip.y
   lift=deck?Math.min(lift,limit):supportedLift(lift,limit-.005)
   return {s,hip,ankle,pivot,pitch,slope,arc:.195*weight*curve(motion.swing,p)}
  })
  const carry=Math.max(0,lift+.065*weight+.035*lead)
  const clock=t-(route?.offset||0)
  const reaction=watching?attend(route,root,clock):null
  // The leaf is also the clock for the gate signals, so reversing or
  // pausing the bridge never leaves a hand behind on a moving shaft.
  const escort=id==='guard',above=id==='lookout'
  const brace=escort?T.MathUtils.smoothstep(angle,.38,.91):reaction?.brace||0
  const call=escort?cue(angle,.02,.21,.32,.62):above?cue(angle,.22,.48,.64,.93):0
  const raise=watching?reaction.answer:armed?Math.max(signal(id,clock),call)*(1-brace):0
  const staffX=.319-.157*brace
  twist+=.18*brace+(reaction?.twist||0)
  lift-=.031*brace+(reaction?.crouch||0)
  const tilt=armed?weight*(.111+.046*Math.sin(rhythm+.7))+.055*lead+.067*raise+.074*brace:0
  // At the first rest on the wall, bring the stave across the chest
  // and feel along the string. The return stop stays free for signals.
  const stop=phase-seconds
  const inspect=watching?reaction.check:route?.bow&&!back?cue(stop,.04,.78,inspectTime-.72,inspectTime):0
  const check=watching?reaction.check:inspect?cue(stop,.24,.96,inspectTime-.91,inspectTime-.14):0
  const bowGrip=route?.bow?v(.319-.212*inspect,1.218+carry-.038*inspect,.313+.119*inspect):null
  const bowAngle=route?.bow?new T.Quaternion().setFromEuler(new T.Euler(tilt+.12*inspect,.81*inspect,.14*inspect,'YXZ')):null
  if(armed){
   turn=glance(t,angle)*(1-raise)+direction*.43*lead-.22*raise
   nod=.045*Math.sin(t*1.34)-.08*angle+.09*raise*Math.sin(clock*5)
   nod+=above?.44*call:-.235*call+.143*brace
   turn-=above?.37*call:.195*brace
   if(reaction){
    turn=reaction.turn+.19*lead*direction
    nod=reaction.nod+.041*Math.sin(1.42*t)
   }
   if(inspect){
    turn=T.MathUtils.lerp(turn,.04,inspect)
    nod=T.MathUtils.lerp(nod,.46+.065*Math.sin(stop*3),inspect)
   }
   const height=d=>1.218+carry+d*Math.cos(tilt)
   const depth=d=>.313+d*Math.sin(tilt)
   if(route.bow){
    if(!rig){
     const tip=h=>v(.11*h*h,.84*h,-.144*h*h).applyQuaternion(bowAngle).add(bowGrip)
     for(let i=-4;i<4;i++)limb(0x945c2e,tip(i/4),tip((i+1)/4),.038)
     limb(0xdbc99d,tip(-1),tip(1),.009)
     limb(leather,v(.223,.61+lift,-.19),v(.234,1.08+lift,-.27),.145)
     limb(0xa3834b,v(.234,1.07+lift,-.27),v(.239,1.37+lift,-.32),.065)
    }
   }else{
    part(cloth,0x694222,staffX,height(-.158),depth(-.158),.041,2.12,.041,tilt)
    if(!rig)part(round,0x7b807d,staffX,height(.983),depth(.983),.075,.236,.054,tilt)
   }
  }
  // Reconstruct each excitation from the actual past path, including the
  // turn and stop. No wind or pivot lag depends on the last frame drawn.
  rig?.drape?.(clock,delay=>{
   const u=(t+2*leg-delay)%(2*leg),returning=u>=leg,p=u%leg
   const {duration,q,rate}=pivot(p,returning)
   const dir=route?.outward?route.outward*(returning?-1:1):1
   const angle=Math.atan2(dx,-dn)+Math.PI*(+returning+dir*smooth(q))
   const f=distanceFraction(p,seconds),cycle=f*steps
   const beat=stepBeat(cycle,steps,deck)
   const stride=smooth(length*Math.min(f,1-f)/.29)*Math.sin(Math.PI*beat)
   return {angle,spin:dir*6*Math.PI*q*(1-q)*(rate??1/duration),stride}
  })
  const lean=.025+.039*weight+gait('lean')+.821*tend-.093*pet+(reaction?.lean||0)
  lift-=.181*tend-.027*pet+.016*transfer**2
  nod+=.132*tend+.103*pet
  twist-=.058*tend+.089*pet
  nod+=.61*gait('neck')
  const shoulderRoll=roll-.072*transfer+.061*tend
  if(rig)rig.body(lift,lean,turn,0,0,t,twist,nod,carry,sway,tilt,raise,shoulderRoll,bank,yawHip)
  for(const {s,hip,ankle,pivot,pitch,arc,slope} of feet){
   const hand=v(s*.239+sway,.796+lift+arc*arc*.86,.045+arc)
   const shoulder=v(s*.192,1.39+lift,.013).applyAxisAngle(unit,twist)
   shoulder.x+=sway
   shoulder.y+=s*.192*roll
   if(!armed){
    // Use the actual sewn shoulder line, including the weight shift
    // and torso angle. Keep the relaxed fingers clear of the pouch.
    shoulder.set(s*.198,.375,0).applyEuler(new T.Euler(lean,twist,shoulderRoll+.49*sway))
      .add(v(sway,1.015+lift,0))
    hand.x+=s*(.039+.024*lead+.019*Math.abs(arc)/.195)
    hand.z+=.038*lead-s*.052*transfer
    hand.y+=.025*lead+s*.19*(shoulderRoll-roll)
   }
   hip.y+=lift
   hand.y+=s*.192*roll+.033*weight*curve(motion.gait.bend,(beat/2+(s>0?.5:0))%1)
   const knee=hinge(hip,ankle,.40,.375,v(s*.05,0,1))
   let weapon
   if(armed&&s>0){
    // Lock the curled hand to the tilted grip. Solve backwards from
    // the wrist so shoulder roll never pulls the elbow off the sleeve.
    hand.set(staffX,1.218+carry,.313)
    if(bowGrip)hand.copy(bowGrip)
    const rotation=bowAngle||new T.Quaternion().setFromAxisAngle(v(1,0,0),tilt)
    const wrist=v(-.011,-.018,-.055).applyQuaternion(rotation).add(hand)
    const elbow=hinge(shoulder,wrist,Math.hypot(.071,.295,.025),
     Math.hypot(.06,.098,.233),v(.24,-1,-.49))
    weapon={rotation,wrist,elbow,upper:elbow.clone().sub(shoulder).normalize(),
     forearm:wrist.clone().sub(elbow).normalize()}
   }
   if(armed&&s<0){
    waving.solve(arc,lift-.177*roll,sway,watching?0:raise,clock,weight*.18+.45*gait('bend'),twist)
    if(watching&&raise){
     // The archer signals over the line of practice. The spearman
     // acknowledges him a beat later with a hand to his chest.
     const target=route.bow?v(-.335,1.823,.265):v(-.052,1.346,.225)
     waving.touch(target,raise)
    }
    if(brace){
     const grasp=v(staffX,1.218+carry+.175*Math.cos(tilt),.313+.175*Math.sin(tilt))
     waving.touch(grasp,brace)
    }
    if(check){
     const along=.16+.068*Math.cos(3*stop)
     waving.touch(v(.11,along,-.144).applyQuaternion(bowAngle).add(bowGrip),check)
    }
    shoulder.copy(waving.base)
    hand.copy(waving.hand)
   }
   if(id==='walker'&&s>0){
    const touch=cue(u,18.47,19.34,19.88,20.88)
    const cap=v(.128,.214,.156).applyEuler(new T.Euler(lean*.56+nod,turn,shoulderRoll*.36))
    cap.add(v(0,.495,0).applyEuler(new T.Euler(lean,twist,shoulderRoll+.49*sway)))
    cap.add(v(sway,1.015+lift,0))
    hand.lerp(cap,touch)
    hand.x+=.093*Math.sin(touch*Math.PI)
    hand.z+=.287*Math.sin(touch*Math.PI)
   }
   if(tend){
    if(s>0){
     const touch=cue(u,8.19,8.94,10.11,10.71)
     const target=crown(t-5).applyMatrix4(root.matrix.clone().invert())
     hand.lerp(target,touch)
     hand.y+=.138*Math.sin(touch*Math.PI)
     hand.x+=.064*Math.sin(touch*Math.PI)
    }else hand.lerp(v(-.31,.834,.19),tend)
   }
   if(rig){
    stamp?.(root,ankle,pivot,floor)
    const offer=id==='walker'&&s>0?cue(u,18.23,19.09,20.03,21.13):0
    const pole=v(s*.19+.64*offer,-.15-.47*offer,-1+1.38*offer)
    const elbow=armed?(weapon||waving).elbow:hinge(shoulder,hand,.30,.28+.058,pole)
    const action=armed?(weapon||waving):sole(ankle,pivot)
    rig.side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,action,slope)
    continue
   }
   if(armed){
    limb(0x594638,hip,knee,.158)
    limb(0x594638,knee,ankle,.128)
   }else limb(0x675444,v(s*.097,.813+lift,0),ankle,.153)
   part(round,leather,ankle.x+.04*Math.sin(pivot),ankle.y-.021,ankle.z+.04*Math.cos(pivot),.15,.124,.271,pitch,0,pivot)
   if(armed){
    const elbow=(weapon||waving).elbow
    limb(hood,shoulder,elbow,.171)
    limb(hood,elbow,hand,.13)
   }else limb(coat,shoulder,hand,.15)
   part(round,skin,hand.x,hand.y,hand.z,.106,.151,.11)
  }
  if(!rig)figure(coat,hood,lift,lean,turn)
 }
 function drill(detail,time){
  const t=practiceTime(time)
  const pupil=exercise(t,root,hinge)
  const point=pupil.sides[1].tip.clone().applyMatrix4(root.matrix)
  const target=pupil.sides[0].boss.clone().applyMatrix4(root.matrix)
  const blue=fencer(detail,t,practice,pupil)
  const marks=detail&&landmarks(root,pupil,breath(t))
  const teacher=receive(t,root,hinge,point,target)
  const red=fencer(detail,t,partner,teacher)
  blue?.watch?.(t,landmarks(root,teacher,breath(t)))
  red?.watch?.(t,marks)
 }
 function fencer(detail,t,role,{lift,lean,turn,twist,roll,sides,nod}){
  const rig=detail&&detail(role.id,root)
  if(rig){
   rig.drape(t,d=>role===practice?practicePath(t-d):{angle:Math.PI,spin:twist,stride:lean})
   rig.body(lift,lean,turn,0,0,t,twist,nod,0,0,0,0,roll)
  }else figure(role.coat,0x646667,lift,lean,turn)
  for(const side of sides){
   const {s,hip,knee,ankle,shoulder,elbow,hand,pivot,tip,pitch=0}=side
   if(rig){
    stamp?.(root,ankle,pivot)
    rig.side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,0,lift,pitch,side,sole(ankle,pivot))
    continue
   }
   limb(0x594638,hip,knee,.158)
   limb(0x594638,knee,ankle,.128)
   part(round,leather,ankle.x,ankle.y-.02,ankle.z,.15,.124,.27,pitch,0,pivot)
   limb(0x646667,shoulder,elbow,.167)
   limb(0x646667,elbow,hand,.13)
   part(round,skin,hand.x,hand.y,hand.z,.11,.129,.11)
   if(tip)limb(0xb8b8ae,hand,tip,.057)
   else{
    const {boss,normal}=side
    const large=role===partner
    part(round,large?0x853328:0x485863,boss.x,boss.y,boss.z,large?.64:.368,large?.82:.368,.112,
     -Math.atan2(normal.y,normal.z),0,Math.asin(normal.x))
   }
  }
  return rig
 }
 function provision(resident,t){
  place(delivery.x,delivery.y,delivery.a,.97)
  const rig=resident?.('carrier',root)
  const phase=t%14,stroke=phase<8?motion.down:motion.up
  const progress=phase<8?(phase-2)/2.3:1-(phase-8)/2.1
  const dip=sample(stroke.hip,progress),incline=sample(stroke.torso,progress)
  // Settle the weight against one hip, then present the fruit before
  // putting it down. Wrap the performance across the idle loop, leaving
  // the carrier's feet planted through the whole transfer.
  const hold=(phase+4)%14
  const shift=cue(hold,.07,1.04,2.23,3.58)
  const offer=cue(hold,2.28,3.71,4.77,5.96)
  const look=cue(hold,1.51,2.54,4.89,5.86)
  const assent=cue(hold,3.14,3.49,3.56,4.05)
  const draw=cue(phase,7.53,7.93,8.12,8.67)
  const rise=cue(phase,8,8.44,9.52,10.58)
  const breath=.005*Math.sin(t*Math.PI*4/7)
  const side=-.072*shift+.052*offer
  const reach=.393+.139*dip+.074*offer-.029*shift
  const floor=v(0,0,reach).applyMatrix4(root.matrix)
  const base=T.MathUtils.lerp(.63+.084*offer+.043*shift+breath,
   (surfaceHeight(floor.x,-floor.z)-root.position.y)/.97,dip)
  // The recorded trunk leads the hips, reduced to clear the wider basket.
  const lean=.17+.94*T.MathUtils.lerp(dip,incline,.36)+.067*offer-.048*shift+.084*draw
  const lift=-.006-.438*dip-.029*shift-.021*offer-.026*draw-.014*rise
  const seat=-.11*dip-.017*offer
  // Once the base is fully on the ground she checks the top apple.
  // Only release the rim on the right. Lift vertically before clearing
  // the other fruit, and lower it into its original place before regripping.
  const pick=cue(phase,4.56,5.32,6.98,7.79)
  const examine=cue(phase,5.34,5.99,6.29,6.96)
  const wrist=examine*Math.sin((phase-5.36)*4.7)
  const fruit=v(.002+.148*examine,.358+.323*examine,-.005+.091*examine+.025*wrist)
  const turn=.14*Math.sin(Math.PI*t/7)*(1-dip)+.36*examine+.092*wrist+.384*look
  const sway=-.054*shift+.027*offer-.019*pick+.017*rise
  const twist=-.097*shift+.115*offer+.159*examine
  const roll=-.084*shift+.047*offer+.074*examine
  const nod=.07+.19*dip-.37*examine-.212*look+.167*assent+.129*draw+.107*rise
  rig?.drape?.(t,()=>({angle:delivery.a,spin:0,stride:0}))
  if(rig)rig.body(lift,lean,turn,dip,seat,t,twist,nod,0,sway,0,0,roll)
  for(const s of [-1,1]){
   const hip=v(s*.097+sway,.84+lift,seat),ankle=v(s*.123,.08,0)
   const contact=ankle.clone().applyMatrix4(root.matrix)
   ankle.y+=(surfaceHeight(contact.x,-contact.z)-root.position.y)/.97
   const knee=hinge(hip,ankle,.40,.368,v(s*.24,0,1))
   const shoulder=v(s*.184,.35,0).applyEuler(new T.Euler(lean,twist,roll+.49*sway))
     .add(v(sway,1.015+lift+breath,seat))
   const hand=v(s*.208+side,base+.32,reach)
   if(s>0){
    hand.lerp(v(fruit.x+.029,base+fruit.y+.016,reach+fruit.z-.014),pick)
    hand.y+=.098*Math.sin(Math.PI*pick)
   }
   // For the detailed grip solve to the wrist. The small figure
   // reaches an additional 58 mm to the centre of its hand.
   const grip=rig?.grasp?.(s,hand,s>0?pick:0,examine)
   const elbow=grip?hinge(shoulder,hand,.252676,.240157,v(s*.65,-.45,-.73)):
     hinge(shoulder,hand,.252676,.240157+.058,v(s*.64,-.45,-1))
   if(rig){
    stamp?.(root,ankle,0)
    rig.side(s,hip,knee,ankle,shoulder,elbow,hand,0,0,lift,0,sole(ankle),grip)
    continue
   }
   limb(0x554434,knee,ankle,.152)
   limb(0x554434,knee,hip,.189)
   part(round,leather,s*.123,ankle.y-.016,.04,.146,.128,.282)
   limb(0x596454,shoulder,elbow,.17)
   limb(0x596454,elbow,hand,.13)
   part(round,skin,hand.x,hand.y,hand.z,.107,.133,.104)
  }
  if(!rig)figure(0x596454,0xb5a182,lift,lean,turn)
  if(rig?.wicker){
   const basePoint=rig.wicker(side,base,reach,fruit)
   stamp?.(root,basePoint,0,undefined,true)
   return
  }
  if(rig?.basket){
   rig.basket.position.set(side,base,reach)
   rig.fold?.(t)
   const apple=rig.basket.getObjectByName('Apple')
   apple.position.copy(fruit)
   apple.rotation.set(.28*wrist,.73*examine,-.39*wrist)
   stamp?.(root,rig.basket.position,0,undefined,true)
   return
  }
  part(cloth,0x8f5e35,side,base+.155,reach,.45,.31,.405,Math.PI)
  for(let i=0;i<6;i++)part(cloth,i%2?0xb7874d:0x976233,side,base+.042+i*.053,reach,.37+i*.024,.037,.348+i*.022,Math.PI)
  part(round,0x503420,side,base+.31,reach,.387,.033,.355)
  for(const s of [-1,1])part(round,0xc58341,s*.095+side,base+.328,reach-.011+.038*Math.cos((1+s)*3),.103,.095,.114)
  part(round,0x9d4624,side+fruit.x,base+fruit.y,reach+fruit.z,.09,.083,.087)
 }

 function sheep(graze,i,x,n,angle,t,scale,attention=0){
  place(x,n,angle,scale)
  const fleece=0xbeb492,dark=0x514134
  const dip=(.5+.5*Math.sin(t*.79+Math.sin(t*.47)))*(1-attention)
  if(graze)return graze(i,root,t,dip,attention)
  const press=i===0?nuzzle(t):0,look=.23*Math.sin(t*.88)*(1-attention)-.218*press,front=Math.cos(look),side=Math.sin(look)
  for(const s of [-1,1]){
   for(const k of [-1,1])part(cloth,dark,.14*s,.22,.28*k,.082,.46,.09)
   part(round,dark,s*.15*front+.23*side,.70-.47*dip+.176*attention+.044*press,.31+.052*press+.23*front-s*.15*side,.19,.08,.085,0,s*.3+.17*attention,look)
  }
  part(round,fleece,0,.54,0,.58,.56,1.09)
  part(round,fleece,0,.61-.19*dip,.41,.42,.37,.54,.4+dip)
  part(round,dark,.28*side,.62-.47*dip+.193*attention+.044*press,.31+.28*front+.052*press,.225,.265,.38,.4+dip*.45-.31*attention,0,look)
  part(round,fleece,0,.51,-.49,.13,.28,.13,-.3)
 }
 function update(t,angle=0,detail=false,resident,graze,contact){
  stamp=contact
  round.count=cloth.count=0
  const {frame:a,end:b,seconds,rest}=walkerPath
  trip(resident,'walker',t,a.x,a.y,b.x-a.x,b.y-a.y,seconds,rest,0x854534,0x435563,1)
  provision(resident,t)
  trip(resident,'shepherd',t+5,-21.4,-22.7,-2.85,4.64,8.7,3.8,0x906a3b,0x4e4a3c,1.02)
  sheep(graze,0,ewe.x,ewe.n,ewe.yaw,t,1,cue(t%25,3.19,3.82,5.27,6.36))
  sheep(graze,1,-27,-18,1.9,t+2,.91)
  sheep(graze,2,-26,-15,-.8,t+5,.87)
  patrol(sentry,t,angle,detail)
  for(const route of posts)patrol(route,t,route.id==='lookout'?angle:0,detail)
  if(posts.length)drill(detail,t)
  if(detail?.observers){
   const clock=practiceTime(t)
   for(const route of detail.observers)patrol(route,clock,0,detail)
  }
  for(const m of [round,cloth]){
   m.instanceMatrix.needsUpdate=true
  }
 }
 // Other sites can schedule the same performances in a local, level
 // coordinate frame without importing Ogmore's fixed routes or livestock.
 update.perform=(t,plan,actor,contact)=>{
  stamp=contact
  round.count=cloth.count=0
  if(plan.practice)drill(actor,t)
  if(plan.delivery)provision(actor,t)
  if(plan.walker){
   const [x,n,dx,dn,seconds]=plan.walker
   trip(actor,'walker',t,x,n,dx,dn,seconds,2.9,0x854534,0x435563,1)
  }
  for(const post of plan.posts||[])patrol(post,t,plan.signal||0,actor)
  round.instanceMatrix.needsUpdate=cloth.instanceMatrix.needsUpdate=true
 }
 update.layer=round
 return update
}
