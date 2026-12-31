// Use the same river axis as the Newport generator. Keep the 16 timber
// parts of the skiff together when batching. The generator checks the
// selection against the actual list of parts it used to build the boat.
export const bearing = 32
export const dockTravel = 5.5
const rad = bearing*Math.PI/180
export const drift = [-dockTravel*Math.cos(rad),dockTravel*Math.sin(rad)]
export function onBoat(x,north,height,material) {
  if (material!=='timber' || height>=0) return false
  const across = x*Math.cos(rad) + north*Math.sin(rad)
  const along = north*Math.cos(rad) - x*Math.sin(rad)
  return across>6 && across<14 && Math.abs(along)<1
}
