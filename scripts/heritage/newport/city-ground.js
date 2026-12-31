import * as T from 'three'
import {heightAt} from '../banks.js'
import {bearing} from './river.mjs'

const angle = T.MathUtils.degToRad(bearing), c = Math.cos(angle), s = Math.sin(angle)
const smooth = x => T.MathUtils.smoothstep(x,0,1)

// Model coordinates in metres across and along the river. Use a flat
// street datum, cutting below it for the underpass and for the Usk.
// These levels describe the illustration, not a surveyed river profile.
function grade(x,y) {
  if (x < -3) return -4.4*smooth(Math.min(x+69,-39-x,y+174,104-y)/2)
  const channel = smooth((x+2.7)/2.6)*smooth((4.1-Math.abs(y))/1.65)
  const reach = Math.min(x-1,134-x)
  const edge = .59*Math.sin(.42*y)+.29*Math.sin(1.5*y+x)+.15*Math.sin(3.9*y-x)
  const river = smooth((reach+edge*smooth(reach/4))/6.6)
  return -5.04*Math.max(channel,river)*smooth((595-Math.abs(y))/45)
}

function ground(high,finish) {
  // Use closely spaced vertices only where the grade changes. Include
  // both edges of each cutting so the streets meet level ground.
  const range = (a,b,step) => Array.from({length:1+(b-a)/step},(_,i)=>a+step*i)
  const xs = [-15000,-69,-67,-41,-39,...range(-3,9,.25),...range(126,134,.5),15000]
  const ys = [-15000,-595,-575,-550,-174,-172,...range(-38,-5.5,.5),...range(-5,5,.25),
    ...range(5.5,38,.5),102,104,550,575,595,15000]
  const vertices = [], colours = [], indices = [], uv = []
  const paving = new T.Color(0x87857e), silt = new T.Color(0x806c56), wet = new T.Color(0x49453b)
  const tint = new T.Color()
  for (const [j,y] of ys.entries()) for (const [i,x] of xs.entries()) {
    const z = grade(x,y)
    vertices.push(x,z,-y)
    uv.push(x/3,y/3)
    const patch = .23*Math.cos(.76*y-x)+.1*Math.sin(3*x+.72*y)
    tint.copy(paving).lerp(silt,smooth(-z*2)).lerp(wet,smooth(high-z+.55+patch))
    colours.push(tint.r,tint.g,tint.b)
    if (i && j) {
      const d = j*xs.length+i, b = d-xs.length
      indices.push(b-1,b,d-1,b,d,d-1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  // Reuse the local rock scan and its metre-scale surface variation.
  const material = finish?.make('rock','#ffffff') ?? new T.MeshStandardMaterial({roughness:.93})
  material.vertexColors = true
  if (finish) {
    // Retain the coarse grain on exposed shingle. The hardstanding
    // between the buildings uses a much more uniform aggregate.
    const before = material.onBeforeCompile
    material.customProgramCacheKey = ()=>'newport-paving'
    material.onBeforeCompile = shader => {
      before(shader)
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb,vColor.rgb,.78*smoothstep(-.35,0.,worldPos.y));
      `)
    }
  }
  const mesh = new T.Mesh(g,material)
  mesh.name = 'Present-day banks'
  mesh.rotation.y = angle
  mesh.receiveShadow = true
  // Follow the same triangle as the renderer, including where an
  // irregular bank meets the flat pavement or a recessed approach.
  function height(x,y) {
    const i = xs.findIndex(q=>q>x), j = ys.findIndex(q=>q>y)
    if (i<1 || j<1) return 0
    const dx = (x-xs[i-1])/(xs[i]-xs[i-1])
    const dy = (y-ys[j-1])/(ys[j]-ys[j-1])
    const d = j*xs.length+i, b = d-xs.length
    const p = g.attributes.position
    if (dx+dy<1) return p.getY(b-1)*(1-dx-dy)+p.getY(b)*dx+p.getY(d-1)*dy
    return p.getY(d)*(dx+dy-1)+p.getY(b)*(1-dy)+p.getY(d-1)*(1-dx)
  }
  return {mesh,height}
}

// Sweep the two landscapes in the same direction across the castle
// before the upper storeys rise. Reflections and shadows use these same
// materials and planes, including when the visitor reverses the reveal.
export function cityGround(scene,landscape,base,grid,meshes,high,finish) {
  const today = new T.Group()
  const {mesh:streets,height} = ground(high,finish)
  const modern = new T.Plane(new T.Vector3(c,0,-s))
  const medieval = modern.clone().negate()
  function clip(group,plane) {
    group.traverse(obj=>{
      if (!obj.isMesh) return
      obj.material.clippingPlanes = [plane]
      obj.material.clipShadows = true
    })
  }
  function addCity(group) {
    clip(group,modern)
    today.add(group)
  }
  addCity(streets)
  scene.add(today)
  clip(landscape,medieval)
  // The original water sheet extends inland beneath Old Green. Allow
  // it west of the dock only on the historic side, to fill the moat.
  const dock = new T.Plane(modern.normal,5)
  for (const mesh of meshes) if (mesh.material.name==='water') {
    mesh.material.clippingPlanes = [dock,medieval]
    mesh.material.clipIntersection = true
  }
  const contact = base.layers.isEnabled(1)
  function reveal(t) {
    // Accelerate over the distant scenery and slow down at the castle.
    const front = T.MathUtils.clamp(125*Math.tan((Math.min(t,.5)-.25)*2*Math.PI),-25000,25000)
    medieval.constant = front
    modern.constant = -front
    today.visible = t<.5
    landscape.visible = t>0
    // The depth override used by the contact pass ignores clipping.
    if (contact) {
      if (t>0 && t<.5) base.layers.disable(1)
      else base.layers.enable(1)
      if (!t) streets.layers.enable(1)
      else streets.layers.disable(1)
    }
  }
  reveal(0)
  function terrainHeight(eye) {
    const x = c*eye.x-s*eye.z
    return x<=medieval.constant ? heightAt(grid,eye.x,-eye.z) : height(x,-s*eye.x-c*eye.z)
  }
  return {addCity,terrainHeight,reveal}
}
