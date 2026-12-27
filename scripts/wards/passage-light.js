import * as T from 'three'

// Adapt to the place the eye is entering. A single roof sample at the
// camera misses the darkest view of a tunnel, just outside its entrance.
// The weights refer to distances in metres along the direction of travel.
// No frame history, so skips, replays and still images match.
export function meter(camera,cover){
  const dir=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion)
  const eye=camera.position,p=eye.clone()
  const sample=d=>cover(p.copy(eye).addScaledVector(dir,d))
  const here=sample(0)
  const ahead=.31*sample(2.2)+.32*sample(4.7)+.25*sample(8.7)+.12*sample(13)
  // A sloping roof seen from above is not a passage. Avoid brightening
  // the front of a wall when it is already fully exposed to the sun.
  const level=1-T.MathUtils.smoothstep(Math.abs(dir.y),.21,.61)
  const inside=Math.max(here,ahead*level)
  return {here,inside}
}

export function passageLight(modest){
  const shelter={value:0}
  return {
    uniforms:{shelter},
    set(amount){shelter.value=amount},
    // The packed shadow map already includes the moving doors. Integrate
    // single scattering only in sunlit air before the first solid surface.
    // Work in metres, with sample spacing independent of the far plane.
    shader(fast){
      const steps=fast||modest?6:14
      return `
        uniform float shelter;
        vec3 interior(vec3 colour,vec3 p,float noise){
          if(shelter<.001)return colour;
          float y=dot(colour,vec3(.21,.72,.07));
          float adapt=.044/(.039+y)*(1.-.74*smoothstep(7.,25.,length(p)));
          colour*=1.+shelter*adapt;
          float lengthM=min(18.,length(p));
          if(beam<=.001||lengthM<=.05)return colour;
          vec3 dir=mat3(fromView)*normalize(p);
          vec3 start=(toSun*fromView[3]).xyz;
          vec3 along=(toSun*vec4(dir,0.)).xyz;
          float sum=0.;
          for(int i=0;i<${steps};i++){
            float t=lengthM*(float(i)+.28+noise*.44)/${steps}.;
            vec3 at=start+t*along;
            vec3 bound=abs(at-.5);
            if(max(max(bound.x,bound.y),bound.z)<.499){
              float z=unpackRGBAToDepth(texture2D(shadow,at.xy));
              sum+=smoothstep(-.0002,.0002,z-at.z)*(1.-smoothstep(8.,18.,t));
            }
          }
          float key=max(dot(dir,sunward),0.);
          float flux=beam*lengthM*sum/${steps}.*(.55+1.45*key*key*key);
          return colour+shelter*vec3(.00187,.00158,.00123)*flux;
        }
      `
    }
  }
}
