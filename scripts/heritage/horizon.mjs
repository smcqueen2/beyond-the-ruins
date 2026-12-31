import { ringPoint } from './rings.mjs'

// Only fill the empty horizon on sites that stop at the inner square.
// Mesh construction, surface sampling and flight clearance all use the
// same rings. The supplied grid, any LiDAR and all water stay as authored.
// Heights beyond that square are scenery, with no surveyed meaning.
const relief = {
  abergavenny:68, aberystwyth:56, caerphilly:52, carew:27, 'dinas-bran':94,
  dryslwyn:52, ewloe:33, holt:27, llansteffan:46, llawhaden:58,
  pembroke:20, tretower:78, weobley:66
}
const fade = x => x<0 ? 0 : x>1 ? 1 : x*x*(3-2*x)

// Leave the open water unobstructed. The extra hills on the landward
// side blend through the existing water sheet along an irregular shore.
function inland(id,x,y,wash) {
  if (id==='aberystwyth') return fade((x-.23*y+wash+25)/125)
  if (id==='llansteffan') return fade((-x+y+wash+56)/154)
  if (id==='weobley') return fade((-y+wash+72)/118)
  return 1
}

// Value noise in world metres keeps the ridges continuous at every
// corner. A second, shorter field turns the spurs away from the grid.
function noise(x,y) {
  const i = Math.floor(x), j = Math.floor(y)
  const u = fade(x-i), v = fade(y-j)
  function hash(a,b) {
    let n = Math.imul(a,374761393)+Math.imul(b,668265263)
    n = Math.imul(n^(n>>>13),1274126177)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j)) +
    v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1))
}

export function horizon(id,grid,mobile) {
  if (grid.rings || !Number.isFinite(relief[id])) return grid
  const {heights,size,step} = grid
  const n = size-1, edge = step*n/2
  const offsets = mobile ? [5,14,29,58,97,149,215,306,416,549,690,824] :
    [3,7,13,22,34,49,69,94,125,163,209,265,331,411,505,615,741,824]
  const seed = id.length*7.1+id.charCodeAt(1)
  const rim = Array.from({length:4*n},(_,i)=>{
    const [x,y] = ringPoint(n,i,n/2)
    return heights[Math.round(n/2-y)*size+Math.round(x+n/2)]
  })
  const rings = offsets.map(d=>{
    const radius = edge+d
    const start = fade(d/114), end = 1-fade((d-530)/294)
    const z = rim.map((base,i)=>{
      if (!end) return 0
      const [x,y] = ringPoint(n,i,radius)
      const drift = noise(x/162+seed,y/125)-.5
      const u = (.85*x+.53*y)/164+seed+.42*drift, v = (.85*y-.53*x)/97
      const fold = .68*noise(u,v)+.23*noise(u*2.4,v*2.4)+.09*noise(u*5.8,v*5.8)
      const rise = fade((d+20)/280)
      const rough = (.81*fold+.12*drift)*(.57+.43*rise)
      return end*(base*(1-start)+start*inland(id,x,y,61*drift)*relief[id]*rough)
    })
    return {radius,heights:z}
  })
  return {...grid,rings}
}
