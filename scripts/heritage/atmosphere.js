import * as T from 'three'
import { daylight } from '../../castles/ogmore/threejs/src/daylight.js'
import { cloudLight } from '../wards/cloud-light.js'

// A local bundle per viewer keeps Ogmore's atmospheric scattering and
// the breaks in the clouds out of the standard heritage materials.
export function skyLight(scene, panorama, approach, matchFog = false) {
  const align = daylight(scene,panorama)
  const dome = scene.getObjectByName('Sky').material
  // Ogmore does its final exposure in a separate post-processing pass.
  // Apply it here on screen, leaving the mirror texture in linear light.
  dome.fragmentShader = dome.fragmentShader.replace(/}\s*$/, `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    ${matchFog ? `
    // The lit materials mix fog after tone mapping. Match their colour
    // conversion at the horizon, even when a doorway lifts exposure.
    vec3 fog = linearToOutputTexel(vec4(air,1.)).rgb;
    fog *= mix(vec3(.91,.96,1.05),vec3(1.38,1.2,1.04),pow(bloom,4.)*(1.-soft));
    gl_FragColor.rgb = mix(fog,gl_FragColor.rgb,smoothstep(.005,.145,d.y));` : ''}
  }`)
  cloudLight(T.ShaderChunk,approach)
  return {align,uniforms:dome.uniforms}
}

// Reflector reverses the eye's right vector. Mirror the horizontal
// principal point too and include a small margin for wave distortion.
// Reuse the still reflection while the water shader moves independently.
export function mirrorView(mobile,time) {
  const lens = new T.PerspectiveCamera(), saved = new T.Matrix4()
  let era,level,stamp
  return (eye,target,dirty,phase,height) => {
    if (!dirty && era===phase && level===height && time.value-stamp<.34 &&
        lens.matrixWorld.equals(eye.matrixWorld) && saved.equals(eye.projectionMatrix)) return
    era = phase
    level = height
    stamp = time.value
    saved.copy(eye.projectionMatrix)
    lens.copy(eye,false)
    const p = lens.projectionMatrix.elements
    p[0] *= .92
    p[5] *= .92
    p[8] *= -.92
    p[9] *= .92
    if (mobile) target.setSize(...(eye.aspect<1 ? [224,384] : [384,224]))
    return lens
  }
}

export const reflectedSky = /* glsl */ `
  uniform float riverSeconds,soft,gain;
  uniform vec3 keyDir,tint,air;
  vec3 cloudReflection(vec3 ray, sampler2D panorama) {
    float turn = atan(ray.z,ray.x)-atan(keyDir.z,keyDir.x);
    float tilt = 1.59*length(keyDir.xz)/max(.15,keyDir.y);
    float rise = atan(max(.001,ray.y)*tilt,length(ray.xz));
    vec3 c = texture2D(panorama,vec2(.596+turn/6.2831853,.5+rise/3.1415926)).rgb;
    float l = dot(c,vec3(.213,.715,.072));
    c = mix(c,vec3(.76,.84,.92)*(.23+.66*l),soft);
    return mix(air,c*tint*gain,smoothstep(.012,.195,ray.y));
  }
`
