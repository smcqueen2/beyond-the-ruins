import { CubicBezierCurve3, MathUtils, Vector3 } from "three";
import { vector, viewpoint } from "./views.js";
import { stops } from "./stories.js";

// Duration, two Bézier handles (east, north, height) and the extra pitch
// at mid-shot. The last gate swings around its south side to face inward.
const shots = {
  west: [13, [-48, 6, 25], [-54, -18, 48], -9],
  overview: [15, [-37, 13, 56], [-17, 22, 24]],
  barn: [6, [-14, 13, 8], [-21, 10, 4], -3],
  carrier: [8, [-17, 9, 7], [-9, 8, 10], -12],
  middle: [7, [6, 5, 10], [2, 16, 16], -8],
  keep: [5],
  vault: [4],
  "upper-vault": [5],
  inner: [10, [43, -7, 28], [64, -6, 25], -16],
  chapel: [9, [70, -20, 23], [52, -14, 21], -26],
  "gate-reverse": [11, [51, -21, 24], [76, -14, 26]]
};
const { lerp, smoothstep, degToRad } = MathUtils;
function angles({eye, target}) {
  const v = target.clone().sub(eye);
  return { pan:Math.atan2(-v.z,v.x), pitch:Math.atan2(v.y,Math.hypot(v.x,v.z)), distance:v.length() };
}
function frame(eye,pan,pitch,distance,fov,vault,opacity = 1) {
  const horizontal = distance*Math.cos(pitch);
  const target = new Vector3(horizontal*Math.cos(pan),distance*Math.sin(pitch),-horizontal*Math.sin(pan)).add(eye);
  return {eye,target,fov,vault,opacity};
}

// The reconstructed vaults have solid walls and ceilings. Push in on
// the masonry, fade at the cut and ease out on the other side. Keep the
// camera inside its own room and switch lighting only under the fade.
function throughStone(start,end,t) {
  const first = t < .5;
  const shot = first ? start : end;
  const {pan,pitch,distance} = angles(shot);
  const u = Math.min(t,1-t)*2;
  const weight = smoothstep(u,0,1);
  const eye = shot.eye.clone().lerp(shot.target,(shot.vault === undefined ? .24 : .09)*weight);
  const tilt = shot.vault === undefined ? 0 : degToRad(first ? 12 : -7)*weight;
  return frame(eye,pan,pitch+tilt,distance,shot.fov-6*weight,shot.vault,1-smoothstep(u,.65,.99));
}

export function route(from,to,aspect) {
  if (!from || !to || Math.abs(from-to) !== 1) return;
  const i = Math.min(from,to);
  const id = stops[i].view;
  const [seconds,p,q,tilt] = shots[id];
  const start = viewpoint(id,aspect), end = viewpoint(stops[i+1].view,aspect);
  const a = angles(start), b = angles(end);
  const arc = p && new CubicBezierCurve3(start.eye,vector(p),vector(q),end.eye);
  const delta = b.pan-a.pan;
  const turn = Math.atan2(Math.sin(delta),Math.cos(delta));
  function sample(progress) {
    const t = from < to ? progress : 1-progress;
    if (t <= 0) return {...start,opacity:1};
    if (t >= 1) return {...end,opacity:1};
    if (!arc) return throughStone(start,end,t);
    const u = smoothstep(t,0,1);
    const eye = arc.getPoint(u), fov = lerp(start.fov,end.fov,u);
    // Track the barn during the descent and the upper chamber as we
    // swing round the outside of the north-east gate.
    if (tilt === undefined) {
      const target = start.target.clone().lerp(end.target,u);
      if (id === "gate-reverse") {
        target.lerp(vector([60.9,2,9.1]),4*u*(1-u));
        return {eye,target,fov:fov+8*4*u*(1-u),opacity:1};
      }
      return {eye,target,fov,opacity:1};
    }
    const pitch = lerp(a.pitch,b.pitch,u) + degToRad(tilt)*4*u*(1-u);
    const mark = frame(eye,a.pan+turn*u,pitch,lerp(a.distance,b.distance,u),fov);
    mark.shift = lerp(start.shift,end.shift,u);
    return mark;
  }
  return {seconds,sample};
}
