// At the sill, using the same local axes and outer arch dimensions as
// the masonry. Positive local north points outdoors. See heritage/README.
export function pane(at, rotate, width, height, rise=0) {
  const round = x=>Math.round(x*1000)/1000
  return {at:at.map(round),rotate:round(rotate),width:round(width),height:round(height),rise:round(rise)}
}
