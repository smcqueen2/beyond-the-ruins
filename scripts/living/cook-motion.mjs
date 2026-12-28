// Hearth frame. X and Z are offsets from the broth centre, Y is the
// height above the hearth base. The cook and the broth use one clock.
const {sin,cos,PI}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const between=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
export function stir(time){
  const u=(time+1.6)%14
  // Integrate a gentle start, four circuits, then a pause to lift
  // the spoon. End at the same angle so the next stroke joins it.
  const distance=u<1?.5*u*u:u<10?u-.5:u<11?10-.5*(11-u)**2:10
  const arc=8*PI*distance/10
  const angle=.65+arc+.093*sin(arc)+.13*sin(.5*arc)
  const lift=between(u,10.46,11.57,12.31,13.65)
  const x=.119*sin(angle)*(1-.36*lift)
  const z=.097*cos(angle)-.103*lift
  const y=.673+.009*sin(angle+.57)+.178*lift
  return {angle,x,y,z,lift}
}

// The centre of the concave spoon is this far along the hand's -Y
// axis. Work back from the submerged bowl to the thumb and forefinger.
export const spoonLength=.452
// The shaft crosses the fist obliquely. Keep the wrist nearer to
// neutral than it would be with the stick square to the knuckles.
export const gripAngle=.315
export function cooking({cook,cut,fringe},time,t){
  const {x,y,z,lift,angle}=stir(time)
  const u=(time+1.6)%14,check=between(u,10.34,11.42,12.72,13.7)
  const side=.82*between(u,.4+cut,1.31+cut,1.87+cut,2.8+cut)
  const glance=between(u,3.48+fringe,4.39+fringe,5.68+fringe,6.6+fringe)
  const tilt=.57+.117*cos(angle)+.039*cut-.13*lift
  const yaw=.1+.17*sin(angle)+.055*sin(.5*angle+cut)
  const reach=spoonLength*sin(tilt)
  const left=[-.16+x-reach*sin(yaw),y+cook.dy+spoonLength*cos(tilt),
    .56+z-reach*cos(yaw),gripAngle-tilt,yaw]

  // Look beside the hearth, then draw the scent back with the free
  // palm while inspecting the spoon. The hand stays to one side.
  const waft=check*sin(6.7*(u-11)+fringe)
  const right=[.253+.067*side-.114*check+.026*waft+.014*sin(t),
    .96+.14*side+.303*check+.025*waft+.018*cos(t*.74),
    .167+.104*side+.152*check-.059*waft+.018*sin(t*.81),
    .82-.62*side-1.24*check-.12*waft,-.29+.65*side-.28*check,1.19*check+.72*side]
  const breathe=sin(t*1.71),push=cos(angle-.4)
  const lean=.158+.046*push-.076*glance+.057*check+.009*breathe
  const twist=-.09+.075*side+.054*sin(angle-.55)+.11*glance
  const roll=.038+.037*cos(angle-.72)-.055*side
  const blink=t%4.67
  const turn=-.212+.118*sin(angle+.1)+.71*side+(.49-.32*cut)*glance+.077*lift
  const dip=.674-.064*push-.31*side-.588*glance+.081*check+.012*breathe
  return {left,right,lean,twist,roll,turn,dip,
    gaze:{yaw:-.24+.26*sin(angle+.27)+.57*side+.39*glance,down:.79-.57*glance-.3*side,
      blink:between(blink,2.53,2.6,2.64,2.76),smile:.045+.21*glance+.11*lift,
      lift:.049+.16*lift+.17*glance,focus:.14+.17*check,speak:.094*check}}
}
