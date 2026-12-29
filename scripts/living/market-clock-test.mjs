// Exercise the whole street itinerary without building costumes or a
// viewer. The close-up probes cover the short exchange in the street.
import assert from 'node:assert/strict'
import {cast} from './cast.mjs'
import {loadFor} from './duties.mjs'
import {errands,hash,journey,marketPeriod} from './errands.mjs'
import {marketCamera} from './market-view.mjs'

const rows=errands.kenfig
assert.deepEqual(rows.map((r,i)=>r[6]?[i,r[0],r[6]]:null).filter(Boolean),
  [[0,'pilgrim','kenfig'],[1,'porter','kenfig']])
assert.equal(loadFor('kenfig',1,rows).kind,'fruit')
assert.equal(loadFor('kenfig',4,rows).kind,'cloth')
const hz=120,steps=Math.round(marketPeriod*hz)
const {abs,atan2,cos,hypot,min,max,PI,sin}=Math
const gap=(a,b)=>hypot(a.x-b.x,a.n-b.n)
const angle=(a,b)=>atan2(sin(a-b),cos(a-b))
const close=(a,b,tol=1e-7)=>assert.ok(abs(a-b)<tol,a+' versus '+b)
close(steps/hz,marketPeriod)
const camera=marketCamera((x,n)=>.04*x-.027*n)
const lookGap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const pair=rows.slice(0,2).map((route,i)=>{
  const seed=hash('kenfig/route/'+i)
  const at=t=>journey(route,t,seed)
  const [,x,n,u,v]=route
  return {route,seed,at,home:{x,n},meeting:{x:u,n:v},last:at(0),walked:0,turned:0,starts:[]}
})

// The produce stall footprint follows clearance-test.mjs. Allow a
// 28 cm envelope for the projecting load, including the offering motion.
const [,sx,sn,yaw]=cast.kenfig.slice(4).find(([kind])=>kind.startsWith('produce:'))
const a=yaw*PI/180,c=cos(a),s=sin(a)
function stallGap({x,n},radius){
  const u=(x-sx)*c+(n-sn)*s,v=(x-sx)*s-(n-sn)*c
  return hypot(max(0,abs(u)-1.28),max(0,abs(v)-.91))-radius
}
let previous=camera.follow(0),body=Infinity,tray=Infinity,stall=Infinity,pan=0
for(let j=1;j<=steps;j++){
  const t=j/hz
  for(const track of pair){
    const {last,at}=track,q=at(t)
    const step=gap(q,last),turn=angle(q.yaw,last.yaw)
    // Check against the integral of the reported speeds, including
    // the interval that straddles each ramp or wraps to the next lap.
    close(step*hz,(last.speed+q.speed)/2,.0011)
    assert.ok(q.speed>=0&&abs(q.speed-last.speed)*hz<1.1)
    assert.ok(turn>=-1e-9&&turn*hz<2.41)
    if(q.speed>0&&last.speed>0){
      close(q.x-last.x,step*sin(q.yaw))
      close(q.n-last.n,-step*cos(q.yaw))
    }
    if(q.speed>0&&!last.speed)track.starts.push(t)
    track.walked+=step
    track.turned+=turn
    track.last=q
    // Neither person can pivot while the pilgrim reaches across. At the
    // opposite stop the pilgrim may turn while both stay in place.
    if(min(t,marketPeriod-t)<=1.28){
      close(gap(q,track.meeting),0)
      close(q.speed,0)
      close(turn,0)
    }
    if(abs(t-marketPeriod/2)<=.65){
      close(gap(q,track.home),0)
      close(q.speed,0)
    }
    // A copied route retains its clock. Seek both backwards and forwards
    // across many laps, including the exact seam and the middle stop.
    if(j%97===0||j===steps||2*j===steps)for(const k of [-10000,1]){
      const again=journey([...track.route],t+k*marketPeriod,track.seed)
      close(gap(again,q),0)
      close(angle(again.yaw,q.yaw),0)
      for(const key of ['speed','pivot','distance'])close(again[key],q[key])
    }
  }
  const [{last:guest},{last:porter}]=pair
  const basket={x:porter.x+.352*sin(porter.yaw),n:porter.n-.352*cos(porter.yaw)}
  body=min(body,gap(guest,porter))
  tray=min(tray,gap(guest,basket)-.31-.28)
  stall=min(stall,stallGap(basket,.28),stallGap(porter,.31),stallGap(guest,.31))
  const look=camera.follow(t)
  // The lens can frame the pair during the inspection but must return
  // to the porter on the walk back to the stall.
  const offset=hypot(look[0]-porter.x,look[1]-porter.n)
  assert.ok(offset<.56)
  if(abs(t-marketPeriod/2)<=.65)close(offset,0)
  pan=max(pan,lookGap(previous,look))
  previous=look
}
for(const {walked,turned,home,meeting,starts} of pair){
  close(walked,2*gap(home,meeting))
  close(turned,2*PI)
  assert.equal(starts.length,2)
}
const [pilgrim,porter]=pair.map(track=>track.starts)
assert.ok(porter[0]+.3<pilgrim[0]&&pilgrim[1]+2<porter[1],'departure order')
assert.ok(body>1&&tray>.15&&stall>.02,'street clearance')
assert.ok(pan<.015,'camera jumped')
close(lookGap(camera.look,previous),0)
const mm=x=>Math.round(x*1000)
console.log({hz,steps,centresMm:mm(body),trayGapMm:mm(tray),stallGapMm:mm(stall),panStepMm:mm(pan)})
