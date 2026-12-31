import * as T from 'three'
import { pointing, rubblePanel } from './rubble.js'
import { courseLayout } from './coursed.mjs'

// Sample a coarse fan of sightlines from the recorded cameras before batching.
// A wide block behind a slit must not take the entire detail budget from the
// reveal in front of it. Do this once, never exchange stones during a move.
function rank(panels,views) {
  const origin = new T.Vector3(), ray = new T.Vector3(), right = new T.Vector3()
  const up = new T.Vector3(), direction = new T.Vector3()
  for (const {eye,look} of views) {
    origin.set(eye[0],eye[2],-eye[1])
    direction.set(look[0],look[2],-look[1]).sub(origin).normalize()
    right.set(-direction.z,0,direction.x).normalize()
    up.crossVectors(right,direction)
    const near = []
    for (const p of panels) {
      const x = p.center.x-origin.x, z = p.center.z-origin.z
      p.range = x*p.nx+z*p.nz
      if (p.range>=0 || p.range < -24) continue
      p.start = x*p.nz-z*p.nx
      p.dy = origin.y-p.center.y
      if (Math.abs(p.start)>24+p.w/2 || Math.abs(p.dy)>24+p.h/2) continue
      near.push(p)
    }
    if (!near.length) continue
    for (let y=-5;y<=5;y++) for (let x=-9;x<=9;x++) {
      ray.copy(direction).addScaledVector(right,x*.116).addScaledVector(up,y*.116).normalize()
      let past, present, a=24, b=24
      for (const p of near) {
        const facing = ray.x*p.nx+ray.z*p.nz
        if (facing>=-.06) continue
        const t = p.range/facing
        if (t>=Math.max(a,b) || Math.abs(p.dy+t*ray.y)>p.h/2) continue
        if (Math.abs(t*(ray.x*p.nz-ray.z*p.nx)-p.start)>p.w/2) continue
        if (p.phase!=='present' && t<a) {past=p; a=t}
        if (p.phase!=='past' && t<b) {present=p; b=t}
      }
      const weight = 1/(1+.026*(x*x+y*y))
      if (past) past.score += weight
      if (present) present.score += weight
    }
  }
  for (const p of panels) p.score /= Math.pow(p.w*p.h,.66)
  return panels.filter(p=>p.score).sort((a,b)=>b.score-a.score)
}

// Leave the silhouette, both returns, sills and lintels in place. Recess
// only the selected four box vertices, closing the cut back to the original
// edges. Never build out into an opening. All lengths here are decorative.
function cutPanel({mesh,axis,side,w,d,h,center},remaining,beds) {
  let seed = Math.round(35161*center.x+2783*center.y+1937*center.z+259*side)
  const rand = () => ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const depth = .023
  const edge = .009
  const left = -w/2+edge, right = w/2-edge
  const blocks = []
  // Match bedding across adjacent cut sections, including a curved wall
  // modelled as separate chords. Short partial courses end at the join.
  const level = center.y-h/2
  const n = beds.length-1
  const bed = i => 6*(Math.floor(i/n)+beds[(i%n+n)%n])-level
  let row = Math.floor(level/6)*n
  for (let y=edge;y<h-edge;) {
    while (bed(row)<y+.081) row++
    const top = bed(row)>h-edge-.081 ? h-edge : bed(row)
    for (let x=left;x<right;) {
      const cut = x+.26+.37*rand()
      const end = cut>right-.15 ? right : cut
      blocks.push([x,y,end,top])
      if (blocks.length*16+8>remaining) return
      x=end
    }
    y=top
  }
  const positions=[], uv=[], colours=[]
  const base = mesh.material.userData.fabricColour
  const point = (x,y,z) => axis===2 ? [side*x,y,side*(d/2-z)] : [side*(d/2-z),y,-side*x]
  // Independent UV offsets on the individual faces. Only joint-free rock
  // grain belongs on top of the geometry, never a second map of courses.
  let u=0,v=0,light=.63,warmth=0
  function triangle(a,b,c) {
    for (const [x,y,z] of [a,b,c]) {
      positions.push(...point(x,y,z))
      uv.push(u+(x+.41*z)/2.65,v+(y-.66*z)/2.65)
      const tone = light*(1-.27*z/depth)
      colours.push(base.r*tone*(1+warmth),base.g*tone,base.b*tone*(1-warmth))
    }
  }
  function join(inner,outer) {
    for (let i=0;i<inner.length;i++) {
      const j=(i+1)%inner.length
      triangle(outer[i],outer[j],inner[j])
      triangle(inner[j],inner[i],outer[i])
    }
  }
  join([[left,edge,depth],[right,edge,depth],[right,h-edge,depth],[left,h-edge,depth]],
       [[-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0]])
  for (const [x,y,end,top] of blocks) {
    u=rand()
    v=rand()
    light = .89 + .33*rand()
    warmth = (rand()-.5)*.12
    const flake = .021
    const setback = .001+rand()*depth*.33
    const chip = flake*(.36+.64*rand())
    const nip = flake*(.36+.64*rand())
    const reverse = rand()<.5
    const contour = (l,b,r,t,z) => reverse
      ? [[l+chip,b,z],[r,b,z],[r,t-nip,z],[r-nip,t,z],[l,t,z],[l,b+chip,z]]
      : [[l,b,z],[r-chip,b,z],[r,b+chip,z],[r,t,z],[l+nip,t,z],[l,t-nip,z]]
    const rim = contour(x+.002,y+.002,end-.002,top-.002,depth)
    const inset = () => .004+rand()*flake*.39
    const face = contour(x+inset(),y+inset(),end-inset(),top-inset(),setback)
    for (const vertex of face) vertex[2]+=rand()*depth*.23
    join(face,rim)
    for (let j=1;j<face.length-1;j++) triangle(face[0],face[j],face[j+1])
  }
  const {position,normal} = mesh.geometry.attributes
  for (let i=0;i<position.count;i++) {
    if (normal.getComponent(i,axis)===side) position.setComponent(i,axis,side*(d/2-depth))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.computeVertexNormals()
  return {geometry,count:positions.length/9}
}

export function facing(raw,views,mobile,material,scan=pointing) {
  const panels = []
  for (const group of raw.children) {
    if (group.rotation.z) continue
    const [mesh] = group.children
    if (mesh.geometry.type!=='BoxGeometry' || !mesh.material.userData.fabricColour) continue
    const {width,height:h,depth} = mesh.geometry.parameters
    const w=Math.max(width,depth), d=Math.min(width,depth)
    if (d<.25 || h<.64 || w<.55 || w*h>160) continue
    const axis = width>=depth ? 2 : 0
    for (const side of [-1,1]) {
      const n = new T.Vector3().setComponent(axis,side).applyQuaternion(group.quaternion)
      const center = group.position.clone().add(mesh.position).addScaledVector(n,d/2)
      panels.push({mesh,group,axis,side,w,d,h,center,nx:n.x,nz:n.z,score:0,phase:group.userData.phase})
    }
  }
  let remaining = mobile ? 28500 : 72000
  let sample, beds
  for (const panel of rank(panels,views)) {
    if (remaining<24) break
    if (panel.mesh.material.name==='stone') {
      sample ??= scan(panel.mesh.material.map)
      const result = rubblePanel(panel,sample,remaining,mobile)
      if (!result) continue
      remaining-=result.count
      panel.group.add(result.panel)
    } else {
      if (panel.w*panel.h>remaining*.012) continue
      beds ??= courseLayout().beds
      const result = cutPanel(panel,remaining,beds)
      if (!result) continue
      remaining-=result.count
      panel.group.add(new T.Mesh(result.geometry,material('facing','#ffffff')))
    }
  }
}
