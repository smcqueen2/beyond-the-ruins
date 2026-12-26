// Local east, north and elevation in metres. The build tests these curves
// against each reconstruction. No terrain sampling or steering during playback.
export const ease=t=>t*t*(3-2*t)
const mix=(a,b,u)=>a+(b-a)*u
const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u))
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))

export function marks(site){
  return [{eye:site.entrance.eye,look:site.entrance.look},
    ...site.views.slice(0,site.landmarks).map(([,,eye,look])=>({eye,look}))]
}

function frame(eye,look){
  const [x,y,z]=look.map((v,i)=>v-eye[i])
  return {pan:Math.atan2(y,x),pitch:Math.atan2(z,Math.hypot(x,y)),depth:Math.hypot(x,y,z)}
}

// In a vault or under a low arch, push in and dissolve to the next camera.
// A cut avoids taking the visitor through a solid roof.
function doorway(a,b){
  return {seconds:4,sample(t){
    const view=t<.5?a:b
    const u=ease(2*Math.min(t,1-t))
    const depth=distance(view.look,view.eye)
    return {eye:blend(view.eye,view.look,u*Math.min(.05,.32/depth)),look:view.look,
      opacity:ease(Math.min(1,Math.abs(t-.5)*7))}
  }}
}

export function shot(a,b,profile){
  if(!profile)return doorway(a,b)
  const [lift,bow]=profile
  const length=distance(a.eye,b.eye)
  const dx=b.eye[0]-a.eye[0],dy=b.eye[1]-a.eye[1],span=Math.hypot(dx,dy)||1
  function position(u){
    // Rise before moving across the parapet, and clear it before descending.
    const v=lift>0?ease(u):u
    const arc=4*v*(1-v)*bow
    return [a.eye[0]+dx*v-dy/span*arc,a.eye[1]+dy*v+dx/span*arc,
      mix(a.eye[2],b.eye[2],u)+4*u*(1-u)*lift]
  }
  const start=frame(a.eye,a.look),end=frame(b.eye,b.look)
  const middle=frame(position(.5),blend(a.look,b.look,.5))
  const left=turn(start.pan,middle.pan),right=turn(middle.pan,end.pan)
  // Aim into the site on broad arcs. A nearly vertical plan has no stable
  // compass direction until the camera is almost overhead.
  const orbit=length>30&&Math.abs(left)+Math.abs(right)<4.25
  const angle=orbit?left+right:turn(start.pan,end.pan)
  const panBias=orbit?Math.max(-.45,Math.min(.45,left-angle/2)):0
  const pitchBias=Math.max(-.75,Math.min(.08,Math.max(-1.18,middle.pitch)-(start.pitch+end.pitch)/2))
  const seconds=Math.min(13,Math.round(4+Math.log2(1+(length+lift*2)/16)*1.6+Math.abs(angle)))
  return {seconds,sample(t){
    if(t<=0)return a
    if(t>=1)return b
    const u=ease(t),weight=4*u*(1-u),eye=position(u)
    const yaw=start.pan+angle*u+panBias*weight
    const pitch=Math.max(-Math.PI/2+.00001,mix(start.pitch,end.pitch,u)+pitchBias*weight)
    const depth=mix(start.depth,end.depth,u),r=Math.cos(pitch)*depth
    const look=[eye[0]+r*Math.cos(yaw),eye[1]+r*Math.sin(yaw),eye[2]+depth*Math.sin(pitch)]
    return {eye,look}
  }}
}
