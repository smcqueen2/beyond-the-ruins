// Authoring check in local east, north, height. Conservatively treat the
// sloping roofs and arches as solid. No impact on the runtime or site survey.
export const turn = (degrees) => [Math.cos(degrees*Math.PI/180), Math.sin(degrees*Math.PI/180)]

export function local({at:[x,y,z],rotate}, u, v, h=0) {
  const [c,s] = turn(rotate)
  return [x+c*u-s*v, y+s*u+c*v, z+h]
}

// Minimum horizontal span in units of the unscaled 48° lens. Widen
// only the chapters whose figures would fall outside the regular shot.
// Keep the camera in its room. The offset moves the principal point by
// twice the screen fraction in normalised device coordinates.
export function householdWidth({eye,look},placement,shiftX) {
  let width = .87
  if (!placement) return width
  const [dx,dy,dz] = look.map((n,i)=>n-eye[i])
  const plan = Math.hypot(dx,dy), length = Math.hypot(dx,dy,dz)
  if (!plan) return width
  for (const u of [-.68,.68]) for (const h of [1.2,1.62]) {
    const [x,y,z] = local(placement,u,0,h).map((n,i)=>n-eye[i])
    const depth = (x*dx+y*dy+z*dz)/length
    if (depth<=0) continue
    const side = (x*dy-y*dx)/plan
    const room = .94+2*Math.sign(side)*shiftX
    width = Math.max(width,(Math.abs(side)+.12)/(depth*Math.tan(Math.PI*24/180)*room))
  }
  return width
}

// A guard needs headroom for a spear. Step closer for a conversation
// over a load or a letter. Keep both boots and the tabletop in view.
export function meeting(p) {
  const armed = p.task==='watch' || p.task==='archery'
  let eye = local(p,0,armed ? -3.65 : -3.58,1.48)
  // Oblique views clear furniture at the window in Dolbadarn and
  // the near bench in Caerphilly's great hall.
  if (p.key==='seats' && p.task==='counsel') eye = local(p,.24,-3.28,1.58)
  if (p.key==='rafters' && p.goods==='pottery') eye = local(p,.3,-3.42,1.48)
  // Look over the low kitchen wall and the quayside load to the shoes.
  if (p.task==='provisions' && ['kitchens','cargo'].includes(p.key)) eye = local(p,0,-3.35,1.74)
  return {eye,look:local(p,0,0,armed ? 1.11 : 1.07)}
}

export function court(scene,grid) {
  const {size,step,heights} = grid
  const cells = new Map()
  const broad = []
  const cell = n=>Math.floor(n/5)
  for (const part of scene.parts) {
    if (part.phase==='present') continue
    const {at:[x,y,z],size:[w,d,h],type,thickness,material} = part
    const [c,s] = turn(part.rotate || 0)
    const [cos,sin] = turn(part.pitch || 0)
    const r = Math.hypot(w,d)/2+Math.abs(h*sin)
    const test = (a,b) => {
      const u = (a-x)*c+(b-y)*s, v = (b-y)*c-(a-x)*s
      if (Math.abs(v)>d/2) return
      if (['ring','column','cone'].includes(type)) {
        if (Math.hypot(u*2/w,v*2/d)>1) return
        if (type==='ring' && Math.hypot(u/(w/2-thickness),v/(d/2-thickness))<.98) return
      }
      if (!sin) return Math.abs(u)<=w/2 ? [z,z+h,material] : undefined
      if (Math.abs(u+sin*h/2)>(w*cos+h*Math.abs(sin))/2) return
      const low = Math.min((-w/2-u*cos)/sin,(w/2-u*cos)/sin)
      const high = Math.max((-w/2-u*cos)/sin,(w/2-u*cos)/sin)
      return [z+Math.max(low,u*sin/cos),z+Math.min(high,(h+u*sin)/cos),material]
    }
    // A distant sheet of water may span kilometres. Keep the index
    // bounded even at the scene format's largest accepted dimensions.
    if (r>55) {
      broad.push(test)
      continue
    }
    for(let i=cell(x-r);i<=cell(x+r);i++) for(let j=cell(y-r);j<=cell(y+r);j++) {
      const k=i+','+j
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(test)
    }
  }
  function column(x,y) {
    const u=(size-1)/2+x/step, v=(size-1)/2-y/step
    const i=Math.floor(u), j=Math.floor(v), k=i+j*size, a=u-i, b=v-j
    const floor=i<0||i>=size-1||j<0||j>=size-1 ? -Infinity : a+b<=1
      ? heights[k]*(1-a-b)+heights[k+1]*a+heights[k+size]*b
      : heights[k+size+1]*(a+b-1)+heights[k+size]*(1-a)+heights[k+1]*(1-b)
    const hits=[[-Infinity,floor,'terrain']]
    for (const test of broad) {
      const levels = test(x,y)
      if (levels) hits.push(levels)
    }
    for(const test of cells.get(cell(x)+','+cell(y)) || []) {
      const levels = test(x,y)
      if (levels) hits.push(levels)
    }
    return hits
  }
  function stands([x,y,z],tolerance=.045,clearance=2.34) {
    let ground=-Infinity, wet=-Infinity
    for (const [low,high,kind] of column(x,y)) {
      if (low>z+clearance) continue
      if (kind==='water') wet=Math.max(wet,high)
      else ground=Math.max(ground,high)
    }
    return Math.abs(z-ground)<tolerance && ground>wet
  }
  function ray(start,end) {
    const d=end.map((n,i)=>n-start[i])
    const n=Math.ceil(Math.hypot(...d)/.095)
    for(let k=0;k<=n;k++) {
      const [x,y,z]=start.map((v,i)=>v+d[i]*k/n)
      if(column(x,y).some(([bottom,top])=>bottom<z+.015 && top>z-.015))return false
    }
    return true
  }
  function fits(p) {
    for(const u of [-.93,-.68,-.43,.43,.68,.93]) {
      for(const v of [-.24,0,.24]) if(!stands(local(p,u,v),.042))return false
    }
    for(const u of [-1,-.5,0,.5,1]) for(const v of [-.38,.38]) {
      if(!stands(local(p,u,v),.085))return false
    }
    const eye=local(p,0,-3.65,1.48)
    return [-.68,.68].every(u=>[.18,1,1.72].every(h=>ray(eye,local(p,u,0,h))))
  }
  return {column,stands,ray,fits}
}
