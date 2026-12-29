import { groundScatter } from '../../castles/ogmore/threejs/src/ground-scatter.js'
import { heightAt } from './banks.js'

// Reuse Ogmore's blade, chip and contact geometry on existing terrain
// triangles. Keep the same planted areas throughout free flight and in
// both eras. A vanished building still excludes its footprint.
export function footings(scene,land,grid,parts,views,mobile) {
  if (grid.step>4 || grid.step<.5) return
  const tiles = new Map()
  const stride = 5, key = (i,j)=>i*4096+j
  // Limit work to a foreground along the low routes. The viewpoints only
  // select an area to consider. They don't set a root or a ground height.
  for (const {eye:[x,y,z],look:[a,b]} of views.slice(0,16)) {
    const h = heightAt(grid,x,y)
    if (z<h || z>h+10) continue
    const f = Math.min(.65,7/Math.max(.1,Math.hypot(a-x,b-y)))
    const cx = x+f*(a-x), cy = y+f*(b-y)
    for (let j=-3;j<=3;j++) for (let i=-3;i<=3;i++) {
      const u = Math.floor(cx/stride)+i, v = Math.floor(cy/stride)+j
      const east = (u+.5)*stride, north = (v+.5)*stride
      if (Math.hypot(cx-east,cy-north)>15.5) continue
      tiles.set(key(u,v), {east,north,neighbours:[]})
    }
  }
  if (!tiles.size) return
  const zones = parts.map(({at:[x,y,z],size:[w,b,h],type,material,rotate=0,pitch=0})=>{
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    const round = type==='column' || type==='ring' || type==='cone'
    const wall = ['wall','box','ring','column'].includes(type) &&
      (!material || ['stone','coursed','plaster','brick','rock'].includes(material))
    const padding = type==='door' ? 1.1 : .14
    const track = material==='path' || material==='earth'
    const distance = (u,v) => {
      const dx=u-x, dy=v-y, along=c*dx+s*dy, across=c*dy-s*dx
      if (round) return (Math.hypot(along/w,across/b)-.5)*Math.min(w,b)
      return Math.max(Math.abs(along)-w/2,Math.abs(across)-b/2)
    }
    return {x,y,z,h,wall,track,padding,distance,roof:type==='roof'||type==='cone',
      water:material==='water',pitch:Math.abs(Math.sin(pitch*Math.PI/180))*w/2,
      reach:Math.hypot(w,b)/2+7}
  })
  let west=Infinity, east=-Infinity, south=Infinity, north=-Infinity
  for (const tile of tiles.values()) {
    const {east:x,north:y} = tile
    let lo=Infinity, hi=-Infinity
    const half=(grid.size-1)/2
    const from = v=>Math.max(0,Math.floor((v-2.5)/grid.step+half))
    const to = v=>Math.min(grid.size-1,Math.ceil((v+2.5)/grid.step+half))
    for(let row=from(-y);row<=to(-y);row++) for(let col=from(x);col<=to(x);col++) {
      const z=grid.heights[row*grid.size+col]
      lo=Math.min(lo,z)
      hi=Math.max(hi,z)
    }
    for (const p of zones) {
      if (Math.abs(p.x-x)>p.reach || Math.abs(p.y-y)>p.reach) continue
      if (!p.water && !p.roof && (lo>p.z+p.h+p.pitch+.18 || hi<p.z-p.pitch-.35)) continue
      if (p.distance(x,y)<7) tile.neighbours.push(p)
    }
    // Skip dense towers rather than scanning hundreds of overlapping
    // components for every trial root.
    if (tile.neighbours.length>200) tile.neighbours=[]
    west=Math.min(west,x-2.5)
    east=Math.max(east,x+2.5)
    south=Math.min(south,y-2.5)
    north=Math.max(north,y+2.5)
  }
  // Drop distant triangles before scattering, including any large gaps
  // between disjoint walks. Never alter the mesh used by the terrain.
  const {attributes,index} = land.geometry, active = []
  const n = grid.size-1, half = n/2
  for (let row=0;row<n;row++) for (let col=0;col<n;col++) {
    const x = Math.floor((col-half)*grid.step/stride)
    const y = Math.floor((half-row-1)*grid.step/stride)
    if (!tiles.has(key(x,y)) && !tiles.has(key(x+1,y)) &&
        !tiles.has(key(x,y+1)) && !tiles.has(key(x+1,y+1))) continue
    const i = (row*n+col)*6
    for (let j=0;j<6;j++) active.push(index.array[i+j])
  }
  // Bound the area budget even if every stop is far from the others.
  const area = active.length/6 * grid.step**2
  const density = Math.min(13,72000/Math.max(1,area))
  let allowance = mobile ? 2600 : 8000
  const cover = (x,y,z) => {
    if (allowance<=0) return 0
    const tile = tiles.get(key(Math.floor(x/stride),Math.floor(y/stride)))
    if (!tile?.neighbours.length) return 0
    let edge = 2.8
    for (const p of tile.neighbours) {
      if (!p.water && !p.roof && (z>p.z+p.h+p.pitch+.18 || z<p.z-p.pitch-.35)) continue
      if (p.water && z>p.z+p.h+.17) continue
      const d = p.distance(x,y)
      if (d<=p.padding) return 0
      if (p.wall || p.track) edge=Math.min(edge,d)
    }
    const chance = Math.max(0,1-edge/2.8)**1.5
    allowance-=chance
    return -chance
  }
  return groundScatter(scene,{attributes,index:{array:active}},
    {bounds:[west,south,east,north],cover,seed:81352,density,lite:mobile})
}
