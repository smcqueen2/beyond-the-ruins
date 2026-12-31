import * as T from 'three'

// Wogan, Pembroke. Break up the exposed ends of the illustrative beds.
// Only trim the outer pieces. The boxes supporting the hall and the
// cave roof, floor and stepped returns keep their original surfaces.
export function limestone(p) {
  if (p.material!=='rock') return
  if (!p.pitch && p.type!=='column' && p.type!=='cone') return
  const [w,d,h] = p.size, [x,y,z] = p.at
  const cone = p.type==='cone', n = p.sides || 4
  // Scene heights use +Y here. Work in diameters until the sample below.
  const rim = p.pitch ? [[w,d],[w,-d],[-w,-d],[-w,d]] :
    Array.from({length:n},(_,i)=>[w*Math.cos(i*2*Math.PI/n),-d*Math.sin(i*2*Math.PI/n)])
  let seed = Math.round(191*x+1019*y+3119*z)
  const sample = () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  // Sample inwards only. The cone closes on its original apex.
  const rows = cone ? [0,.14,.53,.79] : [0,.15,.5,.85,1]
  const rings = rows.map(()=>[])
  for (let i=0;i<n;i++) {
    const [a,b] = rim[i], [c,e] = rim[(i+1)%n]
    const count = Math.max(2,Math.round(Math.hypot(c-a,e-b)/2.8))
    // Small gaps in sampling at a corner connect the two faces with
    // one fractured facet. Keep a point near the middle of each original side.
    for (let j=0;j<=count;j++) {
      const mid = j===Math.floor(count/2)
      const t = j===0 ? .28/count : j===count ? 1-.24/count : j/count
      const u = (a+(c-a)*t)*.5, v = (b+(e-b)*t)*.5
      const size = Math.min(.15,(.15+.11*h)/Math.hypot(u,v))
      const notch = (.16+.44*sample())*(mid ? 0 : 1)
      for (const [k,row] of rows.entries()) {
        const cap = row===1 || row===0
        const height = row===0 ? .052*sample() : row===1 ? 1-.052*sample() : row+.16*(sample()-.5)
        const loss = cap ? .6+sample() : mid && row===.5 ? 0 : .46*sample()
        const r = (cone ? 1-height : 1)*(1-size*(loss+notch))
        rings[k].push([u*r,h*height,v*r])
      }
    }
  }

  // Flat normals on individual fractures keep the ledges angular.
  const points = [], end = rings.at(-1)
  for (let i=0;i<end.length;i++) {
    const j = (i+1)%end.length
    points.push(0,0,0,...rings[0][j],...rings[0][i],0,h,0,...end[i],...end[j])
    for (let k=1;k<rings.length;k++) {
      const a = rings[k-1], b = rings[k]
      points.push(...a[i],...a[j],...b[j],...b[j],...b[i],...a[i])
    }
  }
  const g = new T.BufferGeometry()
  const vertices = new T.Float32BufferAttribute(points,3)
  g.setAttribute('position',vertices)
  g.computeVertexNormals()
  const uv = new T.BufferAttribute(new Float32Array(2*vertices.count),2)
  // Project each fracture from its most nearly parallel plane.
  const normal = g.attributes.normal
  for (let i=0;i<vertices.count;i++) {
    const u = Math.abs(normal.getX(i)), v = Math.abs(normal.getY(i)), a = Math.abs(normal.getZ(i))
    uv.setXY(i,(vertices.getComponent(i,u>v && u>a ? 2 : 0)+x)/3,
               (vertices.getComponent(i,v>u && v>a ? 2 : 1)+z)/3)
  }
  return g.setAttribute('uv',uv)
}
