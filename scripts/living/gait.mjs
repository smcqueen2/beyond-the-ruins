// The barrel and the rider share this steady walking beat. At either end
// of a patrol the legs take shorter steps to gather under the same seat.
export const strideLength=1.23
export const stance=.618
const flight=1-stance
const clamp=x=>Math.max(0,Math.min(1,x))

// Convert the patrol's arc distance to a footfall clock, in strides.
// journey() accelerates from rest at a constant rate. Distance therefore
// grows quadratically with time. Match that curve to the normal walking
// beat with unit slope at the join, and reverse it on approach to the rail.
export function circuit(turn,seed){
  const length=2*Math.PI/Math.abs(turn)
  const lap=length/strideLength
  // Start by lifting the right hind. End on a whole quarter-beat so the
  // last hoof can settle before the clock wraps round to the next lap.
  const lead=.5+flight,last=Math.round(4*(lap+lead))/4,trail=last-lap
  const gather=(beat,span)=>(beat+span)**2/(4*span)
  function arc(beat){
    const d=beat<lead?gather(beat,lead):
      beat>lap-trail?lap-gather(lap-beat,trail):beat
    return d*strideLength
  }
  const clock={distance:0,beat:0}
  function sample(distance){
    if(distance<0||distance>length)distance=(distance%length+length)%length
    const d=distance/strideLength
    clock.distance=distance
    clock.beat=d<lead?2*Math.sqrt(lead*d)-lead:
      d>lap-trail?last-2*Math.sqrt(trail*(lap-d)):d
    return clock
  }
  // A small difference in action between animals, independent of the
  // model's strand count. A shorter step lifts less, even at the same speed.
  const action=.932+.117*((seed>>>13)&255)/255
  function foot(offset,spread){
    // Number this hoof's landings from its first complete swing to its
    // last. A partial swing at either boundary would leave a foot up.
    const first=Math.ceil(offset-.5),end=Math.floor(last+offset)
    const marks=[spread],heights=[]
    for(let k=first;k<=end;k++){
      const land=k-offset
      // Centre the planted interval on its two arc positions. From the
      // final landing until the next departure, hold the resting spread.
      const target=k===end?length+spread:(arc(land)+arc(land+stance))*.5
      heights.push(action*Math.sqrt((target-marks.at(-1))/strideLength))
      marks.push(target)
    }
    const pose={step:0,lift:0,kick:0}
    return ({beat,distance})=>{
      const t=beat+offset,k=Math.floor(t)
      const i=k+1-first
      if(i<0||i>=heights.length){
        pose.step=(i<0?0:length)+spread-distance
        pose.lift=pose.kick=0
      }else{
        const r=clamp((t-k-stance)/flight)
        pose.step=marks[i]-distance+(marks[i+1]-marks[i])*r*r*(3-2*r)
        pose.lift=heights[i]*Math.sin(Math.PI*r)**2
        pose.kick=pose.lift*(.5-r)*1.62
      }
      return pose
    }
  }
  return {sample,foot}
}
