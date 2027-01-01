import * as T from 'three'

// Only Oystermouth, c.1350. See sites/oystermouth/README.md for the
// excavated palette and the limits of this illustrative quarry layout.
export function chapelGlass() {
  const sun = {value:new T.Vector4()}
  return {
    light(direction,power) {
      sun.value.set(direction.x,direction.y,direction.z,power)
    },
    fit(parts,finish,mobile) {
      const material = leaded(sun,!mobile && finish?.sky)
      const windows = [], replaced = new Set()
      // The two chapel wall sections and past-only edges in lights()
      // in reconstructions/oystermouth.mjs. Require the original pair or
      // triplet in each opening. Never pick up the glass walkway.
      const markers = parts.filter(p=>p.material==='glass' && p.phase==='past' &&
        p.type==='box' && p.size[0]===.13 && p.size[1]===.08)
      for (const head of parts) {
        if (head.type!=='arch') continue
        const [w,d,h] = head.size, [x,y,z] = head.at
        const count = w===3.87 && d===1.7 && h===2.05 ? 3 :
          w===2.37 && d===1.82 && h===1.47 ? 2 : 0
        if (!count) continue
        const edges = markers.filter(p=>p.rotate===head.rotate &&
          Math.hypot(p.at[0]-x,p.at[1]-y)<w/2 && Math.abs(p.at[2]+p.size[2]-z)<.08)
        if (edges.length!==count) continue
        const sill = edges[0].at[2]
        const group = new T.Group()
        group.userData.phase = 'past'
        group.position.set(x,sill,-y)
        group.rotation.y = T.MathUtils.degToRad(head.rotate || 0)
        // Set the glass into the stone tracery, 34cm back from the
        // weather face. The actual mullions divide the lower lights.
        group.translateZ(.34-d/2)
        group.add(new T.Mesh(panel(w,h,z-sill,mobile),material))
        windows.push(group)
        for (const edge of edges) replaced.add(edge)
      }
      return {windows,replaced}
    }
  }
}

// The other castle studies specify each panel at its own sill. They use
// the same optical treatment but do not inherit Oystermouth's colours.
export function paleGlass(glazing,finish,mobile) {
  const sun = {value:new T.Vector4()}
  const material = leaded(sun,!mobile && finish?.sky,true)
  const windows = glazing.map(({at:[x,y,z],rotate,width,height,rise})=>{
    const group = new T.Group()
    group.userData.phase = 'past'
    group.position.set(x,z,-y)
    group.rotation.y = T.MathUtils.degToRad(rotate)
    group.add(new T.Mesh(panel(width,rise,height,mobile,width/2+.008),material))
    return group
  })
  const direction = new T.Vector3()
  return {
    windows,
    light(source) {
      direction.subVectors(source.position,source.target.position).normalize()
      sun.value.set(direction.x,direction.y,direction.z,source.intensity)
    }
  }
}

// Match the intrados in architecture.part with a small overlap under
// the stonework. One continuous sheet also catches the upper openings.
function panel(w,h,spring,mobile,span=w*.807/2+.018) {
  const bed = Math.min(w*.1,h*.24)
  // lights() distributes its jambs over .807 of the wall opening.
  // Don't glaze the narrow gaps between the outer shafts and the wall.
  const rx = w/2-bed, ry = h-bed
  const shape = new T.Shape()
  shape.moveTo(-span,0)
  shape.lineTo(span,0)
  shape.lineTo(span,spring)
  if (h) shape.absellipse(0,spring,rx+.016,ry+.016,0,Math.PI,false)
  shape.lineTo(-span,spring)
  shape.closePath()
  const geometry = new T.ShapeGeometry(shape,mobile ? 8 : 16)
  const sizes = []
  for (let i=0;i<geometry.attributes.position.count;i++) sizes.push(span,spring,rx,ry)
  geometry.setAttribute('opening',new T.Float32BufferAttribute(sizes,4))
  return geometry
}

// Interpolate physical metres from each sill. All eleven lights share
// one draw. Keep the lead grid and colour in the compact variant too.
const varyings = /* glsl */ `
  varying vec2 quarry;
  varying vec4 revealSize;
  varying vec3 glassPoint, glassNormal;
`

// The existing sky stands in for the distant horizon. The rippled front
// and flatter back of the sheet bend its image without a framebuffer pass.
const optics = /* glsl */ `
  vec2 skyUV(vec3 d) {
    return vec2(.5+atan(d.z,d.x)*.159155,.5+asin(clamp(d.y,-1.,1.))*.31831);
  }
  uniform sampler2D chapelSky;
`

function leaded(sun,sky,pale=false) {
  const material = new T.MeshBasicMaterial({name:'chapel-glass',side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true})
  material.customProgramCacheKey = () => (sky ? 'quarries-sky' : 'quarries')+(pale ? '-pale' : '')
  material.onBeforeCompile = shader => {
    shader.uniforms.chapelSun = sun
    if (sky) shader.uniforms.chapelSky = {value:sky}
    shader.vertexShader = varyings+'attribute vec4 opening;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        quarry = uv;
        revealSize = opening;
        glassPoint = (modelMatrix*vec4(position,1.)).xyz;
        glassNormal = mat3(modelMatrix)*normal;
      `)
    shader.fragmentShader = varyings+(sky ? optics : '')+`
      uniform vec4 chapelSun;
      float quarryHash(vec2 p) {
        vec3 h = fract(p.xyx*.1031);
        h += dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // A pair of diagonal lead cames. Fade towards the average tint
      // when a quarry is too small to resolve, including in free flight.
      vec2 grid = vec2(quarry.x/.265+quarry.y/.39,quarry.x/.265-quarry.y/.39);
      vec2 pixel = max(fwidth(grid),vec2(.0001));
      vec2 gap = abs(fract(grid+.5)-.5);
      vec2 clear = smoothstep(.034-.53*pixel,.034+.53*pixel,gap);
      float detail = 1.-smoothstep(.29,.98,max(pixel.x,pixel.y));
      float lead = mix(.13,1.-clear.x*clear.y,detail);
      float rim = min(revealSize.x-abs(quarry.x)-.012,quarry.y-.025);
      if (revealSize.w==0.) rim = min(rim,revealSize.y-quarry.y);
      else if (quarry.y>revealSize.y)
        rim = (1.-length(vec2(quarry.x,quarry.y-revealSize.y)/revealSize.zw))*revealSize.z;
      float blur = max(.0005,.55*length(fwidth(quarry)));
      lead = max(lead,1.-smoothstep(.008-blur,.008+blur,rim));

      vec3 tangentU = vec3(glassNormal.z,0.,-glassNormal.x);
      vec3 origin = glassPoint-quarry.x*tangentU;
      vec2 seed = floor(grid)+floor(origin.xz*4.+.5);
      float tone = quarryHash(seed);
      ${pale ? `
      vec3 tint = mix(vec3(.30,.41,.37),vec3(.55,.61,.55),mix(.5,tone,detail));
      ` : `
      // Green predominates at Oystermouth. Exact hues and distribution are unknown.
      vec3 tint = mix(vec3(.035,.38,.115),vec3(.18,.655,.276),quarryHash(seed+8.));
      if (tone<.21) tint = vec3(.012,.364,.447);
      if (tone<.064) tint = vec3(.024,.087,.53);
      tint = mix(vec3(.094,.46,.248),tint,detail);
      // Pale quarries above the heads are an analogy, not a known design.
      if (quarry.y>revealSize.y+.36) tint = vec3(.4,.53,.49)*(.76+.23*tone);
      `}

      vec3 look = normalize(glassPoint-cameraPosition);
      float inside = gl_FrontFacing ? 1. : 0.;
      vec3 facing = glassNormal*(2.*inside-1.);
      float angle = clamp(-dot(facing,look),0.,1.);
      float fresnel = .047+.9*pow(1.-angle,5.);
      float direct = max(0.,dot(-glassNormal,chapelSun.xyz))*chapelSun.w;
      vec3 skyLight = vec3(.77,.89,1.);
      float body = 1.;
      ${sky ? `
        vec2 waves = sin(quarry*vec2(39.,53.)+tone*22.+4.*sin(quarry.yx*13.));
        vec3 n = normalize(facing+.054*detail*(waves.x*tangentU+vec3(0.,waves.y,0.)));
        vec3 bent = refract(refract(look,n,.667),facing,1.5);
        if (dot(bent,bent)<.5) bent = look;
        vec3 cloud = texture2D(chapelSky,skyUV(bent)).rgb;
        body = .9+.09*waves.x*detail+.5*dot(cloud,vec3(.21,.72,.07));
        vec3 reflected = reflect(look,n);
        skyLight = mix(vec3(.16,.18,.151),texture2D(chapelSky,skyUV(reflected)).rgb,
                       smoothstep(-.13,.1,reflected.y));
      ` : ''}
      // Backlighting belongs on the inside. Exterior views pick up
      // sky and glints over the dimmer light returning from the room.
      vec3 transmitted = tint*body*mix(.26+.04*direct,1.+.18*direct,inside);
      vec3 sheet = mix(transmitted,skyLight,fresnel*(1.-.8*inside));
      outgoingLight = mix(sheet,vec3(.037,.041,.042)+.048*fresnel,lead);
      diffuseColor.a = mix(mix(${pale ? '.59' : '.81'},.93,fresnel),1.,lead);
      #include <opaque_fragment>
    `)
  }
  return material
}
