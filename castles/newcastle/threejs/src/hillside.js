import * as T from 'three';
import { gatePoint, gateOffset, groundCover, height } from './site.js';
import { randomStream } from './habitat.js';
import { toWall, yardWear, surface } from './finish.js';

const { cos, sin, PI } = Math;
const turn = 2*PI;

// A small set of bent blades and low spreading leaves. Each instance is
// anchored to a triangle of the displayed hill.
function clump(compact) {
  const random = randomStream(903), positions = [], colours = [], index = [];
  for (let i=0; i<(compact ? 9 : 16); i++) {
    const angle = i*2.399, x = cos(angle), z = sin(angle);
    const wide = i%5 === 0;
    const h = wide ? .44 : .6 + random()*.52;
    const spread = wide ? .52 : .17 + random()*.38, width = wide ? .086 : .025 + random()*.029;
    const base = positions.length/3;
    function leaf(t, side, gain) {
      const radial = .08 + t*t*spread;
      positions.push(x*radial-z*width*side, -.14 + h*t, z*radial+x*width*side);
      colours.push(gain*(wide ? .68 : 1),gain,gain*(wide ? 1.08 : .88));
    }
    leaf(0,-.46,.23);
    leaf(0,.46,.32);
    leaf(.57,-1,.76);
    leaf(.57,1,.83);
    leaf(1,0,1.35);
    index.push(base,base+1,base+2, base+2,base+1,base+3, base+2,base+3,base+4);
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
  for (const [i,[x,y,z,w,h,angle,colour]] of specimens.entries()) {
    obj.position.set(x,y,z);
    obj.scale.set(w,h,w);
    obj.rotation.y=angle;
    obj.updateMatrix();
    plants.setMatrixAt(i,obj.matrix);
    plants.setColorAt(i,colour);
  }
  plants.castShadow = casts;
  plants.receiveShadow = true;
  plants.name = name;
  group.add(plants);
}

function grasses(group, compact) {
  const random = randomStream(1842), plants = [];
  const dark = new T.Color('#60752e'), sun = new T.Color('#bcaf68');
  function tuft(x,z,h) {
    const [u,v] = gateOffset(x,z);
    // Keep foundation traces and gravel, thresholds and trail centre clear.
    if (u>2.32 && v<0 || u>-.75 && v<-30) return;
    if (Math.abs(u)<1.19 && Math.abs(v)<6 || yardWear(u,v)>.55) return;
    const y = surface(x,z), d = toWall(x,y,z);
    if (d<.025 || groundCover(x,z)[0]>.73) return;
    const colour = dark.clone().lerp(sun, random()**1.8);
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
  batch(group,clump(compact),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    plants,'Tufts on the batter and verge');
}

// Reuse the hill's cutout leaf texture on overlapping, pitched fans. The
// coppices are illustrative scenery beyond the ward and add no survey claims.
function crown(compact) {
  const random = randomStream(1514);
  const p=[], uv=[], colour=[], indices=[];
  for (let i=0;i<(compact ? 22 : 35);i++) {
    const a=i*2.399, radius=.31*Math.sqrt(random()), tilt=.32+random()*1.2;
    const x=cos(a)*radius,z=sin(a)*radius,y=.54+random()*.34-.43*radius;
    const scale=.16+random()*.118, axis=turn*random();
    const center=p.length/3, light=.8+1.12*(y-.35);
    p.push(x,y+.086,z);
    uv.push(.5,.5);
    colour.push(light,light,light);
    for(let k=0;k<6;k++){
      const u=cos(k*turn/6), v=sin(k*turn/6), depth=cos(tilt)*v;
      p.push(x+scale*(u*cos(axis)-depth*sin(axis)),y+scale*v*sin(tilt),z+scale*(u*sin(axis)+depth*cos(axis)));
      uv.push(.5+.54*u,.5+.54*v);
      const shade=light*(1+.3*v);
      colour.push(shade,shade,shade);
      indices.push(center,center+1+k,center+1+(k+1)%6);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function groves(group,leaves,bark,compact,terrain) {
  const random = randomStream(927), trees=[], bushes=[], trunks=[];
  const colours = ['#859c4f','#587c3d','#728544','#6f8b52','#9ba653'].map(c=>new T.Color(c));
  function plant(x,z,size,shrub) {
    if (toWall(x,height(x,z),z)<size*.5 || groundCover(x,z)[0]>.055) return;
    // Keep a corridor clear for both sides of the slit study and the
    // longer portrait camera. The south approach also needs headroom.
    if (!shrub && x< -30 && Math.abs(z-8)<13) return;
    if (!shrub && Math.abs(gateOffset(x,z)[0])<6 && z>12) return;
    const y=height(x,z), a=turn*random();
    const colour=colours[Math.floor(random()*colours.length)];
    (shrub ? bushes : trees).push([x,y-(shrub ? .32*size : 0),z,size*(.83+.41*random()),size,a,colour]);
    if(!shrub) trunks.push([x,y+.19*size,z,size,size,a,new T.Color('#99745b')]);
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
  const spray=crown(compact);
  const crownMaterial = leaves.clone();
  crownMaterial.emissive.set('#172815');
  batch(group,spray,crownMaterial,trees,'Woodland beyond the hill');
  batch(group,spray,crownMaterial,bushes,'Scrub below the curtain',true);
  const wood=bark.clone();
  wood.vertexColors=false;
  batch(group,new T.CylinderGeometry(.017,.031,.72,5),wood,trunks,'Distant trunks');
  // Root shade beyond the directional light's near shadow map. Only
  // inspect terrain samples inside each crown's footprint.
  const {position,cover}=terrain.geometry.attributes;
  const rows=[];
  for (let i=0;i<position.count;i++) {
    const z=position.getZ(i);
    if (!rows.length || z!==rows[rows.length-1].z) rows.push({z,first:i});
    rows[rows.length-1].end=i+1;
  }
  for (const [x,,z,w] of [...trees,...bushes]) {
    const radius=w*.53+.31;
    for (const row of rows) {
      if (Math.abs(row.z-z)>radius) continue;
      for(let i=row.first;i<row.end;i++){
        const dx=position.getX(i)-x;
        if (dx>radius) break;
        if (dx< -radius) continue;
        const shadow=1-T.MathUtils.smoothstep(Math.hypot(dx,row.z-z),.05,radius);
        cover.setY(i,Math.max(cover.getY(i),shadow*1.74));
      }
    }
  }
}

export function hillside(scene, compact) {
  const leaves=scene.getObjectByName('Alpha-cut foliage sprays').material;
  const bark=scene.getObjectByName('Tapered branches and roots').material;
  leaves.alphaToCoverage=false;
  leaves.alphaTest=.30;
  bark.color.set('#9f856e');
  const group=new T.Group();
  grasses(group,compact);
  groves(group,leaves,bark,compact,scene.getObjectByName('2022 LiDAR terrain with illustrative approach'));
  scene.add(group);
}
