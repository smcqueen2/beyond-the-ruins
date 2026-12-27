import * as T from "three";

// Keep actor detail out of the 148 m cached sun map. This small second
// projection sees just the nearby residents, on a dedicated camera layer.
export function residentLight(stage, camera, {renderer, sun, ground, gravel}) {
  const eye = new T.OrthographicCamera(-1.34,1.34,1.34,-1.34,.1,12.1);
  eye.layers.set(3);
  const depth = new T.MeshDepthMaterial({ side:T.DoubleSide, colorWrite:false });
  const map = new T.DepthTexture(256,256,T.UnsignedIntType);
  map.compareFunction = T.LessEqualCompare;
  map.minFilter = map.magFilter = T.LinearFilter;
  const target = new T.WebGLRenderTarget(256,256,{ depthTexture:map });
  const projection = { value:new T.Matrix4() }, weight = { value:0 }, blocker = { value:map };
  // A shadow sampler requires a real comparison texture even during the
  // first frame, while both resident models are still loading.
  renderer.initRenderTarget(target);
  const patched = new WeakSet();
  function receive(m) {
    if (!m.isMesh || !m.material.isMeshStandardMaterial || patched.has(m.material)) return;
    const material = m.material, before = material.onBeforeCompile;
    patched.add(material);
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + "|ward-actors";
    material.onBeforeCompile = (shader,renderer) => {
      before.call(material,shader,renderer);
      Object.assign(shader.uniforms,{ actorSun:projection, actorShadow:weight, actorDepth:blocker });
      // Preserve the existing shadow on the ground behind the buildings,
      // skylight and the daylight bake. Only direct light can be blocked.
      shader.fragmentShader = `
        uniform highp sampler2DShadow actorDepth;
        uniform mat4 actorSun;
        uniform float actorShadow;
        float castByResidents(vec3 q) {
          float edge = max(max(abs(q.x),abs(q.y)),abs(q.z));
          if(edge>=1.)return 1.;
          q = q*.5+.5;
          q.z -= .0016;
          vec2 a=vec2(.91,.37)/256., b=vec2(a.y,-a.x);
          float sun = texture(actorDepth,q+vec3(a,0.)) + texture(actorDepth,q-vec3(a,0.))
                    + texture(actorDepth,q+vec3(b,0.)) + texture(actorDepth,q-vec3(b,0.));
          return mix(1.,sun*.25,actorShadow*(1.-smoothstep(.85,1.,edge)));
        }
      ` + shader.fragmentShader.replace("#include <lights_fragment_end>", `
        #include <lights_fragment_end>
        if (actorShadow > 0.) {
          float light = castByResidents((actorSun*vec4(-vViewPosition,1.)).xyz);
          reflectedLight.directDiffuse *= light;
          reflectedLight.directSpecular *= light;
        }
      `);
    };
  }
  receive(ground);
  receive(gravel);
  const centre = new T.Vector3(), previousSun = new T.Vector3();
  let previousCaster, previousTime;
  renderer.domElement.addEventListener("webglcontextrestored",() => {
    renderer.initRenderTarget(target);
    previousCaster = null;
  });
  return {
    add(mesh) {
      mesh.layers.enable(3);
      receive(mesh);
    },
    update(actors,time) {
      weight.value = 0;
      if (!actors || !sun.castShadow || !sun.intensity) return;
      let nearest, distance = 14;
      for (const {model} of actors.values()) {
        if (!model?.visible) continue;
        const d = camera.position.distanceTo(model.position);
        if (d < distance) { nearest = model; distance = d; }
      }
      if (!nearest) return;
      centre.copy(nearest.position);
      centre.y += .84;
      eye.position.copy(sun.position).sub(sun.target.position).setLength(3).add(centre);
      eye.lookAt(centre);
      eye.updateMatrixWorld();
      // The depth image belongs to the sun. Moving the camera changes only
      // the transform from each visible surface into that image.
      projection.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(camera.matrixWorld);
      weight.value = 1-T.MathUtils.smoothstep(distance,9,14);
      if (nearest === previousCaster && time === previousTime && previousSun.equals(sun.position)) return;
      const previous = renderer.getRenderTarget(), override = stage.overrideMaterial;
      const shadows = renderer.shadowMap.enabled;
      try {
        renderer.shadowMap.enabled = false;
        stage.overrideMaterial = depth;
        renderer.setRenderTarget(target);
        renderer.render(stage,eye);
        previousCaster = nearest;
        previousTime = time;
        previousSun.copy(sun.position);
      } finally {
        renderer.setRenderTarget(previous);
        stage.overrideMaterial = override;
        renderer.shadowMap.enabled = shadows;
      }
    }
  };
}
