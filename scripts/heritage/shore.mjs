// A soft margin around places where a broad water surface actually meets
// a terrain triangle. Columns, small pools and elevated channels don't
// prescribe a water table for the rest of a site. One byte per era per node.
export function shoreField({size:n,step,heights}, parts) {
  const reaches = parts.filter(({material,type,size,pitch}) =>
    material === 'water' && !pitch && (type === 'floor' || type === 'box') &&
    Math.min(size[0],size[1]) >= 12)
  if (!reaches.length || reaches.length > 16) return null
  const field = new Uint8Array(n*n*2)
  const mid = (n-1)/2, diagonal = step*Math.SQRT2
  // Seed distances at actual crossings, then sweep in both directions.
  // Linear interpolation of the two samples gives the crossing on an edge.
  const distance = new Float32Array(n*n)
  let found = false
  for (const {at:[cx,cy,base],size:[width,length,h],rotate=0,phase} of reaches) {
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a), level = base+h
    distance.fill(Infinity)
    let hit = false
    function edge(i,j,x,y,u,v,d) {
      const p = heights[i]-level, q = heights[j]-level
      if ((p<0) === (q<0)) return
      const t = p/(p-q), dx = x+u*t, dy = y+v*t
      if (Math.abs(c*dx+s*dy)>width/2 || Math.abs(c*dy-s*dx)>length/2) return
      distance[i] = Math.min(distance[i],d*t)
      distance[j] = Math.min(distance[j],d*(1-t))
      hit = true
    }
    for (let r=0;r<n;r++) {
      const y = (mid-r)*step-cy
      for (let k=0;k<n;k++) {
        const x = (k-mid)*step-cx, i = r*n+k
        if (k+1<n) edge(i,i+1,x,y,step,0,step)
        if (r+1<n) edge(i,i+n,x,y,0,-step,step)
        if (k && r+1<n) edge(i,i+n-1,x,y,-step,-step,diagonal)
      }
    }
    if (!hit) continue
    found = true
    for (const dir of [1,-1]) {
      for (let j=0;j<n*n;j++) {
        const i = dir===1 ? j : n*n-1-j
        const left = dir===1 ? i%n>0 : i%n<n-1
        const right = dir===1 ? i%n<n-1 : i%n>0
        const up = i-dir*n
        let d = distance[i]
        if (left) d = Math.min(d,distance[i-dir]+step)
        if (j>=n) {
          d = Math.min(d,distance[up]+step)
          if (left) d = Math.min(d,distance[up-dir]+diagonal)
          if (right) d = Math.min(d,distance[up+dir]+diagonal)
        }
        distance[i] = d
      }
    }
    for (let i=0;i<distance.length;i++) {
      const d = Math.max(distance[i],Math.abs(heights[i]-level)*1.55)
      const w = Math.round(255*(1-d/6))
      if (w<=0) continue
      if (phase!=='present') field[2*i] = Math.max(field[2*i],w)
      if (phase!=='past') field[2*i+1] = Math.max(field[2*i+1],w)
    }
  }
  return found ? field : null
}
