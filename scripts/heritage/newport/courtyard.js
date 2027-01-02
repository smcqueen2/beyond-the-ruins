import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mirrorView,reflectedSky} from '../atmosphere.js'
import {heightAt} from '../groves.mjs'
import {bearing} from './river.mjs'

const angle = T.MathUtils.degToRad(bearing), c = Math.cos(angle), s = Math.sin(angle)
const point = (x,y,h) => new T.Vector3(c*x-s*y,h,-s*x-c*y)

// The Newport generator places the gate road, landing and three stalls.
// The paths worn between them, recent rain and extent of grass are illustrative.
function clear(x,y) {
  const road = x+17.12-(y-2)*(y>2 ? .21039 : .18917)
  if (Math.abs(road)<2.5 || (x>-17 && Math.abs(y-.1+.2676*(x+9.9))<1.8)) return true
  if (x>-18.3 && y< -2.5 && y> -4.5 || x> -12.8 && y>2.84 && y<5.1) return true
  if (Math.abs(x+32)<2 && (Math.abs(y-1)<2.6 || Math.abs(y+8)<2.6)) return true
  if (Math.abs(x+29)<2 && Math.abs(y-10)<2.6) return true
  if ((x+20.48)**2+(y-4.02)**2<1.1 || (x+25.33)**2+(y-7.17)**2<1.1 ||
      (x+28.5)**2+(y-.6)**2<1.1) return true
  return x< -18 && x> -32 && (Math.abs(y-.2-.32*Math.sin(.8*x))<.67 ||
    (y>0 && y<8 && Math.abs(y+1.61*(x+21.31)-.4)<1.05))
}

// One draw, with a stable subset of the same clumps at lower quality.
// Keep the roots below the terrain triangles, even at the ragged path margins.
function grass(grid,base,counts,wind) {
  const count = counts[2]
  let seed = 246217
  const rand = () => ((seed = Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const points = [], colours = [], indices = []
  for (let j=0;j<6;j++) {
    const a = 2.4*j, u = Math.cos(a), v = Math.sin(a)
    const height = .105+.12*rand(), width = .008+.007*rand()
    const i = points.length/3
    for (const [t,d] of [[-.2,-1],[-.2,1],[.53,-.66],[.53,.66],[1,0]]) {
      const lean = .04+t*t*.08, l = .23+.77*t
      points.push(u*lean+v*d*width,t*height,v*lean-u*d*width)
      colours.push(l,l,l)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material = new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,
    clippingPlanes:base.material.clippingPlanes})
  material.onBeforeCompile = shader => {
    shader.uniforms.courtWind = wind
    shader.vertexShader = 'uniform float courtWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      transformed.xz += max(0.,position.y)*vec2(.065,.032)*sin(courtWind+root.z*1.6+.78*root.x);
      transformed.y -= .25*smoothstep(23.,37.,distance(cameraPosition,root));
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(viewMatrix[1].xyz + .21*normal);')
  }
  const mesh = new T.InstancedMesh(geometry,material,count)
  mesh.name = 'Newport courtyard grass'
  mesh.receiveShadow = true
  const matrix = new T.Matrix4(), colour = new T.Color()
  let planted = 0
  for (let i=0;i<count*6 && planted<count;i++) {
    // Spend the first instances where even a narrow phone sees the path
    // recede from the landing. Let these clumps spread a little wider.
    const verge = planted<counts[1] && rand()<.46
    const wide = !verge && i%3===0
    const y = verge ? -1+rand()*13+rand()*6 : wide ? -15+rand()*36 : -6+rand()*21
    const x = verge ? -19.65+.2*(y-2)-(3.4+3.8*rand())*rand() : -11.4-rand()*(wide ? 41 : 23)
    if (clear(x,y) || rand()>.72+.26*Math.sin(1.79*x-.6*y)+.22*Math.cos(y*1.85+x*.8)) continue
    const p = point(x,y,0)
    p.y = heightAt(grid,p.x,-p.z)
    if (!Number.isFinite(p.y)) continue
    const spread = verge ? 1.48 : 1.08
    matrix.makeRotationY(6.28*rand()).scale(new T.Vector3(spread,.55+.79*rand(),spread)).setPosition(p)
    mesh.setMatrixAt(planted,matrix)
    colour.setHex(rand()<.075 ? 0xa98943 : 0x72843e).multiplyScalar(.55+.6*rand())
    mesh.setColorAt(planted++,colour)
  }
  mesh.count = planted
  mesh.computeBoundingSphere()
  base.parent.add(mesh)
  return mesh
}

// Reuse the existing terrain and path fragments. A separate horizontal
// sheet would intersect the sloping turf and fight the road for depth.
const tracks = /* glsl */ `
  float lane = p.x+17.12-.2*(p.y-2.);
  float landing = p.y-.1+.2676*(p.x+9.9);
  float wheel = min(abs(abs(lane)-.77),max(abs(abs(landing)-.61),-p.x-17.4));
  float wear = 1.-smoothstep(.03,.205,wheel+.55*noiseYard);
  float basin = min(length((p-vec2(-13.81,.78))/vec2(.95,.49)),
                    length((p-vec2(-16.91,1.27))/vec2(1.34,.76)));
  basin = min(basin,length((p-vec2(-16.83,5.75))/vec2(.72,1.76)));
  basin = min(basin,length((p-vec2(-17.16,-1.18))/vec2(.55,.92)));
  basin = min(basin,length((p-vec2(-14.98,10.8))/vec2(.48,1.12)));
`

const market = /* glsl */ `
  float fork = max(abs(p.y+1.61*(p.x+21.31)-.4)*.53,max(p.y-8.,-p.y));
  float tread = min(abs(p.y-.2-.32*sin(p.x*.8)),fork);
  tread = min(tread,.55*length(p-vec2(-20.48,4.02)));
  tread = min(tread,.45*length(p-vec2(-28.5,.6)));
  tread = min(tread,.5*length(p-vec2(-25.33,7.17)));
  float wear = (1.-smoothstep(.2,1.21,tread+2.1*noiseYard))*
    smoothstep(-33.,-29.,p.x)*(1.-smoothstep(-20.,-17.8,p.x));
  vec3 mud = dot(outgoingLight,vec3(.27,.57,.16))*vec3(1.31,.85,.63);
  outgoingLight = mix(outgoingLight,mud*(.39+1.73*soil),wear*yard);
  float basin = length((p-vec2(-22.43,.47))/vec2(1.03,.52));
  basin = min(basin,length((p-vec2(-23.44,3.51))/vec2(.66,.71)));
  basin = min(basin,length((p-vec2(-24.06,4.55))/vec2(.37,.53)));
  basin = min(basin,length((p-vec2(-26.81,.24))/vec2(.55,.24)));
`

function wetGround(material,uniforms) {
  const turf = material.name==='grass'
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'-newport-rain'
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader = reflectedSky+`
      uniform float yard, livePool;
      uniform mat4 poolMatrix;
      uniform sampler2D poolMap, yardEarth, panorama;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if (yard>0.) {
        vec2 p = mat2(${c},${-s},${-s},${-c})*worldPos.xz;
        ${turf ? 'vec2 soilUV = worldPos.xz/3., dx = dFdx(soilUV), dy = dFdy(soilUV);' : ''}
        if (p.x> -33. && p.x< -11. && abs(p.y)<16.) {
          vec2 grain = vec2(grainNoise(worldPos.xz*8.),grainNoise(worldPos.xz*2.5))-.5;
          float noiseYard = dot(grain,vec2(.12,.31));
          ${turf ? 'vec3 soil = textureGrad(yardEarth,soilUV,dx,dy).rgb;'+market : tracks}
          float edgeYard = basin+1.92*noiseYard-.32*wear;
          float damp = max(.44*wear,1.-smoothstep(.8,1.54,edgeYard));
          outgoingLight *= 1.-yard*(.52*damp+.14*wear);
          if (edgeYard<1.) {
            vec3 ray = normalize(vViewPosition*mat3(viewMatrix))*vec3(-1.,1.,-1.);
            ray.xz += .036*grain;
            // A low ray towards the river meets the shaded hall before
            // it can reach the sky. Soften that edge in the cheap reflection.
            float east = dot(ray.xz,vec2(${c},${-s}));
            float intercept = (-10.7-p.x)*ray.y/max(.04,east);
            float hall = smoothstep(.04,.28,east)*(1.-smoothstep(3.,11.,intercept));
            vec3 glaze = mix(vec3(.31,.38,.46),vec3(.085,.105,.137),hall);
            vec3 skyPool = cloudReflection(normalize(ray),panorama)*glaze*(1.+.37*grain.y);
            if (livePool>0.) {
              vec4 q = poolMatrix*vec4(worldPos.x,-worldPos.z,0.,1.);
              vec2 uv = q.xy/max(.001,q.w)+grain*vec2(.005,.008);
              skyPool = mix(skyPool,textureLod(poolMap,clamp(uv,.002,.998),0.).rgb,livePool);
            }
            float shine = .29+.53*pow(1.-clamp(ray.y,0.,1.),4.);
            outgoingLight = mix(outgoingLight,skyPool*vec3(.77,.82,.86)+.021,
              yard*shine*(1.-smoothstep(.49+.27*livePool,.98,edgeYard)));
          }
        }
      }
      #include <opaque_fragment>
    `)
  }
  material.needsUpdate = true
}

export function courtyard({scene,model,renderer,grid=model.grid,mobile}) {
  if (!model.textured || !grid) return
  const sky = scene.getObjectByName('Sky')?.material.uniforms
  const surfaces = []
  scene.traverse(o=>{
    if (o.isMesh && ['grass','path'].includes(o.material.name)) surfaces.push(o)
  })
  const base = surfaces.find(o=>o.material.name==='grass')
  const earth = surfaces.find(o=>o.material.name==='path')?.material.map
  if (!base || !earth || !sky?.panorama) return
  const wind = {value:0}, yard = {value:0}, livePool = {value:0}
  const poolMap = {value:null}, poolMatrix = {value:new T.Matrix4()}
  for (const material of new Set(surfaces.map(o=>o.material)))
    wetGround(material,{...sky,yard,livePool,poolMap,poolMatrix,yardEarth:{value:earth}})

  const centre = point(-22,3,0), pools = new T.Box3()
  for (const x of [-28,-12]) for (const y of [-3,12]) pools.expandByPoint(point(x,y,0))
  pools.expandByScalar(.3)
  const eye = new T.Frustum(), view = new T.Matrix4()
  const clock = {value:0}, projection = mirrorView(false,clock)
  const counts = mobile ? [650,1800,2400] : [1200,3800,8400]
  let blades, mirror, river, fresh = true

  // Run inside the existing reflection phase while the screen-space
  // contact pass is disabled. Never sample from the target being drawn.
  function reflections(r,world,camera,era) {
    const dirty = fresh || r.shadowMap.needsUpdate
    river?.(r,world,camera,era)
    if (!mirror) {
      mirror = new Reflector(new T.PlaneGeometry(),{textureWidth:448,textureHeight:256,multisample:0})
      mirror.rotation.x = -Math.PI/2
      mirror.updateMatrixWorld()
      poolMatrix.value = mirror.material.uniforms.textureMatrix.value
      poolMap.value = mirror.getRenderTarget().texture
    }
    const lens = projection(camera,mirror.getRenderTarget(),dirty,era,0)
    if (lens) {
      const shown = surfaces.filter(o=>o.visible)
      try {
        for (const o of shown) o.visible = false
        mirror.onBeforeRender(r,world,lens)
      } finally {
        for (const o of shown) o.visible = true
      }
    }
    fresh = false
    livePool.value = 1
  }

  return ({camera,time,progress,tier,moving,reduced,reflect}) => {
    const distance = centre.distanceTo(camera.position)
    yard.value = progress>0 ? 1-T.MathUtils.smoothstep(distance,34,52) : 0
    livePool.value = 0
    wind.value = reduced ? 0 : 2.13*time
    const close = yard.value>0 && distance<(mobile ? 32 : 43)
    if (close && !blades) {
      blades = grass(grid,base,counts,wind)
      counts[2] = blades.count
    }
    if (blades) {
      blades.visible = close
      blades.count = Math.min(counts[tier],counts[2])
    }
    // The hall and galleries are close in plan but separated by masonry.
    const x = c*camera.position.x-s*camera.position.z
    if (close && !mobile && tier===2 && !moving && progress===1 && x< -10.3 && distance<22 &&
        camera.position.y>.12 && camera.position.y<7 && renderer.extensions.has('EXT_color_buffer_float')) {
      camera.updateMatrixWorld()
      eye.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      if (eye.intersectsBox(pools)) {
        clock.value = time
        river = reflect
        return reflections
      }
    }
    fresh = true
  }
}
