import { bedCoordinates } from './mortar.js';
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

export function detail(scene, map, compact) {
  scene.updateMatrixWorld(true);
  for (const name of ['Romanesque south gateway','South tower survey envelope',
    'South tower upper storey and parapet','West tower reconstructed upper masonry']) {
    fittings(scene.getObjectByName(name), map);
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
