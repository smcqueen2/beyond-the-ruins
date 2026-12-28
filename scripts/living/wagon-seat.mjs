// Coordinates in the wagon's Frame. The passenger sits opposite the
// baggage. Local +Z follows the passenger's gaze along the boards.
export const benchHeight=1.224
export function benchFor(site){
  if(['chepstow','denbigh','kidwelly'].includes(site))return {z:-1.939,dir:-1}
  if(site==='laugharne'||site==='raglan')return {z:-3.918,dir:1}
}

// Frame pitches about the harness while each axle compensates locally
// for uneven ground. The rig reuses its axle records and output object.
export const axleOffset=.813,coachAxles=[[-2.027,.507],[-3.851,.538]]
export function levelAxles(height,axles,out){
  let pitch=0,roll=0
  for(const pair of axles){
    const {x,z}=pair
    const left=height(-x,z),right=height(x,z)
    pair.mean=(left+right)*.5
    pair.slope=(right-left)/(2*x)
    pitch+=Math.atan2(pair.mean,-z)
    roll+=pair.slope
  }
  out.pitch=pitch/axles.length
  out.roll=Math.atan2(roll*Math.cos(out.pitch),axles.length)
  return out
}

// For a camera in the cabin. The origin and yaw describe the horse
// within the scene, and ground takes coordinates in the scene's axes.
export function frameTilt(ground,x,z,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw),h=ground(x,z)
  const height=(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-h
  return levelAxles(height,coachAxles.map(([z])=>({x:axleOffset,z})),{})
}
