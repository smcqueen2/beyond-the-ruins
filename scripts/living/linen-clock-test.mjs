// Chepstow plan and timing only. The articulated hands, cloth and actual
// terrain are separate checks. No Three.js or costume setup is required.
import assert from 'node:assert/strict'
import site from '../../castles/chepstow/scene.mjs'
import {walkEye} from '../wards/resident-views.mjs'
import {cast} from './cast.mjs'
import {craft} from './craft.mjs'
import {portraits} from './portraits.mjs'
import {linenCamera} from './market-view.mjs'
import {loadFor} from './duties.mjs'
import {errands,journey,hash,linenPeriod} from './errands.mjs'
import {linenVisit,station} from './linen-visit.mjs'

const {min,max,abs,hypot,atan2,sin,cos,PI}=Math
const hz=120,count=Math.ceil(linenPeriod*hz)
const angle=(a,b)=>atan2(sin(a-b),cos(a-b))
const bearing=(from,to)=>atan2(to.x-from.x,from.n-to.n)
const gap=(a,b)=>hypot(a.x-b.x,a.n-b.n)
const close=(a,b,tolerance=1e-7)=>assert.ok(abs(a-b)<tolerance,a+' versus '+b)
const rows=errands.chepstow,route=rows[2],seed=hash('chepstow/route/2')
const [,x,n,u,v]=route
assert.deepEqual(rows.map(r=>r[0]),['rider','pilgrim','porter','groom'])
assert.equal(loadFor('chepstow',2,rows).kind,'fruit')
close(linenPeriod,34.48)
assert.deepEqual(linenVisit(0).shift,[0,.055,.023])
close(linenVisit(0).lift,1)
close(linenVisit(linenPeriod/2).far,1)

// Use the original cast positions and both lenses, independent of the
// new inspection. +Z in company.js points towards negative map north.
function frame(kind){
  const [,x,n,degrees]=cast.chepstow.slice(4).find(([name])=>name.split(':')[0]===kind)
  const c=cos(degrees*PI/180),s=sin(degrees*PI/180)
  return (u=0,v=0)=>({x:x+u*c+v*s,n:n+u*s-v*c})
}
const talk=frame('talk'),produce=frame('produce'),counter=produce()
const knight=talk(.72,.05),scribe=talk(-.73,-.08)
const right=portraits.chepstow[0],portrait=talk(right?-.48:.48,.96)
const [,cx,cz]=craft.chepstow
const garden=frame('garden')(),glass=frame('glasshouse')()
assert.ok(gap(station,knight)>1&&gap(station,scribe)>2)
const [a,b,c,d]=site.paths[0]
const [ex,en]=walkEye('chepstow',site.paths[0])
// Reserve the swept shoulder view from the first path. The other two
// legacy shots use the flat-yard reference positions from life.js.
const path=hypot(c-a,d-b),east=(c-a)/path,north=(d-b)/path
const offset=(ex-(a+c)/2)*north-(en-(b+d)/2)*east
function walkGap(p){
  const x=p.x-a,n=p.n-b
  const along=x*east+n*north,across=x*north-n*east
  // Include the whole path and enough room for both ends of the
  // shoulder track, including the space between walker and camera.
  return hypot(max(0,-along,along-path-2.55),max(0,abs(across-offset/2)-abs(offset)/2))
}
function sight(from,to){
  const dx=to.x-from.x,dn=to.n-from.n,length=dx*dx+dn*dn
  return p=>{
    const x=p.x-from.x,n=p.n-from.n
    const f=max(0,min(1,(x*dx+n*dn)/length))
    return hypot(x-f*dx,n-f*dn)
  }
}
const views=[
  sight(portrait,right?knight:scribe),sight(produce(cx,cz),produce(0,-.21)),
  sight({x:83.4953,n:-6.5837},{x:79.5353,n:-5.9637}),
  sight({x:78.84,n:-1.9919},{x:77,n:.4981}),walkGap
]
// The rotated produce counter is 2.56 by 1.82 m in clearance-test.mjs.
function stallGap(p,r){
  const x=p.x-counter.x,n=p.n-counter.n
  return hypot(max(0,abs(x-n)*Math.SQRT1_2-1.28),max(0,abs(x+n)*Math.SQRT1_2-.91))-r
}

const keys=['glance','offer','reach','lift','far']
const lens=linenCamera((x,n)=>.018*x-.032*n)
const ground=([x,n])=>({x,n})
let heading=bearing(ground(lens.eye),ground(lens.look)),pan=0,separation=PI
let last=linenVisit(0),previous=0,walked=0,turned=0,held=0
let load=Infinity,stall=Infinity,camera=Infinity
for(let i=1;i<=count;i++){
  // 34.48 s does not end on a 120 Hz tick. Include the exact seam.
  const time=min(i/hz,linenPeriod),dt=time-previous
  const e=linenVisit(time),p=e.porter
  const step=gap(last.porter,p),turn=angle(p.yaw,last.porter.yaw)
  close(step/dt,(p.speed+last.porter.speed)/2,.0011)
  assert.ok(turn>=-1e-9&&turn/dt<2.41)
  walked+=step
  turned+=turn
  for(const k of keys){
    assert.ok(e[k]>=0&&e[k]<=1&&abs(e[k]-last[k])<.032,k+' jump at '+time)
  }
  if(e.offer)assert.equal(e.glance,1)
  if(e.reach)assert.equal(e.offer,1)
  if(e.lift){assert.equal(e.reach,1);held++}
  close(e.shift[0],0)
  close(e.shift[1],.055*e.offer)
  close(e.shift[2],.023*e.offer)
  if(e.far){close(p.speed,0);close(gap(p,{x,n}),0);close(e.offer,0)}
  if(abs(e.t)<=1.7){
    close(p.speed,0)
    close(gap(p,{x:u,n:v}),0)
    close(gap(p,e.partner),.96)
    close(angle(atan2(e.partner.x-p.x,p.n-e.partner.n),p.yaw),0)
    close(angle(e.partner.yaw,p.yaw+PI),0)
  }
  const z=.352+e.shift[2]
  const tray={x:p.x+z*sin(p.yaw),n:p.n-z*cos(p.yaw)}
  load=min(load,gap(tray,station)-.26-.31)
  stall=min(stall,stallGap(p,.31),stallGap(tray,.26))
  assert.ok(gap(p,knight)>2&&gap(p,scribe)>3&&gap(p,garden)>200&&gap(p,glass)>200)
  for(const view of views)camera=min(camera,view(station)-.31,view(p)-.31,view(tray)-.26)
  const shot=lens.track(time)
  const eye=ground(shot.eye),look=ground(shot.look)
  const current=bearing(eye,look)
  pan=max(pan,abs(angle(current,heading))/dt)
  heading=current
  if(e.offer){
    separation=min(separation,abs(angle(bearing(eye,p),bearing(eye,station))))
    for(const target of [p,station]){
      const ray=sight(eye,target)
      assert.ok(ray(knight)>.65&&ray(scribe)>.65,'conversation in front of the linen')
    }
  }
  if(e.far){
    const seller={x:90+.47*Math.SQRT1_2,n:7+.47*Math.SQRT1_2}
    for(const target of [p,seller]){
      assert.ok(abs(angle(bearing(eye,target),current))<.36,'stall outside portrait view')
    }
  }
  if(i%131===0||i===count){
    assert.deepEqual(p,journey([...route],time,seed))
    for(const lap of [-10000,10000]){
      const repeat=linenVisit(time+lap*linenPeriod)
      close(gap(p,repeat.porter),0)
      close(angle(p.yaw,repeat.porter.yaw),0)
      for(const k of keys)close(e[k],repeat[k])
    }
  }
  previous=time
  last=e
}
close(walked,2*hypot(x-u,n-v))
close(turned,2*PI)
assert.ok(held>140&&load>.01&&stall>.08&&camera>.6)
assert.ok(separation>.3&&pan<.85,'inspection angle or camera movement '+[separation,pan])
const mm=x=>Math.round(x*1000)
console.log({hz,count,held,knightMm:mm(gap(station,knight)),loadMm:mm(load),
  stallMm:mm(stall),sightlineMm:mm(camera),separationDegrees:Math.round(separation*180/PI),
  peakPanDegreesPerSecond:Math.round(pan*180/PI)})
