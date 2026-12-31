import {centre,east,west,slip,heading,bridgeEnd,grade,profile,ringHeight} from './roads.mjs'

const {cos,sin,PI,hypot}=Math
const [x,y]=centre
export const period=60

// Each point is [across, upstream, height, speed]. Precompute travel times
// from distance and mean speed, then scale the whole trip to one minute.
// Constant acceleration between stations eases cars into and out of turns.
function path(points) {
  let duration=0
  const times=[0]
  for(let i=1;i<points.length;i++) {
    const [a,b,,v]=points[i-1], [c,d,,w]=points[i]
    duration+=2*hypot(c-a,d-b)/(v+w)
    times.push(duration)
  }
  return (seconds,out)=>{
    const t=seconds*duration/period
    let lo=0,hi=times.length-1
    while(hi-lo>1) {
      const mid=(lo+hi)>>1
      if(times[mid]<t) lo=mid
      else hi=mid
    }
    const a=points[lo],b=points[hi],u=(t-times[lo])/(times[hi]-times[lo])
    const f=u*(2*a[3]+(b[3]-a[3])*u)/(a[3]+b[3])
    for(let i=0;i<3;i++) out[i]=a[i]+(b[i]-a[i])*f
    return out
  }
}

function bend(a,b,c,d,speed) {
  const points=[]
  for(let i=1;i<24;i++) {
    const t=i/24,u=1-t
    points.push([...a.slice(0,3).map((v,j)=>u**3*v+3*u*u*t*b[j]+3*u*t*t*c[j]+t**3*d[j]),speed])
  }
  return points
}

function clarence(u,v,z=grade(u)) {
  return [bridgeEnd[0]+u*cos(heading)-v*sin(heading),bridgeEnd[1]+u*sin(heading)+v*cos(heading),z]
}

// Work outwards from the circulating lane for both halves of a trip.
// The approach ends tangent to the ring and the departure reverses that
// construction. On the slips both lanes flow in the same direction.
function leg(arm,inbound,outer,radius,speed) {
  const ramp=!!arm.merge, sign=inbound ? -1 : 1
  const lane=ramp ? [-2.1,2.1] : [1.75,5.25]
  const offset=sign*lane[outer ? 1 : 0]
  const turn=ramp ? (arm.angle>0 ? PI/2 : -PI/2)+sign*.84 :
    (arm===east ? heading : heading+PI)+sign*(outer ? .42 : .64)
  const arc=[x+radius*cos(turn),y+radius*sin(turn),ringHeight]
  const reach=ramp ? 6 : outer ? 5 : 8
  const tangent=[arc[0]+sign*reach*sin(turn),arc[1]-sign*reach*cos(turn),arc[2]]
  const d=arm.mouth+4, near=arm.at(d,offset)
  const points=bend(arc,tangent,arm.at(d-reach,offset),near,speed)
  const [a,b]=arm.at(0)
  for(const p of points) {
    const along=(p[0]-a)*cos(arm.angle)+(p[1]-b)*sin(arm.angle)
    p[2]=hypot(p[0]-x,p[1]-y)<34 ? arc[2] : arm.at(along)[2]
  }
  points.push([...near,speed])
  if(arm===east) {
    points.push([...arm.at(arm.length,offset),7.5],[...clarence(-130,offset,2.1),11])
    for(const u of [0,64,161]) points.push([...clarence(u,offset),11])
  } else {
    points.push([...arm.at(d+34,offset),10.5])
    if(ramp) {
      const [a,b,h]=arm.at(arm.length,offset), [p,q]=arm.merge
      const dir=Math.sign(q-b)
      points.push([a,b,h,12],...bend([a,b,h],[a,b+dir*18,h],[p,q-dir*18,h],arm.merge,12),
        [...arm.merge,12],[p,dir>0 ? 350 : -340,h,13])
    } else points.push([...arm.at(arm.length-4,offset),11])
  }
  return {points,turn}
}

function junction(from,to,outer=false) {
  const r=outer ? 31.3 : from.merge ? 27.3 : 23.2
  const speed=outer ? 5.2 : 6.2
  const entry=leg(from,true,outer,r,speed),exit=leg(to,false,outer,r,speed)
  const sweep=(entry.turn-exit.turn+2*PI)%(2*PI)
  const steps=Math.ceil(sweep*r)
  const points=entry.points.reverse()
  for(let i=0;i<=steps;i++) {
    const a=entry.turn-sweep*i/steps
    points.push([x+r*cos(a),y+r*sin(a),ringHeight,speed])
  }
  return path(points.concat(exit.points))
}

function through(side,lane) {
  const points=profile.map(([v,h])=>[x+side*lane,v,h,12])
  points[0][1]+=4
  points.at(-1)[1]-=4
  return path(side>0 ? points.reverse() : points)
}

// Take the nearside lane off Clarence Place, then round the back of the
// Institute. Follow the two sloping triangles down to the riverside.
function rodney() {
  const turn=2.8
  const points=[[...clarence(161,-5.25),11.3],[...clarence(64,-5.25),11.3],
    [...clarence(44,-5.25),11.3]]
  const a=[12,-5.25],b=[5.7,-11.55]
  for(const [u,v] of [a,...bend(a,[8.5,a[1]],[b[0],-8],b,turn),b,[5.7,-45]]) {
    const t=(v+45)/38
    const z=v>=-7 ? grade(u) : .07+t*(grade(0)-.07)-Math.min(t,u/10)*(grade(0)-grade(10))
    points.push([...clarence(u,v,z),turn])
  }
  const flat=(u,v)=>clarence(u,v,.07)
  const start=flat(5.7,-63),end=flat(12,-69.3)
  points.push([...start,turn],...bend(start,flat(5.7,-66.5),flat(8.5,-69.3),end,turn),
    [...end,turn],[...flat(81,-69.3),4.6])
  return path(points)
}

// Stay on the inside of each block, turning left. Neighbouring loops
// share the street at x=236 on opposite sides of the carriageway.
function terraces() {
  function block(x,south,north) {
    const points=[]
    function left(u,v,dx,dy) {
      const at=(a,b,speed=1.8)=>[u+a*dx-b*dy,v+a*dy+b*dx,.06,speed]
      const start=at(-4,0),end=at(0,4)
      points.push(at(-17,0,6),start,...bend(start,at(-1.79,0),at(0,1.79),end,1.8),end,at(0,17,6))
    }
    const a=x+1.8,b=x+42-1.8,lo=south+.8,hi=north-.8
    left(b,lo,1,0)
    left(b,hi,0,1)
    left(a,hi,-1,0)
    left(a,lo,0,-1)
    return path([...points,points[0]])
  }
  return {
    terraceNorthWest:block(194,29.5,194.5),terraceNorthEast:block(236,84.5,249.5),
    terraceSouthWest:block(194,-297.5,-187.5),terraceSouthEast:block(236,-297.5,-187.5)
  }
}

export function routes() {
  const north=slip(1,true),south=slip(-1,true),up=slip(1,false),down=slip(-1,false)
  return {
    westbound:junction(east,west),eastbound:junction(west,east),
    northbound:junction(south,up),southbound:junction(north,down),
    bridgeSouth:junction(east,down,true),westNorth:junction(west,up,true),
    northBridge:junction(north,east,true),southWest:junction(south,west,true),
    cuttingUp:through(-1,3),cuttingDown:through(1,3),
    outsideUp:through(-1,7.2),outsideDown:through(1,7.2),
    rodney:rodney(),
    shopsUp:path([[-119.8,-204,.07,1],[-119.8,-45,.07,1]]),
    shopsDown:path([[-116.2,-45,.07,1],[-116.2,-204,.07,1]]),
    ...terraces()
  }
}
