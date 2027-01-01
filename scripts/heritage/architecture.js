import { extendPlane } from './rings.mjs'
import * as T from 'three'
import { fractures } from './fractures.mjs'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batchParts, castleFinish, daylight, waterReflection } from './finish.js'
import { footings } from './footings.js'
import { groundCover } from './landscape.js'
import { banks, heightAt } from './banks.js'
import { recesses } from './recesses.js'
import { dressJoinery } from './carpentry.js'
import { meadow } from './meadow.js'
import { movePlants } from './plant-wind.js'
import { restoration } from './restoration.js'
import { facing } from './facing.js'
import { arrises } from './arrises.js'

// JSON uses local east, north, elevation. Three.js has Y up.
export const position = ([x, y, z]) => new T.Vector3(x, z, -y)
const defaults = {
  stone:'#b4aa95', coursed:'#b4aa95', brick:'#a45b40', timber:'#654534', plaster:'#ead8b8',
  slate:'#5b6970', glass:'#344e58', metal:'#50565a', earth:'#ceab77',
  water:'#3e6867', grass:'#879664', rock:'#878476'
}

function texture(name) {
  const canvas = document.createElement('canvas')
  const soil = name === 'soil'
  const size = canvas.width = canvas.height = soil ? 512 : 256
  const ctx = canvas.getContext('2d')
  let state = 9341
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const grey = value => 'rgb(' + [value, value, value].join(',') + ')'
  ctx.fillStyle = grey(soil ? 215 : name === 'brick' ? 240 : 116)
  ctx.fillRect(0,0,size,size)
  if (soil) {
    for (let i=0; i<3600; i++) {
      ctx.fillStyle = random() < .5 ? '#483c2714' : '#f2f1d124'
      ctx.beginPath()
      ctx.arc(random()*size, random()*size, 1+random()*11, 0, Math.PI*2)
      ctx.fill()
    }
  } else {
    const [columns,rows] = {stone:[4,8],brick:[8,16],slate:[8,12],timber:[8,1],earth:[4,10],plaster:[1,1]}[name]
    const w = size / columns, h = size / rows
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j <= columns; j++) {
        const x = j*w - (i%2 ? w/2 : 0), y = i*h
        const gap = name === 'plaster' ? 0 : 1
        ctx.fillStyle = grey(190 + Math.floor(random()*58))
        ctx.fillRect(x, y, w-gap, h-gap)
        if (gap) {
          ctx.fillStyle = '#f5f4e725'
          ctx.fillRect(x,y,w-gap,1)
        }
      }
    }
  }
  const image = ctx.getImageData(0,0,size,size)
  for (let i=0; i<image.data.length; i+=4) {
    const n = (random()-.5)*(soil ? 44 : 28)
    for (let c=0; c<3; c++) image.data[i+c] += n
  }
  ctx.putImageData(image,0,0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

function materials(finish) {
  const textures = new Map(), cache = new Map()
  return (name, colour = defaults[name === 'path' ? 'earth' : name], variant = '') => {
    if (!finish && (name === 'coursed' || name === 'dressing')) name = 'stone'
    if (!finish && name === 'path') name = 'earth'
    const key = name + colour + variant
    if (!cache.has(key)) {
      const scan = finish?.make(variant === 'voussoir' ? 'dressing' : name,colour)
      if (scan) {
        cache.set(key,scan)
        return scan
      }
      const patterned = !['glass','metal','grass','water','rock'].includes(name)
      if (patterned && !textures.has(name)) textures.set(name, texture(name))
      const map = textures.get(name)
      cache.set(key, new T.MeshStandardMaterial({
        name,
        color: colour, map: map || null, bumpMap: map || null,
        bumpScale: name === 'soil' ? .05 : .026, roughness:name === 'glass' ? .14 : .87,
        metalness: name === 'metal' ? .45 : .035
      }))
    }
    return cache.get(key)
  }
}

// Map each face in metres, so a short wall and long wall share course sizes.
function projectUV(g, scale = 3, along = 0, across = 0, level = 0) {
  const {position:p, normal:n, uv} = g.attributes
  for (let i=0; i<p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i))
    const side = x > y && x > z, flat = y > x && y > z
    uv.setXY(i, (side ? p.getZ(i)+across : p.getX(i)+along)/scale, (flat ? p.getZ(i)+across : p.getY(i)+level)/scale)
  }
  return g
}

// Radial profiles have their first vertex to the east. Unwrap the faces by arc
// length so the stone courses follow a tower without mirroring at the diagonals.
function tower(p,scale) {
  const [w,d,h] = p.size, sides = p.sides || 32
  const profile = offset => Array.from({length:sides},(_,i) => {
    const a = 2*Math.PI*i/sides
    return new T.Vector2((w/2-offset)*Math.cos(a),(d/2-offset)*Math.sin(a))
  })
  let g
  if (p.type === 'cone') {
    g = new T.ConeGeometry(.5,h,sides,1,false,Math.PI/2).scale(w,1,d).translate(0,h/2,0).toNonIndexed()
    if (sides <= 16) g.computeVertexNormals()
  } else {
    const outline = new T.Shape(profile(0))
    if (p.type === 'ring') outline.holes.push(new T.Path(profile(p.thickness).reverse()))
    g = new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2)
  }
  const {position:v, normal:n, uv} = projectUV(g,scale).attributes
  const turns = Math.max(1,Math.round(Math.PI*(w+d)/(2*scale)))
  for (let i=0; i<v.count; i+=3) {
    if (Math.abs(n.getY(i)) > .999) continue
    const a = [i,i+1,i+2].map(k => Math.atan2(-v.getZ(k)/d,v.getX(k)/w)/(2*Math.PI))
    const mid = a.filter((_,j) => p.type !== 'cone' || v.getY(i+j)<h/2)
    if (Math.max(...mid)-Math.min(...mid) > .5) {
      for (let j=0;j<3;j++) if (a[j]<0) a[j]++
    }
    for (let j=0;j<3;j++) {
      const apex = p.type === 'cone' && v.getY(i+j)>h/2
      const u = apex ? (a[(j+1)%3]+a[(j+2)%3])/2 : a[j]
      uv.setXY(i+j,turns*u,(p.at[2]+v.getY(i+j))/scale)
    }
  }
  return g
}

// A shallow ring of individual facing stones follows the actual intrados.
// The joints are illustrative. Keep them clear of the opening in both eras.
function archFace(rx,ry,bed,d) {
  const width = bed*.88
  const count = 2*Math.min(24,Math.max(3,Math.round(Math.PI*(rx+ry)/1.44)))+1
  const pos = []
  const quad = (a,b,c,d) => pos.push(...a,...b,...c,...a,...c,...d)
  for (let i=0; i<count; i++) {
    const start = (i+.021)*Math.PI/count, end = (i+.979)*Math.PI/count
    const depth = Math.min(.052,width*.2)*(.84+.13*Math.cos(i*4.1))
    for (const side of [1,-1]) {
      const point = (angle,offset,z) => [side*Math.cos(angle)*(rx+offset),
        Math.sin(angle)*(ry+offset),side*(d*.5+z)]
      const inner = (a,z) => point(a,.003,z)
      const outer = (a,z) => point(a,width,z)
      const a = inner(start,depth), b = outer(start,depth)
      const c = outer(end,depth), e = inner(end,depth)
      quad(a,b,c,e)
      quad(inner(start,0),outer(start,0),b,a)
      quad(outer(start,0),outer(end,0),c,b)
      quad(outer(end,0),inner(end,0),e,c)
      quad(inner(end,0),inner(start,0),a,e)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
  g.computeVertexNormals()
  return g
}

// The scanned planks run along V. Align their grain to the actual member, in
// local space, before pitching a brace or turning a gallery. Narrow members use
// clear wood between the rows of studs. Broad leaves of doors keep their nails.
function timberUV(geometry,along,across,level) {
  const {width,height,depth} = geometry.parameters
  const span = [width,height,depth]
  const origin = [along,level,across]
  const cut = Math.abs(Math.sin(along*17.37 + across*23.71 + level*5.13))
  const strip = .052 + .089*Math.floor(10*cut)
  const {uv,position,normal} = geometry.attributes
  for (let i=0;i<uv.count;i++) {
    let u = normal.getX(i) ? 2 : 0
    let v = normal.getY(i) ? 2 : 1
    if (span[u] > span[v]) [u,v] = [v,u]
    const narrow = span[u] <= .48
    const cross = position.getComponent(i,u)
    const length = position.getComponent(i,v) + origin[v]
    uv.setXY(i,narrow ? strip + .030*cross/span[u] : (cross+origin[u])/3,
      narrow ? length/4.6 + cut : length/3)
  }
}

function part(p, material, detailed, edges, fabric, outcrop) {
  const [w,d,h] = p.size
  const group = new T.Group()
  const type = p.material || ({roof:'slate', cone:'slate', window:'glass', door:'timber'}[p.type] || 'stone')
  // Small jambs, sills and corbels read as cut pieces, without a whole
  // wall texture running over them. Cut the arrises inside their bounds.
  const small = type === 'coursed' && (p.type === 'wall' || p.type === 'box') &&
    Math.max(w,d,h)<=2.42 && ((h<=1 && Math.min(w,d)<=.6) || Math.min(w,d)<=.3) &&
    (!fabric || h<=.42 || (h<=.86 && w*d*h<=.47))
  const surface = small ? material('dressing',p.colour || defaults.stone) : material(type,p.colour)
  function add(geometry, mat = surface, x=0, y=0, z=0) {
    const scale = mat.name === 'coursed' ? 6 : type === 'brick' ? 1.85 : 3
    if (!detailed || !p.broken) projectUV(geometry,scale)
    if (mat.name === 'path') {
      // Carry actual cross-track metres through rotation and batching. Keep
      // the ends open so a track can run into a bridge or through a gate.
      const points = geometry.attributes.position
      const verge = new T.BufferAttribute(new Float32Array(points.count*2),2)
      for (let i=0;i<points.count;i++) {
        verge.setXY(i,w<d ? points.getX(i) : points.getZ(i), Math.min(w,d)/2)
      }
      geometry.setAttribute('verge',verge)
    }
    if (detailed) {
      const {uv,normal} = geometry.attributes
      const a = T.MathUtils.degToRad(p.rotate || 0)
      const along = p.at[0]*Math.cos(a)+p.at[1]*Math.sin(a)+x
      const across = p.at[0]*Math.sin(a)-p.at[1]*Math.cos(a)+z
      if (p.broken) {
        // Use one dominant axis for the projection and its origin on
        // sloping faces. A near-vertical cutoff would split the texture.
        projectUV(geometry,scale,along,across,p.at[2]+y)
      } else if (mat.name === 'timber' && geometry.type === 'BoxGeometry' && p.type !== 'door') {
        timberUV(geometry,along,across,p.at[2]+y)
      } else for (let i=0;i<uv.count;i++) {
        const u = Math.abs(normal.getX(i))>.9 ? across : along
        const v = Math.abs(normal.getY(i))>.9 ? across : p.at[2]+y
        uv.setXY(i,uv.getX(i)+u/scale,uv.getY(i)+v/scale)
      }
    }
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  const rock = fabric && type==='rock' && outcrop?.(p)
  if (rock) group.add(new T.Mesh(rock,surface))
  else if (p.type === 'roof') {
    const shape = new T.Shape()
    shape.moveTo(-d/2,0)
    shape.lineTo(0,h)
    shape.lineTo(d/2,0)
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false})
    g.translate(0,0,-w/2).rotateY(Math.PI/2)
    add(g)
  } else if (p.type === 'ring' || p.type === 'cone' || (p.type === 'column' && (p.sides || detailed))) {
    const geometry = tower(p,surface.name === 'coursed' ? 6 : 3)
    if (fabric && p.type==='cone') geometry.userData.cone = p
    group.add(new T.Mesh(geometry,surface))
  } else if (p.type === 'column') {
    add(new T.CylinderGeometry(.5,.5,h,32).scale(w,1,d),surface,0,h/2)
  } else if (p.type === 'arch') {
    const edge = Math.min(w*.1,h*.24)
    const shape = new T.Shape()
    shape.moveTo(-w/2,0)
    shape.lineTo(-w/2,h)
    shape.lineTo(w/2,h)
    shape.lineTo(w/2,0)
    shape.lineTo(w/2-edge,0)
    shape.absellipse(0,0,w/2-edge,h-edge,0,Math.PI,false)
    shape.closePath()
    add(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:16}).translate(0,0,-d/2))
    if (detailed && (type === 'stone' || type === 'coursed') && edge>.075) {
      add(archFace(w/2-edge,h-edge,edge,d),material('rock',p.colour || defaults.stone,'voussoir'))
    }
  } else {
    if (p.broken) {
      const {bed,positions} = fractures(p)
      const chips = new T.BufferGeometry()
      chips.setAttribute('position',new T.BufferAttribute(positions,3))
      chips.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*positions.length/3),2))
      chips.computeVertexNormals()
      add(new T.BoxGeometry(w,bed,d),surface,0,bed/2)
      add(chips,material('dressing',p.colour || defaults.stone))
    } else if (surface.name === 'dressing') {
      const radius = Math.min(.023,.075*Math.min(w,h,d))
      const g = new RoundedBoxGeometry(w,h,d,1,radius)
      g.computeVertexNormals()
      add(g,surface,0,h/2)
    } else add(edges?.(p) || new T.BoxGeometry(w,h,d),surface,0,h/2)
    if (p.type === 'window' || p.type === 'door') {
      const a = Math.min(w,h)*.075
      const frame = material('timber','#614637')
      for (const x of [a/2-w/2,w/2-a/2]) add(new T.BoxGeometry(a,h,d*1.3),frame,x,h/2)
      add(new T.BoxGeometry(w,a,d*1.3),frame,0,h-a/2)
      if (p.type === 'window') {
        add(new T.BoxGeometry(w,a,d*1.3),frame,0,a/2)
        add(new T.BoxGeometry(a*.6,h,d*1.17),frame,0,h/2)
        add(new T.BoxGeometry(w,a*.6,d*1.17),frame,0,h*.6)
        add(new T.BoxGeometry(w+a*2,a,d*1.75),material('stone'),0,-a/2)
      }
    }
  }
  if (p.pitch) group.rotation.z = T.MathUtils.degToRad(p.pitch)
  return place(group,p)
}

function place(object, {at = [0,0,0], rotate = 0, phase = 'both'}) {
  object.position.copy(position(at))
  object.rotation.y = T.MathUtils.degToRad(rotate)
  object.userData.phase = phase
  return object
}

async function localFile(path, format) {
  const r = await fetch(path, {credentials:'omit', redirect:'error', mode:'same-origin'})
  if (!r.ok) throw new Error('Could not load ' + path)
  return r[format]()
}

async function importedModel(model) {
  const data = await localFile('model.glb','arrayBuffer')
  const manager = new T.LoadingManager()
  manager.setURLModifier(url => {
    if (!url.startsWith('blob:' + location.origin + '/')) throw new Error('External glTF resources are disabled')
    return url
  })
  const gltf = await new GLTFLoader(manager).parseAsync(data,'')
  gltf.scene.traverse(node => {
    // Only author-defined layers affect the comparison.
    delete node.userData.phase
    if (node.name.startsWith('present_')) node.userData.phase = 'present'
    if (node.name.startsWith('past_')) node.userData.phase = 'past'
  })
  const group = new T.Group()
  group.add(gltf.scene)
  return place(group, model)
}

function ground(grid, colour, radius, material, center, detailed) {
  const size = grid?.size || 2
  const width = grid ? (size-1)*grid.step : radius*180
  const geometry = new T.PlaneGeometry(width,width,size-1,size-1).rotateX(-Math.PI/2)
  const p = geometry.attributes.position
  if (grid) {
    grid.heights.forEach((height, i) => p.setY(i, height))
    if (grid.rings) {
      const {positions,indices} = extendPlane(grid,p.array,geometry.index.array)
      const count = positions.length/3
      geometry.setAttribute('position',new T.BufferAttribute(positions,3))
      geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2))
      const normal = new T.BufferAttribute(new Float32Array(count*3),3)
      for (let i=0;i<count;i++) normal.setY(i,1)
      geometry.setAttribute('normal',normal)
      geometry.setIndex(new T.BufferAttribute(indices,1))
    }
  } else geometry.translate(center.x,0,center.z)
  // Project the entire grid while its normals still point up. Otherwise
  // neighbours beside a steep cut can choose different texture axes and
  // stretch a single triangle across many repeats. Rock uses world space.
  const base = new T.Mesh(projectUV(geometry, detailed ? 3 : 26), material(detailed ? 'grass' : 'soil', colour || '#879664','base'))
  if (grid) geometry.computeVertexNormals()
  base.receiveShadow = true
  if (grid && detailed) {
    // Extend the edge at datum without inserting a plate through low terrain.
    const outer = new T.Shape()
    const square = (path,s) => path.moveTo(-s,-s).lineTo(s,-s).lineTo(s,s).lineTo(-s,s).closePath()
    const edge = grid.rings ? grid.rings[grid.rings.length-1].radius : width/2
    square(outer,Math.max(edge*2,radius*90))
    outer.holes.push(square(new T.Path(),edge))
    const g = new T.ShapeGeometry(outer).rotateX(-Math.PI/2)
    base.add(new T.Mesh(projectUV(g,3),base.material))
  }
  return base
}

function sky(center, radius, horizon, panorama) {
  // Match the fog colour at the horizon. This backdrop is illustrative.
  const material = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, toneMapped:false,
    uniforms:{horizon:{value:horizon},panorama:{value:panorama}},
    defines:panorama ? {CLOUDS:1} : {},
    vertexShader:[
      'varying vec3 ray;',
      'void main() {',
      '  ray = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);',
      '}'
    ].join('\n'),
    fragmentShader:[
      'varying vec3 ray;',
      'uniform vec3 horizon;',
      '#ifdef CLOUDS',
      'uniform sampler2D panorama;',
      '#endif',
      'void main() {',
      '  vec3 d = normalize(ray);',
      '#ifdef CLOUDS',
      '  vec2 uv = vec2(.5+atan(d.z,d.x)*.15915494,.5+asin(clamp(d.y,-1.,1.))*.31831);',
      '  vec3 clouds = texture2D(panorama,uv).rgb;',
      '  vec3 c = mix(horizon, clouds, smoothstep(0.,.174,d.y));',
      '#else',
      '  vec3 blue = mix(vec3(.15, .43, .66), vec3(.05, .16, .34), max(d.y, 0.));',
      '  float sun = max(0., dot(d, normalize(vec3(-1.15, 1.7, 1.1))));',
      '  vec3 c = mix(horizon, blue, smoothstep(0., .36, d.y));',
      '  c += vec3(1., .91, .71) * (.42*pow(sun, 16.) + .87*pow(sun, 650.));',
      '#endif',
      '  gl_FragColor = vec4(c, 1.);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  })
  const dome = new T.Mesh(new T.SphereGeometry(radius*67,32,16), material)
  dome.position.copy(center)
  dome.renderOrder = -1
  return dome
}

export async function architecture(scene, mobile, environment) {
  const data = await localFile('scene.json','json')
  const detailed = data.finish === 'castle'
  const parts = data.parts || []
  let grid = data.terrain ? await localFile('terrain.json','json') : null
  const fabric = !!environment?.fabric
  const finish = detailed && !navigator.connection?.saveData && !new URLSearchParams(location.search).has('lite')
    ? await castleFinish(parts,mobile,data.ground,grid,fabric).catch(() => null) : null
  if (finish && grid && environment?.surround) grid = environment.surround(grid,mobile)
  const material = materials(finish)
  const raw = new T.Group()
  const edges = finish ? arrises(parts) : null
  const build = p=>part(p,material,detailed,edges,finish && fabric,environment?.outcrop)
  const glazing = environment?.glaze?.(parts,finish,mobile)
  if (glazing) raw.add(...glazing.windows)
  for (const p of parts) {
    if (glazing?.replaced.has(p)) continue
    if (p.pastColour) {
      raw.add(build({...p,phase:'past',colour:p.pastColour}))
      raw.add(build({...p,phase:'present'}))
    } else raw.add(build(p))
  }
  // The present-day opening has its own foreground and sightlines. Include
  // it in the existing detail budgets without adding a numbered chapter.
  const detailViews = environment?.detailViews?.(data.views || []) || data.views || []
  if (finish && fabric) facing(raw,detailViews,mobile,material,finish.joints)
  if (finish) dressJoinery(raw,fabric)
  const building = detailed ? batchParts(raw,environment?.assembly) : raw
  const meshes = building.children.slice()
  // A translucent light must not seal its opening in the sky field or
  // the opaque contact pass. Keep it in the normal restoration clip.
  const solids = meshes.filter(m=>m.material?.name!=='chapel-glass')
  const fill = finish && daylight(solids,mobile,!!environment)
  if (fill) for (const mesh of solids) fill.shade(mesh.material)
  if (data.model) building.add(await importedModel(data.model))
  const layers = []
  building.traverse(o => {
    if (o.isMesh) {
      o.castShadow = !['water','path','chapel-glass'].includes(o.material.name)
      o.receiveShadow = true
    }
    if (o.userData.phase && o.userData.phase !== 'both') layers.push(o)
  })
  const bounds = new T.Box3()
  for (const obj of building.children) {
    if (!detailed || !['water','earth','path','grass','rock'].includes(obj.material?.name)) bounds.expandByObject(obj)
  }
  if (bounds.isEmpty()) bounds.setFromObject(building)
  const {radius, center} = bounds.getBoundingSphere(new T.Sphere())
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('The model has no finite bounds')
  const light = new T.DirectionalLight(0xffedd0,2.45)
  light.position.copy(center).addScaledVector(new T.Vector3(-1.15,1.7,1.1),radius*2)
  light.target.position.copy(center)
  light.castShadow = true
  const res = finish ? (mobile ? 1536 : 3072) : (mobile ? 1024 : 2048)
  light.shadow.mapSize.set(res,res)
  const r = radius*(detailed ? 1.06 : 1.5)
  Object.assign(light.shadow.camera, {left:-r, right:r, top:r, bottom:-r, near:radius, far:radius*9})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = radius/res*1.5
  light.shadow.bias = -.00015
  const base = ground(grid,data.ground,radius,material,center,detailed)
  const cover = finish && grid && environment && !data.model ? groundCover(base,grid,parts) : null
  const landscape = environment ? new T.Group() : scene
  const canopy = finish && grid && data.groves && banks(landscape,base,grid,data.groves,data.views || [],parts,mobile,environment?.woodland)
  if (finish && grid && !data.model) footings(landscape,base,grid,parts,detailViews,mobile)
  const grass = finish && grid && !data.model && meadow(landscape,grid,parts,detailViews,mobile,layers,data.ground,fabric)
  fill?.shade(base.material)
  const contact = finish && !data.model ? recesses(solids,base,mobile) : null
  const ambient = new T.HemisphereLight(0xddecff,0xe4c89c,1.7)
  landscape.add(base)
  if (landscape!==scene) scene.add(landscape)
  scene.add(building,ambient,light,light.target)
  scene.fog = new T.FogExp2(finish ? 0xc3d1d7 : 0xe5e7d9,(finish ? .194 : .115)/radius)
  const climate = environment?.({scene,light,ambient,center,radius,finish,parts,meshes,base,mobile,grid,landscape,views:data.views || []})
  if (climate?.time) movePlants(grass,canopy,climate.time,climate.wind)
  const reveal = fabric && restoration(meshes)
  if (!climate?.sky) scene.add(sky(center,radius,scene.fog.color,finish?.sky))
  return {
    time:climate?.time, light:climate?.light, addCity:climate?.addCity,
    cloudDrift:climate?.sky?.uniforms.cloudDrift,
    reflect:finish ? waterReflection(parts,meshes,mobile,climate?.mirror) : null,
    contact,
    shelter:fill?.shelter,
    // The batches already contain world-space triangles, including the
    // openings. Named assemblies (Newport's skiff) can move independently.
    masonry:detailed ? meshes.filter(m=>!m.name &&
      ['stone','coursed','brick','plaster','dressing'].includes(m.material.name)) : [],
    decks:parts.filter(p=>p.type==='box' && p.material==='timber' && p.pitch &&
      Math.abs(p.pitch)<30 && p.phase!=='present'),
    terrainHeight:climate?.terrainHeight ?? (detailed && grid ? eye => heightAt(grid,eye.x,-eye.z) : null),
    center,radius,views:data.views || [],compare:layers.length > 0, detailed, textured:!!finish,
    era(phase, progress, controls) {
      for (const layer of layers) layer.visible = layer.userData.phase === phase
      if (reveal) reveal(phase,progress)
      const tide = climate?.restore?.(phase,progress,controls)
      cover?.(phase,progress)
      finish?.era(phase,progress,tide)
      fill?.era(phase,progress)
    }
  }
}
