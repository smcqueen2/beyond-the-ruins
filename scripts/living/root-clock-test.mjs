// Coity in plan view. No model, terrain or browser is needed to check
// the walk, the two greetings and the porter's space to turn the load.
import assert from 'node:assert/strict'
import {cast} from './cast.mjs'
import {loadFor} from './duties.mjs'
import {errands,hash,journey,rootPeriod} from './errands.mjs'
import {rootTurn,rootVisit} from './root-visit.mjs'
import {rootsCamera} from './market-view.mjs'

const {abs,min,max,PI,cos,sin,hypot,atan2}=Math
const hz=120,count=Math.round(hz*rootPeriod),half=rootPeriod/2
const gap=(a,b)=>hypot(a.x-b.x,a.n-b.n)
const angle=(a,b)=>atan2(sin(a-b),cos(a-b))
const heading=(a,b)=>atan2(b.x-a.x,a.n-b.n)
const close=(a,b,eps=1e-7)=>assert.ok(abs(a-b)<eps,a+' versus '+b)
const route=errands.coity[0],seed=hash('coity/route/0')
const [,x,n,u,v]=route
assert.equal(loadFor('coity',0,errands.coity).kind,'roots')
assert.equal(errands.coity.filter(r=>r[6]).length,1)
close(rootPeriod,28.4)
const start=rootVisit(0),away=rootVisit(half)
assert.equal(start.site,'coity')
assert.deepEqual(start.shift,[.048,.09,.038])
close(start.turn,rootTurn)
close(start.inspect,1)
close(away.basket,.38)
close(rootVisit(half-.15).farNod,1)
// Independent yard landmarks from company.js and road.mjs. The cart
// faces 170 degrees, with the carter turned back towards the shaft.
close(start.partner.x,-25.30909043)
close(start.partner.n,4.26930846)
close(start.partner.yaw,170*PI/180-1.39)
const gardener={x:-18.14,n:10.69,yaw:-2.23}
const camera=rootsCamera((x,n)=>.04*x-.026*n)
const ground=([x,n])=>({x,n})
let previous=camera.track(0),pace=0,pan=0,separation=PI

// Match the stall and poultry footprints used by clearance-test.mjs.
function footprint(kind,w,d){
  const [,east,north]=cast.coity.slice(4).find(([line])=>line.split(':')[0]===kind)
  return (p,r)=>hypot(max(0,abs(p.x-east)-w),max(0,abs(p.n-north)-d))-r
}
const stall=footprint('produce',1.28,.91),flock=footprint('poultry',1.35,1.35)
const keys=['turn','glance','inspect','far','farNod','basket','porterYaw','partnerYaw','gardenerYaw']
let last=start,walked=0,turned=0,offers=0,nods=0
let carter=Infinity,load=Infinity,birds=Infinity,counter=Infinity
for(let j=1;j<=count;j++){
  const time=j/hz,e=rootVisit(time),{porter:p,partner:q}=e
  // Test the travelling eye independently from the walker. A camera
  // left back at the cart would hide the gardener behind the porter.
  const shot=camera.track(time),eye=ground(shot.eye),aim=ground(shot.look)
  const before=ground(previous.eye)
  assert.ok(gap(eye,p)>2.4&&gap(eye,q)>1.3)
  assert.ok(gap(eye,{x:-24.57,n:3.42})>2.2&&gap(eye,{x:-23.07,n:3.9})>1.95)
  pace=max(pace,hz*gap(eye,before))
  pan=max(pan,hz*abs(angle(heading(eye,aim),heading(before,ground(previous.look)))))
  if(e.far===1||e.glance===1){
    const other=e.far===1?gardener:q
    separation=min(separation,abs(angle(heading(eye,p),heading(eye,other))))
  }
  previous=shot
  const step=gap(p,last.porter),yaw=angle(p.yaw,last.porter.yaw)
  close(step*hz,(p.speed+last.porter.speed)/2,.0011)
  assert.ok(yaw>=-1e-8&&yaw*hz<2.41)
  walked+=step
  turned+=yaw
  for(const key of keys)assert.ok(abs(e[key]-last[key])<.045,key+' discontinuity at '+time)
  close(e.gardenerYaw,max(-1.22,min(1.22,angle(heading(gardener,p),gardener.yaw))))
  if(e.glance===1){
    close(gap(p,{x,n}),0)
    close(angle(p.yaw+e.porterYaw,heading(p,q)),0)
    close(angle(q.yaw+e.turn+e.partnerYaw,heading(q,p)),0)
    offers++
  }
  if(e.far===1){
    close(gap(p,{x:u,n:v}),0)
    close(angle(p.yaw+e.porterYaw,heading(p,gardener)),0)
    close(angle(gardener.yaw+e.gardenerYaw,heading(gardener,p)),0)
  }
  if(e.farNod>0){assert.equal(e.far,1);nods++}
  if(e.basket>.38||e.far===1){close(p.speed,0);close(yaw,0)}
  // Include the front edge of the raised basket, even in the turn.
  const c=cos(p.yaw),s=sin(p.yaw),dx=e.shift[0],dz=.352+e.shift[2]
  const tray={x:p.x+c*dx+s*dz,n:p.n+s*dx-c*dz}
  carter=min(carter,gap(p,q))
  load=min(load,gap(tray,q)-.26-.31,gap(tray,gardener)-.26-.31)
  birds=min(birds,flock(p,.31),flock(tray,.26))
  counter=min(counter,stall(p,.31),stall(tray,.26))
  if(j%127===0||j===count||2*j===count){
    assert.deepEqual(p,journey([...route],time,seed))
    for(const k of [-10000,10000]){
      const again=rootVisit(time+k*rootPeriod)
      close(angle((again.t-e.t)*2*PI/rootPeriod,0),0)
      close(gap(again.porter,p),0)
      close(angle(again.porter.yaw,p.yaw),0)
      for(const key of keys)close(again[key],e[key])
    }
  }
  last=e
}
close(walked,2*hypot(x-u,n-v))
close(turned,2*PI)
assert.ok(offers>240&&nods>80)
assert.ok(carter>1&&load>.12&&birds>.3&&counter>.65)
assert.ok(separation>.4&&pace<3&&pan<1,'sightline or camera movement '+[separation,pace,pan])
close(gap(ground(previous.eye),ground(camera.eye)),0)
const mm=x=>Math.round(x*1000)
console.log({hz,count,centresMm:mm(carter),loadMm:mm(load),poultryMm:mm(birds),stallMm:mm(counter),
  separationDegrees:Math.round(separation*180/PI),peakPanDegreesPerSecond:Math.round(pan*180/PI)})
