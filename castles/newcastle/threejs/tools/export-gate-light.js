import * as T from 'three';
import { architecture } from '../src/architecture.js';
import { gatePoint, groundCover, height } from '../src/site.js';
import { gateLightSurfaces } from '../src/gate-light-surfaces.js';
import { wardGround, wardLightSurfaces } from '../src/ward-light-surfaces.js';
import daylight from '../src/daylight.json';

const scene = new T.Scene();
const maps = Object.fromEntries(['path', 'gateStone', 'gateNormal', 'pores']
  .map(name => [name, new T.Texture()]));
const layers = architecture(scene, maps);
layers.footings.visible = layers.strippedEast.visible = layers.exposedWest.visible = false;
scene.updateMatrixWorld(true);
const portal = scene.getObjectByName('Romanesque south gateway');
const toGate = portal.matrixWorld.clone().invert();
const bounds = new T.Box3(new T.Vector3(-32, -14, -48), new T.Vector3(32, 16, 26));
const nearPortal = new T.Box3(new T.Vector3(-9, -5, -8), new T.Vector3(9, 9, 9));

const context = [];
const point = new T.Vector3();
const terrain = { vertices: [], faces: [], ground: [] };
// Sample the same grade function as the viewer, including the threshold treatment.
const columns = 129, rows = 149;
for (let row = 0; row < rows; row++) {
  for (let col = 0; col < columns; col++) {
    const x = -32 + col * 0.5, z = -48 + row * 0.5;
    const world = gatePoint(x, 0, z);
    terrain.vertices.push(x, height(world.x, world.z) - portal.position.y, z);
    terrain.ground.push(Math.round(groundCover(world.x, world.z)[0] * 255));
    const a = row * columns + col;
    if (col < columns - 1 && row < rows - 1) terrain.faces.push(a, a + columns, a + 1,
      a + 1, a + columns, a + columns + 1);
  }
}
context.push(terrain);

scene.traverseVisible(mesh => {
  if (!mesh.isMesh || mesh.isInstancedMesh) return;
  const source = mesh.geometry.attributes.position;
  if (!source) return;
  const transform = toGate.clone().multiply(mesh.matrixWorld);
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const volume = mesh.geometry.boundingBox.clone().applyMatrix4(transform);
  if (!volume.intersectsBox(bounds)) return;
  // In the distance the backing walls have the same silhouettes at bake scale.
  if (mesh.name.includes('facing (') && !volume.intersectsBox(nearPortal)) return;

  const vertices = [];
  for (let i = 0; i < source.count; i++) {
    point.fromBufferAttribute(source, i).applyMatrix4(transform);
    vertices.push(...point.toArray().map(n => Math.round(n * 10000) / 10000));
  }
  const index = mesh.geometry.index;
  const faces = index ? [...index.array] : Array.from({ length: source.count }, (_, i) => i);
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const albedo = material?.color?.toArray().map(channel => Math.round(channel * (material.vertexColors ? 0.67 : 0.77) * 16) / 16)
    ?? [0.25, 0.22, 0.18];
  context.push({ vertices, faces, albedo });
});

export const sceneData = {
  context, bounds: [bounds.min.toArray(), bounds.max.toArray()],
  surfaces: [...gateLightSurfaces, ...wardLightSurfaces, wardGround].map(surface => {
    const { id, extent, columns, normal, receiver, rows = 1, density = 1 } = surface;
    const [[u0, u1], [v0, v1]] = extent;
    const grid = [];
    for (let i = 0; i <= columns; i++) {
      const u = T.MathUtils.lerp(u0, u1, i / columns);
      grid.push(Array.from({ length: rows + 1 }, (_, j) => receiver(u, T.MathUtils.lerp(v0, v1, j / rows))));
    }
    return { id, extent, normal, grid, density };
  }),
  daylight: Object.fromEntries(Object.entries(daylight).map(([preset, rig]) => [preset, {
    sky: new T.Color(rig.sky).toArray(), sun: new T.Color(rig.key).toArray(),
    sunDirection: new T.Vector3(...rig.position).transformDirection(toGate).toArray(),
    sunPower: rig.intensity, fill: rig.fill,
  }])),
};
