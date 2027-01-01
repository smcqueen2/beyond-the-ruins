import * as T from 'three';
import { gate, gatePoint, gateOffset, groundCover, height } from './site.js';
import { planting, randomStream } from './habitat.js';
import daylight from './daylight.json';
import { bluff, toWall, yardWear, surface } from './finish.js';
import { barkTexture } from '../../../ogmore/threejs/src/bark.js';
import { thinLeaves } from '../../../ogmore/threejs/src/leaf-light.js';

const { cos, sin, PI } = Math;
const turn = 2*PI;

// Each blade grows from a tucked root, folds at the shoulder and
// leans out at the tip. Keep the index budget at 48 / 28 triangles,
// including the longer leaning leaves between the upright stems.
function clump(compact) {
  const random = randomStream(903), positions = [], colours = [], index = [];
  for (let i=0; i<(compact ? 7 : 12); i++) {
    const angle = i*2.399 + random()*.64, x = cos(angle), z = sin(angle);
    const low = i%4===1;
    const h = (low ? .48 : .64) + random()*(low ? .24 : .51);
    const spread = (low ? .35 : .19) + random()*.32;
    const width = (low ? .029 : .019) + random()*.015;
    const foot = .012 + .037*random(), roll = (random()-.5)*.84;
    const glow = .84 + random()*.45, dry = random()**4;
    const base = positions.length/3;
    function leaf(t, side, gain) {
      const radial = foot + t*t*spread + roll*width*side;
      const across = width*side + roll*.38*t*t;
      positions.push(x*radial-z*across, h*t - .125 - .055*(1-t) - (low ? .26 : .10)*t**4, z*radial+x*across);
      const g = glow*gain;
      colours.push(g*(.72+.57*dry+.16*t),g*(1.08-.11*dry),g*(1.17-.14*dry));
    }
    leaf(0,0,.09);
    leaf(.31,-1,.24);
    leaf(.31,1,.39);
    leaf(.61,-.53,.61);
    leaf(.61,.53,.86);
    leaf(1,0,1.13);
    index.push(base,base+2,base+1, base+1,base+2,base+3,
      base+3,base+2,base+4, base+3,base+4,base+5);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  return geometry;
}

function batch(group, geometry, material, specimens, name, casts = false) {
  const obj = new T.Object3D();
  const plants = new T.InstancedMesh(geometry,material,specimens.length);
  for (const [i,[x,y,z,w,h,angle,colour,depth=w,lean=0,slope]] of specimens.entries()) {
    obj.position.set(x,y,z);
    obj.scale.set(w,h,depth);
    obj.rotation.set(0,angle,lean,'YXZ');
    if (slope) obj.quaternion.premultiply(slope);
    obj.updateMatrix();
    plants.setMatrixAt(i,obj.matrix);
    plants.setColorAt(i,colour);
  }
  plants.castShadow = casts;
  plants.receiveShadow = true;
  plants.name = name;
  group.add(plants);
  return plants;
}

function grasses(group, compact) {
  const random = randomStream(1842), plants = [];
  const dark = new T.Color('#5a7437'), sun = new T.Color('#a2a858');
  function tuft(x,z,h) {
    const [u,v] = gateOffset(x,z);
    // Keep foundation traces and gravel, thresholds and trail centre clear.
    if (u>2.32 && v<0 || u>-.75 && v<-30) return;
    if (Math.abs(u)<1.19 && Math.abs(v)<6 || yardWear(u,v)>.55) return;
    let y = surface(x,z);
    const d = toWall(x,y,z);
    if (d<.025 || groundCover(x,z)[0]>.73) return;
    // The post bases project beyond the face of the wall. Move the few
    // roots inside that apron just clear, preserving the planting sequence.
    const verge = gate.depth/2 + .123 + .52*h;
    if (v > 0 && v < verge && Math.abs(Math.abs(u) - (gate.outerRadius-.025)) < .16+.42*h) {
      ({x,z} = gatePoint(u,0,verge));
      y = surface(x,z);
    }
    const warmth = .31 + .15*sin(1.8*x+.47*z) + .09*sin(z*3.73-2.82*x);
    const shade = .74 + .26*T.MathUtils.smoothstep(d,.04,.69);
    const colour = dark.clone().lerp(sun, .54*warmth+.46*random()**1.4).multiplyScalar(shade);
    plants.push([x,y,z,h*(.87+random()*.62),h,turn*random(),colour]);
  }
  // Short staggered drifts break up the contact line. Use world-space
  // clumps so parallax survives the approach and the reverse ward view.
  for (let i=0;i<(compact ? 3400 : 6800);i++) {
    const x = random()*60-30, z = random()*58-27;
    const d = toWall(x,height(x,z),z);
    if (d<.04 || d>1.54) continue;
    const h = .093+random()**2*.26;
    for (let j=0;j<5;j++) tuft(x+(random()-.5)*.68,z+(random()-.5)*.68,h*(.61+.62*random()));
  }
  for (const [u,v,width,depth,scale] of [
    [-7.7,5,10,1.4,.21], [-2.36,4.08,1.68,5,.19], [4.5,2.85,6,2.2,.25],
    [-1.88,7.45,1.43,6,.15], [2.15,6.4,1.65,6,.16], [1.6,-2.3,1.75,1.4,.13],
    [-7.65,-4.9,4.5,1.3,.18], [-31,-34,2.5,11,.23], [-18,-32,6,2.1,.19],
  ]) {
    for (let i=0;i<(compact ? 21 : 46);i++) {
      const {x,z} = gatePoint(u+(random()-.5)*width,0,v+(random()-.5)*depth);
      for (let j=0;j<5;j++) tuft(x+(random()-.5)*.55,z+(random()-.5)*.61,scale*(.38+1.06*random()));
    }
  }
  // The ward exclusions above also excluded the whole exterior bluff.
  // Follow the sloping toe in interrupted bands, with a separate stream
  // so the gateway and the recorded foundation gaps remain untouched.
  const fringe=randomStream(2511);
  for(let i=0;i<(compact?58:117);i++) {
    const along=bluff.start+fringe()*(bluff.end-bluff.start);
    const out=.32+1.45*fringe()**2;
    const scale=.19+.23*fringe();
    const tint=dark.clone().lerp(sun,.14+.64*fringe());
    for(let j=0;j<8;j++) {
      const v=along+.94*(fringe()-.5);
      const u=bluff.toe+out+.54*(fringe()-.5);
      if(v<bluff.start || v>bluff.end) continue;
      const {x,z}=gatePoint(u,0,v);
      const h=scale*(.64+.47*fringe()), w=h*(.84+.29*fringe());
      if(u-bluff.toe<.12+.69*w || groundCover(x,z)[0]>.12) continue;
      const shade=.58+.35*fringe()+.14*out;
      plants.push([x,surface(x,z),z,w,h,turn*fringe(),tint.clone().multiplyScalar(shade)]);
    }
  }
  // Vicinity batches let the frustum discard the far side of the hill.
  const patches = new Map();
  for(const plant of plants){
    const key = Math.floor(plant[0]/14)*10 + Math.floor(plant[2]/14);
    if(!patches.has(key)) patches.set(key,[]);
    patches.get(key).push(plant);
  }
  const tuftMesh = clump(compact);
  const material = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=thinLeaves;
  for(const patch of patches.values()){
    const leaves = new T.BufferGeometry();
    leaves.setIndex(tuftMesh.index);
    for(const [name, attribute] of Object.entries(tuftMesh.attributes)) leaves.setAttribute(name,attribute);
    const bed = batch(group,leaves,material,patch,'Tufts on the batter and verge');
    bed.computeBoundingBox();
    bed.onBeforeRender = (renderer,scene,camera) => {
      const d = bed.boundingBox.distanceToPoint(camera.position);
      leaves.setDrawRange(0,d > 38 ? 36 : d > 20 ? 72 : leaves.index.count);
    };
  }
}

// Reuse the hill's cutout leaf texture on overlapping, pitched fans. The
// coppices are illustrative scenery beyond the ward and add no survey claims.
function crown(compact, far = false, scrub = false) {
  const random = randomStream(1514);
  const p=[], uv=[], colour=[], indices=[];
  // Low, spreading growth around one taller shoot. Retain the spray
  // count of a tree crown but carry two lobes down to the ground.
  const thicket = [[0,.36,0],[-.23,.21,.085],[.26,.17,-.055],[-.12,.095,-.21],[.13,.10,.16]];
  for (let i=0;i<(far ? 9 : compact ? 19 : 28);i++) {
    // Offset lobes about the fork. Long sprays break up the silhouette
    // while shorter shoots fill in towards the trunk.
    const top=i%3===1, a=i*2.399, lobe=cos(3*a+.57);
    const tilt=(top ? .41 : .67)+random()*.53;
    const radius=(top ? .127 : far ? .16 : .20)*(.82+random()*.36)*(1+.15*lobe);
    let x=cos(a)*radius,z=sin(a)*radius;
    let y=(top ? .64 : .50)+random()*.141+.029*lobe+.12*x;
    if (scrub) {
      const [u,v,w]=thicket[i%thicket.length];
      x=u+.57*x;
      z=w+.57*z;
      y=v+.74*(y-.55);
    }
    const scale=(far ? .235 : .17)+random()*.085, axis=a+PI*.5+(random()-.5)*1.27;
    const center=p.length/3, light=scrub ? .71+2.25*y : .47+1.65*(y-.35);
    p.push(x,y+.079,z);
    uv.push(.5,.5);
    colour.push(light,light,light);
    for(let k=0;k<6;k++){
      const u=cos(k*turn/6), v=sin(k*turn/6), depth=cos(tilt)*v;
      const reach=scale*(.94+.14*cos(4*a+k));
      p.push(x+reach*(u*cos(axis)-depth*sin(axis)),y+reach*v*sin(tilt),z+reach*(u*sin(axis)+depth*cos(axis)));
      uv.push(.5+.54*u,.5+.54*v);
      const shade=light*(1+.3*v);
      colour.push(shade*(1+.19*v),shade,shade*(1-.12*v));
      indices.push(center,center+1+k,center+1+(k+1)%6);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  g.setIndex(indices);

  // Light the crown as a volume. The same patch of translucent
  // leaves should keep its lighting from the other side.
  const normal=new T.Vector3(), normals=[];
  for(let i=0;i<p.length;i+=3){
    normal.set(p[i],(p[i+1]-(scrub ? .065 : .49))*.85,p[i+2]).normalize();
    normals.push(normal.x,normal.y,normal.z);
  }
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  return g;
}

// A low fork reaches the outer sprays on either side. All three limbs
// share one mesh, rotated independently with each of the existing trees.
function fork() {
  const p=[],uv=[],indices=[];
  function limb(x,y,z,x1,y1,z1,r,w,count) {
    const start=p.length/3;
    for(let i=0;i<=count;i++){
      const a=i*turn/count, u=cos(a),v=sin(a);
      p.push(x+r*u,y,z+r*v,x1+w*u,y1,z1+w*v);
      uv.push(i/count,0,i/count,(y1-y)*3.3);
      if(i){
        const j=start+2*i;
        indices.push(j-2,j-1,j,j-1,j+1,j);
      }
    }
  }
  // The fork and canopy lean together about the ground contact.
  limb(0,-.17,0,.018,.348,-.03,.028,.016,5);
  limb(.018,.326,-.03,-.098,.646,.041,.017,.006,4);
  limb(.018,.327,-.03,.143,.633,.068,.015,.004,4);
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

function groves(group,leaves,bark,compact,terrain) {
  const random = randomStream(927), trees=[], bushes=[], trunks=[], distant=[];
  const growth = randomStream(1410);
  const colours = ['#728a48','#4b6939','#708254','#648057','#9b9b52'].map(c=>new T.Color(c));
  const scrub = ['#93a15e','#818649','#948854','#7b915e','#a68556'].map(c=>new T.Color(c));
  const up = new T.Vector3(0,1,0);
  function plant(x,z,size,shrub,far=false) {
    if (toWall(x,height(x,z),z)<size*.5 || groundCover(x,z)[0]>.055) return;
    // Keep a corridor clear for both sides of the slit study and the
    // longer portrait camera. The south approach also needs headroom.
    if (!shrub && (!far || x> -76) && x< -30 && Math.abs(z-8)<13) return;
    if (!shrub && (!far || z<68) && Math.abs(gateOffset(x,z)[0])<6 && z>12) return;
    const y=height(x,z), a=turn*random();
    const colour=(shrub ? scrub : colours)[Math.floor(random()*colours.length)];
    // Keep the planting stream and root positions stable. A low shrub
    // spreads more to one side than a tall tree.
    const w=size*(.83+.41*random()), depth=w*(.66+.48*growth());
    const h=size*(shrub ? .61+.41*growth() : .92+.17*growth());
    const lean=(growth()-.5)*(shrub ? .55 : .3);
    if (shrub) {
      // Pitch the whole thicket into the bank, sampling across the
      // root spread. Retain the root sites and clear the gate reveals.
      const r = .34*size;
      const normal = new T.Vector3(height(x-r,z)-height(x+r,z),2.18*r,height(x,z-r)-height(x,z+r));
      const slope = new T.Quaternion().setFromUnitVectors(up,normal.normalize());
      const spread = Math.min(1.47,1.36*toWall(x,y,z)/Math.max(w,depth));
      bushes.push([x,surface(x,z),z,w*spread,h,a,colour,depth*spread,.4*lean,slope]);
      return;
    }
    (far ? distant : trees).push([x,y,z,w,h,a,colour,depth,lean]);
    trunks.push([x,y,z,size,h,a,new T.Color('#99745b'),size,lean]);
  }
  for (const [x,z,w,d,n,size] of [
    [-65,15,45,63,73,9], [-54,-65,67,40,56,8], [22,-77,82,40,74,9],
    [81,18,59,92,86,9], [33,60,40,17,42,8], [-3,43,42,17,31,7],
  ]) for (let i=0;i<n;i++) {
    plant(x+(random()-.5)*w,z+(random()-.5)*d,size*(.54+.72*random()),false);
  }
  for(const [u,v,w,d,n,size] of [
    [-14,6,5,3,16,1.4],[-2.9,5.85,1.8,2.3,7,.77],[6.5,4.5,5.4,2.45,13,1.5],
    [9.4,7,3,2,11,1.8],[-31,-28,4,12,15,1.47],[-28,-19,3,6,8,1.1],
    [21,-16,5,29,23,2.25],[-7,-48,17,4,11,1.74],
  ]) for(let i=0;i<n;i++) {
    const {x,z}=gatePoint(u+(random()-.5)*w,0,v+(random()-.5)*d);
    plant(x,z,size*(.46+.75*random()),true);
  }
  // The trees and the hazy skirt outside the DTM are illustrative.
  // Continue groves across that seam using the same clamped ground
  // elevation. Keep the gate and slit corridors clear nearer the ward.
  for (const [x,z,w,d] of [
    [-111,4,50,55],[-99,62,41,43],[-108,-87,68,70],[-41,-126,116,55],
    [48,-135,100,72],[122,-61,61,78],[137,5,87,117],[79,53,56,32],
    [-22,143,54,52],[-85,114,48,38],[-112,158,84,50],[29,125,71,45],
    [88,-155,52,54],[-153,-21,38,62],
  ]) {
    for (let j=0;j<(compact ? 4 : 7);j++) {
      const u=x+(random()-.5)*w, v=z+(random()-.5)*d, h=6+random()*11;
      for (let i=0;i<9;i++) {
        const angle=v+i*2.39, r=16*Math.sqrt(random());
        plant(u+r*cos(angle),v+r*sin(angle),(h+random()*7)*(1-r*.034),false,true);
      }
    }
  }
  const spray=crown(compact);
  const crownMaterial = leaves.clone();
  crownMaterial.onBeforeCompile=s=>{
    thinLeaves(s);
    const n='#include <normal_fragment_begin>';
    s.fragmentShader=s.fragmentShader.replace(n,n+'\nnormal*=faceDirection;');
  };
  batch(group,spray,crownMaterial,trees,'Woodland beyond the hill');
  batch(group,crown(compact,false,true),crownMaterial,bushes,'Scrub below the curtain',true);
  batch(group,crown(compact,true),crownMaterial,distant,'Far valley trees');
  const wood=bark.clone();
  wood.vertexColors=false;
  wood.color.set('#c7bfaf');
  batch(group,fork(),wood,trunks,'Distant trunks');
  // Root shade beyond the directional light's near shadow map. Only
  // inspect terrain samples inside each crown's footprint.
  const {position,cover,color}=terrain.geometry.attributes;
  const rows=[];
  for (let i=0;i<position.count;i++) {
    const z=position.getZ(i);
    if (!rows.length || z!==rows[rows.length-1].z) rows.push({z,first:i});
    rows[rows.length-1].end=i+1;
  }
  const shade = new Uint8Array(position.count);
  const litter = new Uint8Array(position.count);
  function footprint(x,z,radius,cast,shrub=false) {
    const reach=shrub ? 1.37*radius+.54 : radius;
    for (const row of rows) {
      if (Math.abs(row.z-z)>reach) continue;
      for(let i=row.first;i<row.end;i++){
        const dx=position.getX(i)-x;
        if (dx>reach) break;
        if (dx< -reach) continue;
        const d=Math.hypot(dx,row.z-z);
        const shadow=1-T.MathUtils.smoothstep(d,cast ? .36*radius : .05,radius);
        if (cast) shade[i]=Math.max(shade[i],Math.round(255*shadow));
        else cover.setY(i,Math.max(cover.getY(i),shadow*1.74));
        if (shrub) {
          // Dry stems and fallen leaves break up the grass beyond the
          // shaded centre. Use the strongest patch at overlapping roots.
          const edge=.78+.14*sin(2.7*dx+.67*row.z)+.08*cos(3.1*row.z-1.2*dx);
          const amount=1-T.MathUtils.smoothstep(d,.37*radius,reach*edge);
          litter[i]=Math.max(litter[i],Math.round(255*amount));
        }
      }
    }
  }
  // Beyond the 72 m sun frustum, project soft crown shadows along the
  // actual raking ray. Suppress these when switching to overcast.
  const [a,b,c] = daylight.sun.position;
  const prior = [];
  for (const {x,z,size} of planting().flat()) {
    if (size>3) prior.push([x,height(x,z),z,size,size]);
    // The detailed groves also include low shrubs beyond the curtain.
    // Keep the centre of the approach free where a shrub was omitted.
    else if (!groundCover(x,z)[0] && toWall(x,height(x,z),z)>size) {
      footprint(x,z,size*.71+.31,false,true);
    }
  }
  for (const [x,y,z,w,h,yaw=0,,depth=w,lean=0,slope] of [...trees,...bushes,...distant,...prior]) {
    const spread=Math.sqrt(w*depth);
    footprint(x,z,spread*.57+.31,false,!!slope);
    if(h<3) continue;
    for (const ratio of [.51,.82]) {
      const sway=ratio*h*sin(lean), u=x-sway*cos(yaw), v=z+sway*sin(yaw);
      const t=ratio*h*cos(lean)/b;
      const drop=Math.min(t*1.55,Math.max(.45*t,t+(y-height(u-t*a,v-t*c))/b));
      footprint(u-drop*a,v-drop*c,spread*.67,true);
    }
  }
  for (let i=0;i<litter.length;i++) if (litter[i]) {
    const t=litter[i]/255;
    color.setXYZ(i,color.getX(i)*(1+.035*t),color.getY(i)*(1-.32*t),color.getZ(i)*(1-.21*t));
  }
  terrain.geometry.setAttribute('canopy',new T.BufferAttribute(shade,1,true));
}

export function hillside(scene, compact) {
  const leaves=scene.getObjectByName('Alpha-cut foliage sprays').material;
  const bark=scene.getObjectByName('Tapered branches and roots').material;
  leaves.alphaToCoverage=!compact;
  leaves.alphaTest=compact ? .30 : .19;
  leaves.color.set('#ced9cc');
  // The detailed sprays in habitat.js wind downwards. Light both
  // sides towards the sky, with a warmer tip on the raised edge.
  leaves.onBeforeCompile=shader=>{
    thinLeaves(shader);
    const tint='#include <color_vertex>';
    const normal='#include <normal_fragment_begin>';
    const light='#include <lights_fragment_end>';
    shader.vertexShader=shader.vertexShader.replace(tint,tint+
      '\nvColor.xyz *= mix(vec3(.76,.81,.9),vec3(1.61,1.34,1.16),smoothstep(.18,.87,uv.y));');
    shader.fragmentShader=shader.fragmentShader
      .replace(normal,normal+'\nnormal=normalize(-faceDirection*normal + .34*viewMatrix[1].xyz);')
      .replace(light,light+'\nreflectedLight.indirectDiffuse*=vec3(1.32,1.25,1.12);');
  };
  // limb() spans .35 across a circumference and .42 per metre along it.
  // The gate, cart and other timber still use the separate sawn-wood map.
  bark.map=barkTexture(T,1/.35,.73/.42);
  bark.color.set('#9f856e');
  const group=new T.Group();
  grasses(group,compact);
  groves(group,leaves,bark,compact,scene.getObjectByName('2022 LiDAR terrain with illustrative approach'));
  scene.add(group);
  // Cutout leaves often overlap by many layers. Give opaque terrain and
  // wall depths a chance to reject hidden foliage first.
  scene.traverse(mesh => {
    if(mesh.isMesh && mesh.material.alphaTest > 0) mesh.renderOrder = 4;
  });
}
