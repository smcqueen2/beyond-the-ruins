import { ringHeight } from './rings.mjs'

const clamp = (v,lo,hi) => Math.max(lo,Math.min(v,hi))

// Sample the triangle under each trunk. A bilinear sample can float on a steep bank.
export function heightAt(grid,x,y) {
  const {size,heights,step} = grid
  const a = (size-1)/2+x/step, b = (size-1)/2-y/step
  const col = Math.floor(a), row = Math.floor(b)
  if (col<0 || row<0 || col>=size-1 || row>=size-1) return grid.rings ? ringHeight(grid,x,y) : -Infinity
  const i = row*size+col, u = a-col, v = b-row
  if (u+v<1) return heights[i]*(1-u-v)+heights[i+1]*u+heights[i+size]*v
  return heights[i+size+1]*(u+v-1)+heights[i+1]*(1-v)+heights[i+size]*(1-u)
}

// Keep the first tree at each planting position. In some of the narrower
// groves dozens of full crowns previously overlapped at the same spot.
// Spend those triangles on the visible branches. Compact displays see a
// subset of these same trees, with the same leading branches and colours.
function stand(candidates,mobile) {
  const planted = [], selected = []
  for (const root of candidates) {
    const [x,y,,h,seed] = root
    if (planted.some(r=>(r[0]-x)**2+(r[1]-y)**2 < (.155*(h+r[3]))**2)) continue
    planted.push(root)
    if (mobile && seed%3===0 && (Math.hypot(x,y)>120 ||
        selected.some(r=>(r[0]-x)**2+(r[1]-y)**2 < (.64*h)**2))) continue
    selected.push(root)
  }
  return selected
}

export function planting(grid,groves,views,parts,mobile,bankStart=groves.length) {
  // Give the optional background its own placement sequence so appending
  // a distant stand leaves the foreground crowns and colour variation alone.
  const sequence = seed => () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const random = sequence(4917), distant = sequence(89317)
  const edge = (grid.size-1)*grid.step/2
  const tau = Math.PI*2
  // Skip water and keep a clear corridor to every authored camera.
  const water = parts.filter(p=>p.material==='water').map(({at,size,rotate=0}) => {
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    return (x,y,z) => z < at[2]+size[2]+.32 &&
      Math.abs(c*(x-at[0])+s*(y-at[1])) <= size[0]/2 &&
      Math.abs(c*(y-at[1])-s*(x-at[0])) <= size[1]/2
  })
  // A grove can reach beyond its nominal centre. Keep the trunk and
  // the lower boughs out of the buildings, even in the other era.
  const obstacles = parts.filter(p=>!['grass','rock','water'].includes(p.material))
    .map(({at:[x,y,z],size:[width,depth,h],rotate=0,pitch=0,material})=>{
      const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
      const lift = Math.abs(Math.sin(pitch*Math.PI/180))
      const u = width/2+lift*h, v = depth/2
      const low = z-lift*width/2, high = z+h+lift*width/2
      const ground = material==='earth'||material==='path'
      const blocked = (east,north,base,height) => {
        if (base>high+.22 || base+1.1*height<low) return false
        const dx = east-x, dy = north-y
        const pad = (ground || high<base+.19*height) ? .073*height : .46*height
        return Math.abs(c*dx+s*dy)<u+pad && Math.abs(c*dy-s*dx)<v+pad
      }
      return {x,y,radius:Math.hypot(u,v),blocked}
    })
  const candidates = []
  for (const [grove,[cx,cy,spread,height]] of groves.entries()) {
    const place = grid.rings && Math.max(Math.abs(cx),Math.abs(cy))>edge ? distant : random
    const angle = place()*tau
    // Bound the furthest root plus both padded axes of the tallest tree.
    // A distant grove then needs no checks against individual stones.
    const reach = Math.hypot(spread,.48*spread)+Math.SQRT2*.46*1.15*height
    const nearby = obstacles.filter(p=>(p.x-cx)**2+(p.y-cy)**2 <= (p.radius+reach)**2)
    for (let i=0;i<34;i++) {
      const u = (place()+place()-1)*spread, v = (place()+place()-1)*spread*.48
      const x = cx+u*Math.cos(angle)-v*Math.sin(angle)
      const y = cy+v*Math.cos(angle)+u*Math.sin(angle)
      const z = heightAt(grid,x,y), h = height*(.47+.68*place())
      if (!Number.isFinite(z) || water.some(wet=>wet(x,y,z))) continue
      if (grove>=bankStart) {
        // A new stand can cross the steep closing slope. The underside
        // of a trunk there would stick out below the bank.
        const r = .052*h
        const dx = z-Math.min(z,heightAt(grid,x+r,y),heightAt(grid,x-r,y))
        const dy = z-Math.min(z,heightAt(grid,x,y+r),heightAt(grid,x,y-r))
        if (Math.hypot(dx,dy)>r) continue
      }
      if (views.some(({eye:[a,b,c],look:[d,e,f]})=>{
        const t = clamp(((x-a)*(d-a)+(y-b)*(e-b))/Math.max(.01,(d-a)**2+(e-b)**2),0,1)
        return Math.hypot(a+(d-a)*t-x,b+(e-b)*t-y)<h*.8+3 && c+(f-c)*t<z+h+2
      })) continue
      if (nearby.some(p=>p.blocked(x,y,z,h))) continue
      candidates.push([x,y,z,h,grove*34+i])
    }
  }
  return stand(candidates,mobile)
}
