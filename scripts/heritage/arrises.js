import * as T from 'three'

// Soften just the upper edges of small exposed stone courses. Lower faces
// stay flush with the course below. Pitched objects and drums are conservative
// obstructions, so a join can remain square but cannot acquire a false gap.
export function arrises(parts) {
  const bounds = parts.map(p => {
    const [x,y,z] = p.at, [w,d,h] = p.size
    const a = (p.rotate || 0)*Math.PI/180
    const tilt = Math.abs(Math.sin((p.pitch || 0)*Math.PI/180))
    const pad = tilt*(w+h)
    return {x,y,base:z-pad,top:z+h+pad,w:w/2+pad,d:d/2,
      cos:Math.cos(a),sin:Math.sin(a),phase:p.phase || 'both',at:p.at}
  })
  return p => {
    if (!['box','wall','floor'].includes(p.type) || p.pitch || p.broken ||
        !['stone','coursed'].includes(p.material || 'stone')) return
    const [w,d,h] = p.size
    if (h<.11 || h>1.49 || Math.min(w,d)<.21 || Math.max(w,d)>3.3) return
    const [x,y,z] = p.at, a = (p.rotate || 0)*Math.PI/180
    const cos = Math.cos(a), sin = Math.sin(a)
    const W = w/2, D = d/2
    const wear = Math.min(.072,h*.16,w*.095,d*.095)
    const lip = .43*wear
    let west = lip, east = lip, north = lip, south = lip
    for (const b of bounds) {
      if (b.at===p.at || b.base>z+h+.005 || b.top<z+h-wear-.005) continue
      if (p.phase && p.phase!=='both' && b.phase!=='both' && b.phase!==p.phase) continue
      // Project a neighbour's full footprint along both local axes. When
      // its interval reaches an edge, leave that entire edge unaltered.
      const u = (b.x-x)*cos+(b.y-y)*sin, v = (b.x-x)*sin-(b.y-y)*cos
      const c = Math.abs(cos*b.cos+sin*b.sin), s = Math.abs(sin*b.cos-cos*b.sin)
      const l = c*b.w+s*b.d+.005, r = s*b.w+c*b.d+.005
      if (Math.abs(u)>W+l || Math.abs(v)>D+r) continue
      if (u-l<=-W+lip) west=0
      if (u+l>=W-lip) east=0
      if (v-r<=-D+lip) north=0
      if (v+r>=D-lip) south=0
      if (!(west || east || north || south)) return
    }

    // Three rings give twenty triangles, eight more than the original box.
    // Keep the ramp shallow enough for its UVs to stay on the side face.
    // Vary the drop between corners within the existing block envelope.
    const top = h/2
    const rim = [[-W,-D],[-W,D],[W,D],[W,-D]]
    const foot = rim.map(([u,v]) => [u,-top,v])
    const shoulder = rim.map(([u,v]) =>
      [u,top-wear*(.963+.037*Math.sin(13.5*(x+u)+18.3*(y+v)+z)),v])
    const cap = rim.map(([u,v]) => [u+(u<0?west:-east),top,v+(v<0?north:-south)])
    const positions = []
    function quad(a,b,c,d) {
      positions.push(...a,...b,...c,...a,...c,...d)
    }
    quad(...cap)
    quad(foot[3],foot[2],foot[1],foot[0])
    for (let i=0;i<4;i++) {
      const j = (i+1)%4
      quad(foot[i],foot[j],shoulder[j],shoulder[i])
      quad(shoulder[i],shoulder[j],cap[j],cap[i])
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(positions.length/3*2),2))
    g.computeVertexNormals()
    return g
  }
}
