import * as THREE from "three";
import plan from "./Layout.json";
import { groundHeight, surfaceHeight } from "./ground.js";
import { progress } from "../../../ogmore/threejs/src/patrols.js";

export const post = [-41.05,5.52];
export const crossing = [14.6,2.12,-8.12,1.11,9.8];

// Translate the eye and orbit target by exactly the distance walked.
// Match the ground below the walker without inheriting the gait's bob.
export function walkerOffset(time, out = new THREE.Vector3()) {
  const [x,n,dx,dn,seconds] = crossing;
  const t = progress(time,seconds,2.9);
  return out.set(dx*t,surfaceHeight(x+dx*t,n+dn*t)-surfaceHeight(x,n),-dn*t);
}

// Keep the features discussed in the guide clear of the caption on tall screens.
// From the west, the long axis of both wards fits without retreating into fog.
const narrowTour = {
  overview: {eye:[-82, 15, 88], target:[-10, 2, 4.5], fov:80},
  west: {eye:[-58, 7.8, 1.72], target:[-37, 7.4, 4.85]},
  barn: {eye:[-2, 16, 10.5], target:[-17, -4, 4.3], fov:72},
  middle: {eye:[-3, 6.7, 3.2], target:[20, -1.5, 4.54], fov:69},
  keep: {eye:[8, 34, 17], target:[29.5, 7, 7], fov:68},
  vault: {target:[26.7, 5.6, .58], fov:74},
  "upper-vault": {target:[26.7, 5.6, .75], fov:74},
  chapel: {eye:[79,-35,12.9],target:[56.1,-20.9,7],fov:64},
  "gate-reverse": {eye:[52.5,-3.58,4.35],target:[61.73,2.55,3.29],fov:66},
  portal: {eye:[72.22,10.65,5.32],target:[63.7,4.0,4.06],fov:60},
  inner: {eye:[23, 8, 37], target:[40, -20, 4], fov:73}
};
export const views = {
  overview: { eye: [-46, -68, 53], target: [10, -5, 4], note: "The broad outer ward leads to the smaller, raised inner ward." },
  bank: { eye: [75.0, 13.8, 3.7], target: [57.0, 3.0, 5.8], note: "The ditch follows the modern surveyed landform. The timber crossing, worn ground and bank vegetation show one possible appearance." },
  west: { eye: [-54, 6.4, 3.5], target: [-31, 6.2, 4.7], ground: true, note: "The late medieval west gate opens into the outer ward." },
  middle: { eye: [1.9, 1.2, 4.6], target: [24.4, 2.0, 7.85], ground: true, note: "The measured passage runs north of the guardroom and meets the keep at an angle. The upper gatehouse is inferred." },
  keep: { eye: [4.9, 21.0, 13.1], target: [29.5, 6.3, 8.0], note: "The measured keep has thick battered walls and a projecting annexe. Its lost pre-Tudor skyline remains an interpretation." },
  vault: { eye: [26.77, 2.27, 1.70], target: [27.22, 7.16, 1.30], vault: 0, note: "Surviving piers and springers guide the vault. Individual rib stones give the undercroft its heavy, plain section." },
  "upper-vault": { eye: [26.77, 2.27, 1.76], target: [27.22, 7.16, 1.43], vault: 1, note: "The vault above the undercroft has narrower ribs with chamfered edges. The complete rib layout is inferred from the survey and springers." },
  inner: { eye: [36.4, 1.1, 19.3], target: [42, -25, 6.2], note: "The hall, kitchen, chapel and garderobe occupy the south side of the inner ward." },
  "hall-south": { eye: [52, -51.2, 12.7], target: [43.8, -29.6, 6.1], note: "The hall rises above the southern curtain beside the curved garderobe. The completed upper walls, roof and chimney are inferred." },
  barn: { eye: [-25.2, 9.5, 6.1], target: [-16.7, -7.1, 4.6], note: "The barn follows the recorded outer-ward footprint, bay divisions and porch. Its upper walls and roof are inferred." },
  carrier: { eye: [-21.32, 6.05, 1.57], ground:true, target: [-18.72, 2.16, .67], relative:true, note:"A delivery by the barn porch. The carrier, dress, basket and fruit are illustrative." },
  walker: { eye: [11.85, 4.07, 1.54], ground:true, target:[crossing[0],crossing[1],.94], relative:true, note:"Turn on motion to follow the walk across the outer ward. The route and clothing are illustrative." },
  attendant: { eye: [-44.16,6.76,1.48], ground:true, target:[...post,.96], relative:true, note:"An attendant watches the approach to the west gate. His clothes, staff and duties are illustrative." },
  northeast: { eye: [80, 15.5, 9.8], target: [61, 1.8, 8.0], note: "The two-centred arch, square recess, paired lights and corbels follow the surviving north-east gate. The crown and crossing are inferred." },
  portal: { eye: [70.8, 9.8, 5.1], target: [63.7, 4.0, 4.95], note: "A square recess frames the pointed outer arch. The dressed stones turn into the reveal, and the deck meets the working sill. The sill level and timberwork are inferred." },
  "gate-passage": { eye: [61.86, 2.56, 3.92], target: [57.60, -.14, 4.10], note: "The passage widens behind the outer arch and narrows again towards the inner ward. The raised portcullis and completed floor are inferred." },
  "gate-reverse": { eye: [54.565, -2.198, 4.637], target: [61.73, 2.55, 3.92], note: "The simpler ward-side arch looks back through the gate towards the churchyard. The complete vault and threshold remain working interpretations." },
  south: { eye: [12.5, -42.2, 10.6], target: [6.5, -15.8, 6.6], note: "The south gate passage is off centre in the former tower. The illustrated upper chamber and roof follow a published reconstruction." },
  chapel: { eye: [73.0, -31.0, 14.3], target: [56.1, -20.9, 8.30], note: "Two gable lines survive at the chapel’s east end. Compare the earlier and later lines with the chapel roof selector." },
};
// Share one eye and lens across the two eras. Keep the review camera intact.
const westEntrance = {eye:[-54,7.75,1.72], target:[-37,7.4,5.75], fov:55, ground:true};
const tourAngles = {
  west: westEntrance,
  overview: {eye:[-47,-38,49],target:[7,-3,3],fov:62},
  barn: {eye:[-8.6,11.2,7.15],target:[-18,-6,4.65]},
  // Show both the foot of the pier and the spring of the vault ribs.
  vault: {eye:[26.67,1.18,1.49],target:[27.22,7.16,1.35],fov:55},
  "upper-vault": {eye:[26.67,1.18,1.66],target:[27.22,7.16,1.52],fov:55},
};

export const maxPolarAngle = Math.PI * .49;

// Fit the whole C08 gable and a strip of approach between the era control
// and the first stop's household card. Keep the opening eye unchanged.
// These are the upper and lower ray slopes in the resolved camera frame,
// padded for roof trim and the crossfall at the front of the threshold.
export function westFrame(height) {
  const compact = height <= 640;
  const top = compact ? 176 : 183;
  const bottom = height - (compact ? 260 : 282) - THREE.MathUtils.clamp(.12 * height, 74, 120);
  const room = bottom - top;
  const margin = THREE.MathUtils.clamp(.1 * room, 9, 27);
  const focal = THREE.MathUtils.clamp((room - 2 * margin) / .48, .18 * height, .8 * height);
  return {
    fov: THREE.MathUtils.radToDeg(2 * Math.atan(.5 * height / focal)),
    shift: (.5 * height - (top + bottom) / 2 - .12 * focal) / height
  };
}

export function vector([e,n,h]) {
  return new THREE.Vector3(e, h, -n);
}

// Resolve exactly the same lens, ground heights and orbit limits for a
// direct jump and for the two ends of a camera move.
export function viewpoint(id, aspect, guided = true, height = globalThis.innerHeight) {
  const narrow = guided && aspect < .85;
  const view = guided ? {...views[id], ...tourAngles[id], ...(narrow && narrowTour[id])} : views[id];
  if (narrow && id === "west") Object.assign(view,westFrame(height ?? 763));
  if (narrow && id === "carrier") {
    // Keep the hood and lowered basket between the date and the guide.
    // The shorter mobile controls at 640px free another strip of space.
    const h = height ?? 844;
    const compact = THREE.MathUtils.clamp((844 - h - (h<=640 ? 60 : 0))/204, 0, 1.2);
    view.target = [-18.72, 2.16, .32 - .34*compact];
    view.fov = 61 + 24*compact;
  }
  const fov = view.fov ?? (guided && !view.relative && view.vault === undefined ? 54 : 45);
  const eye = vector(view.eye), target = vector(view.target);
  if (view.ground) eye.y += groundHeight(view.eye[0], view.eye[1]);
  if (view.relative) target.y += surfaceHeight(view.target[0],view.target[1]);
  if (view.vault !== undefined) {
    const keep = plan.buildings.keep;
    const floor = groundHeight(...keep.center) - .28 + keep.vaults[view.vault][0];
    eye.y += floor;
    target.y += floor;
  }
  if (id === "overview" && !narrow && aspect < 1.58) {
    eye.sub(target).multiplyScalar(1.58 / aspect).add(target);
  }
  const orbit = new THREE.Spherical().setFromVector3(eye.clone().sub(target));
  orbit.phi = Math.min(orbit.phi, maxPolarAngle);
  orbit.radius = Math.min(orbit.radius, 190);
  eye.setFromSpherical(orbit).add(target);
  return { eye, target, fov, shift:view.shift ?? 0, vault:view.vault };
}
