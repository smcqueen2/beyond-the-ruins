import * as THREE from "three";

// Remap the panorama's longitude and solar altitude while keeping its
// horizon level. The brightest cloud opening follows the live sun direction.
export function coitySky(texture) {
  const uniforms = {
    panorama: { value: texture },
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
      void main() {
        vec3 q = normalize(ray);
        float bearing = atan(q.z,q.x);
        float sunBearing = atan(sunDirection.z,sunDirection.x);
        float solarAltitude = max(.20,asin(sunDirection.y));
        float altitude = asin(q.y);
        float imageSun = 1.01;
        float imageAltitude = altitude;
        if (altitude >= 0.) {
          imageAltitude = altitude < solarAltitude ? altitude * imageSun / solarAltitude :
            mix(imageSun,1.570796,(altitude - solarAltitude)/(1.570796-solarAltitude));
        }
        vec2 uv = vec2(fract(.60 + (bearing-sunBearing)/6.283185),.5+imageAltitude/3.141593);
        vec3 sky = texture2D(panorama,uv).rgb;
        float neutral = dot(sky,vec3(.2126,.7152,.0722));
        sky = mix(sky,mix(vec3(.43,.51,.57),vec3(neutral),.42),overcast);
        const vec3 haze = vec3(.47,.53,.53);
        sky = mix(haze,sky,smoothstep(-.08,.16,altitude));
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
