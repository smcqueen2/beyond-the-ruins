// Reuse the water clock so an idle, paused or reduced-motion tour never
// needs a frame for the vegetation. Both layers sample the same passing
// front, with faster, shorter ripples over the grass.
const gust = /* glsl */ `
  uniform float plantSeconds, plantStrength;
  vec3 sway(vec2 p, float speed) {
    float phase = 1.42*plantSeconds - dot(p,vec2(.041,.23));
    float ripple = speed*plantSeconds - dot(p,vec2(.77,1.68));
    float roll = .34+.36*sin(phase)+.17*sin(2.14*phase+.29*p.x);
    vec2 air = vec2(.74*roll+.18*sin(ripple),roll+.13*cos(.73*ripple));
    return plantStrength*vec3(air.x,-.1*dot(air,air),air.y);
  }
`

const tips = /* glsl */ `
  // Every spray pivots around its own fixed fork. Transform the gust
  // back into spray space, including Newport's non-uniform scaling.
  mat3 axes = mat3(instanceMatrix);
  vec3 size2 = vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
  float reach = dot(uv-.5,vec2(.085,.107));
  vec3 motion = sway(instanceMatrix[3].xz,3.17)*reach;
  transformed += (motion*axes)/max(vec3(.001),size2);
`

function animated(material,time,wind,canopy) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+(canopy ? '-sprays' : '-blades')
  material.onBeforeCompile = function(shader,renderer) {
    before.call(this,shader,renderer)
    shader.uniforms.plantSeconds = time
    shader.uniforms.plantStrength = {value:wind}
    const motion = canopy ? tips : 'transformed += .18*plantBend*sway(position.xz,4.73);'
    shader.vertexShader = gust+(canopy ? '' : 'attribute float plantBend;\n')+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+motion)
  }
}

export function movePlants(grass,canopy,time,wind = .85) {
  if (grass) animated(grass,time,wind,false)
  // Only the edges turn in the breeze. Keep the cached shadow at rest,
  // like the fixed trunk and contact shade beneath it.
  if (canopy) animated(canopy.material,time,wind,true)
}
