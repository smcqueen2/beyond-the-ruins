import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// JSON uses local east, north, elevation. Three.js has Y up.
export const position = ([x, y, z]) => new T.Vector3(x, z, -y)
const defaults = {
  stone:'#b4aa95', brick:'#a45b40', timber:'#654534', plaster:'#ead8b8',
  slate:'#5b6970', glass:'#344e58', metal:'#50565a', earth:'#ceab77'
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

function materials() {
  const textures = new Map(), cache = new Map()
  return (name, colour = defaults[name]) => {
    const key = name + colour
    if (!cache.has(key)) {
      const patterned = name !== 'glass' && name !== 'metal'
      if (patterned && !textures.has(name)) textures.set(name, texture(name))
      const map = textures.get(name)
      cache.set(key, new T.MeshStandardMaterial({
        color: colour, map: map || null, bumpMap: map || null,
        bumpScale: name === 'soil' ? .05 : .026, roughness:name === 'glass' ? .14 : .87,
        metalness: name === 'metal' ? .45 : .035
      }))
    }
    return cache.get(key)
  }
}

// Map each face in metres, so a short wall and long wall share course sizes.
function projectUV(g, scale = 3) {
  const {position:p, normal:n, uv} = g.attributes
  for (let i=0; i<p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i))
    const side = x > y && x > z, flat = y > x && y > z
    uv.setXY(i, (side ? p.getZ(i) : p.getX(i))/scale, (flat ? p.getZ(i) : p.getY(i))/scale)
  }
  return g
}

function part(p, material) {
  const [w,d,h] = p.size
  const group = new T.Group()
  const type = p.material || ({roof:'slate', window:'glass', door:'timber'}[p.type] || 'stone')
  const surface = material(type, p.colour)
  function add(geometry, mat = surface, x=0, y=0, z=0) {
    const mesh = new T.Mesh(projectUV(geometry, type === 'brick' ? 1.85 : 3), mat)
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  if (p.type === 'roof') {
    const shape = new T.Shape()
    shape.moveTo(-d/2,0)
    shape.lineTo(0,h)
    shape.lineTo(d/2,0)
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false})
    g.translate(0,0,-w/2).rotateY(Math.PI/2)
    add(g)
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
  } else {
    add(new T.BoxGeometry(w,h,d),surface,0,h/2)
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

function ground(grid, colour, radius, material, center) {
  const size = grid?.size || 2
  const width = grid ? (size-1)*grid.step : radius*180
  const geometry = new T.PlaneGeometry(width,width,size-1,size-1).rotateX(-Math.PI/2)
  const p = geometry.attributes.position
  if (grid) {
    grid.heights.forEach((height, i) => p.setY(i, height))
    geometry.computeVertexNormals()
  } else geometry.translate(center.x,0,center.z)
  const base = new T.Mesh(projectUV(geometry, 26), material('soil', colour || '#879664'))
  base.receiveShadow = true
  return base
}

function sky(center, radius, horizon) {
  // Match the fog colour at the horizon. This backdrop is illustrative.
  const material = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, toneMapped:false,
    uniforms:{horizon:{value:horizon}},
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
      'void main() {',
      '  vec3 d = normalize(ray);',
      '  vec3 blue = mix(vec3(.15, .43, .66), vec3(.05, .16, .34), max(d.y, 0.));',
      '  float sun = max(0., dot(d, normalize(vec3(-1.15, 1.7, 1.1))));',
      '  vec3 c = mix(horizon, blue, smoothstep(0., .36, d.y));',
      '  c += vec3(1., .91, .71) * (.42*pow(sun, 16.) + .87*pow(sun, 650.));',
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

export async function architecture(scene, mobile) {
  const data = await localFile('scene.json','json')
  const material = materials()
  const building = new T.Group()
  for (const p of data.parts || []) building.add(part(p, material))
  if (data.model) building.add(await importedModel(data.model))
  const grid = data.terrain ? await localFile('terrain.json','json') : null
  const layers = []
  building.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true
    if (o.userData.phase && o.userData.phase !== 'both') layers.push(o)
  })
  const bounds = new T.Box3().setFromObject(building)
  const {radius, center} = bounds.getBoundingSphere(new T.Sphere())
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('The model has no finite bounds')
  const light = new T.DirectionalLight(0xffedd0,2.45)
  light.position.copy(center).addScaledVector(new T.Vector3(-1.15,1.7,1.1),radius*2)
  light.target.position.copy(center)
  light.castShadow = true
  const res = mobile ? 1024 : 2048
  light.shadow.mapSize.set(res,res)
  const r = radius*1.5
  Object.assign(light.shadow.camera, {left:-r, right:r, top:r, bottom:-r, near:radius, far:radius*9})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = radius/res*1.5
  light.shadow.bias = -.00015
  scene.add(ground(grid,data.ground,radius,material,center), building,
    new T.HemisphereLight(0xddecff,0xe4c89c,1.7),light,light.target)
  scene.fog = new T.FogExp2(0xe5e7d9,.115/radius)
  scene.add(sky(center,radius,scene.fog.color))
  return {
    center,radius,views:data.views || [],compare:layers.length > 0,
    era(phase) {
      for (const layer of layers) layer.visible = layer.userData.phase === phase
    }
  }
}
