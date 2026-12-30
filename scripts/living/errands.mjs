// Endpoints are east and north in metres. Each short errand ends in a
// pause and a turn. Horse exercise uses a separate level patch, with its
// centre and radius in the same units. These paths are artistic choices.
// The optional sixth field advances the walk in seconds. A seventh
// names a shared stop clock when two people meet on different paths.
export const errands={
  candleston:[['porter',3,-7,8,3,17],['groom',-11,1,-7,-7],['pilgrim',6,3,6,13]],
  'carreg-cennen':[['archer',17,14,27,14],['groom',24,16,32,20],['porter',25,11,32,4,5.5]],
  'castell-y-bere':[['archer',-1,16,-1,29],['porter',12,17,16,25,24],['groom',4,25,4,38]],
  chepstow:[['rider',87,-7,4.8],['pilgrim',73,-2,73,7],['porter',87.87,6.84,82.25,5.2,0,'chepstow'],['groom',65,-8,72,-15]],
  cilgerran:[['porter',5,19,5,29,11.75],['pilgrim',-3,14,-3,25],['archer',16,16,16,26]],
  coity:[['porter',-25.08,5.34,-19.9,9.74,0,'coity'],['groom',-4,4,5,4],['pilgrim',-11,15,5,15],['rider',7,10,3.5]],
  criccieth:[['archer',-1,-6,-1,6],['groom',12,-10,12,3],['porter',2,1,10,5,24.75]],
  denbigh:[['rider',-4,-10,4.8],['porter',0,-4,5,1],['archer',-5,8,1,20],['pilgrim',2,16,8,4]],
  dinefwr:[['rider',21,-22,4.8],['groom',33,-18,38,-28],['porter',39,-25,46,-18,14.75],['archer',-34.5,6,-27,6]],
  dolforwyn:[['porter',-11,-6,-4,-13,23.5],['archer',-9,1,-6,4],['groom',-13,0,-10,3]],
  dolwyddelan:[['porter',-1,2,7,-2,18.25],['groom',0,4,8,0],['archer',-9,-12,2,-12]],
  flint:[['rider',-3,-11,4.8],['porter',-7,4,0,11,10.5],['pilgrim',-8,6,0,14],['archer',8,4,21,4]],
  grosmont:[['pilgrim',-6,-7,5,-7],['porter',3,3,6,-3,20.25],['archer',-11,3,-6,3]],
  harlech:[['rider',0,-14,4.8],['porter',-7,-6,1,-6],['archer',-7,7,1,11],['groom',-4,11,4,15]],
  kenfig:[['pilgrim',30,28.92301,30,25.55,0,'kenfig'],['porter',27.95,30.8,29.24,26.4,0,'kenfig'],['groom',23,30,23,36],
    ['pilgrim',-59,.4,-38,19],['porter',-54.4,6.8,-39.4,19.8],['archer',-34,22,-25,30]],
  kidwelly:[['rider',-21,2,3.8],['groom',-4,-4,-4,5],['porter',0,-3,4,-11],['pilgrim',-3,19,7,19]],
  laugharne:[['porter',7,46,20,46,28.25],['groom',9,28,9,32]],
  llanblethian:[['rider',-4,8,4.8],['porter',-15,-2,-11,6],['archer',-17,-1,-12,9],['groom',-3,1,1,-7]],
  montgomery:[['porter',0,-20,10,-20],['archer',0,-9,0,-5],['groom',10.8,-9,10.8,1]],
  newcastle:[['porter',0,1,10,1],['pilgrim',-6,-3,-1,-8],['archer',-6,7,1,9]],
  ogmore:[['groom',-27,-27,-23,-32],['pilgrim',-16,-23,-16,-30],['porter',-4,11,1,8],['archer',1,15,6,17]],
  pennard:[['pilgrim',6,2,12,2],['porter',-2,-1,-2,9,10],['groom',2,14,15,14]],
  raglan:[['porter',8,7,17,7,7.75],['groom',16,17,22,11],['archer',-3,17,-1,21]],
  rhuddlan:[['rider',17,-6.6,3.3],['archer',-5,4,2,11],['porter',5,8,12,1,18.5],['groom',7.3,-6.5,11.6,-3.8],['porter',-23,20,-14,25]],
  skenfrith:[['porter',-8,-1.1,4,-1.1,24.5],['pilgrim',-2,6,4,9],['archer',0,20,7,13]],
  swansea:[['porter',-.7,2,3.3,-6,14.25],['pilgrim',-7.9,6,-7.9,11],['archer',1,12,9,12]],
  tenby:[['rider',-20,1,4.8],['porter',-37,-10,-29,-14,20],['pilgrim',-43,0,-43,6],['archer',-33,7,-28,2]],
  'white-castle':[['rider',12,46,4.8],['archer',10,26,18,30],['porter',15,26,27,32,7],['groom',5,34,5,45]]
}

const pi=Math.PI
export function hash(text){
  let h=2166136261
  for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619)
  return h>>>0
}

// At Kenfig one pilgrim waits for the porter to turn and pass before
// following. At Coity the porter starts beside the cart on the return
// leg. Extend only the stationary pause, keeping each walk and turn.
export const marketPeriod=24.8
export const rootPeriod=28.4
export const linenPeriod=34.48
function streetTime(time,travel,wait,guest,cycle,lead){
  const half=cycle/2,leg=travel+wait,delay=half-leg
  const hold=travel+.02+(guest?wait*.28+1.96:0)
  const raw=time+hold+lead
  const phase=raw-cycle*Math.floor(raw/cycle)
  const split=half+(guest?delay:0)
  const back=phase>=split
  const local=phase-(back?split:0)
  const pause=guest?(back?0:2*delay):delay
  return local-Math.min(pause,Math.max(0,local-hold))+(back?leg:0)
}

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Integral of a trapezoidal speed profile, with the same exit and entry
// ramp. Distance is measured along the ground, independent of frame rate.
function pace(t,length,max,ramp){
  const travel=length/max+ramp
  const remaining=Math.max(0,travel-t),edge=Math.min(t,remaining)
  const speed=max*Math.min(1,edge/ramp)
  const d=edge<ramp?.5*speed*edge:max*(edge-.5*ramp)
  return {speed,distance:t<travel/2?d:length-d,rest:t-travel}
}
export function journey(route,time,seed){
  const [role,x,n,u,v]=route
  const offset=(seed%527)*.061+(route[5]??0)
  if(role==='rider'){
    // Slow before standing at the rail. The tangent, not the radius,
    // is the horse's heading. Riders on different beats change cadence.
    const length=2*pi*u,max=1.18+(seed%9)*.031,ramp=1.48
    const period=length/max+ramp+5.8
    const {speed,distance}=pace((time+offset)%period,length,max,ramp)
    const sign=seed%2?1:-1
    const a=sign*distance/u+seed%19
    return {x:x+u*Math.cos(a),n:n+u*Math.sin(a),yaw:sign===1?a+pi:a,speed,distance}
  }
  const dx=u-x,dn=v-n,length=Math.hypot(dx,dn)
  const max=.87+(seed%11)*.031,ramp=1.13,wait=3+(seed%7)*.54
  const period=length/max+ramp+wait
  const t=route[6]==='kenfig'?streetTime(time,period-wait,wait,role==='pilgrim',marketPeriod,1.62):
    route[6]==='coity'?streetTime(time,period-wait,wait,false,rootPeriod,1.36+rootPeriod/2):
    route[6]==='chepstow'?streetTime(time,period-wait,wait,false,linenPeriod,1.9):
      (time+offset)%(2*period)
  const {speed,distance,rest}=pace(t%period,length,max,ramp)
  const back=t>=period
  const f=back?1-distance/length:distance/length
  const turn=smooth((rest-wait*.28)/1.96)
  const yaw=Math.atan2(dx,-dn)+pi*(Number(back)+turn)
  return {x:x+dx*f,n:n+dn*f,yaw,length,distance,speed,pivot:pi*turn}
}
