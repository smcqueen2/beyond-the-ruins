import * as THREE from "three";
import { insideFabric, surfaceHeight, terrainStyle } from "./ground.js";
import { block, drum } from "./masonry.js";
import { rainGround } from "../../../ogmore/threejs/src/rain-ground.js";
import { turfMargin } from "../../../ogmore/threejs/src/turf-margin.js";
import { groundScatter } from "../../../ogmore/threejs/src/ground-scatter.js";
import { barkTexture } from "../../../ogmore/threejs/src/bark.js";
import { thinLeaves } from "../../../ogmore/threejs/src/leaf-light.js";
import { crossing, post } from "./views.js";

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function buffers() {
  return { position: [], color: [], uv: [], wind: [] };
}

function mesh(batch, material, name) {
  const geometry = new THREE.BufferGeometry();
  if (batch.indices) geometry.setIndex(batch.indices);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(batch.position, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(Uint8Array.from(batch.color,x=>Math.round(x*255)),3,true));
  if (material.map) geometry.setAttribute("uv", new THREE.Float32BufferAttribute(batch.uv, 2));
  if (batch.wind.length) geometry.setAttribute("flex", new THREE.BufferAttribute(Uint8Array.from(batch.wind,x=>Math.round(x*255)),1,true));
  if (batch.normal) geometry.setAttribute("normal",new THREE.Float32BufferAttribute(batch.normal,3));
  else geometry.computeVertexNormals();
  const packed = Int8Array.from(geometry.attributes.normal.array,x=>Math.round(x*127));
  geometry.setAttribute("normal", new THREE.BufferAttribute(packed,3,true));
  const item = new THREE.Mesh(geometry, material);
  item.name = name;
  item.receiveShadow = true;
  return item;
}

function windMaterial(material, clock, grass = false) {
  material.customProgramCacheKey = () => grass ? "coity-sward" : "coity-leaf-breeze";
  material.onBeforeCompile = (shader, renderer) => {
    thinLeaves(shader);
    shader.uniforms.breezeClock = clock;
    shader.vertexShader = "attribute float flex; uniform float breezeClock;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vec3 root = position;
        #ifdef USE_INSTANCING
          root = instanceMatrix[3].xyz;
        #endif
        float phase = breezeClock*1.52-.24*root.x-.14*root.z;
        float pulse = sin(phase)+.31*sin(1.97*phase+.31*root.z);
        float tremor = sin(breezeClock*4.72-.91*root.x+.52*position.y);
        float ease = smoothstep(0.,.38,breezeClock);
        vec2 gust = vec2(.73,.34)*(.29*pulse+.11*tremor+.23);
        gust += vec2(-.34,.73)*.11*sin(.78*phase+.32*root.z);
        #ifdef USE_INSTANCING
          // Each tuft has its own random yaw. Rotate the breeze back
          // into local axes so neighbouring tips bend the same way.
          gust *= mat2(normalize(instanceMatrix[0].xz),normalize(instanceMatrix[2].xz));
        #endif
        transformed.xz += gust * flex * ease;
        ${grass ? `
          // Fold sprays into the sward before individual leaves become
          // subpixel flecks. Root positions are stable in wind and flight.
          transformed.y *= 1.-smoothstep(17.,46.,distance(root,cameraPosition));
        ` : ""}
      `);
    // Individual leaves point up and out, whatever the direction of the
    // sheet carrying them. Keep the two sides of a spray similarly lit.
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", `
      #include <normal_fragment_begin>
      normal = normalize(normal*${grass ? ".36" : "(-.92*faceDirection)"}+viewMatrix[1].xyz);
    `);
    // At walking distance several fine blades can fall in a pixel.
    // Feed their filtered coverage into MSAA instead of thresholding
    // the entire patch into a solid tuft. Retain the simple cutout
    // where the output has no sample mask.
    if (grass && material.alphaToCoverage &&
        (renderer.getRenderTarget()?.samples ?? renderer.getContextAttributes().antialias)) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphatest_fragment>", `
        diffuseColor.a = smoothstep(.05,.79,diffuseColor.a);
        if (diffuseColor.a < .08) discard;
      `);
    }
  };
}

function branch(batch, from, to, low, high, color) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a).normalize();
  const side = new THREE.Vector3(1, 0, 0).cross(direction).normalize();
  const cross = direction.clone().cross(side);
  const u=a.x*.36+a.z*.23, v=a.y*.73, span=a.distanceTo(b)*.73;
  const radial=new THREE.Vector3(), p=new THREE.Vector3();
  batch.normal ??= [];
  function point(j,top) {
    const t=j*2*Math.PI/7;
    radial.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(cross,Math.sin(t));
    p.copy(top?b:a).addScaledVector(radial,top?high:low);
    batch.position.push(p.x,p.y,p.z);
    batch.color.push(color.r,color.g,color.b);
    batch.normal.push(radial.x,radial.y,radial.z);
    batch.uv.push(u+j/7,top?v+span:v);
  }
  for (let j = 0; j < 7; j++) {
    point(j+1,false); point(j+1,true); point(j,true);
    point(j+1,false); point(j,true); point(j,false);
  }
}

const treeBelts = [
  [-44.7,-1.3,1.04],[-45.2,17.1,1.22],[-52,20.6,.9],[-53,-7.2,1.15],
  [-78,26,1.0],[-85,29,1.07],[-92,32,1.14],[-100,33,.89],[-81,-24,.94],[-93,-35,1.18],[-100,-43,1.01],
  [-64,54,.87],[-55,57,1.06],[-46,60,1.07],[-37,64,.95],[-26,61,1.14],[-16,60,.86],[2,65,.94],
  [53,59,.97],[65,52,1.0],[76,46,1.03],[88,38,1.12],[100,31,.78],
  [89,13,.91],[94,15,.71],[96,8,1.02],[101,12,.85],[105,5,1.21],[115,4,.81],[120,8,.74],[113,-19,.90],[122,-26,1.15],
  [93,-62,.87],[76,-65,1.08],[65,-72,1.2],[49,-77,1.04],[37,-83,.92],
];

// Ogmore's leaf-spray technique, drawn here at build-independent scale.
// Small tilted sprays share one transparent texture. The wood and forks
// are real mesh limbs, rooted on the triangles of this particular hill.
function foliageMap() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d"), random=seeded(64839);
  for(let i=0;i<32;i++) {
    const a=i*2.4, d=Math.sqrt(random())*94;
    const x=128+Math.sin(a)*d, y=128+Math.cos(a)*d;
    ctx.strokeStyle="#604a29";
    ctx.beginPath();ctx.moveTo(128,128);ctx.lineTo(x,y);ctx.stroke();
    for(let k=0;k<63;k++) {
      const t=random()*6.28, r=Math.sqrt(random())*41;
      const u=x+r*Math.cos(t), v=y+r*Math.sin(t);
      if(Math.hypot(u-128,v-128)>121) continue;
      const shade=Math.round(114+random()*121+r*.38);
      ctx.fillStyle="rgb("+shade+","+shade+","+Math.round(shade*.86)+")";
      ctx.beginPath();
      ctx.ellipse(u,v,2.3+random()*4.6,1.3+random()*2.2,t+random()-.5,0,Math.PI*2);
      ctx.fill();
    }
  }
  return new THREE.CanvasTexture(canvas);
}

function addTrees(root, clock, compact, shade) {
  const bark=new THREE.MeshLambertMaterial({vertexColors:true,map:barkTexture(THREE),side:THREE.DoubleSide});
  const leaves=new THREE.MeshLambertMaterial({vertexColors:true,map:foliageMap(),alphaTest:.39,
    side:THREE.DoubleSide,alphaToCoverage:!compact});
  windMaterial(leaves,clock);
  const wood=new THREE.Color(0xb6a187), twig=new THREE.Color(0x968472);
  const random=seeded(4511), tiles=new Map();
  function tile(e,n) {
    const key=Math.floor(e/74)+"/"+Math.floor(n/74);
    if (!tiles.has(key)) tiles.set(key,[buffers(),buffers()]);
    return tiles.get(key);
  }
  function spray(batch,p,axis,breadth,count) {
    const hue=.177+.066*random();
    for(let j=0;j<count;j++) {
      const angle=axis+j*2.399, c=Math.cos(angle), s=Math.sin(angle);
      const width=breadth*(.53+.32*random()), tilt=.12+1.12*random();
      const [x,y,z]=[p[0]+.28*c*width,p[1]+width*(random()-.55)*.48,p[2]+.28*s*width];
      const tint=new THREE.Color().setHSL(hue,.37+.17*random(),.134+.116*random());
      for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]]) {
        const gain=v>0 ? .98 : .39;
        batch.position.push(x+width*(u*c-v*s*tilt),y+width*v*(1-.56*tilt),z+width*(u*s+v*c*tilt));
        batch.color.push(tint.r*gain,tint.g*gain,tint.b*gain);
        batch.uv.push(.5+.5*u,.5+.5*v);
        batch.wind.push(width*(v>0?.069:.028));
      }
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
    const close = Math.hypot(e + 49, n-8) < 32; shade(e,n,size*4.6);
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
        spray(crown, upper, side, (1.35 + random()*.73)*size*(compact ? 1.45 : 1), compact ? 3 : close ? 7 : 4);
      }
    }
    spray(crown, top, startAngle, 1.7*size, compact ? 4 : close ? 8 : 5);
  }
  // Separate seed and shared meshes for the rising ground beyond the ditch.
  // Use small thickets with gaps, leaving the west approach and bridge open.
  const distant=seeded(6743);
  const placements=[];
  for(let i=0;i<(compact?39:72);i++) {
    const a=distant()*Math.PI*2, radius=1.12+distant()*2.16;
    const x=Math.cos(a)*85*radius, n=Math.sin(a)*58*radius;
    for(let j=0;j<7;j++) {
      const e=x+(distant()-.5)*28, y=n+(distant()-.5)*28;
      if(Math.hypot(e/84,y/56)<1.04) continue;
      const scale=.56+distant()*1.06;
      shade(e,y,4.25*scale);
      placements.push([e,surfaceHeight(e,y),-y,scale,distant()*6.28]);
    }
  }
  const stem=buffers(), crown=buffers();
  branch(stem,[0,-.21,0],[.15,5.83,.27],.34,.093,wood);
  for (let i=0;i<8;i++) {
    const a=i*2.399, r=1.25+random()*1.08;
    const p=[Math.cos(a)*r,3.6+i*.44,Math.sin(a)*r];
    branch(stem,[0,p[1]*.59,0],p,.12,.023,twig);
    spray(crown,p,a,2.7,compact?3:5);
  }
  for (const [b,mat] of [[stem,bark],[crown,leaves]]) {
    const group = new THREE.InstancedMesh(mesh(b,mat).geometry,mat,placements.length);
    group.name="Distant tree belts";
    const matrix=new THREE.Matrix4(), size=new THREE.Vector3();
    placements.forEach(([x,y,z,r,turn],i)=>{
      matrix.makeRotationY(turn).scale(size.set(r,r*(.82+.24*Math.sin(turn)),r)).setPosition(x,y,z);
      group.setMatrixAt(i,matrix);
    });
    group.receiveShadow=true;
    root.add(group);
  }
  // Shrubby growth follows the lip of the banks and the tree roots.
  for(let i=0;i<150;i++) {
    const a=i*2.3999,r=.95+.29*distant();
    const e=7+70*r*Math.cos(a),n=-6+42*r*Math.sin(a);
    if (e< -34 && n>1 && n<14 || e>56 && n>0 && n<14 || insideFabric(e,n,1.6)) continue;
    const h=surfaceHeight(e,n), spread=.48+.94*distant();
    spray(tile(e,n)[1],[e,h+.49*spread,-n],a,spread,compact?4:8);
    shade(e,n,spread*1.4);
  }
  for (const [trunks,crown] of tiles.values()) {
    for (const [b,mat,name] of [[trunks,bark,"Rooted trunks and branches"],[crown,leaves,"Broadleaf crowns"]]) {
      if(!b.position.length)continue;
      const tree=mesh(b,mat,name);
      tree.castShadow=true;
      root.add(tree);
    }
  }
}

// Two intersecting sprays replace the isolated triangular spikes. Draw
// the blades once into a mipmapped atlas using a fixed local seed. Each
// clump uses four triangles, including the taller flowering stems.
function grassAtlas(compact) {
  const canvas=document.createElement("canvas");
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext("2d"), random=seeded(4281);
  // A faint underpaint below the cutout threshold keeps black out of
  // the colour channels as the atlas filters down at a distance.
  const wash=ctx.createLinearGradient(0,0,0,256);
  wash.addColorStop(0,"rgba(124,137,69,.047)");
  wash.addColorStop(1,"rgba(94,100,48,.047)");
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let side=0;side<2;side++) {
    const offset=128+side*256;
    // Open spaces between small fans keep the foot of a clump from
    // resolving into a solid horizontal bar on the smaller mip levels.
    const fans=side ? [-38,-17,-2,32] : [-42,-24,-2,14,38];
    for(let i=0;i<(side?38:46);i++) {
      const stem=i<(side?3:5), dry=stem||random()<.21;
      const foot=fans[i%fans.length], x=offset+foot+13*(random()-.5);
      const spread=foot/46;
      const y=stem ? 18+random()*54 : 28+random()*131+47*spread*spread;
      const tip=x+spread*(stem?26:48)+(random()-.5)*43;
      const bend=x+(tip-x)*.23+35*(random()-.5);
      const width=stem ? 0 : .71+random()*1.13;
      const tone=dry?35+random()*22:60+random()*28;
      const gradient=ctx.createLinearGradient(x,256,x,y);
      gradient.addColorStop(0,"hsl("+tone+" 33% 27%)");
      gradient.addColorStop(.43,"hsl("+tone+" 42% "+(dry?51:38)+"%)");
      gradient.addColorStop(1,"hsl("+(tone-9)+" 46% "+(53+random()*25)+"%)");
      ctx.fillStyle=gradient;
      ctx.beginPath();
      if(stem) {
        // A loose seed head on only the tallest stalks. Follow the
        // tangent and retain a continuous stem through the mip levels.
        ctx.moveTo(x,256);
        ctx.quadraticCurveTo(bend,87+y*.43,tip,y);
        ctx.strokeStyle=gradient;
        ctx.lineWidth=compact ? 3.5 : 2.2;
        ctx.stroke();
        const angle=Math.atan2(tip-bend,87-.57*y);
        ctx.save();
        ctx.translate(tip,y);ctx.rotate(angle);
        for(let k=0;k<6;k++) {
          const sign=k%2 ? -1 : 1;
          ctx.fillStyle=k<3 ? "#ac965d" : "#c9b271";
          ctx.beginPath();
          ctx.ellipse(sign*1.55,3-2.35*k,1.23,4.2,.43*sign,0,Math.PI*2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        ctx.moveTo(x-width,256);
        ctx.quadraticCurveTo(bend-width,87+y*.43,tip,y);
        ctx.quadraticCurveTo(bend+width,87+y*.43,x+width,256);
        ctx.fill();
      }
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

function addUnderstory(root,clock,compact,shadeRoot,beds) {
  const material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,
    map:grassAtlas(compact),alphaTest:.28,alphaToCoverage:!compact});
  windMaterial(material,clock,true);
  const random=seeded(36421);
  const drift=seeded(6104);
  const habit=seeded(17321);
  const tuft=buffers();
  for(let k=0;k<2;k++) {
    const a=k*Math.PI/2, dx=Math.cos(a), dz=Math.sin(a);
    for (const [u,v] of [[-1,0],[1,0],[-1,1],[1,0],[1,1],[-1,1]]) {
      const w=u*.237;
      tuft.position.push(dx*w-dz*v*.078,v*.56,dz*w+dx*v*.078);
      tuft.uv.push((k+.50+.49*u)/2,v);
      const brightness=v ? .96 : .64;
      tuft.color.push(brightness,brightness,brightness);
      tuft.wind.push(v*.15);
    }
  }
  const geometry=mesh(tuft,material).geometry;
  const q=new THREE.Object3D(), tint=new THREE.Color();
  for(let tx=-68;tx<82;tx+=30) for(let tn=-44;tn<42;tn+=30) {
    const samples=[], approach=tx===-68 && tn===-14;
    const yard=tn===-14 && tx>-68;
    const count=(compact?690:1460)*(approach?4:yard?2.25:1);
    for(let i=0;i<count;i++) {
      const x=tx+random()*30,n=tn+random()*30,h=surfaceHeight(x,n);
      const [wear,damp,wall]=terrainStyle(x,n,h);
      const patch=Math.sin(.74*x-.32*n)*Math.cos(.27*x+.67*n);
      if(wear>.66||insideFabric(x,n,.12)||random()>.44+.46*patch+.35*damp+.4*wall) continue;
      const height=(.24+.45*random()+.49*damp+.44*wall+.21*patch)*(1.-wear);
      const shade=.49+.31*random()+.13*patch;
      samples.push([x,h,-n,height,random()*6.28,shade]);
      // Low regrowth around established clumps softens the abrupt edge
      // of the verge. Sample the ground again so it follows the slope.
      if ((approach || yard) && height>.37 && wear<.30 && drift()<.59+.27*patch) {
        const neighbours = compact ? 1 : 2;
        for(let j=0;j<neighbours;j++) {
          const a=drift()*6.28, r=.15+.22*drift();
          const u=x+r*Math.cos(a), v=n+r*Math.sin(a);
          if(insideFabric(u,v,.04))continue;
          samples.push([u,surfaceHeight(u,v),-v,height*(.39+.29*drift()),a,shade*.81]);
        }
      }
    }
    if(!samples.length)continue;
    const field=new THREE.InstancedMesh(geometry,material,samples.length);
    field.name="Breeze along the path and wall foot";
    // Partition only after all seeded samples and neighbours are known.
    // The furthest corner is .25 m from the root before scale and wind.
    let kept=0, end=samples.length;
    samples.forEach(([x,y,z,size,angle,shade])=>{
      q.rotation.y=angle;
      q.position.set(x,y-Math.min(.032,.063*size),z);
      // A patch grows together, with shorter, paler blades where the
      // turf has dried out. Keep this stream separate from plant positions.
      const straw=THREE.MathUtils.smoothstep(
        .46*Math.sin(x*.62+z*.39)+.28*Math.cos(x*.93-z*.85)+.46*habit()-.34*size,-.41,.71);
      const spread=.86+.35*habit();
      q.scale.set((.47+size*1.24)*spread,size*(.76+.38*habit()-.29*straw),.48+size*1.07);
      q.updateMatrix();
      // Follow the terrain across each spray without tilting its growth.
      // The visible roots occupy the inner 10 cm either side of its centre.
      const m=q.matrix.elements;
      m[4]=size*(.09+.23*(habit()-.5));
      m[6]=size*(.04+.23*(habit()-.5));
      for(const k of [0,8]) {
        const dx=m[k]*.10,dz=m[k+2]*.10;
        const a=surfaceHeight(x-dx,-z+dz),b=surfaceHeight(x+dx,-z-dz);
        m[k+1]=(b-a)/.20;
        m[13]=Math.min(m[13],(a+b)*.5-.014);
      }
      if(size>.37)shadeRoot(x,-z,.21+.37*size,.23);
      const i=beds?.covered(x,z,.34*Math.max(q.scale.x,q.scale.z)) ? --end : kept++;
      field.setMatrixAt(i,q.matrix);
      field.setColorAt(i,tint.setRGB(shade*(1.09-.27*size+.54*straw),shade*(.92+.09*straw),shade*(.90+.19*straw)));
    });
    beds?.field(field,kept);
    field.receiveShadow=true;
    root.add(field);
  }
}

// The distant belts extend beyond the directional map. Shade their roots
// directly in the terrain's vertex colours on the nonuniform LiDAR grid.
function rootShade(land) {
  const p=land.geometry.attributes.position, colors=new Uint8Array(3*p.count).fill(255);
  land.geometry.setAttribute("color",new THREE.BufferAttribute(colors,3,true));
  land.material.vertexColors=true;
  let stride=1;
  while(stride<p.count && p.getZ(stride)===p.getZ(0))stride++;
  const xAxis=Array.from({length:stride},(_,i)=>p.getX(i));
  const nAxis=Array.from({length:p.count/stride},(_,i)=>-p.getZ(i*stride));
  function index(axis,x) {
    let a=0,b=axis.length;
    while(a<b) {const m=(a+b)>>1;if(axis[m]<x)a=m+1;else b=m;}
    return a;
  }
  return (x,n,r,gain=1)=>{
    const x0=index(xAxis,x-r), x1=index(xAxis,x+r), y1=index(nAxis,n+r);
    for(let j=index(nAxis,n-r);j<y1;j++)for(let i=x0;i<x1;i++) {
      const strength=Math.max(0,1-((x-xAxis[i])**2+(n-nAxis[j])**2)/(r*r));
      const k=3*(i+j*stride);
      for(let c=0;c<3;c++)colors[k+c]=Math.min(colors[k+c],255-gain*(163-15*c)*strength**2);
    }
  };
}

function addStones(root, maps) {
  const material = new THREE.MeshStandardMaterial({ map: maps.grain, vertexColors: true, roughness: .91, side: THREE.DoubleSide });
  const batch = buffers();
  batch.indices=[];
  function vertex(x,y,z,colour,gain) {
    batch.position.push(x,y,z);
    batch.color.push(colour.r*gain,colour.g*gain,colour.b*gain);
    batch.uv.push(x*.42+y*.78,z*.42+y*.47);
  }
  const random = seeded(6620);
  const slate = [0x786e61,0x8d8374,0xa19982,0x838070,0x6f7068].map(hex => new THREE.Color(hex));
  function fragment(x,n,w,d,rise) {
    const a = random()*Math.PI;
    const first=batch.position.length/3;
    const face=slate[Math.floor(random()*slate.length)];
    vertex(x,surfaceHeight(x,n)+rise,-n,face,1.06);
    // Share the crown and both rings of vertices across all eighteen
    // triangles. Sink the lower ring into the path at walking height.
    for (let i=0;i<6;i++) {
      const t = a+i*Math.PI/3;
      const e = x+w*Math.cos(t)*(.77+.23*random());
      const north = n+d*Math.sin(t)*(.78+.22*random());
      const ground=surfaceHeight(e,north);
      vertex(e,ground+rise*(.27+.44*random()),-north,face,.84);
      vertex(x+(e-x)*1.15,ground-.012,-n+(n-north)*1.15,face,.40);
      const p=first+1+i*2, q=first+1+((i+1)%6)*2;
      batch.indices.push(p,q,first,p,p+1,q+1,p,q+1,q);
    }
  }
  // A short, irregular patch near the inner range represents Cadw's recorded paving.
  for (let i=0;i<74;i++) {
    const x = 40.9 + (i%12)*.55+(random()-.5)*.18, n = -18.95 + Math.floor(i/12)*.47+(random()-.5)*.11;
    if (random()>.22 && !insideFabric(x,n,.16)) fragment(x,n,.24,.21,.038);
  }
  const zones = [[-49,8,17,4.5],[-25,5,13,3.7],[-17,1.5,7,4],[1,-18,3.2,8],
    [68.5,6.4,5,3],[56.4,-4.2,6,4.4],[24.7,-1.8,7,3],[36,-12,10,8],[8,3,16,6],[14,1.7,5,6]];
  for (const [e,n,w,d] of zones) {
    for (let i=0;i<160;i++) {
      const x=e+(random()-.5)*w, y=n+(random()-.5)*d;
      const wear=terrainStyle(x,y)[0];
      if (!insideFabric(x,y,.14) && wear>.04) {
        const size=.45+random()*.53+.5*(1.-wear);
        fragment(x,y,size*(.029+random()*.057),size*(.021+random()*.052),.012+random()*.026);
      }
    }
  }
  const gravel = mesh(batch,material,"Interpreted paving and path gravel");
  root.add(gravel);
  return gravel;
}

// The gate interiors and the short interpreted patch of paving do not
// collect the open ward's standing water. Keep this mask on the viewer's
// existing triangles, outside the geometry used by the daylight export.
export function wornGround(scene, ground, maps, compact, lite, beds) {
  const { material, geometry } = ground;
  const positions = geometry.attributes.position;
  const exposed = new Uint8Array(positions.count);
  const paving = (e,n) => e>40.5 && e<47.4 && n>-19.32 && n< -16.03;
  for (let i=0; i<positions.count; i++) {
    const e=positions.getX(i), n=-positions.getZ(i);
    const distant = e< -45 || e>70 || n< -36 || n>30;
    if (distant || (!insideFabric(e,n,.05) && !paving(e,n))) exposed[i]=255;
  }
  geometry.setAttribute("openWard",new THREE.BufferAttribute(exposed,1,true));
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (shader,renderer) => {
    base.call(material,shader,renderer);
    shader.vertexShader = "attribute float openWard; varying float exposureToRain;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nexposureToRain = openWard;");
    shader.fragmentShader = "varying float exposureToRain;\n" + shader.fragmentShader;
  };
  rainGround(material,maps.soilAtlas,{
    soil:"path", rut:"max(rut,.29*silt)", moisture:"style.y", cover:"exposureToRain",
    sky:"contact*vColor.g", lite, turfMargin:turfMargin(lite),
  });
  // Keep the working timber, sentry, delivery and moving feet clear.
  const [x,y,dx,dy]=crossing;
  function cover(e,n,h) {
    const wear=terrainStyle(e,n,h)[0];
    if (wear<.025 || insideFabric(e,n,.2) || paving(e,n)) return 0;
    if (e>x+dx-.45 && e<x+.45 && Math.abs(n-y-(e-x)*dy/dx)<.47) return 0;
    if (Math.hypot(e-post[0],n-post[1])<.58 || Math.hypot(e+18.72,n-2.16)<.6 ||
        Math.abs(e+13.1)<1.36 && Math.abs(n-.72)<.53) return 0;
    return wear<.37 ? -.52 : wear>.86 ? .48 : .86;
  }
  const first = scene.children.length;
  groundScatter(scene,geometry,{ bounds:[-65,-28,74,15], seed:1500, density:compact?4:7,
    grain:maps.mineral ?? maps.grain, cover, lite });
  if (beds) scene.children.slice(first).forEach(beds.scatter);
}

export function landscapeDetail(maps, ground, compact = false, beds) {
  const group = new THREE.Group();
  group.name = "Landscape planting and path surface details";
  const breeze = { value: 0 };
  const gravel = addStones(group,maps);
  const shade=rootShade(ground);
  addTrees(group,breeze,compact,shade);
  addUnderstory(group,breeze,compact,shade,beds);
  return { group, breeze, gravel };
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
