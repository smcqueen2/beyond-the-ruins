import { BufferGeometry, Float32BufferAttribute, Int16BufferAttribute } from 'three'
import { hew, slateCone } from './roof-beams.js'

// Measure in the member's frame before rotation, pitching or batching.
// The fourth component is negative on sawn ends. The third is negative
// for broad faces, where the original scan supplies the plank joints.
function boards(g, cut, section, seed) {
  if (g.type !== 'BoxGeometry' && !g.userData.stock) return
  const {position:p,normal:n,uv} = g.attributes
  const {width,height,depth} = g.userData.stock || g.parameters
  const size = [width,height,depth]
  const long = size.indexOf(Math.max(...size))
  const a = (long+1)%3, b = (long+2)%3
  const breadth = Math.max(size[a],size[b])
  const solid = breadth<.68 && size[long]>breadth*1.4 && Math.min(size[a],size[b])<=.48
  // The growth centre belongs to the beam, not a particular face.
  // A hewn edge, the end and both returns meet the same annual rings.
  const cx = (.7-seed)*size[a], cy = (.63-(seed*7)%1)*size[b]
  for (let i=0;i<p.count;i++) {
    const axis = n.getX(i) ? 0 : n.getY(i) ? 1 : 2
    let u = (axis+1)%3, v = (axis+2)%3
    if (size[u]>size[v]) [u,v]=[v,u]
    const across = p.getComponent(i,u), along = p.getComponent(i,v)
    const narrow = size[u]<=.48
    const end = solid && axis===long
    if (solid) section.setXY(i,p.getComponent(i,a)-cx,p.getComponent(i,b)-cy)
    cut.setXYZW(i,across,along,(narrow ? .5 : -.5)*size[u],(end ? -.5 : .5)*size[v])
    if (narrow) {
      // The clear strip between the rows of bolts lies between .036
      // and .064 of each tenth of the oak scan. Select a different face
      // on opposite sides, so the same knot never passes through a post.
      const sample = (seed+.31*axis+.17*n.getComponent(i,axis)+1)%1
      const strip = Math.floor(sample*10)*.1+.05
      uv.setXY(i,strip+.023*across/size[u],along*(.24+.12*sample)+sample*2.73)
    } else {
      uv.setXY(i,across/3+seed,along/3+seed*1.93)
    }
  }
}

// Replace only the two slopes of a triangular roof. Preserve its end
// walls and underside and close each individual return at the verge.
// A thin leading edge catches sunlight at a grazing angle. Keep all
// silhouettes, courses and bumps inside the same draw as the roof.
function pitch(g, seed) {
  g.computeBoundingBox()
  const {max} = g.boundingBox
  const w = max.x, h = max.y, d = max.z
  if (w<.2 || d<.26 || h<.13 || h<.25*d) return
  const {position:p,normal:n,uv} = g.attributes
  const points = [], coords = [], detail = [], normals = []
  for (let i=0;i<p.count;i++) {
    if (n.getY(i)>.001 && Math.abs(n.getZ(i))>.001) continue
    points.push(p.getX(i),p.getY(i),p.getZ(i))
    normals.push(n.getX(i),n.getY(i),n.getZ(i))
    coords.push(uv.getX(i),uv.getY(i))
    detail.push(0,0,0,0)
  }
  const run = Math.hypot(h,d)
  const rows = Math.min(64,Math.max(2,Math.round(run/.26)))
  const lip = Math.min(.023,.21*h/rows)
  const tiles = Math.max(2,Math.round(2*w/.38))
  const add = (a,b,c,normal,kind) => {
    for (const [x,y,z,u,v] of [a,b,c]) {
      points.push(x,y,z)
      normals.push(...normal)
      coords.push(u,v)
      detail.push(kind,tiles,rows,seed)
    }
  }
  for (const side of [-1,1]) {
    // Give the narrow return the mean pitch normal so the silhouette
    // stays quiet when a lap is smaller than a pixel.
    const slope = [0,d/run,side*h/run]
    for (let j=0;j<rows;j++) {
      const corner = (end,t,rise,v) => [end*side*w,h*t+rise,side*d*(1-t),end<0 ? 0 : tiles,v]
      const a = corner(-1,j/rows,0,j)
      const b = corner( 1,j/rows,0,j)
      const c = corner(-1,j/rows,lip,j+.07)
      const e = corner( 1,j/rows,lip,j+.07)
      const f = corner(-1,(j+1)/rows,0,j+.9999)
      const k = corner( 1,(j+1)/rows,0,j+.9999)
      add(a,b,e,slope,2)
      add(a,e,c,slope,2)
      add(c,e,k,slope,1)
      add(c,k,f,slope,1)
      // Close the end triangles in the original gable plane. Sample a
      // continuous strip even though the triangles are very narrow.
      add(a,c,f,[-side,0,0],3)
      add(b,k,e,[ side,0,0],3)
    }
  }
  const result = new BufferGeometry()
  result.setAttribute('position',new Float32BufferAttribute(points,3))
  result.setAttribute('normal',new Float32BufferAttribute(normals,3))
  result.setAttribute('uv',new Float32BufferAttribute(coords,2))
  result.setAttribute('joinery',new Float32BufferAttribute(detail,4))
  return result
}

function pitchedPanel(g, cut, seed, angle) {
  // Some shallow planes stand in for sheet metal. Only lay courses
  // on the upper side of a clearly pitched board, along its true run.
  if (g.type!=='BoxGeometry' || Math.abs(angle)<.25) return
  const {position:p,normal:n,uv} = g.attributes
  const {width,depth} = g.parameters
  const rows = Math.max(1,Math.round(width/.26))
  const tiles = Math.max(1,Math.round(depth/.38))
  for (let i=0;i<p.count;i++) {
    if (n.getY(i)<.999) continue
    uv.setXY(i,tiles*(p.getZ(i)/depth+.5),rows*(Math.sign(angle)*p.getX(i)/width+.5))
    cut.setXYZW(i,1,tiles,rows,seed)
  }
}

export function dressJoinery(raw,fabric = false) {
  for (const group of raw.children) for (const mesh of group.children) {
    const {name} = mesh.material
    if (name!=='timber' && name!=='slate') continue
    const {x,y,z} = group.position
    const salt = Math.sin(17.37*x+5.13*y-23.71*z+mesh.position.x*2.43+mesh.position.y)*381.73
    const seed = salt-Math.floor(salt)
    if (fabric && name==='timber' && mesh.geometry.type==='BoxGeometry') {
      mesh.geometry = hew(mesh.geometry,seed)
    }
    const g = mesh.geometry
    if (fabric && name==='slate' && g.userData.cone) {
      const cone = slateCone(g.userData.cone,seed)
      if (cone) {
        mesh.geometry = cone
        continue
      }
    }
    if (name==='slate' && g.type==='ExtrudeGeometry' && g.attributes.position.count===24) {
      const roof = pitch(g,seed)
      if (roof) {
        mesh.geometry = roof
        continue
      }
    }
    // All faces in a material batch need the same layout, including
    // cylinder caps and non-roof stonework using the slate palette.
    const cut = new Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4)
    if (name==='timber') {
      // The broadest solid stock plus its offset stays inside ±1 m.
      // Signed, normalized components keep the cost to four bytes/vertex.
      const section = new Int16BufferAttribute(g.attributes.position.count*2,2,true)
      boards(g,cut,section,seed)
      g.setAttribute('section',section)
    } else pitchedPanel(g,cut,seed,group.rotation.z)
    g.setAttribute('joinery',cut)
  }
}

// Keep these coordinates in physical metres for the bevel and wear. A
// broad, level face weathers differently between boards and at its edges.
// Use the grain in the existing scan to interrupt the transition.
const oak = `
  vec2 face = abs(vCut.zw);
  vec2 gap = max(vec2(0.),face-abs(vCut.xy));
  vec2 pixel = max(vec2(.0001),fwidth(vCut.xy));
  float fibre = grainNoise(vCut.xy*vec2(65.,1.6)+vMapUv.y*3.1)-.5;
  float salt = grainNoise(vMapUv*vec2(3.5,1.2))-.5;
  float polish = 0.;
  vec2 bevel = vec2(0.);
  // Non-beams have a zero section. Filter the annual rings at their
  // projected frequency to prevent crawl along a receding wall plate.
  float radius = length(vSection*vec2(.94,1.07));
  float ring = 93.*radius + .27*sin(54.*vSection.x+16.*vSection.y);
  float ringDetail = 1.-smoothstep(.13,.5,fwidth(ring));
  float latewood = ringDetail*sin(6.283185*ring);
  if (face.x>0.) {
    vec2 rim = 1.-smoothstep(vec2(0.),vec2(.011)+pixel*.42,gap);
    rim *= min(vec2(1.),vec2(.019)/pixel);
    float shortScale = 1.-smoothstep(.003,.021,pixel.x);
    float edgeLight = max(rim.x,rim.y);
    bevel = sign(vCut.xy)*rim*.52;
    float tone = 1.06+.17*salt+.31*fibre*shortScale;
    vec3 glaze = vec3(1.);
    if (vCut.w<0.) {
      tone *= .72+.16*latewood;
    } else {
      float endDark = 1.-smoothstep(.0,min(.18,face.y*.38),gap.y);
      tone *= 1.-.23*endDark;
      float across = abs(vCut.x)/face.x;
      float side = smoothstep(.5,1.,across+.12*fibre);
      float upper = smoothstep(.72,.98,(normalize(vNormal)*mat3(viewMatrix)).y);
      float season = upper*(1.-side)*smoothstep(.28,.71,face.y);
      float grain = smoothstep(.06,.35,layer.g);
      polish = season*(.53+.37*grain+.16*salt);
      glaze = mix(vec3(1.),vec3(1.06,1.18,1.29),polish);
      tone *= 1.-.13*side+.095*latewood;
      if (vCut.z<0.) {
        // Keep the exposed ends and the inner boards distinct. Fade
        // between boards before the scan resolves into dotted lines.
        vec2 board = vec2(floor(vMapUv.x*10.),0.);
        float joist = grainHash(board)-.5;
        tone *= 1.+.31*joist*(1.-smoothstep(.045,.26,pixel.x));
      }
    }
    diffuseColor.rgb *= glaze*(tone+.21*edgeLight);
    roughnessFactor -= .19*polish+.08*edgeLight+.061*latewood;
  }
`

// Lay an untrimmed patch of the original scan on each staggered slate.
// Gradient selection follows the continuous roof, never the random jump
// between neighbouring cells. No extra texture or lighting pass.
const slate = `
  vec2 tileUV = vMapUv;
  vec2 scaleUV = vec2(1.);
  vec2 footprint = max(fwidth(vMapUv),vec2(.0001));
  vec2 bevel = vec2(0.);
  float finishFade = 1.;
  vec2 tileDx = dFdx(vMapUv), tileDy = dFdy(vMapUv);
  float faceType = vCut.x;
  if (faceType>.5) {
    float row = floor(vMapUv.y);
    float slip = grainHash(vec2(row,vCut.w*103.));
    vec2 laid = vMapUv + vec2(.5*mod(row,2.)+.18*(slip-.5),0.);
    vec2 cell = floor(laid)+vCut.w*79.;
    if (vCut.y<0.) cell.x = mod(floor(laid.x),-vCut.y)+vCut.w*79.;
    vec2 joint = fract(laid);
    float selection = grainHash(cell);
    float tone = grainHash(cell+vec2(16.,.5));
    float count = floor(selection*22.);
    float column = floor(grainHash(cell+vec2(31.,6.))*7.);
    // Skip the pale crest and retain only the unbroken tile centres.
    vec2 start = vec2(563.+.26*count+27.75*mod(count,2.)+55.5*column,1.+35.32*count);
    scaleUV = vec2(47.,27.)/1024.;
    tileUV = (start+4.)/1024.+joint*scaleUV;
    if (faceType>2.5) {
      // The small closure at each gable meets the existing end face.
      tileUV = vec2(.62,.33)+joint*.009;
      scaleUV = vec2(.009);
    }
    finishFade = 1.-smoothstep(.085,.55,max(footprint.x,footprint.y));
    float seamWidth = max(.008,.5*footprint.x);
    float inset = min(joint.x,1.-joint.x);
    float seam = max(0.,min(.011,inset+seamWidth)-max(-.011,inset-seamWidth))/(2.*seamWidth);
    float under = smoothstep(.79,1.,joint.y);
    float edge = 1.-smoothstep(.07,.18+.08*selection,joint.y);
    float lap = 1.+finishFade*(.23*edge-.43*under-.71*seam);
    float verge = vCut.y<0. ? 0. : 1.-smoothstep(0.,1.36,min(vMapUv.x,vCut.y-vMapUv.x));
    float crest = 1.-smoothstep(0.,.81,vCut.z-vMapUv.y);
    float rain = 1.-smoothstep(.0,1.83,vMapUv.y);
    if (faceType>1.5) {
      lap *= 1.-.53*finishFade;
      if (faceType>2.5) lap = .82;
    }
    vec3 tint = mix(vec3(.73,.78,.87),vec3(1.23,1.16,1.08),tone);
    vec3 tile = textureGrad(map,tileUV,tileDx*scaleUV,tileDy*scaleUV).rgb;
    float soot = .15*verge+.17*rain+.21*crest;
    vec3 stone = tile*mix(vec3(1.),tint,finishFade)*lap;
    // Water follows the pitch from the surface into the lap. Key it to
    // the same joint and tile as the bevel so it wraps a conical roof.
    float track = smoothstep(.28,.5,abs(joint.x-.5))*(.43+.57*selection);
    float weather = (track+.43*under)*finishFade*(.24+.76*streak);
    stone *= mix(vec3(1.),vec3(.72,.78,.81),weather);
    diffuseColor.rgb = diffuse*stone*(1.-soot)*(.79+.35*wash+.14*streak+.09*patchiness);
    roughnessFactor = .68+.17*soot+.12*(selection-.5)*finishFade-.18*weather;
    bevel = vec2(.49*sign(joint.x-.5)*seam,-.31*edge)*finishFade;
  } else {
    // The pale ridge in the scan must not repeat across flat panels,
    // shallow sheet-metal proxies, soffits or a conical roof. Wrap an
    // even number of ordinary rows so the stagger matches at the join.
    // Use the same crop and the original derivatives for both maps.
    const float rowHeight = 35.32/1024.;
    tileUV.y = 3.*rowHeight+mod(vMapUv.y,20.*rowHeight);
    vec3 field = textureGrad(map,tileUV,tileDx,tileDy).rgb;
    diffuseColor.rgb = diffuse*field*(.58+.44*wash+.20*streak+.18*patchiness);
  }
`

// Quiet the strong orange of the oak scan. Bring the silvery end grain
// forward where the sun catches an upper member. Break up the eaves and
// darken downward-facing returns so a tile scan never lights the soffit.
const weatheredOak = `
  float boardLuma = dot(diffuseColor.rgb,vec3(.25,.62,.13));
  float fleck = grainNoise(vMapUv*vec2(35.,3.7)+.26*salt);
  float scoured = (.12+.24*polish+.14*fleck)*smoothstep(.015,.17,boardLuma);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(boardLuma)*vec3(.94,1.,1.06),scoured);
  diffuseColor.rgb *= .99+.14*(wash-.5)-.17*max(0.,boardLuma-.16);
`
const weatheredSlate = `
  float up = (normalize(vNormal)*mat3(viewMatrix)).y;
  float underside = 1.-smoothstep(-.85,-.21,up);
  float exposedTile = smoothstep(.22,.74,up)*smoothstep(.28,.83,.59*wash+.42*streak);
  float undersideGrain = grainNoise(vMapUv*vec2(2.8,11.5));
  vec3 soffit = diffuse*vec3(.186,.139,.107)*(.48+.32*wash+.24*patchiness+.26*undersideGrain);
  diffuseColor.rgb = mix(diffuseColor.rgb,soffit,underside);
  diffuseColor.rgb *= mix(vec3(.86,.88,.94),vec3(1.22,1.17,1.13),exposedTile);
  finishFade *= 1.-underside;
  roughnessFactor += .12*underside-.07*exposedTile;
`

export function finishJoinery(shader,name,fabric = false) {
  const wood = name==='timber'
  const varying = 'varying vec4 vCut;\n'+(wood ? 'varying vec2 vSection;\n' : '')
  const attributes = 'attribute vec4 joinery;\n'+(wood ? 'attribute vec2 section;\n' : '')
  shader.vertexShader = attributes+varying+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvCut = joinery;'+(wood ? ' vSection = section;' : ''))
  const weather = fabric ? (wood ? weatheredOak : weatheredSlate) : ''
  shader.fragmentShader = varying + shader.fragmentShader
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n'+(wood ? oak : slate)+weather)
    .replace('#include <normal_fragment_maps>',wood ? `
      #include <normal_fragment_maps>
      #ifdef USE_NORMALMAP_TANGENTSPACE
        normal = normalize(normal+tbn[0]*bevel.x+tbn[1]*bevel.y);
      #endif
    ` : `
      #ifdef USE_NORMALMAP_TANGENTSPACE
        vec3 relief = textureGrad(normalMap,tileUV,tileDx*scaleUV,tileDy*scaleUV).xyz*2.-1.;
        relief.xy = relief.xy*normalScale*finishFade+bevel;
        normal = normalize(tbn*relief);
      #endif
    `)
}
