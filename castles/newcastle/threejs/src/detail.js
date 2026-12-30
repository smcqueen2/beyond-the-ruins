import { bedCoordinates } from './mortar.js';
import layout from './Layout.json';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep the release geometry and both irradiance charts intact. Only after
// mapping, sort the side triangles of the stones behind the broad faces.
// All the carved stones, joints, UVs and cap silhouettes are retained.
// Reuse the same buffers in close-ups, flight and the shadow pass.
function distantEdges(mesh) {
  const geometry = mesh.geometry;
  const source = geometry.index?.array, { position, normal } = geometry.attributes;
  const total = source?.length ?? position.count;
  if (total < 600) return;
  const indices = position.count > 65535 ? new Uint32Array(total) : new Uint16Array(total);
  let faces = 0, sides = total;
  for (let i = 0; i < total; i += 3) {
    const a = source ? source[i] : i;
    const b = source ? source[i+1] : i+1;
    const c = source ? source[i+2] : i+2;
    // The course generator always lays the outward faces in local +Z,
    // including the crowns which rotate with their parent frame.
    const edge = normal.getZ(a) + normal.getZ(b) + normal.getZ(c) < 1.55;
    const j = edge ? sides -= 3 : faces;
    if (!edge) faces += 3;
    indices[j] = a;
    indices[j+1] = b;
    indices[j+2] = c;
  }
  if (faces > total*.9 || !faces) return;
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.computeBoundingBox();
  const box = geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const d = box.distanceToPoint(camera.position);
    geometry.setDrawRange(0, d > 19 ? faces : total);
  };
  mesh.onBeforeShadow = () => geometry.setDrawRange(0, total);
}

// One draw per stone finish within a rigid assembly. Never cross a
// clipping group, a foundation layer, or a moving hinge on the modern gate.
function fittings(group, map) {
  const batches = new Map();
  const inverse = group.matrixWorld.clone().invert();
  group.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.material.map !== map ||
      mesh.name.includes(' facing (') || mesh.geometry.attributes.position.count > 1024) return;
    const key = mesh.material.id + ':' + Object.keys(mesh.geometry.attributes).sort().join(',');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(mesh);
  });
  for (const meshes of batches.values()) {
    if (meshes.length < 4) continue;
    const chunks = meshes.map(mesh => {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    });
    const geometry = mergeGeometries(chunks);
    if (!geometry) continue;
    const batch = new T.Mesh(geometry,meshes[0].material);
    batch.name = group.name + ' fittings';
    batch.receiveShadow = batch.castShadow = true;
    for (const mesh of meshes) mesh.removeFromParent();
    group.add(batch);
  }
}

// These surfaces are part of the inferred upper storeys. The four wall
// boxes overlap at the corners, so rotating the UVs independently makes
// adjacent pixels alternate between two different grains. Give their
// horizontal faces one continuous bed across the tower, including the
// extrusion over the west tower door.
function towerWalk(group, tower) {
  const p = new T.Vector3(), inverse = group.matrixWorld.clone().invert();
  function finish(source) {
    const m = source.clone();
    m.customProgramCacheKey = () => source.customProgramCacheKey() + '|tower-walk';
    m.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader,renderer);
      shader.uniforms.walkHeight = { value:tower.top };
      shader.vertexShader = 'varying float atWalk; uniform float walkHeight;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          atWalk = normal.y > .99 && abs(position.y - walkHeight) < .001 ? 1. : 0.;
        `);
      shader.fragmentShader = 'varying float atWalk;\n' +
        shader.fragmentShader.replace('#include <normal_fragment_begin>', `
          #include <normal_fragment_begin>
          vec2 walk = vMapUv * 2.7;
          vec2 extent = fwidth(walk);
          float pixel = max(extent.x, extent.y);
          if (atWalk > .99) {
            walk += .024*(vec2(grain, shell)-.34)+.023*sin(walk.xy*3.4+walk.yx*.51);
            float row = floor(walk.y/.41);
            walk.x += .65*fract(row*.618);
            vec2 pitch = vec2(.56+.24*fract(row*.459),.41);
            vec2 id = floor(walk/pitch);
            float tone = fract(dot(id, vec2(.173,.743))+.41*fract(id.y*.53+id.x*.62));
            vec2 margins = (.5-abs(fract(walk/pitch)-.5))*pitch;
            float edge = min(margins.x,margins.y) + .009*(grain-.34);
            float joint = 1.-smoothstep(.001,.009+.78*pixel,edge);
            float nearWalk = 1.-smoothstep(.024,.095,pixel);
            diffuseColor.rgb *= vec3(1.41,1.34,1.21) + nearWalk*(.58*(tone-.5) - .56*joint);
          }
        `);
    };
    return m;
  }
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const opening = Array.isArray(mesh.material) && mesh.geometry.type==='ExtrudeGeometry';
    if (!opening && mesh.name !== group.name+' fittings') return;
    const {position, normal, uv} = mesh.geometry.attributes;
    const frame = opening ? inverse.clone().multiply(mesh.matrixWorld) : mesh.matrix;
    let horizontal = false;
    for (let i=0;i<position.count;i++) {
      if (normal.getY(i)<.99 || Math.abs(position.getY(i)-tower.top)>.001) continue;
      p.fromBufferAttribute(position,i).applyMatrix4(frame);
      uv.setXY(i,p.x/2.7,-p.z/2.7);
      horizontal = true;
    }
    if (!horizontal) return;
    if (opening) mesh.material = [mesh.material[0], finish(mesh.material[1])];
    else mesh.material = finish(mesh.material);
  });
}

export function detail(scene, map, compact) {
  scene.updateMatrixWorld(true);
  const [south,west] = layout.plan.towers;
  for (const [name,tower] of [['Romanesque south gateway'],['South tower survey envelope'],
    ['South tower upper storey and parapet',south],['West tower reconstructed upper masonry',west]]) {
    const group = scene.getObjectByName(name);
    fittings(group, map);
    if (tower) towerWalk(group, tower);
  }
  scene.traverse(mesh => {
    // Keep each battered bed's UV projection in its local frame. Assign
    // only after grouping so the lightmap fallback has identical batches.
    if (mesh.isMesh && mesh.material.map === map && !mesh.isInstancedMesh) bedCoordinates(mesh.geometry);
    if (!mesh.isMesh || !mesh.name.includes(' facing (')) return;
    // Let the expensive bedding material shade just the open joints.
    mesh.renderOrder = -1;
    if (!compact) distantEdges(mesh);
  });
}
