import * as T from 'three';
import { gate } from './site.js';

// The custom battered plinths have no texture coordinates. Project in the
// local frame of each section. The Z terms give both the returns and the
// horizontal ledges real area, including where the cap shares vertices.
export function bedCoordinates(geometry) {
  if (geometry.attributes.uv) return;
  const p = geometry.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    uv.setXY(i, .89 * p.getX(i) + .64 * z, .89 * p.getY(i) - .52 * z);
  }
  geometry.setAttribute('uv', uv);
}

// The two unbevelled arch walls and their courses receive contact. Exclude
// the carved stones themselves, as well as the paving and the ward face.
export function portalBeds(scene) {
  const receivers = new Set();
  for (const child of scene.getObjectByName('Romanesque south gateway').children) {
    if (!child.isMesh) continue;
    if (child.material.vertexColors || child.geometry.parameters?.options?.bevelEnabled === false) {
      receivers.add(child.material);
    }
  }
  return receivers;
}

const { clearWidth, rise, outerRadius, outerRing, spring, threshold, depth, recess } = gate;
const radius = ((clearWidth / 2) ** 2 + rise ** 2) / (2 * rise);
const surround = new T.Vector4(outerRadius, outerRing, spring, depth / 2);
const gateInner = new T.Vector4(clearWidth / 2, radius, radius - rise, recess);
const plan = new T.Vector4(...gate.position, Math.cos(gate.angle), Math.sin(gate.angle));

// Approximate the sky cut off by projecting dressings within a few
// centimetres of a bed. The two orders are at different depths. Use the
// shaft and capital profiles in architecture.js, leaving direct light alone.
export function portalContact(shader, receiver) {
  shader.uniforms.gateBed = { value: receiver };
  shader.uniforms.gatePlan = { value: plan };
  shader.uniforms.gateOuter = { value: surround };
  shader.uniforms.gateInner = { value: gateInner };
  shader.fragmentShader =
    'uniform bool gateBed; uniform vec4 gatePlan, gateOuter, gateInner;\n' +
    shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      if (gateBed) {
        vec2 face = mat2(gatePlan.zw,-gatePlan.w,gatePlan.z) * (stonePosition.xz-gatePlan.xy);
        float x = abs(face.x), h = stonePosition.y - ${threshold.toFixed(5)};
        float y = h-gateOuter.z, z = face.y-gateOuter.w;
        float extent = gateOuter.x+gateOuter.y+.15;
        if (x < extent && h > -.12 && y < extent && z > -gateInner.w-.14 && z < .12) {
          // Round order, shafts, and slightly wider base and capital.
          float dx = abs(x-(gateOuter.x-.025));
          float post = length(vec2(dx,z+.038)) - (.08+.014*clamp(-y/gateOuter.z,0.,1.));
          float shaft = max(post, max(.19-h,y+.21));
          float base = max(dx-.157,abs(h-.086)-.086);
          float cap = max(dx-.143,abs(y+.103)-.084);
          float block = max(min(base,cap),abs(z+.036)-.144);
          float hoop = abs(length(vec2(x,y))-(gateOuter.x+.008+.5*gateOuter.y))-.5*gateOuter.y;
          float ring = max(max(hoop,-y),abs(z)-.044);
          float outerBed = min(shaft,min(block,ring));

          // The decorated jamb and segmental arch sit in the recess.
          float jamb = max(abs(x-(gateInner.x+.119))-.113, max(.115-h,y+.06));
          float head = abs(length(vec2(x,y+gateInner.z))-(gateInner.y+.114))-.105;
          float stop = ((x-gateInner.x)*gateInner.z-y*gateInner.x)/gateInner.y;
          float innerBed = max(min(jamb,max(head,stop)),abs(z+gateInner.w)-.045);
          float gap = min(outerBed,innerBed);
          float cover = .25*(1.-smoothstep(-.01,.094,gap))+.19*(1.-smoothstep(0.,.036,gap));
          reflectedLight.indirectDiffuse *= 1.-cover;
        }
      }
    `);
}
