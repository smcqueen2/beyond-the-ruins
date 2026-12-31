// Metres across the Usk, upstream and above street level. The road builders
// and the moving vehicles use the same stations, lane offsets and gradients.
export const centre = [-54,-42]
export const profile = [[-345,.09],[-173,.09],[-111,-3.35],[26,-3.35],[103,.09],[355,.09]]
export const bridgeStart = [-7,-53], bridgeEnd = [157,-93]
export const heading = Math.atan2(-40,164)
export const ringHeight = 2.112
export const grade = u => 2.1-2.02*Math.min(1,u/64)
const [x,y] = centre

// Positive lateral offsets are to the left looking away from the ring.
// The level apron finishes clear of the circulating lanes before dropping.
function arm([a,b],[p,q,z],mouth,inbound=true) {
  const length=Math.hypot(p-a,q-b), c=(p-a)/length, s=(q-b)/length
  const at=(d,v=0)=>[a+d*c-v*s,b+d*s+v*c,2.1+(z-2.1)*Math.max(0,d-mouth)/(length-mouth)]
  return {at,length,mouth,inbound,angle:Math.atan2(s,c)}
}

const c=Math.cos(heading),s=Math.sin(heading)
export const east=arm([bridgeStart[0]-22*c,bridgeStart[1]-22*s],[...bridgeStart,2.1],8)
export const west=arm([x-26*c,y-26*s],[-287,15,.22],8)

export function slip(direction,inbound) {
  const side=inbound ? direction : -direction
  // Keep both lanes outside the retaining walls until the cutting ends.
  const end=direction>0 ? 105 : -175
  const ramp=arm([x+side*18.9,y+direction*20],[x+side*15.6,end,.09],12,inbound)
  ramp.merge=[x+side*7.2,end+direction*60,.09]
  return ramp
}
