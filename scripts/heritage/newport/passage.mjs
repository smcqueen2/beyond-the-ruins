import {bearing,dockTravel} from './river.mjs'
import {portraitDistance} from './entrance.mjs'

export const passageDuration = 10000 // ms
const docking = .52
const angle = bearing*Math.PI/180
const c = Math.cos(angle), s = Math.sin(angle)
const mm = x=>Math.round(x*1000)/1000
const world = (x,y,z)=>[mm(x*c-y*s),mm(x*s+y*c),z]

// Fraction of the journey, eye and focus in the generator's river axes,
// vertical field of view. Stay behind the stern until the skiff berths,
// then rise over the steps and turn upstream towards the hall windows.
const keys = [
  [0,   27.6, 2.1, .93,    5.92,   0, 1.18, 48],
  [.18,   22, 1.1,1.38,    5.5,  .15, -.93, 48.3],
  [.34, 14.3,  .3, 1.1,    4.15, .16, -.42, 49],
  [.475, 5.1, .07, .47,   -2.1, -.08, -.82, 56],
  [.55, -.54, .04, .62,   -7.9, -.06,  .59, 60],
  [.64, -7.1,-.05,1.46,  -15.25, .12, 1.61, 61],
  [.69,-10.89,-.02,1.55, -20.42, .21, 1.58, 63],
  [.75,-15.32,-.18,1.46, -26.6, 2.05, 1.26, 65],
  [.82,-18.89,-1.05,1.6, -28.5,  6.4, 1.42, 65],
  [.91,-22.12,-2.98,2.27,-24.1,   10, 1.92, 62],
  [1,  -23.88,-3.97,3.16,-17.1,11.85,  3.1, 58]
].map(([t,x,y,z,a,b,h,fov])=>[t,...world(x,y,z),...world(a,b,h),fov])

// A shared tangent through each timed key keeps speed continuous. Start
// and stop at rest so the dock view and the final orbit both hold still.
function tangent(i,j) {
  const a = keys[i-1], b = keys[i+1]
  return a && b ? (b[j]-a[j])/(b[0]-a[0]) : 0
}
const ease = u=>u*u*(3-2*u)
export function passage(t,portrait=false) {
  t = Math.min(1,Math.max(0,t))
  const i = Math.max(1,keys.findIndex(k=>k[0]>=t))
  const a = keys[i-1], b = keys[i], dt = b[0]-a[0], u = (t-a[0])/dt
  const f = ease(u)
  const point = a.map((v,j)=>v*(1-f)+b[j]*f
    +dt*u*(1-u)*((1-u)*tangent(i-1,j)-u*tangent(i,j)))
  const eye = point.slice(1,4), look = point.slice(4,7)
  // Match the portrait stop exactly, then lose the extra viewing
  // distance over open water before reaching the arch.
  if (portrait && t<.4) {
    const scale = 1+(portraitDistance.dock-1)*(1-ease(t/.4))
    for (let j=0;j<3;j++) eye[j] = look[j]+(eye[j]-look[j])*scale
  }
  // Match the reversible Dock boat control's ease and wake speed in m/s.
  const p = Math.min(1,t/docking)
  const hullSpeed = p===0 || p===1 ? 0 : -6000*dockTravel*p*(1-p)/(docking*passageDuration)
  return {eye,look,fov:point[7],berth:ease(p),hullSpeed}
}
