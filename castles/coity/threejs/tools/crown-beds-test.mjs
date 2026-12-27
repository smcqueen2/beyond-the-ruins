import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const require = createRequire(new URL("package.json", root));
const { build } = require("esbuild");
const src = new URL("src/", root);
const facing = await readFile(new URL("facing.js", src), "utf8");

// Use the castle's own openings, including the grouped trefoils,
// splayed reveals and the six little putlog holes on the east gate.
const result = await build({
  stdin: {
    resolveDir: fileURLToPath(src),
    contents: `
      import { castle } from "./architecture.js";
      import { MeshStandardMaterial } from "three";
      const plain = new MeshStandardMaterial(), colour = new MeshStandardMaterial({vertexColors:true});
      colour.userData.flush = true;
      const four = Array(4).fill(plain);
      castle({
        stone:plain, facing:colour, vault:plain, dressed:plain, ribs:four, trim:plain,
        slate:plain, slateFace:colour, ridge:plain, wood:plain, iron:plain, recess:plain,
        gate:{ mortar:plain, rubble:colour, ashlar:four, lining:four, timber:four, iron:plain }
      });
    `
  },
  define: { GROUND: JSON.stringify((await readFile(new URL("assets/ground.bin", root))).toString("base64")) },
  plugins: [{
    name: "measure-courses",
    setup(builder) {
      builder.onLoad({filter:/coity[\\/]threejs[\\/]src[\\/]facing\.js$/}, () => ({
        // Observe the actual display profiles immediately before laying stones.
        contents: facing.replace("  const breaks =",
          "  if (outlines.length) sample(arguments[2], outlines, gapAt);\n  const breaks =")
      }));
    }
  }],
  bundle: true, platform: "node", write: false, external: ["three", "three/*"]
});

let panels = 0, holes = 0, closest = Infinity;
function sample({seed, bottom, top, outlines}, profiles, gapAt) {
  const rows = new Set([bottom, top]);
  for (const [i, points] of outlines.entries()) {
    const profile = profiles[i];
    if (points.length === 4) assert.deepEqual(profile, points);
    for (const [, y] of profile) if (y > bottom && y < top) rows.add(y);
    // Between vertices both profiles are linear. Check both limits at
    // every change in slope, before adding the regular mortar allowance.
    for (const [, level] of [...points, ...profile]) {
      for (const y of [level - 1e-7, level]) {
        const gap = gapAt(points, y, 0);
        if (!gap) continue;
        const enlarged = gapAt(profile, y, 0);
        assert.ok(enlarged && enlarged[0] <= gap[0] + 1e-6 && enlarged[1] >= gap[1] - 1e-6,
          "Narrowed opening on panel " + seed);
      }
    }
    holes++;
  }
  const sorted = [...rows].sort((a,b) => a - b);
  for (let i = 1; i < sorted.length; i++) closest = Math.min(closest, sorted[i] - sorted[i-1]);
  panels++;
}
new Function("require", "sample", result.outputFiles[0].text)(require, sample);
assert.equal(panels, 40);
assert.equal(holes, 60);
assert.ok(closest >= .095);
console.log(panels, "panels,", holes, "clear apertures, smallest bed interval", closest.toFixed(4), "m");
