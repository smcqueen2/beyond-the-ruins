import * as T from 'three';
import { gate, gateOffset, gatePoint, groundCover, height, point, towerAngle } from './site.js';
import layout from './Layout.json';
import { portalBeds, portalContact, panelSeats, panelContact } from './mortar.js';
import { shade, shelter } from './shelter.js';
import { randomStream } from './habitat.js';
import { rainGround } from '../../../ogmore/threejs/src/rain-ground.js';
import { turfMargin } from '../../../ogmore/threejs/src/turf-margin.js';
import { groundScatter } from '../../../ogmore/threejs/src/ground-scatter.js';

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

// The comparison includes narrow cross walls as well as curved runs.
// Measure out from their individual faces, leaving openings clear.
const traces = layout.plan.footings.flatMap(building => building.runs.flatMap(run => {
  const points = run.axis.map(point);
  return points.slice(1).map(([u,v],i) => {
    const [x,z] = points[i], dx = u-x, dz = v-z, r = run.width/2;
    const grade = height(x,z);
    return {x,z,dx,dz,r, inv:1/(dx*dx+dz*dz),
      top:grade+run.height, rise:height(u,v)-grade,
      left:Math.min(x,u)-r-.65, right:Math.max(x,u)+r+.65,
      first:Math.min(z,v)-r-.65, last:Math.max(z,v)+r+.65};
  });
}));
export function footingContact(x,y,z) {
  let strength = 0;
  for (const t of traces) {
    if (x<t.left || x>t.right || z<t.first || z>t.last) continue;
    const u = x-t.x, v = z-t.z, f = clamp((u*t.dx+v*t.dz)*t.inv,0,1);
    const distance = Math.hypot(u-f*t.dx,v-f*t.dz)-t.r;
    // The southeast return dips below the sampled ground. Follow
    // the same end grades as foundations() so buried courses leave no stripe.
    const exposed = smoothstep(t.top+f*t.rise-y,.01,.16);
    strength = Math.max(strength, exposed*(1-smoothstep(distance,-.31,.65)));
  }
  return strength;
}

// Keep the recorded eastern foundations clear. The straight section of
// the east batter faces across the gate axis. Plant beyond its widest toe
// and avoid the two mitred returns in both the core and facing views.
const east = layout.plan.bluffCurtain.find(profile => profile.side === 'east');
const limits = layout.plan.curtain[0].slice(east.edge,east.edge+2).map(p=>gateOffset(...point(p)));
export const bluff = {
  toe: limits[0][0]+gate.depth/2+east.projection,
  start: limits[1][1]+2.3,
  end: limits[0][1]-2.3,
};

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

// Seamless variations at several scales. Generate once, including mipmaps,
// so a distant hillside does not shimmer and no asset download is needed.
function mottling() {
  const n = 256, tile = new Float32Array(n*n);
  const rand = randomStream(8863);
  for (let cells = 8; cells <= n; cells *= 2) {
    const values = Float32Array.from({ length: cells*cells }, () => rand() - .5);
    const gain = .68 * (8/cells)**.62;
    for (let y=0; y<n; y++) {
      const v = y*cells/n, j = Math.floor(v), tv = smoothstep(v-j,0,1);
      for (let x=0; x<n; x++) {
        const u=x*cells/n, i=Math.floor(u), tu=smoothstep(u-i,0,1);
        const row = k => (1-tu)*values[k*cells+i] + tu*values[k*cells+(i+1)%cells];
        tile[y*n+x] += ((1-tv)*row(j) + tv*row((j+1)%cells))*gain;
      }
    }
  }
  // Keep the existing low-frequency field and add a fine gravel
  // channel. At the court's scale one texel spans about 2 cm.
  const bytes=new Uint8Array(n*n*2);
  for (let i=0;i<tile.length;i++) {
    bytes[2*i]=Math.round(clamp(tile[i]+.5,0,1)*255);
    bytes[2*i+1]=Math.round(rand()*255);
  }
  const map = new T.DataTexture(bytes,n,n,T.RGFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// A soft penumbra around stationary props, evaluated only at startup.
// Store in world metres so a cask sits on the actual slope as we orbit.
function contactMap(contacts) {
  const size = 512;
  const field = new Uint8Array(size*size);
  for (const [x,z,radius,gain] of contacts) {
    const u=(x+32)*8-.5, v=(z+32)*8-.5, r=radius*8;
    for (let j=Math.max(0,Math.ceil(v-r));j<=v+r && j<size;j++) {
      for (let i=Math.max(0,Math.ceil(u-r));i<=u+r && i<size;i++) {
        const opacity=gain*(1-smoothstep(Math.hypot(i-u,j-v),.13*r,r));
        const p=i+j*size;
        field[p]=Math.max(field[p],Math.round(255*opacity));
      }
    }
  }
  const map = new T.DataTexture(field,size,size,T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The inferred tower tops already have recessed decks. Reuse the ward's
// weathered timber on those two surfaces only. Their metric UVs follow the
// tower frames, but the wall thickness differs on every side.
function deckFinish(completion, wood, drift) {
  for (const {name, width, length, wallDepths} of towers) {
    const upper = completion.children.find(group => group.name.startsWith(name+' '));
    const deck = upper?.children.find(mesh => mesh.geometry?.type === 'BoxGeometry' &&
      mesh.geometry.parameters.width === width - .66 && mesh.geometry.parameters.depth === length - .66);
    if (!deck) continue;
    const {position} = deck.geometry.attributes, edges = [];
    const [south,east,north,west] = wallDepths;
    for (let i=0;i<position.count;i++) {
      const x=position.getX(i), z=position.getZ(i);
      edges.push(width/2-west+x, width/2-east-x, length/2-north+z, length/2-south-z);
    }
    deck.geometry.setAttribute('deckMargin',new T.Float32BufferAttribute(edges,4));
    const m = deck.material;
    m.map = wood;
    m.color.set('#e9dfd3');
    m.onBeforeCompile = shader => {
      shader.uniforms.drift = {value:drift};
      const margin = 'varying vec4 vDeck;\n';
      shader.vertexShader = margin + 'attribute vec4 deckMargin;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeck = deckMargin;');
      shader.fragmentShader = margin + 'uniform sampler2D drift;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          // Skip the three bands of studs in medieval_wood. Take
          // replacement grain along the same boards, preserving their seams.
          float y = fract(1.-vMapUv.y);
          vec3 rows = abs(y-vec3(.110,.466,.803))-vec3(.042,.042,.084);
          float strip = 1.-smoothstep(.016,.030,min(min(rows.x,rows.y),rows.z));
          vec3 clearWood = texture2D(map,vMapUv+vec2(0.,y < .625 ? .491 : .516)).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse*clearWood, strip);
          float edge = min(min(vDeck.x,vDeck.y),min(vDeck.z,vDeck.w));
          float wash = texture2D(drift,vMapUv*.61).r;
          float dry = smoothstep(.01,.16+.32*wash,edge);
          diffuseColor.rgb *= mix(vec3(.47,.51,.45),vec3(.78+.44*wash),dry)
            * (.66+.34*smoothstep(-.01,.08,edge));
        `).replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor-.15*(1.-dry)-.11*smoothstep(.08,.3,diffuseColor.g),.52,.98);
        `).replace('#include <normal_fragment_maps>', `
          #include <normal_fragment_maps>
          // Apply a shallow relief to the repaired wood as well. Sample
          // the same grain as the colour, including the de-studded strips.
          vec3 dx = dFdx(vViewPosition), dy = dFdy(vViewPosition);
          float relief = .0034*diffuseColor.g;
          vec3 fibres = dx*dFdx(relief)/max(.000006,dot(dx,dx))
                      + dy*dFdy(relief)/max(.000006,dot(dy,dy));
          normal = normalize(normal+clamp(fibres,vec3(-.21),vec3(.21)));
        `);
    };
  }
}

// Wrap the material callbacks before the light charts clone them. The two
// world-space projections meet across separate lower and upper wall meshes.
export function finish(scene, maps, today, layers, compact, contacts, lite = false, yardLayer) {
  const age = today.weathering;
  const volume = shelter(scene, layers, today, compact);
  const grade = gradeTexture();
  const drift = mottling();
  deckFinish(layers.completion, maps.bark, drift);
  const contact = contactMap(contacts);
  const treads = new Set(today.stairs.children.map(stone=>stone.material));
  const receivers = portalBeds(scene);
  const seats = panelSeats(scene);
  const materials = new Map();
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.map !== maps.gateStone || mesh.isInstancedMesh) return;
    const rough = /^(gateRubble|gatePlinth|exposedCore|rubbleCrown)/.test(mesh.name);
    const m = mesh.material;
    materials.set(m, rough || materials.get(m) || false);
  });
  for (const [m, rough] of materials) {
    const previous = m.onBeforeCompile, key = m.customProgramCacheKey();
    const depth = seats.get(m);
    m.customProgramCacheKey = () => key + '|limestone-v7' + (depth ? '|panel' : '');
    m.onBeforeCompile = (shader, renderer) => {
      previous.call(m, shader, renderer);
      shader.uniforms.hillGrade = { value: grade };
      shader.uniforms.drift = { value: drift };
      shader.uniforms.age = age;
      shader.uniforms.weathering = { value: rough ? 1 : .48 };
      shader.uniforms.rainfall = { value: treads.has(m) ? .28 : 1 };
      const coords = 'varying vec3 stonePosition;\n';
      shader.vertexShader = coords + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        stonePosition = (modelMatrix * vec4(position, 1.)).xyz;
      `);
      shader.fragmentShader = coords + 'uniform sampler2D hillGrade, drift; uniform float weathering, age, rainfall;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 p = stonePosition;
          float grade = texture2D(hillGrade, (p.xz * 2. + 80.5) / 161.).r * 25.5 - 16.;
          // Continuous washes across courses and independent grain on each
          // stone. Carry the same pale mineral through adjacent mortar joints.
          // Keep the bed approximately level. A steep Z ramp used to
          // drag long diagonal bands across the west tower in both lights.
          float wash = texture2D(drift,vec2(.034*p.x-.055*p.z,.038*p.y+.006*p.z)).r;
          float seam = texture2D(map, vec2(.108*p.x+.124*p.z,.19*p.y-.011*p.z)+.081*(wash-.5)).r;
          float veil = texture2D(map, vec2(.44*p.z-.36*p.x, .117*p.y) + .41 + seam*.059).r;
          float shell = texture2D(poreMap, vec2(.48*p.x+.71*p.z, .81*p.y-.23*p.x) + .12*grain).r;
          float stain = texture2D(drift, vec2(.16*p.x+.12*p.z, .038*p.y-.01*p.z) + vec2(.035*(wash-.5),.05*(veil-.3))).r;
          float strata = smoothstep(.16, .49, seam*.65 + veil*.22 + grain*.13);
          float chalk = smoothstep(.25, .51, .43*seam + .33*veining + .15*shell + .22*pores);
          float wet = rainfall * (1. - smoothstep(.04, 1.17, p.y-grade + 1.13*(veil-.31) + .76*(grain-.31) + 1.6*(stain-.5)));
          float streak = (1.-smoothstep(.17,.34,veil)) * (1.-.61*chalk);
          vec3 beds = mix(vec3(.52,.63,.81), vec3(1.21,1.07,.98), strata);
          beds *= clamp(.93 + 1.09*(grain-.32) + .7*(shell-.29) + .46*chalk, .56, 1.58);
          diffuseColor.rgb *= mix(vec3(1.), beds, weathering);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35,.31,.254)*(.55+.88*shell), .39*chalk*weathering);
          vec3 patina = mix(vec3(.53,.65,.48), vec3(.93,1.,1.12), smoothstep(.12,.46,veil+.31*(grain-.32)));
          diffuseColor.rgb *= mix(vec3(1.), patina, age) * (1.-streak*(.13+.14*age));
          diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.62,.63,.62), vec3(.39,.52,.31), strata), wet);
          diffuseColor.rgb *= mix(.69,1.,smoothstep(-.05,.33,p.y-grade));
          // Rain threads down vertical beds, while exposed, drier stone
          // retains pale mineral islands. Keep the carved arch legible.
          float rain = 1.-smoothstep(.16,.5,.64*stain+.36*wash+.52*(grain-.31));
          float lime = smoothstep(.65, .85, wash*.52 + stain*.48 + .55*(shell-.31) + .27*(grain-.3));
          diffuseColor.rgb *= mix(vec3(1.), vec3(.56,.64,.67), rain*(.53+.47*age)*weathering);
          diffuseColor.rgb *= 1. + (wash-.5)*.66*weathering;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.41,.399,.344), lime*weathering*.49);
          // Keep growth attached to the actual crowns and wet foundations.
          // The age control exposes these as the rebuilt walls recede.
          float ledge = smoothstep(.41,.94,(normalize(vNormal)*mat3(viewMatrix)).y);
          float crown = ledge*smoothstep(.43,1.31,p.y-grade);
          float colony = smoothstep(.32,.65,.62*shell+.39*grain+.38*stain+.19*rain-.14*chalk);
          float moss = age*rainfall*weathering*max(wet,crown)*colony;
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.071,.101,.035)*(.67+1.12*shell),.72*moss);
        `).replace('#include <normal_fragment_begin>', `
          float rainFilm = max(wet,rain*weathering*rainfall*(.54+.46*age));
          roughnessFactor = clamp(roughnessFactor + .16*(.5-chalk)*weathering - .29*rainFilm, .51, 1.);
          #include <normal_fragment_begin>
        `).replace('#include <normal_fragment_maps>', `
          #ifdef USE_NORMALMAP_TANGENTSPACE
            // Normal and crevice response share the registered stone sample.
            vec4 relief = texture2D(normalMap, vNormalMapUv);
            vec3 facets = relief.xyz*2.-1.;
            facets.xy *= normalScale * mix(.51,.84,weathering)*(1.-.33*moss);
            normal = normalize(tbn * facets);
            float recess = (relief.a-.50196) * weathering * .69;
            diffuseColor.rgb *= 1.+clamp(1.16*recess,-.37,.21);
            roughnessFactor = clamp(roughnessFactor-.18*recess, .54, 1.);
          #else
            #include <normal_fragment_maps>
          #endif
          roughnessFactor = mix(roughnessFactor,.97,moss);
          // A shallow flaked surface on top of the photo normal. Compute
          // slope in metres so distant stone stays quiet in motion.
          float chip = (.0024*grain + .0012*shell + .001*pores) * weathering;
          vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
          normal = normalize(normal + sx * clamp(dFdx(chip)/max(.000005,dot(sx,sx)),-31.,31.)
                                    + sy * clamp(dFdy(chip)/max(.000005,dot(sy,sy)),-31.,31.));
        `).replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          reflectedLight.indirectDiffuse *= vec3(.81,.91,1.12);
          #ifdef USE_NORMALMAP_TANGENTSPACE
            // Resolve the sky above each flake separately from the
            // shelter of the whole wall. Use the registered cavity in
            // the normal map and keep the sun and panel shadows intact.
            float lipSky = dot(normal-nonPerturbedNormal,viewMatrix[1].xyz);
            float span = max(dot(sx,sx),dot(sy,sy));
            float split = (1.-smoothstep(.000144,.002304,span))*(1.-.58*moss);
            reflectedLight.indirectDiffuse *= 1.+split*clamp(1.08*lipSky+.74*recess,-.36,.24);
          #endif
        `);
      portalContact(shader, receivers.has(m));
      if (depth) panelContact(shader, depth);
      shade(shader, volume, 'stonePosition');
    };
  }
  const ground = scene.getObjectByName('2022 LiDAR terrain with illustrative approach');
  ground.renderOrder = 2;
  const pos = ground.geometry.attributes.position;
  const yard = new Uint8Array(pos.count*3);
  for (let i=0; i<pos.count; i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    if (Math.abs(x)>34 || Math.abs(z)>36) continue;
    const [u,v]=gateOffset(x,z);
    const face = 1-smoothstep(toWall(x,pos.getY(i),z),-.05,1.06);
    // The hill falls sharply at the bluff. Use the retaining toe rather
    // than the level at the centre line to carry the scree onto the slope.
    const apron = (1-smoothstep(Math.abs(u-bluff.toe),.17,1.55)) *
      smoothstep(Math.min(v-bluff.start,bluff.end-v),-1.5,.45);
    yard[i*3] = Math.round(255*Math.max(face,apron));
    yard[i*3+1] = Math.round(255*yardWear(u,v));
    yard[i*3+2] = Math.round(255*footingContact(x,pos.getY(i),z));
  }
  ground.geometry.setAttribute('yard', new T.BufferAttribute(yard,3,true));
  const turf = ground.material;
  const original = turf.onBeforeCompile;
  turf.onBeforeCompile = (shader, renderer) => {
    original(shader, renderer);
    shader.uniforms.age = age;
    shader.uniforms.drift = {value: drift};
    shader.uniforms.contactMap = {value: contact};
    shader.uniforms.gatePlan = { value: new T.Vector4(...gate.position,Math.cos(gate.angle),Math.sin(gate.angle)) };
    const varyings = 'varying vec3 vYard; varying vec3 hill; varying float vCanopy;\n';
    shader.vertexShader = varyings + 'attribute vec3 yard; attribute float canopy;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYard = yard; hill = position; vCanopy = canopy;');
    shader.fragmentShader = varyings + 'uniform float age; uniform sampler2D drift, contactMap; uniform vec4 gatePlan;\n' +
      shader.fragmentShader.replace('float scree =', `
        float fleck = texture2D(map, grainUv * .31 + .24).g;
        float wash = smoothstep(.04,.28, fleck*.64 + clods*.32);
        float heath = texture2D(drift, hill.xz*.0097 + .71).r;
        float meadow = texture2D(drift, hill.xz*.046 + .12).r;
        vec2 gritField = texture2D(drift, hill.xz*.194).rg;
        float lump = gritField.r;
        float scatter = .55*(gravel.r-.19) + .62*(lump-.5) + .55*(meadow-.5) + .16*(wash-.5);
        vec2 lane = mat2(gatePlan.zw,-gatePlan.w,gatePlan.z) * (hill.xz-gatePlan.xy);
        float mid = max(0.,lane.y-6.)*.032 + min(0.,lane.y+3.)*.424;
        float line = abs(lane.x-mid+.14*(meadow-.5)+.09*(lump-.5));
        float track = (1.-smoothstep(.045,.23,abs(line-.66))) * smoothstep(-12.,-9.,lane.y);
        float route = max(vCover.x,vYard.y*(1.-showComparison));
        wear = smoothstep(.16, .96, route + (scatter-.06)*min(1.,route*4.)) * (1.-.89*age);
        float gritLine = smoothstep(.57,1.12, vYard.x + scatter);
        wear = max(wear, gritLine*.58);
        float scree =`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float dry = smoothstep(.3,.79, .48*heath + .31*meadow + .21*lump + .13*vCover.z + .16*(wash-.5));
      vec3 straw = mix(vec3(.91,1.43,2.91), vec3(2.29,2.24,2.23), dry);
      vec3 trail = vec3(1.24,1.49,1.85)*(1.22+.48*(meadow-.5)+.56*(lump-.5));
      trail *= 1.-.33*track*(1.-age);
      diffuseColor.rgb *= mix(straw, trail, aggregate);
      diffuseColor.rgb *= 1. + .19*(wash-.5) - .46*vYard.x;
      diffuseColor.rgb += vec3(.004,.011,.014)*(1.-aggregate)*(1.-vYard.x);
      diffuseColor.rgb *= 1.-texture2D(contactMap,hill.xz/64.+.5).r*(1.-age)*(1.-showComparison);
      // The foundation photograph cited in the evidence shows warm
      // gravel against darker stone. The original modern floor masks
      // control its extent, and the contact follows the footings toggle.
      if (showComparison>0.) {
        float chip = clamp(2.16*(gritField.g-.5)+.76*(grit.g-.23),-.86,.86);
        float contact = smoothstep(.17,.87,vYard.z+.11*chip+.16*(lump-.5));
        vec3 flecks = vec3(1.49,1.24,1.02)*(1.+.42*chip);
        diffuseColor.rgb *= mix(vec3(1.),flecks,vCover.w*showComparison);
        diffuseColor.rgb *= 1.-vec3(.71,.63,.62)*contact*showComparison;
      }
      roughnessFactor -= .22 * track * wear;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      float dapple = smoothstep(.04,.99,vCanopy*(.95+.68*(lump-.5)+.4*(wash-.5)));
      float beam = 1.-smoothstep(.57,.89,(directionalLights[0].direction * mat3(viewMatrix)).y);
      reflectedLight.directDiffuse *= 1.-.94*dapple*beam;
      reflectedLight.indirectDiffuse *= 1.-.21*dapple*beam;
    `);
    shade(shader, volume, 'hill');
  };
  // Keep the recorded floor areas, threshold flags and tree cover distinct.
  // The current path/yard blend already responds to the reconstruction date.
  rainGround(turf,maps.soilAtlas,{
    soil:'wear', rut:'track*wear', moisture:'.45*(1.-dry)',
    cover:'(1.-vCover.w*showComparison)*smoothstep(1.,1.65,abs(lane.y)+max(abs(lane.x)-1.3,0.))',
    // Only a sliver of open sky is reflected near the tall gate reveals.
    sky:'(.28+.72*smoothstep(1.2,8.6,length(lane)))*(1.-vYard.x*.78)*(1.-vCanopy*.63)*(1.-vCover.y*.67)', lite,
    turfMargin:turfMargin(lite),
  });
  function cover(x,n,y) {
    const z=-n, [u,v]=gateOffset(x,z);
    if (u>2.3 && v<0 || Math.abs(v)<1.4 || toWall(x,y,z)<.16) return 0;
    const wear=Math.max(groundCover(x,z)[0],yardWear(u,v));
    if (wear<.06) return 0;
    // Follow the walker from the ward to the gate. Keep clear of the
    // guard's foot, the wheel rims, vessels and stepladders in the same frame.
    if (v> -14.7 && v< -6.1 && Math.abs(u+5.45-(v+14.2)*3.75/7.6)<.51) return 0;
    if (contacts.some(([e,s,r])=>Math.hypot(x-e,z-s)<r*.87)) return 0;
    return wear<.31 ? -.46 : wear>.87 ? .48 : .82;
  }
  // Sample directional light from the scene, then group the chips and
  // their contacts with the yard so they leave with the medieval traffic.
  const firstChip = scene.children.length;
  groundScatter(scene,ground.geometry,{bounds:[-23,-49,26,21],cover,grain:maps.gateStone,
    seed:1190, density:compact?5:9, lite});
  if (yardLayer) for (const mesh of scene.children.slice(firstChip)) yardLayer.add(mesh);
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
  const dirt = new T.Color('#584733'), pale = new T.Color('#918573');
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
