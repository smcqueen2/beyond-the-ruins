import * as THREE from "three";
import { insideFabric, surfaceHeight, terrainStyle } from "./ground.js";
import { block, drum } from "./masonry.js";

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function buffers() {
  return { position: [], color: [], uv: [], wind: [] };
}

function polygon(batch, points, color, flexibility = 0) {
  for (let i = 1; i < points.length - 1; i++) {
    for (const [x, y, z] of [points[0], points[i], points[i + 1]]) {
      batch.position.push(x, y, z);
      batch.color.push(color.r, color.g, color.b);
      batch.uv.push(x * .42 + y * .78, z * .42 + y * .47);
      batch.wind.push(flexibility * Math.max(0, y - points[0][1] + .1));
    }
  }
}

function mesh(batch, material, name) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(batch.position, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(batch.color, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(batch.uv, 2));
  geometry.setAttribute("flex", new THREE.Float32BufferAttribute(batch.wind, 1));
  geometry.computeVertexNormals();
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.receiveShadow = true;
  return item;
}

function windMaterial(material, clock) {
  material.customProgramCacheKey = () => "coity-leaf-breeze";
  material.onBeforeCompile = shader => {
    shader.uniforms.breezeClock = clock;
    shader.vertexShader = "attribute float flex; uniform float breezeClock;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float pulse = sin(breezeClock*2.6+.18*position.x+.41*position.z);
        float tremor = sin(breezeClock*5.4+.91*position.x+.52*position.y);
        float ease = smoothstep(0.,.38,breezeClock);
        transformed.xz += vec2(.73,.34) * (.32*pulse + .15*tremor + .23) * flex * ease;
      `);
  };
}

function branch(batch, from, to, low, high, color) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a).normalize();
  const side = new THREE.Vector3(1, 0, 0).cross(direction).normalize();
  const cross = direction.clone().cross(side);
  function point(center, radius, t) {
    return center.clone().addScaledVector(side, radius * Math.cos(t))
      .addScaledVector(cross, radius * Math.sin(t)).toArray();
  }
  for (let j = 0; j < 7; j++) {
    const p = j * 2 * Math.PI / 7, q = (j + 1) * 2 * Math.PI / 7;
    polygon(batch, [point(a, low, q), point(b, high, q), point(b, high, p), point(a, low, p)], color);
  }
}

const treeBelts = [
  [-78,26,1.0],[-85,29,1.07],[-92,32,1.14],[-100,33,.89],[-81,-24,.94],[-93,-35,1.18],[-100,-43,1.01],
  [-64,54,.87],[-55,57,1.06],[-46,60,1.07],[-37,64,.95],[-26,61,1.14],[-16,60,.86],[2,65,.94],
  [53,59,.97],[65,52,1.0],[76,46,1.03],[88,38,1.12],[100,31,.78],
  [89,13,.91],[94,15,.71],[96,8,1.02],[101,12,.85],[105,5,1.21],[115,4,.81],[120,8,.74],[113,-19,.90],[122,-26,1.15],
  [93,-62,.87],[76,-65,1.08],[65,-72,1.2],[49,-77,1.04],[37,-83,.92],
];

function addTrees(root, maps, clock, compact) {
  const bark = new THREE.MeshStandardMaterial({ vertexColors: true, map: maps.wood, roughness: .93, side: THREE.DoubleSide });
  const leaves = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, side: THREE.DoubleSide });
  windMaterial(leaves, clock);
  const hues = [0x435a32, 0x4f6435, 0x596f3d, 0x62733f, 0x344c30].map(hex => new THREE.Color(hex));
  const wood = new THREE.Color(0x7e7366);
  const twig = new THREE.Color(0x6e6252);
  const random = seeded(4511);
  const tiles = new Map();
  function tile(e, n) {
    const key = Math.floor(e / 52) + "/" + Math.floor(n / 52);
    if (!tiles.has(key)) tiles.set(key, [buffers(), buffers()]);
    return tiles.get(key);
  }
  function spray(batch, p, axis, breadth, count) {
    for (let j = 0; j < count; j++) {
      const angle = axis + (random() - .5) * Math.PI * 2;
      const sideX = Math.cos(angle), sideZ = Math.sin(angle);
      const ly = (random() - .48) * breadth * 1.12;
      const lx = (random() - .5) * breadth * 1.47;
      const lz = (random() - .5) * breadth * 1.42;
      const [x, y, z] = [p[0] + lx, p[1] + ly, p[2] + lz];
      const length = breadth * (.20 + .28 * random()), half = length * (.32 + .17 * random());
      const rise = (random() - .24) * length * .85;
      const color = hues[Math.floor(random() * hues.length)];
      polygon(batch, [
        [x, y, z],
        [x + sideX * length * .40 - sideZ * half, y + rise * .27, z + sideZ * length * .40 + sideX * half],
        [x + sideX * length, y + rise, z + sideZ * length],
        [x + sideX * length * .53 + sideZ * half, y + rise * .48, z + sideZ * length * .53 - sideX * half],
      ], color, .6);
    }
  }
  for (const [e, n, size] of treeBelts) {
    const [trunks, crown] = tile(e, n);
    const base = surfaceHeight(e, n);
    const height = (6.4 + random() * 2.5) * size;
    const lean = (random() - .5) * .77 * size;
    const trunkA = [e, base - .12, -n], trunkB = [e + lean*.38, base + height*.47, -n+.10];
    const top = [e + lean, base + height*.92, -n+.31];
    branch(trunks, trunkA, trunkB, .31*size, .18*size, wood);
    branch(trunks, trunkB, top, .18*size, .037*size, wood);
    for (let j = 0; j < 5; j++) {
      const a = j * 2 * Math.PI / 5 + random()*.28;
      const x = e + Math.cos(a) * .82*size, z = -n + Math.sin(a) * .82*size;
      branch(trunks, [e, base+.20, -n], [x, surfaceHeight(x,-z)-.055,z], .12*size,.027*size,wood);
    }
    const startAngle = random() * Math.PI * 2;
    const close = Math.hypot(e - 19, n) < 92;
    const branches = compact ? 7 : 10;
    for (let j = 0; j < branches; j++) {
      const a = startAngle + j * 2.399;
      const level = .39 + .47*j/branches;
      const start = [e + lean * level, base + height * level, -n+.2];
      const reach = (2.15 + random()*1.0) * size * Math.sin(Math.PI*(.27 + .057*j));
      const tip = [start[0]+reach*Math.cos(a), start[1]+height*(.11+.045*random()), start[2]+reach*Math.sin(a)];
      branch(trunks, start, tip, (.12-.006*j)*size, .019*size, twig);
      const twigs = compact ? 3 : 5;
      for (let k = 0; k < twigs; k++) {
        const part = .42 + k*.65/twigs;
        const middle = start.map((value, j) => THREE.MathUtils.lerp(value, tip[j],part));
        const side = a + (k%2 ? .92 : -.92);
        const upper = [middle[0]+.75*size*Math.cos(side),middle[1]+(.32+random()*.59)*size,middle[2]+.75*size*Math.sin(side)];
        branch(trunks, middle, upper, .026*size, .008*size, twig);
        spray(crown, upper, side, (1.35 + random()*.73)*size*(compact ? 1.45 : 1), compact ? 19 : close ? 95 : 51);
      }
    }
    spray(crown, top, startAngle, 1.7*size, compact ? 26 : close ? 125 : 75);
  }
  for (const [trunks, crown] of tiles.values()) {
    const woody = mesh(trunks, bark, "Rooted trunks and branches");
    woody.castShadow = !compact;
    const foliage = mesh(crown, leaves, "Broadleaf crowns");
    foliage.castShadow = !compact;
    root.add(woody, foliage);
  }
}

function addUnderstory(root, clock, compact) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .96, side: THREE.DoubleSide,
  });
  windMaterial(material, clock);
  const greens = [0x50663d, 0x657343, 0x6c7849, 0x465935, 0x75794d].map(hex => new THREE.Color(hex));
  const random = seeded(36421);
  for (let tx = -64; tx < 84; tx += 14) {
    for (let tn = -51; tn < 32; tn += 14) {
      const batch = buffers();
      for (let i = 0; i < (compact ? 50 : 140); i++) {
        const x = tx + random()*14, n = tn + random()*14, y = surfaceHeight(x,n);
        const [wear, damp] = terrainStyle(x,n,y);
        const fringe = Math.sin(.26*x+.41*n) * Math.sin(.34*n-.69*x);
        if (wear > .24 || insideFabric(x,n, .71) || random() > .46 + .34*fringe + .36*damp) continue;
        const size = .085 + .27 * damp + random()*.16;
        const blades = size > .30 ? 12 : 7;
        for (let k = 0; k < blades; k++) {
          const a = random()*Math.PI*2;
          const b = .04 + random()*.09;
          const h = size*(.40+.60*random());
          const e = x+Math.cos(a)*b, northing = n+Math.sin(a)*b;
          const floor = surfaceHeight(e,northing)-.023;
          const width = .009 + random()*.014;
          const dx = Math.cos(a), dz = Math.sin(a);
          polygon(batch, [
            [e-dz*width, floor, -northing+dx*width],
            [e+dz*width, floor, -northing-dx*width],
            [e+dx*h*.54, floor+h, -northing+dz*h*.54],
          ], greens[Math.floor(random()*greens.length)], .70);
        }
        if (size > .33 && fringe > .47 && random() > .52) {
          for (let j = 0; j < 30; j++) {
            const a = j*2.399, reach=.09+random()*.22;
            const bx=x+Math.cos(a)*reach, bz=-n+Math.sin(a)*reach, by=y+size*(.29+random()*.67);
            const dx=Math.cos(a)*.08, dz=Math.sin(a)*.08;
            polygon(batch, [[bx-dx,by-.045,bz-dz],[bx+dz*.48,by,bz-dx*.48],[bx+dx,by+.02,bz+dz],
              [bx-dz*.48,by+.018,bz+dx*.48]], greens[(j+i)%greens.length], 1.15);
          }
        }
      }
      if (batch.position.length) root.add(mesh(batch,material,"Grasses and ditch scrub"));
    }
  }
}

function addStones(root, maps) {
  const material = new THREE.MeshStandardMaterial({ map: maps.grain, vertexColors: true, roughness: .91, side: THREE.DoubleSide });
  const batch = buffers();
  const random = seeded(6620);
  const slate = [0x786e61,0x8d8374,0xa19982,0x838070,0x6f7068].map(hex => new THREE.Color(hex));
  function fragment(x,n,w,d,rise) {
    const points = [];
    const a = random()*Math.PI;
    for (let i=0;i<6;i++) {
      const t = a+i*Math.PI/3;
      const e = x+w*Math.cos(t)*(.77+.23*random());
      const north = n+d*Math.sin(t)*(.78+.22*random());
      points.push([e, surfaceHeight(e,north)+rise*(.55+.45*random()), -north]);
    }
    polygon(batch, points.slice().reverse(), slate[Math.floor(random()*slate.length)]);
  }
  // A short, irregular patch near the inner range represents Cadw's recorded paving.
  for (let i=0;i<74;i++) {
    const x = 40.9 + (i%12)*.55+(random()-.5)*.18, n = -18.95 + Math.floor(i/12)*.47+(random()-.5)*.11;
    if (random()>.22 && !insideFabric(x,n,.16)) fragment(x,n,.24,.21,.038);
  }
  const zones = [[-50,8,10,2],[-25,5,13,1.7],[1,-18,2.2,8],[68.5,6.4,5,3],[56.4,-4.2,6,2.4],[24.7,-1.8,7,3]];
  for (const [e,n,w,d] of zones) {
    for (let i=0;i<160;i++) {
      const x=e+(random()-.5)*w, y=n+(random()-.5)*d;
      if (!insideFabric(x,y,.31) && terrainStyle(x,y)[0]>.34)
        fragment(x,y,.035+random()*.067,.028+random()*.063,.017+random()*.03);
    }
  }
  root.add(mesh(batch,material,"Interpreted paving and path gravel"));
}

export function landscapeDetail(maps, compact = false) {
  const group = new THREE.Group();
  group.name = "Landscape planting and path surface details";
  const breeze = { value: 0 };
  addStones(group,maps);
  addTrees(group,maps,breeze,compact);
  addUnderstory(group,breeze,compact);
  return { group, breeze };
}

export function workingMaterials(layer, m) {
  // A timber stack set to the side of the barn door. Its purpose and exact
  // place are illustrative, and it can be hidden or marked independently.
  const x=-13.35, n=.72, height=surfaceHeight(x,n);
  for(let tier=0;tier<3;tier++) {
    for(let j=0;j<3;j++) {
      const y=height+.13+tier*.135;
      block(layer, m.gate.timber[(tier+j)%3], 1.4+(tier%2)*.13, .105, .17,
        x+.06*Math.sin(tier+j), y, -n+(j-1)*.18, -.16);
    }
  }
  for(const shift of [-.42,.42])
    block(layer,m.gate.timber[0], .15,.12,.66,x+shift,height+.048,-n,-.16);
  const cask = x + 1.07;
  const base = surfaceHeight(cask,n);
  drum(layer,m.wood,.25,.53,cask,base+.26,-n,1,12);
  for (const y of [.10,.42]) drum(layer,m.iron,.255,.035,cask,base+y,-n,1,12);
}
