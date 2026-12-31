import {local} from '../placement.mjs'

// East, north, elevation in metres, using the same local grid as scene.json.
// Above Newport Bridge, then down to the water as the city gives way.
export const entrance = {eye:[97.2,-25.33,77],look:[-9.22,-30.53,1.2]}
// Keep the cast-off stern above the reader at low water on short phones.
export const portraitDistance = {entrance:1.34,usk:1.72,tide:1.55,dock:1.34,crossing:1.42}

export function visitView(p) {
  // Step back along the bridge, inside the rail. Keep the raised spear
  // just left of the era switch in landscape on a phone.
  if (p.key==='gate') return {eye:local(p,-.26,-4.28,1.48), look:local(p,.26,0,1.22)}
  // Look past the end of the oak bench to both pairs of boots.
  if (p.key==='lodgings') return {eye:local(p,-.5,-3.35,1.48), look:local(p,0,0,1.07)}
  return {eye:local(p,0,-3.65,1.48), look:local(p,0,0,1.11)}
}

// Only travel through open space. Cut between rooms where the positions
// of doors, stairs and intervening floors are uncertain.
export const approaches = {
  'entrance-usk': [],
  'usk-tide': [[75,44,38],[10,105,71],[-80,55,106]],
  'tide-gate': [[-64,14,69],[-47,34,20],[-39,31,6]],
  'gate-steward': [[-26.35,32.71,4],[-12.19,38.38,6]],
  'stair-dock': [[-23,-36,25],[19,-34,28],[39,-12,11]]
}
