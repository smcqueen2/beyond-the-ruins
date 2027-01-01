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
    // The sun's comparison texture includes the moving doors. Integrate
    // single scattering only in sunlit air before the first solid surface.
    // Work in metres, with sample spacing independent of the far plane.
    shader(fast){
      const steps=fast||modest?6:14
      return `
        uniform float shelter;
        vec3 interior(vec3 colour,vec3 p,float noise){
          float y=dot(colour,vec3(.21,.72,.07));
          // Separate shaded stone at an entrance before the eye is under
          // cover. Keep true black, taper out towards daylight and leave
          // the sky and distant terrain alone. No extra texture samples.
          float distanceM=length(p);
          float nearField=1.-smoothstep(32.,52.,distanceM);
          float fill=.014/(.052+max(0.,y))-.08*smoothstep(.42,1.35,y);
          colour*=1.+nearField*fill;
          if(shelter<.001)return colour;
          float adapt=.044/(.039+y)*(1.-.74*smoothstep(7.,25.,distanceM));
          colour*=1.+shelter*adapt;
          float lengthM=min(18.,distanceM);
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
              sum+=texture(shadow,at)*(1.-smoothstep(8.,18.,t));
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
