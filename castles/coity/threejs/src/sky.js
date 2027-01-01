import * as THREE from "three";
import { cloudDrift, driftRay } from "../../../../scripts/cloud-drift.mjs";

// Remap the panorama's longitude and solar altitude while keeping its
// horizon level. The brightest cloud opening follows the live sun direction.
export function coitySky(texture) {
  texture.wrapS = THREE.RepeatWrapping;
  const uniforms = {
    panorama: { value: texture },
    cloudDrift: cloudDrift(),
    sunDirection: { value: new THREE.Vector3() },
    overcast: { value: 0 },
    brightness: { value: .88 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthTest: true, depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform vec3 sunDirection;
      uniform float overcast, brightness;
      varying vec3 ray;
      ${driftRay}
      void main() {
        vec3 q = normalize(ray);
        vec3 sampleDir = cloudRay(q,sunDirection);
        float bearing = atan(sampleDir.z,sampleDir.x);
        float sunBearing = atan(sunDirection.z,sunDirection.x);
        float solarAltitude = max(.20,asin(sunDirection.y));
        float altitude = asin(clamp(sampleDir.y,-1.,1.));
        float imageSun = 1.01;
        float imageAltitude = altitude;
        if (altitude >= 0.) {
          imageAltitude = altitude < solarAltitude ? altitude * imageSun / solarAltitude :
            mix(imageSun,1.570796,(altitude - solarAltitude)/(1.570796-solarAltitude));
        }
        vec2 uv = vec2(.596 + (bearing-sunBearing)/6.283185,.5+imageAltitude/3.141593);
        vec2 dx = dFdx(uv), dy = dFdy(uv);
        dx.x -= floor(dx.x+.5);
        dy.x -= floor(dy.x+.5);
        vec3 sky = textureGrad(panorama,uv,dx,dy).rgb;
        float blue = smoothstep(.02,.14,sky.b-sky.r);
        float toward = max(dot(q,sunDirection),0.);
        sky *= mix(vec3(1.19,1.14,1.06),vec3(.68,.98,1.3),blue);
        sky += vec3(1.,.93,.81)*(.23*pow(toward,26.)+1.92*pow(toward,471.))*(1.-overcast);
        float neutral = dot(sky,vec3(.2126,.7152,.0722));
        sky = mix(sky,mix(vec3(.43,.51,.57),vec3(neutral),.42),overcast);
        vec3 haze = mix(vec3(.43,.52,.61),vec3(.74,.69,.61),pow(toward,4.)*(1.-overcast));
        sky = mix(haze,sky,smoothstep(.005,.186,asin(clamp(q.y,-1.,1.))));
        gl_FragColor = vec4(sky*brightness,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(460, 24, 16), material);
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  return { dome, uniforms };
}
