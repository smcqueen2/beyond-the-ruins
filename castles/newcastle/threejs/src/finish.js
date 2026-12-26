import * as T from 'three';
import { gate, gateOffset, gatePoint, groundCover, height, point, towerAngle } from './site.js';
import layout from './Layout.json';

const { smoothstep, clamp } = T.MathUtils;
const towers = layout.plan.towers.map(t => ({
  ...t, origin: point(t.centre), c: Math.cos(towerAngle(t)), s: Math.sin(towerAngle(t)),
}));
const walls = layout.plan.curtain.flatMap((line, chain) => line.slice(1).map((p, i) => {
  const [x, z] = point(line[i]), [endX, endZ] = point(p);
  const length = Math.hypot(endX - x, endZ - z);
  const bluff = !chain && layout.plan.bluffCurtain.find(edge => edge.edge === i);
  const mid = height((x + endX) / 2, (z + endZ) / 2);
  const head = bluff ? bluff.shoulder : Math.min(mid + 1.2, line[i][2] - .2);
  const foot = Math.min(height(x, z), height(endX, endZ), mid) - 1.62;
  return { x, z, length, head, foot, c: (endX - x) / length, s: (endZ - z) / length,
    projection: bluff ? bluff.projection : chain === 2 ? .2 : .94 };
}));

// A soft contact mask for the turf. Use the local batter at the sampled
// elevation. Measuring only to the centre lines misses the tower corners.
export function toWall(x, y, z) {
  let distance = 10;
  for (const wall of walls) {
    const u = (x-wall.x)*wall.c + (z-wall.z)*wall.s;
    const v = (z-wall.z)*wall.c - (x-wall.x)*wall.s;
    const outside = wall.projection * clamp((wall.head-y)/(wall.head-wall.foot), 0, 1);
    distance = Math.min(distance, Math.max(-u, u-wall.length, -v-.98, v-.98-outside));
  }
  for (const t of towers) {
    const dx = x-t.origin[0], dz = z-t.origin[1];
    const u = dx*t.c - dz*t.s, v = dx*t.s + dz*t.c;
    const slope = b => b.projection * clamp((b.head-y)/(b.head-b.foot), 0, 1);
    const outer = t.batter ? slope(t.batter) :
      t.batterProjection * clamp((t.batterHead-y)/(t.batterHead-t.batterFoot), 0, 1);
    const east = t.wardBatter ? slope(t.wardBatter) : outer;
    distance = Math.min(distance, Math.max(Math.max(-u-outer,u-east) - t.width/2,
      Math.max(-v-(t.batter ? outer : 0),v-outer) - t.length/2));
  }
  const [u,v] = gateOffset(x,z);
  return Math.min(distance, Math.max(gate.clearWidth/2-Math.abs(u), Math.abs(u)-gate.span/2, Math.abs(v)-gate.depth/2));
}

// Worn branches meet the two actual chamber openings. A softer, broader
// patch in the middle reads as working ground, fading into grass at the edge.
export function yardWear(x,z) {
  const strip = (u,v,a,b) => {
    const dx=a-u, dz=b-v, t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz), 0, 1);
    return Math.hypot(x-u-t*dx,z-v-t*dz);
  };
  const track = Math.min(strip(-5,-4.15,-1.45,-7.1), strip(-11.9,-20.5,-19.55,-28.45));
  const court = Math.hypot((x+3.2)*.75, (z+14)*.54);
  return Math.max(1-smoothstep(track,.24,1.43), .72*(1-smoothstep(court,2.8,6.3)));
}

// Sample the surveyed grade (including the illustrative gate ramp) at 0.5 m.
// This is a surface finish only. The bake still sees the original stone proxy.
function gradeTexture() {
  const size = 161;
  const data = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    data[z * size + x] = T.MathUtils.clamp(Math.round((height(x / 2 - 40, z / 2 - 40) + 16) * 10), 0, 255);
  }
  const map = new T.DataTexture(data, size, size, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Wrap the material callbacks before the light charts clone them. The two
// world-space projections meet across separate lower and upper wall meshes.
export function finish(scene, maps, age) {
  const grade = gradeTexture();
  const materials = new Map();
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.map !== maps.gateStone || mesh.isInstancedMesh) return;
    const rough = /^(gateRubble|gatePlinth|exposedCore|rubbleCrown)/.test(mesh.name);
    const m = mesh.material;
    materials.set(m, rough || materials.get(m) || false);
  });
  for (const [m, rough] of materials) {
    const previous = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + '|limestone-v2';
    m.onBeforeCompile = (shader, renderer) => {
      previous.call(m, shader, renderer);
      shader.uniforms.hillGrade = { value: grade };
      shader.uniforms.age = age;
      shader.uniforms.weathering = { value: rough ? 1 : .48 };
      const coords = 'varying vec3 stonePosition;\n';
      shader.vertexShader = coords + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        stonePosition = (modelMatrix * vec4(position, 1.)).xyz;
      `);
      shader.fragmentShader = coords + 'uniform sampler2D hillGrade; uniform float weathering, age;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 p = stonePosition;
          float grade = texture2D(hillGrade, (p.xz * 2. + 80.5) / 161.).r * 25.5 - 16.;
          // Continuous washes across courses and independent grain on each
          // stone. Carry the same pale mineral through adjacent mortar joints.
          float seam = texture2D(map, vec2(.127*p.x+.08*p.z, .19*p.y-.09*p.z)).r;
          float veil = texture2D(map, vec2(.44*p.z-.36*p.x, .117*p.y) + .41 + seam*.059).r;
          float shell = texture2D(poreMap, vec2(.48*p.x+.71*p.z, .81*p.y-.23*p.x) + .12*grain).r;
          float strata = smoothstep(.16, .49, seam*.65 + veil*.22 + grain*.13);
          float chalk = smoothstep(.25, .51, .43*seam + .33*veining + .15*shell + .22*pores);
          float wet = 1. - smoothstep(.04, 1.17, p.y-grade + 1.13*(veil-.31) + .76*(grain-.31));
          float streak = (1.-smoothstep(.17,.34,veil)) * (1.-.61*chalk);
          vec3 beds = mix(vec3(.63,.71,.83), vec3(1.28,1.10,.95), strata);
          beds *= clamp(.93 + 1.09*(grain-.32) + .7*(shell-.29) + .46*chalk, .56, 1.58);
          diffuseColor.rgb *= mix(vec3(1.), beds, weathering);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35,.31,.254)*(.55+.88*shell), .39*chalk*weathering);
          vec3 patina = mix(vec3(.53,.65,.48), vec3(.93,1.,1.12), smoothstep(.12,.46,veil+.31*(grain-.32)));
          diffuseColor.rgb *= mix(vec3(1.), patina, age) * (1.-streak*(.13+.14*age));
          diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.62,.63,.62), vec3(.39,.52,.31), strata), wet);
          diffuseColor.rgb *= mix(.69,1.,smoothstep(-.05,.33,p.y-grade));
        `).replace('#include <normal_fragment_begin>', `
          roughnessFactor = clamp(roughnessFactor + .16*(.5-chalk)*weathering - .19*wet, .55, 1.);
          #include <normal_fragment_begin>
        `).replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          // A shallow flaked surface on top of the photo normal. Compute
          // slope in metres so distant stone stays quiet in motion.
          float chip = (.0024*grain + .0012*shell + .001*pores) * weathering;
          vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
          normal = normalize(normal + sx * clamp(dFdx(chip)/max(.000005,dot(sx,sx)),-31.,31.)
                                    + sy * clamp(dFdy(chip)/max(.000005,dot(sy,sy)),-31.,31.));
        `).replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          reflectedLight.indirectDiffuse *= vec3(.88,.94,1.07);
        `);
    };
  }
  const ground = scene.getObjectByName('2022 LiDAR terrain with illustrative approach');
  const pos = ground.geometry.attributes.position;
  const yard = new Uint8Array(pos.count*2);
  for (let i=0; i<pos.count; i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    if (Math.abs(x)>34 || Math.abs(z)>36) continue;
    yard[i*2] = Math.round(255*(1-smoothstep(toWall(x,pos.getY(i),z),-.05,1.06)));
    yard[i*2+1] = Math.round(255*yardWear(...gateOffset(x,z)));
  }
  ground.geometry.setAttribute('yard', new T.BufferAttribute(yard,2,true));
  const turf = ground.material;
  const original = turf.onBeforeCompile;
  turf.onBeforeCompile = (shader, renderer) => {
    original(shader, renderer);
    shader.uniforms.age = age;
    shader.vertexShader = 'attribute vec2 yard; varying vec2 vYard;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYard = yard;');
    shader.fragmentShader = 'uniform float age; varying vec2 vYard;\n' +
      shader.fragmentShader.replace('float scree =', `
        float fleck = texture2D(map, grainUv * .31 + .24).g;
        float wash = smoothstep(.04,.28, fleck*.64 + clods*.32);
        float scatter = .84*(gravel.r-.19) + .5*(clods-.17) + .22*(wash-.5);
        float route = max(vCover.x,vYard.y*(1.-showComparison));
        wear = smoothstep(.18, .92, route + scatter*min(1.,route*4.)) * (1.-.89*age);
        float gritLine = smoothstep(.57,1.12, vYard.x + scatter);
        wear = max(wear, gritLine*.58);
        float scree =`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float dry = smoothstep(.06,.3, .54*fleck + .38*clods + .12*vCover.z);
      vec3 straw = mix(vec3(1.32,1.94,2.96), vec3(2.95,2.65,2.09), dry);
      diffuseColor.rgb *= mix(straw, vec3(1.29,1.26,1.22), aggregate);
      diffuseColor.rgb *= 1. + .24*(wash-.5) - .46*vYard.x;
      diffuseColor.rgb += vec3(.009,.013,.012)*(1.-aggregate)*(1.-vYard.x);
    `);
  };
}

// Match the displayed terrain triangles near the gate, not just their DTM.
export function surface(x, z) {
  const u = Math.floor(x * 2) / 2, v = Math.floor(z * 2) / 2;
  const a = (x - u) * 2, b = (z - v) * 2;
  const l = height(u, v + .5), r = height(u + .5, v);
  return a + b <= 1 ? (1 - a - b)*height(u, v) + a*r + b*l :
    (a + b - 1)*height(u + .5, v + .5) + (1 - a)*l + (1 - b)*r;
}

export function track(scene) {
  const positions = [], colours = [];
  let seed = 1190;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const dirt = new T.Color('#675342'), pale = new T.Color('#afa188');
  const shadow = new T.Color('#4a5630'), straw = new T.Color('#afb16b');
  const shade = new T.Color();
  function vertex(x, y, z, gain) {
    positions.push(x, y, z);
    colours.push(shade.r*gain, shade.g*gain, shade.b*gain);
  }
  for (let i = 0; i < 5800; i++) {
    const along = random() * 35 - 17;
    if (Math.abs(along) < 1.26) continue;
    const across = .05*Math.max(0, along-6) + .43*Math.min(0, along+3) + (random()-.5)*4.4;
    const {x,z} = gatePoint(across, 0, along);
    const [wear,shelter] = groundCover(x,z);
    if (wear < .04 || shelter > .37 || wear > .92 && random() > .08) continue;
    const angle = random() * Math.PI * 2;
    const y = surface(x,z);
    if (wear < .67 && random() > .33) {
      shade.copy(shadow).lerp(straw, random());
      for (let j = 0; j < 5; j++) {
        const dx = Math.cos(angle+j*2.4), dz = Math.sin(angle+j*2.4);
        const length = .035 + .09 * random() * (1-wear);
        vertex(x-.009*dz, y-.018, z+.009*dx, .41);
        vertex(x+.009*dz, y-.018, z-.009*dx, .43);
        vertex(x+length*dx, y+length*.8, z+length*dz, 1.24);
      }
    } else {
      const size = .012 + .043*random()**2;
      shade.copy(dirt).lerp(pale, random());
      for (let j=0; j<5; j++) {
        vertex(x, y+size*.49, z, 1);
        for (const a of [angle+j*Math.PI*.4,angle+(j+1)*Math.PI*.4]) {
          vertex(x+size*Math.cos(a), y-.012, z+size*.76*Math.sin(a), .62);
        }
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide}));
  mesh.name = 'Grit and flattened grass beside the approach';
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
