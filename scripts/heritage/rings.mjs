// The near field keeps its regular grid, UVs and triangle order. Outside it
// widen concentric square rings, sharing every boundary vertex. Walk clockwise
// from the north-west corner. World axes in JSON are east, north, height.
function border(n,i) {
  if(i<n) return i
  if(i<2*n) return (i-n)*(n+1)+n
  if(i<3*n) return (n+1)**2-1-(i-2*n)
  return (4*n-i)*(n+1)
}

export function ringPoint(n,i,r) {
  const t = r*(2*(i%n)/n-1)
  if(i<n) return [t,r]
  if(i<2*n) return [r,-t]
  if(i<3*n) return [-t,-r]
  return [-r,t]
}

export function extendPlane({size,rings},vertices,triangles) {
  const n = size-1, around = 4*n, count = size*size+around*rings.length
  const positions = new Float32Array(count*3)
  const indices = new Uint32Array(triangles.length+6*around*rings.length)
  positions.set(vertices)
  indices.set(triangles)
  let p = triangles.length
  for (let k=0;k<rings.length;k++) {
    const {radius,heights} = rings[k]
    const start = size*size+k*around
    for (let i=0;i<around;i++) {
      const j = (i+1)%around
      const a = k ? start-around+i : border(n,i), b = k ? start-around+j : border(n,j)
      const c = start+i, d = start+j
      const [x,y] = ringPoint(n,i,radius)
      positions[3*c] = x
      positions[3*c+1] = heights[i]
      positions[3*c+2] = -y
      indices[p++] = a
      indices[p++] = b
      indices[p++] = c
      indices[p++] = b
      indices[p++] = d
      indices[p++] = c
    }
  }
  return {positions,indices}
}

// Use the same diagonal as the mesh for orbit clearance. The two ends of
// each trapezoid have different widths, so ordinary bilinear sampling slips.
export function ringHeight({size,step,heights,rings},x,y) {
  const n = size-1, radius = Math.max(Math.abs(x),Math.abs(y))
  const k = rings.findIndex(r=>r.radius>=radius)
  if(k<0) return -Infinity
  const inner = k ? rings[k-1].radius : n*step/2, outer = rings[k].radius
  const t = (radius-inner)/(outer-inner)
  const edge = y===radius ? 0 : x===radius ? 1 : y===-radius ? 2 : 3
  const along = [x,-y,-x,y][edge]
  const q = Math.min(n,Math.max(0,(along/radius+1)*n/2))
  const col = Math.min(n-1,Math.floor(q)), i = n*edge+col, j = (i+1)%(4*n)
  const u = q-col
  const inside = m => k ? rings[k-1].heights[m] : heights[border(n,m)]
  const outside = rings[k].heights
  if(u*radius<=(1-t)*inner) {
    const b = u*radius/inner
    return (1-t-b)*inside(i)+b*inside(j)+t*outside[i]
  }
  const c = (1-u)*radius/outer
  return (1-t)*inside(j)+(t-c)*outside[j]+c*outside[i]
}
