// One signed byte for convex shoulders (+) and sheltered hollows (−).
// Opposing slopes cancel on a plane, even on a steep hillside. Compare
// both a short bank and a wider part of the slope in model metres.
function shoulders(field,{size:n,step,heights:h}) {
  for (const [radius,strength] of [[5,2.3],[15,1.6]]) {
    const r = Math.max(1,Math.round(radius/step)), d = r*step
    for (let j=r;j<n-r;j++) for (let i=r;i<n-r;i++) {
      const k = j*n+i, v = h[k]*4
      const axes = v-h[k+r]-h[k-r]-h[k+r*n]-h[k-r*n]
      const corners = v-h[k+r*n+r]-h[k+r*n-r]-h[k-r*n+r]-h[k-r*n-r]
      const rise = (axes+corners*Math.SQRT1_2)/(8*d)
      // Return smoothly to neutral on the outer rings and at datum.
      const edge = Math.min(1,(Math.min(i,j,n-1-i,n-1-j)-r)/r)
      const signal = Math.max(-1,Math.min(1,rise*strength))
      field[3*k] += Math.round(63*edge*signal)
    }
  }
}

// Two more bytes describe the sheltered fringe of masonry in each era.
// Each vertex uses its own terrain height. A pitched member, walkway,
// arch over a gate or upper storey must not mark the soil beneath it.
export function contours(grid,parts,count = grid.size**2) {
  const {size:n,step,heights} = grid
  const field = new Int8Array(3*count)
  shoulders(field,grid)
  const mid = (n-1)/2, reach = Math.max(1.95,1.18*step)
  const from = x=>Math.max(1,Math.ceil(mid+x/step))
  const to = x=>Math.min(n-2,Math.floor(mid+x/step))
  for (const {type,at:[x,y,z],size:[w,d,h],material,rotate=0,pitch,phase,thickness} of parts) {
    const round = type==='column' || type==='ring'
    if ((!round && type!=='box' && type!=='wall') || pitch || h<.36 ||
        (material && !['stone','coursed','brick','plaster'].includes(material))) continue
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    const rx = (.5*w+reach)*Math.abs(c)+(.5*d+reach)*Math.abs(s)
    const ry = (.5*w+reach)*Math.abs(s)+(.5*d+reach)*Math.abs(c)
    const left = from(x-rx), right = to(x+rx), top = from(-y-ry), bottom = to(-y+ry)
    for (let j=top;j<=bottom;j++) for (let i=left;i<=right;i++) {
      const k = j*n+i, rise = heights[k]-z
      if (rise<-.29 || rise>=h) continue
      const dx = (i-mid)*step-x, dy = (mid-j)*step-y
      const u = c*dx+s*dy, v = c*dy-s*dx
      let gap
      if (round) {
        gap = (Math.hypot(u/w,v/d)-.5)*Math.min(w,d)
        if (type==='ring') gap = Math.max(gap,-gap-thickness)
      } else gap = Math.hypot(Math.max(0,Math.abs(u)-.5*w),Math.max(0,Math.abs(v)-.5*d))
      if (gap>=reach) continue
      const contact = Math.min(1,(rise+.29)/.29,(h-rise)/.68)
      const strength = Math.round(127*contact*(1-Math.max(0,gap)/reach))
      if (phase!=='present') field[3*k+1] = Math.max(field[3*k+1],strength)
      if (phase!=='past') field[3*k+2] = Math.max(field[3*k+2],strength)
    }
  }
  return field
}
