import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { gateBakeKey } from "./gate-bake-key.mjs";

const coity = fileURLToPath(new URL("../", import.meta.url));
export async function exportGateScene() {
  const data = (await readFile(new URL("../assets/ground.bin", import.meta.url))).toString("base64");
  const result = await build({
  stdin: { resolveDir: coity, contents: `
    import * as THREE from "three";
    import { castle } from "./src/architecture.js";
    import { insideFabric, landscape, surfaceHeight } from "./src/ground.js";
    import daylight from "./src/daylight.json";

    const colours = [];
    function material(colour, vertexColors = false) {
      const index = colours.push(colour) - 1;
      const surface = new THREE.MeshStandardMaterial({ vertexColors });
      surface.userData.albedo = index;
      return surface;
    }
    const stone = material([.22,.19,.15]);
    const dressing = () => material([.29,.25,.205]);
    const iron = () => material([.10,.09,.075]);
    const timber = () => material([.19,.13,.083]);
    const terrain = material([.20,.225,.115]);
    const masonry = {
      stone, facing: material([.27,.23,.18], true), vault: stone, dressed: dressing(),
      ribs: Array.from({length:4}, dressing), trim: dressing(),
      slate: material([.15,.16,.17]), slateFace: material([.15,.16,.17], true),
      ridge: material([.18,.17,.15]), wood: timber(), iron: iron(), recess: material([.065,.06,.055]),
      gate: {
        mortar: material([.27,.23,.18]), rubble: material([.27,.23,.18], true),
        ashlar: Array.from({length:4}, dressing), lining: Array.from({length:4}, dressing),
        timber: Array.from({length:3}, timber), iron: iron(),
      },
    };

    const bounds = [-72, 87, -51, 40];
    const field = { bounds: [-63.5, 76.5, -42.5, 34.5], triangles: [] };
    const probes = { start: [-56, -34], step: [9, 9], columns: 15, rows: 9, heights: [1.55, 6.0], points: [] };
    for (const height of probes.heights) {
      for (let j = 0; j < probes.rows; j++) {
        for (let i = 0; i < probes.columns; i++) {
          const x = probes.start[0] + i * probes.step[0], n = probes.start[1] + j * probes.step[1];
          const blocked = insideFabric(x, n, .25);
          probes.points.push(blocked ? null : [x, n, surfaceHeight(x, n) + height]);
        }
      }
    }
    const context = [];
    const surfaces = new Map();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const u = new THREE.Vector3();
    const v = new THREE.Vector3();
    const normal = new THREE.Vector3();

    function collect(group, object, geometry) {
      const position = geometry.attributes.position;
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      if (max.x < bounds[0] || min.x > bounds[1] || -min.z < bounds[2] || -max.z > bounds[3]) return;
      const point = i => [position.getX(i), -position.getZ(i), position.getY(i)];
      const vertex = i => geometry.index ? geometry.index.getX(i) : i;
      const count = geometry.index?.count ?? position.count;
      const { id, face } = object.userData.bakeSurface ?? {};
      const albedo = object.material.userData.albedo;
      const ranges = [];
      if (face === "top") {
        const top = geometry.groups.find(group => group.materialIndex === 2);
        if (!top || top.count !== 6 || geometry.index) throw Error("Box top chart changed: " + id);
        ranges.push(top.start);
      } else if (face === "quads") {
        if (geometry.index || count % 6) throw Error("Lining chart changed: " + id);
        for (let start = 0; start < count; start += 6) ranges.push(start);
      }
      const excluded = new Set();
      if (id) {
        if (surfaces.has(id)) throw Error("Duplicate bake surface: " + id);
        const charts = [];
        for (const start of ranges) {
          const positions = Array.from({ length: 6 }, (_, i) => point(start + i));
          a.fromArray(positions[0]); b.fromArray(positions[1]); c.fromArray(positions[2]);
          u.subVectors(b, a).normalize();
          v.subVectors(c, a);
          normal.crossVectors(u, v);
          if (normal.lengthSq() < 1e-12) continue;
          v.crossVectors(normal, u).normalize();
          const projected = positions.map(p => {
            b.fromArray(p).sub(a);
            return [b.dot(u), b.dot(v)];
          });
          const low = [Math.min(...projected.map(p => p[0])), Math.min(...projected.map(p => p[1]))];
          const size = [Math.max(...projected.map(p => p[0])) - low[0], Math.max(...projected.map(p => p[1])) - low[1]];
          if (Math.min(...size) < .001) continue;
          const uv = projected.map(p => p.map((value, j) => (value - low[j]) / size[j]));
          charts.push({ start, size, uv, positions });
          excluded.add(start).add(start + 3);
        }
        surfaces.set(id, { count, albedo, charts });
      }
      for (let i = 0; i < count; i += 3) {
        if (excluded.has(i)) continue;
        const triangle = [point(vertex(i)), point(vertex(i + 1)), point(vertex(i + 2))];
        const east = triangle.map(p => p[0]);
        const north = triangle.map(p => p[1]);
        if (Math.max(...east) < bounds[0] || Math.min(...east) > bounds[1] ||
            Math.max(...north) < bounds[2] || Math.min(...north) > bounds[3]) continue;
        if (!group && triangle.every(([e,n]) =>
          e >= field.bounds[0] && e <= field.bounds[1] && n >= field.bounds[2] && n <= field.bounds[3])) {
          field.triangles.push([albedo, triangle]);
          continue;
        }
        context.push([albedo, triangle]);
      }
    }
    castle(masonry, collect);
    const ground = landscape(null);
    ground.material.userData.albedo = terrain.userData.albedo;
    collect(null, ground, ground.geometry);
    module.exports = { daylight, colours, context, surfaces: Object.fromEntries(surfaces), bounds, field, probes };
  ` },
  nodePaths: [resolve(coity, "node_modules")],
  bundle: true,
  platform: "node",
  write: false,
  define: { GROUND: JSON.stringify(data) },
  });
  const output = {};
  new Function("module", result.outputFiles[0].text)(output);
  return output.exports;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const scene = { key: await gateBakeKey(), ...await exportGateScene() };
  const destination = resolve(process.argv[2] ?? "gate-scene.json");
  await writeFile(destination, JSON.stringify(scene));
  console.log("Gate scene exported", scene.context.length, "context triangles and", Object.keys(scene.surfaces).length, "receivers");
}
