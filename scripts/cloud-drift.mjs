// One displacement on a horizontal cloud layer at unit height. A gentle
// turn in the wind bounds travel on the single panorama, even on a long
// tour. Evaluate from the existing scene clock so a seek is reproducible.
export function cloudDrift(){
  const value=new Float32Array(2)
  return {value, at(seconds){
    const a=seconds*(2*Math.PI/240)
    value[0]=.126*Math.sin(a)
    value[1]=.081*(Math.cos(a)-1)
  }}
}

export const driftRay=/* glsl */ `
  uniform vec2 cloudDrift;
  vec3 cloudRay(vec3 ray,vec3 sun){
    // Intersect the sightline with the layer, translate that point,
    // and project back to a direction. Multiply through by height to
    // avoid a division at the horizon. Pin the opening around the sun.
    float travel=max(0.,ray.y)*smoothstep(.002,.18,1.-dot(ray,sun));
    return normalize(ray-vec3(cloudDrift.x,0.,cloudDrift.y)*travel);
  }
`
