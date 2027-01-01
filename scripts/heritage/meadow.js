import * as T from 'three'
import { heightAt } from './banks.js'
import { thinLeaves } from '../../castles/ogmore/threejs/src/leaf-light.js'

const sequence = seed => () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

// Four silhouettes with tapered, forked blades and an occasional seed head.
// Leave a gutter all round each fan so the mip levels fade into air.
function fans(mobile) {
  const random = sequence(6143), n = mobile ? 80 : 144, width = n*2
  const pixels = new Uint8Array(width*width*4)
  // Keep leaf colour at transparent edges when ground-level views use
  // the smaller mips. Otherwise the top of each blade darkens to black.
  for (let i=0;i<pixels.length;i+=4) {
    pixels[i] = 211
    pixels[i+1] = 247
    pixels[i+2] = 178
  }
  for (let tile=0;tile<4;tile++) {
    const offset = (tile%2)*n+(tile>>1)*n*width
    for (let bunch=0;bunch<5;bunch++) {
      const side = (bunch-2)*.15, rise = .65+.25*random(), sweep = .11*(random()-.5)
      for (let k=0;k<6;k++) {
        const seed = !k && bunch===1+(tile%3)
        const root = .5+side*.26+.037*(random()-.5)
        const bend = sweep + (k<4 ? .063 : .23)*(random()-.5)
        const height = seed ? rise+.045 : rise*(k<4 ? .9+.1*random() : .48+.32*random())
        const half = n*(.004+.005*random())
        for (let j=Math.ceil(.025*n);j<height*n;j++) {
          const t = j/(n*height), ear = seed && t>.86
          const x = n*(root+t*(side*.81+bend*t))
          const w = ear ? n*(.005+.008*Math.sin((t-.86)*22)) :
            seed ? n*.008 : half*(1-.88*t**5)
          for (let i=Math.floor(x-w);i<=x+w+.5;i++) {
            if (i<.035*n || i>.965*n) continue
            const a = Math.min(1,2*w,.5+w-Math.abs(x-i),(.97*n-j)*.5)
            const p = 4*(offset+i+j*width)
            if (a*255<=pixels[p+3]) continue
            if (ear) {
              pixels[p] = 255
              pixels[p+1] = 215
              pixels[p+2] = 159
            }
            pixels[p+3] = Math.round(255*a)
          }
        }
      }
    }
  }
  const map = new T.DataTexture(pixels,width,width)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

// Keep open grass out of enclosed courts as well as the roofs and walls.
// Flood from outside the combined building plans. Tracks and water can
// move between eras without turning the land beyond them into a courtyard.
function clearings(grid,parts) {
  const half = Math.min(150,Math.floor((grid.size-1)*grid.step/2)-1)
  if (half<8) return
  const n = 2*half+1
  const closed = new Uint8Array(n*n), free = new Uint8Array(n*n).fill(3)
  let budget = 1500000
  for (const {at:[x,y,z],size:[w,d,h],rotate=0,pitch=0,material,phase} of parts) {
    const a = rotate*Math.PI/180, c = Math.cos(a), s = Math.sin(a)
    const wet = material==='water'
    const structure = !wet && !['path','earth','grass','rock'].includes(material)
    const pad = structure ? 2 : 1.25
    const tilt = Math.abs(Math.sin(pitch*Math.PI/180))
    const u = w/2 + pad + tilt*h, v = d/2 + pad
    const dx = Math.abs(c)*u+Math.abs(s)*v, dy = Math.abs(s)*u+Math.abs(c)*v
    const mask = phase==='past' ? 1 : phase==='present' ? 2 : 3
    const left = Math.max(-half,Math.ceil(x-dx)), right = Math.min(half,x+dx)
    const top = Math.min(half,y+dy)
    for (let j=Math.max(-half,Math.ceil(y-dy));j<=top;j++) {
      for (let i=left;i<=right;i++) {
        if (--budget<0) return
        if (Math.abs(c*(i-x)+s*(j-y))>u || Math.abs(c*(j-y)-s*(i-x))>v) continue
        const index = (j+half)*n+i+half
        if (structure) closed[index] = 1
        if (!wet || heightAt(grid,i,j)<z+h+tilt*w/2+.72) free[index] &= ~mask
      }
    }
  }
  const queue = new Int32Array(n*n)
  let count = 0
  function visit(index) {
    if (closed[index]) return
    closed[index] = 2
    queue[count++] = index
  }
  for (let i=0;i<n;i++) {
    visit(i)
    visit(i+n*(n-1))
    visit(i*n)
    visit(i*n+n-1)
  }
  for (let j=0;j<count;j++) {
    const k = queue[j]
    if (k%n>0) visit(k-1)
    if (k%n<n-1) visit(k+1)
    if (k>=n) visit(k-n)
    if (k<n*(n-1)) visit(k+n)
  }
  return (x,y) => {
    if (Math.max(Math.abs(x),Math.abs(y))>half) return 0
    const k = (Math.round(y)+half)*n+Math.round(x)+half
    return closed[k]===2 ? free[k] : 0
  }
}

// A few individual curved blades carry the silhouette after the fine
// fan texture disappears. Each root starts below the accepted fan at
// its centre, including on the steepest slope allowed by meadow().
function stems(batch,x,y,z,h,angle,tint,shade,straw) {
  for (let j=0;j<6;j++) {
    const a = angle+2.4*j, u = Math.cos(a), v = Math.sin(a)
    const reach = h*(.22+.19*Math.cos(7*a))
    const tip = h*(.64+.23*Math.sin(19*a))
    const start = batch.points.length/3
    for (const [t,d] of [[0,-1],[0,1],[.54,-.73],[.54,.73],[1,0]]) {
      const r = .023+t*t*reach, w = .021*d*h
      batch.points.push(x+r*u-w*v+.072*h*t,z-.018+t*tip,-y+r*v+w*u)
      batch.uv.push(-1,t)
      batch.bend.push(Math.round(255*t*t*tip))
      const l = (.18+.71*t)*shade
      batch.colours.push(l*tint.r*(.75+.59*straw),l*tint.g*(.89-.05*straw),l*tint.b*.67)
    }
    const i = start
    batch.indices.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
  }
}

// Beyond the short stubble and chips at the wall feet, gather the sward
// into irregular patches. Reuse each fan in both views wherever possible.
export function meadow(scene,grid,parts,views,mobile,layers,ground,detailed = false) {
  if (grid.step<.5 || grid.step>4) return
  const clear = clearings(grid,parts)
  if (!clear) return
  const rand = sequence(4707)
  const tint = new T.Color(ground || '#879664')
  const batches = [null,...['past','present','both'].map(phase=>({
    phase, points:[], uv:[], colours:[], indices:[], bend:[]
  }))]
  const low = views.slice(0,20).filter(({eye:[x,y,z]})=>Math.abs(z-heightAt(grid,x,y))<13)
  // Reserve a share of the same budget for turf along the approach.
  // A camera on the far side of a millpond has no grass at its feet.
  // Use the existing clearance, slope and phase checks at each new root.
  const approach = low[0]
  const limit = mobile ? 2300 : 7200
  let count = 0
  for (let k=0;k<4200 && count<limit;k++) {
    const near = low.length && rand()<.74
    const ahead = near && k%4===0 && approach.look
    let [x,y] = ahead ? approach.eye : near ? low[Math.floor(rand()*low.length)].eye : [0,0]
    if (ahead) {
      const t = .27+.65*rand()
      x += t*(approach.look[0]-x)
      y += t*(approach.look[1]-y)
    }
    const r = near ? 2+rand()*(ahead ? 13 : 25) : Math.sqrt(rand())*96
    const azimuth = rand()*6.283
    const cx = x+r*Math.cos(azimuth), cy = y+r*Math.sin(azimuth)
    if (!clear(cx,cy)) continue
    const scale = .71+.57*rand(), straw = rand()**4
    const shade = (.74+.32*rand())*scale**.25
    const tufts = 3+rand()*15
    for (let j=0;j<tufts && count<limit;j++) {
      const a = cx+(rand()+rand()-1)*2.4, b = cy+(rand()+rand()-1)*1.6
      const batch = batches[clear(a,b)]
      if (!batch) continue
      const z = heightAt(grid,a,b)
      const angle = rand()*Math.PI*2, w = (.105+rand()*.105)*scale
      const u = w*Math.cos(angle), v = w*Math.sin(angle)
      const l = heightAt(grid,a-u,b-v), right = heightAt(grid,a+u,b+v)
      const f = heightAt(grid,a-v,b+u), back = heightAt(grid,a+v,b-u)
      if (Math.max(Math.abs(l-z),Math.abs(right-z),Math.abs(f-z),Math.abs(back-z))>.39*w ||
          Math.abs(l+right-2*z)>.015 || Math.abs(f+back-2*z)>.015) continue
      // Bury the root strip across creases in the grid. Reject a dip
      // halfway along either side, even when both endpoints are level.
      if (heightAt(grid,a-u/2,b-v/2)<(l+z)/2-.012 ||
          heightAt(grid,a+u/2,b+v/2)<(right+z)/2-.012) continue
      const h = (.168+rand()*.161)*scale*(detailed ? 1.16 : 1), lean = (rand()-.5)*.68
      const tile = Math.floor(rand()*4)
      const i = batch.points.length/3
      for (const side of [-1,1]) for (const top of [0,1]) {
        batch.points.push(a+u*side+top*lean*v,(side<0 ? l : right)-.026+top*h,-b-v*side+top*lean*u)
        batch.uv.push((tile%2)*.5+(side<0 ? .005 : .495),(tile>>1)*.5+.005+top*.49)
        batch.bend.push(Math.round(255*top*h))
        const gain = shade*(detailed ? (top ? .85 : .29) : (top ? 1.18 : .62))
        batch.colours.push(gain*tint.r*(.91+.39*straw),gain*tint.g*(.92-.08*straw),gain*tint.b)
      }
      batch.indices.push(i,i+1,i+2,i+1,i+3,i+2)
      if (detailed && count%7===0) stems(batch,a,b,z,h,angle,tint,shade,straw)
      count++
    }
  }
  if (!count) return
  // Blend over the opaque turf in one pass. Alpha-to-coverage on a
  // transparent canvas also affects browser composition at every tip.
  const material = new T.MeshLambertMaterial({map:fans(mobile),vertexColors:true,
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  material.onBeforeCompile = shader => {
    thinLeaves(shader)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',detailed ? `
      vec4 blade = texture2D(map,vMapUv);
      float footprint = length(vec2(dFdx(vMapUv.y),dFdy(vMapUv.y)));
      if (vMapUv.x<0.) {
        diffuseColor.a *= 1.-smoothstep(.067,.22,footprint);
      } else {
        // Narrow leaves otherwise turn into a translucent green blur
        // in the mip levels between a close view and the skyline.
        diffuseColor.rgb *= blade.rgb;
        // Keep the clipped silhouette of nearby stalks. Once the fan is
        // only a few pixels high, use the coverage stored in its mipmap
        // and fade the clump before it resolves to a single bright speck.
        float clump = smoothstep(.018,.057,footprint);
        float leaves = mix(smoothstep(.11,.72,blade.a),min(1.,1.45*blade.a),clump);
        diffuseColor.a *= leaves*(1.-smoothstep(.049,.115,footprint));
      }
    ` : `
      #include <map_fragment>
      // Fade fans below about sixteen pixels tall, before the last
      // isolated seed heads and stems collapse to single bright dots.
      float footprint = length(vec2(dFdx(vMapUv.y),dFdy(vMapUv.y)));
      diffuseColor.a *= .9*(1.-smoothstep(.03,.097,footprint));
    `).replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(viewMatrix[1].xyz + .24*normal);')
  }
  for (const batch of batches.slice(1)) {
    if (!batch.indices.length) continue
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(batch.points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
    g.setAttribute('plantBend',new T.Uint8BufferAttribute(batch.bend,1,true))
    g.setAttribute('color',new T.Float32BufferAttribute(batch.colours,3))
    g.setIndex(batch.indices)
    g.computeVertexNormals()
    const grass = new T.Mesh(g,material)
    grass.name = 'Outer meadow'
    // Subpixel blades would write solid squares to the sun map.
    // Grade the roots with contact shade and receive the scene shadows.
    grass.receiveShadow = true
    if (batch.phase!=='both') {
      grass.userData.phase = batch.phase
      layers.push(grass)
    }
    scene.add(grass)
  }
  return material
}
