// Wear across the union of overlapping path segments. Each texel stores
// the distance in from the best-covered edge, normalised to a one metre
// verge or half the width for a narrow path. No data outside an existing
// mesh can draw a path. The two channels keep the eras independent.
export function tracks(parts,mobile) {
  const paths = parts.filter(p=>p.material==='path')
  if (!paths.length || paths.length>96) return
  let west=Infinity, east=-Infinity, north=-Infinity, south=Infinity
  const runs = []
  for (const {at:[x,y],size:[w,d,h],rotate=0,pitch=0,phase} of paths) {
    if (Math.abs(pitch)>40) return
    const turn = rotate*Math.PI/180, tilt = pitch*Math.PI/180
    const c = Math.cos(turn), s = Math.sin(turn)
    const X = x-c*h*Math.sin(tilt), Y = y-s*h*Math.sin(tilt)
    const u = w/2*Math.cos(tilt), v = d/2
    const rx = Math.abs(u*c)+Math.abs(v*s), ry = Math.abs(v*c)+Math.abs(u*s)
    west = Math.min(west,X-rx)
    east = Math.max(east,X+rx)
    north = Math.max(north,Y+ry)
    south = Math.min(south,Y-ry)
    runs.push({X,Y,u,v,c,s,rx,ry,phase})
  }
  const width = Math.max(east-west,north-south)+2
  const n = Math.min(mobile ? 512 : 896,Math.ceil(width*7))
  const step = width/n
  if (step>.48) return
  const field = new Uint8Array(n*n*2)
  const x0 = west-1, y0 = north+1
  let budget = 2400000
  for (const {X,Y,u,v,c,s,rx,ry,phase} of runs) {
    const left = Math.floor((X-rx-x0)/step), right = Math.ceil((X+rx-x0)/step)
    const top = Math.floor((y0-Y-ry)/step), bottom = Math.ceil((y0-Y+ry)/step)
    const scale = 255/Math.min(1,u,v)
    for (let j=top;j<bottom;j++) for (let i=left;i<right;i++) {
      if (--budget<0) return
      const dx = x0+(i+.5)*step-X, dy = y0-(j+.5)*step-Y
      const along = u-Math.abs(c*dx+s*dy), across = v-Math.abs(c*dy-s*dx)
      // Leave the ends open where successive short sections meet.
      if (along<=0 || across<=0) continue
      const value = Math.min(255,Math.round(scale*(u>v ? across : along)))
      const index = 2*(j*n+i)
      if (phase!=='present') field[index] = Math.max(field[index],value)
      if (phase!=='past') field[index+1] = Math.max(field[index+1],value)
    }
  }
  return {field,n,x0,y0,width}
}
