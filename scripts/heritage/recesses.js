import * as T from 'three'

// The sky field sees the top of a stair or an arch. A separate, short-range
// depth pass sees the returns beneath it. Draw just the opaque architecture
// and ground. The camera and visible era are the same as the colour pass.
export function recesses(meshes, base, mobile) {
  for (const mesh of meshes) {
    if (!['path','water'].includes(mesh.material.name)) mesh.layers.enable(1)
  }
  base.layers.enable(1)
  const depth = new T.DepthTexture(1,1,T.UnsignedIntType)
  const pass = new T.WebGLRenderTarget(1,1,{depthTexture:depth})
  const plain = new T.MeshBasicMaterial({colorWrite:false, fog:false})
  const spokes = mobile ? 6 : 9
  const size = new T.Vector2()
  const lens = {value:new T.Vector4()}, principal = {value:new T.Vector2()}
  const enabled = {value:false}
  const seen = new Set()
  for (const {material} of [...meshes,base]) {
    if (seen.has(material) || material.name==='water') continue
    seen.add(material)
    const previous = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-recess-' + spokes
    material.onBeforeCompile = function(shader,renderer) {
      previous.call(this,shader,renderer)
      Object.assign(shader.uniforms,{courtDepth:{value:depth}, courtLens:lens, courtCentre:principal, courtPass:enabled})
      shader.fragmentShader = `
        uniform highp sampler2D courtDepth;
        uniform vec4 courtLens;
        uniform vec2 courtCentre;
        uniform bool courtPass;

        // Reconstruct in view space. Use the actual texel centre, including
        // on reduced buffers, to keep a flat receding wall free of stripes.
        float enclosure(vec3 p, vec3 face) {
          if (!courtPass || p.z < -245.) return 0.;
          vec2 gridSize = vec2(textureSize(courtDepth,0));
          vec2 uv = courtCentre - p.xy * courtLens.xy / p.z;
          float span = clamp(.46 - p.z * .016,.48,3.);
          vec2 extent = min(span * courtLens.xy / -p.z,vec2(.061));
          float sum = 0.;
          // Interleave spokes to disperse bands under a shallow ledge.
          float phase = .61*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          vec2 dir = vec2(cos(phase),sin(phase));
          const int count = ${spokes};
          for (int i=0;i<count;i++) {
            float stepSize = (float(i)+.8)/float(count);
            vec2 sampleUV = uv + dir * extent * stepSize;
            dir = mat2(-.73737,.67549,-.67549,-.73737)*dir;
            if (min(sampleUV.x,sampleUV.y)<0. || max(sampleUV.x,sampleUV.y)>=1.) continue;
            ivec2 pixel = ivec2(sampleUV * gridSize);
            float z = texelFetch(courtDepth,pixel,0).r;
            float distanceToEye = courtLens.z / (courtLens.w - z);
            vec2 at = (vec2(pixel)+.5)/gridSize-courtCentre;
            vec3 diff = vec3(at / courtLens.xy,-1.)*distanceToEye - p;
            float gap = length(diff);
            float sky = max(0.,dot(face,diff)-(.006 + .00014 * -p.z))/max(.01,gap);
            sum += sky * (1.-smoothstep(.06*span,span*1.38,gap));
          }
          return min(.53,sum*(2.58/float(count))) * (1.-smoothstep(125.,245.,-p.z));
        }
      ` + shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        // Skip the field beyond the buildings. Terrain far outside the
        // sky volume cannot pick up the shadow of a tiny reveal.
        float hollow = 0.;
        #ifdef CASTLE_SKY
          if (edge > 0.)
        #endif
        hollow = enclosure(-vViewPosition,normalize(vNormal));
        reflectedLight.indirectDiffuse *= 1.-hollow;
        reflectedLight.directDiffuse *= 1.-.29*hollow;
        reflectedLight.indirectSpecular *= 1.-hollow;
      `)
    }
  }
  return (renderer,scene,camera,era,reflect) => {
    enabled.value = false
    reflect?.(renderer,scene,camera,era)
    const previous = renderer.getRenderTarget(), shadow = renderer.shadowMap.enabled
    const mask = camera.layers.mask, original = scene.overrideMaterial
    renderer.getDrawingBufferSize(size)
    const limit = mobile ? 181000 : 465000
    const factor = Math.min(1,Math.sqrt(limit/(size.x*size.y)))
    pass.setSize(Math.ceil(size.x*factor),Math.ceil(size.y*factor))
    const {near,far,projectionMatrix:{elements:p}} = camera
    // The tour may offset the projection to leave a clear reading area.
    // Use its principal point for both projection and unprojection.
    principal.value.set(.5-.5*p[8],.5-.5*p[9])
    lens.value.set(p[0]*.5,p[5]*.5,near*far/(far-near),far/(far-near))
    try {
      camera.layers.set(1)
      scene.overrideMaterial = plain
      renderer.shadowMap.enabled = false
      renderer.setRenderTarget(pass)
      renderer.render(scene,camera)
    } finally {
      camera.layers.mask = mask
      scene.overrideMaterial = original
      renderer.shadowMap.enabled = shadow
      renderer.setRenderTarget(previous)
    }
    enabled.value = true
  }
}
