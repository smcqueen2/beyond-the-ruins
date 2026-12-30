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

// carvedPanel emits the floor, a side and an end before the other rims
// and pellets. Keep the dimensions local to each carving when detail()
// combines the stonework. Heights and widths here are half-spans in metres.
export function panelSeats(scene) {
  const seats = new Map();
  const portal = scene.getObjectByName('Romanesque south gateway');
  for (const panel of portal.getObjectsByProperty('name', 'Recess and pellet rib')) {
    const [floor, side, end] = panel.children;
    for (const part of [floor, side, end]) part.geometry.computeBoundingBox();
    const g = floor.geometry;
    const x = Math.abs(side.position.x) - side.geometry.boundingBox.max.x;
    const y = Math.abs(end.position.y) - end.geometry.boundingBox.max.y;
    const depth = side.position.z + side.geometry.boundingBox.max.z - floor.position.z - g.boundingBox.max.z;
    // A quarter-millimetre unit keeps both margins in two bytes per vertex.
    const span = new Uint8Array(2 * g.attributes.position.count);
    for (let i = 0; i < span.length; i += 2) {
      span[i] = Math.round(x * 4000);
      span[i+1] = Math.round(y * 4000);
    }
    g.setAttribute('panelSpan', new T.BufferAttribute(span, 2));
    seats.set(floor.material, depth);
  }
  return seats;
}

const { clearWidth, rise, outerRadius, outerRing, spring, threshold, depth, recess } = gate;
const radius = ((clearWidth / 2) ** 2 + rise ** 2) / (2 * rise);
const surround = new T.Vector4(outerRadius, outerRing, spring, depth / 2);
const gateInner = new T.Vector4(clearWidth / 2, radius, radius - rise, recess);
const plan = new T.Vector4(...gate.position, Math.cos(gate.angle), Math.sin(gate.angle));

// The standard shadow bias is comparable to the depth of the recess.
// Test the ray through the modelled opening on the panel floors only.
// Use the original extrusion UVs, which retain the local 2.7 m scale.
export function panelContact(shader, depth) {
  shader.uniforms.panelDepth = { value: depth };
  shader.vertexShader = 'attribute vec2 panelSpan; varying vec2 halfPanel;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhalfPanel = panelSpan / 4000.;');
  shader.fragmentShader = 'uniform float panelDepth; varying vec2 halfPanel;\n' +
    shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      {
        vec2 seat = clamp(2.7*vMapUv,-halfPanel,halfPanel);
        // Approximate the cosine-weighted sky visible through a rectangle
        // by the product of the two perpendicular openings.
        vec4 gap = vec4(halfPanel-seat,halfPanel+seat);
        vec4 openSide = gap*inversesqrt(gap*gap+panelDepth*panelDepth);
        vec2 sky = .5*(openSide.xy+openSide.zw);
        reflectedLight.indirectDiffuse *= sky.x*sky.y;
        reflectedLight.indirectSpecular *= sky.x*sky.y;
        #if NUM_DIR_LIGHTS > 0
          // The panel axes follow the segmental arch and turn through a
          // right angle at each jamb. Only the key light casts this shadow.
          mat2 toGate = mat2(gatePlan.zw,-gatePlan.w,gatePlan.z);
          vec2 atGate = toGate * (stonePosition.xz-gatePlan.xy);
          float level = stonePosition.y - ${threshold.toFixed(5)} - gateOuter.z;
          vec2 axis = level>0. ? normalize(vec2(atGate.x,level+gateInner.z)) : vec2(-sign(atGate.x),0.);
          vec3 sun = directionalLights[0].direction*mat3(viewMatrix);
          vec2 ray = toGate * sun.xz;
          vec2 offset = panelDepth*vec2(ray.x,sun.y)/max(.03,ray.y);
          vec2 shift = vec2(dot(vec2(axis.y,-axis.x),offset),dot(axis,offset));
          vec2 band = max(vec2(.003),1.35*fwidth(vMapUv));
          vec2 visible = smoothstep(-band,band,halfPanel-abs(seat+shift));
          reflectedLight.directDiffuse *= visible.x*visible.y;
          reflectedLight.directSpecular *= visible.x*visible.y;
        #endif
      }
    `);
}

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
