import * as THREE from "three";
import plan from "./Layout.json";
import { northGateFrame } from "./north-east-gate.js";

const packed = Uint8Array.from(atob(GROUND), char => char.charCodeAt(0));
const data = new DataView(packed.buffer);
const integer = index => data.getInt16(2 * index, true);
const columns = integer(0);
const rows = integer(1);
const east = Array.from({ length: columns }, (_, i) => integer(2 + i) / 2);
const north = Array.from({ length: rows }, (_, i) => integer(2 + columns + i) / 2);
const sample = (column, row) => integer(2 + columns + rows + column + row * columns) / 100;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

function interval(axis, value) {
  let low = 0;
  let high = axis.length - 1;
  while (high - low > 1) {
    const middle = (high + low) >> 1;
    if (axis[middle] <= value) low = middle;
    else high = middle;
  }
  return [low, clamp((value - axis[low]) / (axis[high] - axis[low]), 0, 1)];
}

function triangleHeight(a, b, lowerLeft, lowerRight, upperLeft, upperRight) {
  if (a + b <= 1) return (1 - a - b) * lowerLeft + a * lowerRight + b * upperLeft;
  return (a + b - 1) * upperRight + (1 - a) * upperLeft + (1 - b) * lowerRight;
}

export function groundHeight(x, n) {
  const [i, a] = interval(east, x);
  const [j, b] = interval(north, n);
  return triangleHeight(a, b, sample(i, j), sample(i + 1, j), sample(i, j + 1), sample(i + 1, j + 1));
}

const gate = plan.gates.northeast;
const [gateE, gateN] = gate.center;
const [gateEast, gateNorth] = northGateFrame(gate);
const gateUnderfloor = groundHeight(gateE, gateN) - .17;
const { center: [keepE, keepN], size: [keepWidth, keepDepth], angle } = plan.buildings.keep;
const turn = THREE.MathUtils.degToRad(angle);
const keepCos = Math.cos(turn), keepSin = Math.sin(turn);
const undercroftGround = groundHeight(keepE, keepN) - .66;

function displayedHeight(x, n) {
  const u = (x - keepE) * keepCos + (n - keepN) * keepSin;
  const v = (x - keepE) * keepSin - (n - keepN) * keepCos;
  const interior = Math.abs(u) < keepWidth / 2 - .38 && Math.abs(v) < keepDepth / 2 - .38;
  const gateSide = Math.abs((x - gateE) * -gateNorth + (n - gateN) * gateEast);
  const gateAxis = (x - gateE) * gateEast + (n - gateN) * gateNorth;
  const side = 1 - smoothstep(gateSide, 1.38, 2.58);
  const approach = smoothstep(gateAxis, -gate.depth / 2 - 3.1, -gate.depth / 2 - .68) *
    (1 - smoothstep(gateAxis, gate.depth / 2, gate.depth / 2 + .55));
  const measured = groundHeight(x, n);
  const surface = lerp(measured, Math.min(measured, gateUnderfloor), side * approach);
  return interior ? Math.min(surface, undercroftGround) : surface;
}

// Subdivide the detailed part of the existing LiDAR mesh without importing
// extra heights. Both placements and the rendered mesh use these same faces.
function refine(axis, lo, hi) {
  return axis.flatMap((value, i) => value >= lo && axis[i + 1] <= hi
    ? [value, (value + axis[i + 1]) * .5] : [value]);
}
const groundEast = refine(east, -62, 75);
const groundNorth = refine(north, -40, 24);
const stride = groundEast.length;
const heights = new Float32Array(groundNorth.flatMap(n => groundEast.map(e => displayedHeight(e, n))));

export function surfaceHeight(x, n) {
  const [i, a] = interval(groundEast, x);
  const [j, b] = interval(groundNorth, n);
  const k = j * stride + i;
  return triangleHeight(a, b, heights[k], heights[k + 1], heights[k + stride], heights[k + stride + 1]);
}

const serviceTrack = [[-20, 4.6], [-18, 1.3], [-17, -1.2]];
const hallTrack = [[38, -14.5], [40, -18.3], [45.8, -20.3], [49.9, -17.8]];
const routes = [plan.approach, ...plan.paths, hallTrack, serviceTrack];
function segments(lines) {
  return lines.flatMap(line => line.slice(1).map(([x, n], i) => {
    const [e, y] = line[i];
    const dx = x - e, dn = n - y;
    return [e, y, dx, dn, 1 / (dx * dx + dn * dn)];
  }));
}
const paths = segments(routes);
const walls = segments(plan.curtains.map(curtain => curtain.line));
const footprints = Object.values(plan.buildings).map(({ center, size, angle }) => [
  ...center, size[0] / 2, size[1] / 2, Math.cos(THREE.MathUtils.degToRad(angle)), Math.sin(THREE.MathUtils.degToRad(angle)),
]);

function distanceSquared(x, n, lines) {
  let nearest = Infinity;
  for (const [e, y, dx, dn, norm] of lines) {
    const t = clamp(((x - e) * dx + (n - y) * dn) * norm, 0, 1);
    nearest = Math.min(nearest, (x - e - t * dx) ** 2 + (n - y - t * dn) ** 2);
  }
  return nearest;
}

export function insideFabric(x, n, margin = .55) {
  if (distanceSquared(x, n, walls) < (1 + margin) ** 2) return true;
  for (const [e, y, w, d, cos, sin] of footprints) {
    const u = (x - e) * cos + (n - y) * sin;
    const v = -(x - e) * sin + (n - y) * cos;
    if (Math.abs(u) < w + margin && Math.abs(v) < d + margin) return true;
  }
  for (const { center: [e, y], depth, outward: [dx, dn], flanks: [left, right] } of Object.values(plan.gates)) {
    const along = (x - e) * dx + (n - y) * dn;
    const across = (x - e) * -dn + (n - y) * dx;
    if (Math.abs(along) < depth / 2 + margin && across > left - margin && across < right + margin) return true;
  }
  return false;
}

export function terrainStyle(x, n, height = surfaceHeight(x, n)) {
  const reach = 1 - Math.max(smoothstep(Math.abs(x - 5), 71, 88), smoothstep(Math.abs(n + 5), 39, 57));
  if (reach <= 0) return [0, .15, 0];
  const width = 1.65 + .25 * Math.sin(.24 * x + .17 * n) + .16 * Math.sin(1.42 * x - 1.9 * n);
  const along = Math.sqrt(distanceSquared(x, n, paths));
  const contact = 1 - smoothstep(Math.sqrt(distanceSquared(x, n, walls)), .65, 3.40);
  const wet = clamp(.17 + .18 * Math.sin(.13 * x + .19 * n) + .12 * Math.cos(.44 * n) +
    (1 - smoothstep(height, .15, 3.1)) * .47 + contact * .22, 0, 1);
  const slope = Math.abs(groundHeight(x + .48, n) - groundHeight(x - .48, n)) +
    Math.abs(groundHeight(x, n + .48) - groundHeight(x, n - .48));
  const bare = smoothstep(slope, .68, 1.96) * .34;
  return [Math.max(bare, 1 - smoothstep(along, width * .52, width + .52)) * reach,
    lerp(.15, wet, reach), contact * reach];
}

export function landscape(maps) {
  const positions = [], indices = [], uv = [], profiles = [];
  for (let j = 0; j < groundNorth.length; j++) {
    for (let i = 0; i < stride; i++) {
      const x = groundEast[i], n = groundNorth[j], k = j * stride + i;
      positions.push(x, heights[k], -n);
      uv.push(x / 5, n / 5);
      if (maps) profiles.push(...terrainStyle(x, n, heights[k]));
      if (i + 1 < stride && j + 1 < groundNorth.length) indices.push(k, k + 1, k + stride, k + 1, k + 1 + stride, k + stride);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshStandardMaterial({ map: maps?.grass ?? null, roughness: .96 });
  if (maps) {
    geometry.setAttribute("groundStyle", new THREE.Float32BufferAttribute(profiles, 3));
    geometry.computeVertexNormals();
    material.customProgramCacheKey = () => "coity-ground-surfaces";
    material.onBeforeCompile = shader => {
      shader.uniforms.earthMap = { value: maps.dirt };
      shader.uniforms.fineGrain = { value: maps.mineral ?? maps.grain };
      shader.vertexShader = "attribute vec3 groundStyle; varying vec3 style; varying vec2 fieldUv;\n" +
        shader.vertexShader.replace("#include <begin_vertex>",
          "#include <begin_vertex>\n style = groundStyle; fieldUv = position.xz;");
      shader.fragmentShader = "uniform sampler2D earthMap, fineGrain; varying vec3 style; varying vec2 fieldUv;\n" +
        shader.fragmentShader.replace("#include <map_fragment>", `
          vec2 q = fieldUv;
          vec2 skew = vec2(.73*q.x-.68*q.y, .68*q.x+.73*q.y);
          float field = texture2D(map,q*.009).g;
          float tufts = texture2D(map,skew*.067).r;
          float tuft = texture2D(fineGrain,q*.21).r;
          vec3 sward = texture2D(map,skew*.37).rgb;
          vec3 gravel = texture2D(earthMap,q*.45).rgb;
          float grit = texture2D(earthMap,skew*.135).r;
          float fines = texture2D(fineGrain,skew*.69).r;
          float dry = smoothstep(.12,.66,.61*tufts+.47*field+.49*tuft-.21*style.y);
          vec3 turf = sward*mix(vec3(.168,.406,.230),vec3(.75,.79,.52),dry);
          turf *= clamp(.34+1.04*field+.87*tuft,.46,1.19);
          // Break the fine repeating grain into broader patches on the
          // far slopes. Sample the same map across tens of metres here.
          float fieldEdge = texture2D(fineGrain,skew*.0042+.027*tufts).r;
          float cover = smoothstep(.22,.55,fieldEdge);
          float fallow = smoothstep(42.,132.,length(q*vec2(.87,1.28)));
          turf *= mix(vec3(1.),mix(vec3(.41,.58,.71),vec3(1.17,1.04,.82),cover),fallow);
          // Irregular scuffed edges, with two shallow wheel tracks on the
          // west approach fading out beneath the gate, in survey metres.
          float centre = q.y + mix(10.4,7.8,clamp((q.x+61.)/16.,0.,1.)) - .047*max(q.x+45.,0.);
          float run = smoothstep(-62.,-56.,q.x)*(1.-smoothstep(-39.,-32.,q.x));
          float wheel = abs(abs(centre+.24*(tuft-.36)+.09*(fines-.36))-.72);
          float rut = run*(1.-smoothstep(.038,.227,wheel))*clamp(.74+2.7*(fines-.36),.18,1.);
          float crown = run*(1.-smoothstep(.09,.56,abs(centre)));
          float track = style.x+.54*sward.r+gravel.r+grit+.59*tufts-.51;
          float scour = .96*(tuft-.36)+.71*(fines-.36);
          float path = smoothstep(.25,.69,track+scour-.31*crown);
          path = max(path,rut*.95);
          // Compacted silt in the wheel lines, paler crushed stone thrown
          // to either side. Keep the earth texture attached to the slope.
          float silt = smoothstep(.36,.86,style.x+scour*.64+.43*rut);
          vec3 gritColour = gravel*vec3(1.49,1.69,1.89);
          vec3 earth = mix(gritColour,vec3(.197,.143,.094),.42*silt);
          earth *= (.71+1.40*grit+1.06*(fines-.36))*(1.-.36*rut);
          float contact = 1.-.29*style.y-.46*style.z;
          diffuseColor.rgb *= mix(turf,earth,path)*max(.34,contact);
        `).replace("#include <roughnessmap_fragment>", `
          #include <roughnessmap_fragment>
          roughnessFactor *= 1. - .29*style.y*path - .39*rut*silt;
        `).replace("#include <normal_fragment_maps>", `
          float height = mix(.031*sward.g,.025*gravel.r+.009*fines-.028*rut-.008,path);
          vec2 bump = vec2(dFdx(height),dFdy(height))/
            max(vec2(.002),vec2(length(dFdx(q)),length(dFdy(q))));
          normal = normalize(normal - normalize(dFdx(-vViewPosition))*clamp(bump.x,-.28,.28)
                                    - normalize(dFdy(-vViewPosition))*clamp(bump.y,-.28,.28));
        `);
    };
  }
  const ground = new THREE.Mesh(geometry, material);
  ground.name = "C09 · SS9281 ground with interpreted surface finish";
  ground.receiveShadow = true;
  return ground;
}
