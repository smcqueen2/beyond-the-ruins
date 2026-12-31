import { heightAt } from './groves.mjs'

// Scatter only on a real shore shared by both eras. A small trough,
// column, channel or well is never a source of waterside vegetation.
function shores(grid,parts) {
  const {size:n,step,heights} = grid, mid = (n-1)*.5
  const edges = []
  for (const {material,type,at,size,rotate=0,phase,pitch} of parts) {
    if (material!=='water' || pitch || phase && phase!=='both' ||
        !['floor','box'].includes(type) || Math.min(size[0],size[1])<12) continue
    const level = at[2]+size[2]
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    function crosses(i,k,x,y,u,v) {
      const p = heights[i]-level, q = heights[k]-level
      if ((p<0)===(q<0)) return
      const t = p/(p-q)
      x += t*u
      y += t*v
      const east = x-at[0], north = y-at[1]
      if (Math.abs(c*east+s*north)>size[0]/2-2 || Math.abs(c*north-s*east)>size[1]/2-2) return
      edges.push([x,y,level])
    }
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
      const k = j*n+i, x = (i-mid)*step, y = (mid-j)*step
      if (i+1<n) crosses(k,k+1,x,y,step,0)
      if (j+1<n) crosses(k,k+n,x,y,0,-step)
    }
  }
  return edges
}

// Keep scatter away from the footprint of a building or walkway in
// either phase. Mark whole metre cells around each rotated rectangle.
function exclusion(grid,parts) {
  const r = Math.ceil(grid.step*(grid.size-1)/2)
  const n = 2*r+1
  const keep = new Uint8Array(n*n)
  for (const {at:[x,y],size:[w,d,h],rotate=0,pitch=0,material} of parts) {
    if (material==='water' || material==='grass') continue
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    const u = .5*w+1.38+Math.abs(Math.sin(pitch*Math.PI/180))*h
    const v = .5*d+1.38
    const rx = Math.abs(c)*u+Math.abs(s)*v, ry = Math.abs(c)*v+Math.abs(s)*u
    for (let i=Math.max(-r,Math.ceil(x-rx));i<=Math.min(r,x+rx);i++) {
      for (let j=Math.max(-r,Math.ceil(y-ry));j<=Math.min(r,y+ry);j++) {
        if (Math.abs((i-x)*c+(j-y)*s)<u && Math.abs((j-y)*c-(i-x)*s)<v) {
          keep[(j+r)*n+i+r] = 1
        }
      }
    }
  }
  return (x,y)=>keep[(Math.round(y)+r)*n+Math.round(x)+r]
}

export function margin(grid,parts,views,mobile,wind) {
  const stones = [], rushes = []
  if (!wind || grid.step>4 || grid.size>257) return {stones,rushes}
  const edges = shores(grid,parts)
  if (!edges.length) return {stones,rushes}
  const blocked = exclusion(grid,parts)
  let seed = 75317
  const rand = () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const near = edges.filter(([x,y,z])=>views.some(({eye:[u,v,w]})=>
    (x-u)**2+(y-v)**2+(z-w)**2<44**2))
  // A low approach gets the finest shingle. Use one repeatable sequence
  // for both device sizes, then thin the distant detail on smaller screens.
  const budget = Math.min(12000,edges.length*15)
  for (let i=0;i<budget;i++) {
    const bank = near.length && rand()<.55 ? near : edges
    const [a,b,level] = bank[Math.floor(rand()*bank.length)]
    const x = a+(rand()+rand()-1)*1.8, y = b+(rand()+rand()-1)*1.8
    const z = heightAt(grid,x,y), lift = z-level
    if (!(lift>-.08 && lift<.61) || blocked(x,y)) continue
    const patch = .5+.18*Math.sin(.58*x+.37*y)+.16*Math.cos(.88*y-x)+.16*Math.sin(1.24*x+1.83*y)
    if (rand()>patch+.18 || views.some(({eye:[u,v]})=>(x-u)**2+(y-v)**2<2)) continue
    const reed = lift>.075 && rand()<(.98-.58*wind)*patch
    const size = reed ? .17+.49*rand() : .046+.19*rand()**2
    if (lift<-.32*size || lift>size*2.4) continue
    const span = reed ? .07 : .84*size
    const grade = Math.max(Math.abs(heightAt(grid,x+span,y)-z),Math.abs(heightAt(grid,x-span,y)-z),
      Math.abs(heightAt(grid,x,y+span)-z),Math.abs(heightAt(grid,x,y-span)-z))
    if (grade>.65*span) continue
    const sample = [x,y,z,size,rand(),rand(),lift]
    if (reed) {
      if (rushes.length<420) rushes.push(sample)
    } else if (stones.length<1450) stones.push(sample)
  }
  return mobile ? {stones:stones.filter((_,i)=>i%3===0),rushes:rushes.filter((_,i)=>i%3===0)} : {stones,rushes}
}
