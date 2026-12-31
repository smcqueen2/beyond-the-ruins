// Use the same river axis as the Newport generator. Keep the timber
// parts of the skiff together when batching. The generator checks the
// selection against the actual list of parts it used to build the boat.
export const bearing = 32
export const approach = 11.36
export const dockTravel = approach + 2.18
const rad = bearing*Math.PI/180
export const drift = [-dockTravel*Math.cos(rad),dockTravel*Math.sin(rad)]
export function onBoat(x,north,height,material) {
  if (material!=='timber' || height>=0) return false
  const across = x*Math.cos(rad) + north*Math.sin(rad)
  const along = north*Math.cos(rad) - x*Math.sin(rad)
  return Math.abs(across-approach)<3.5 && Math.abs(along)<1
}
