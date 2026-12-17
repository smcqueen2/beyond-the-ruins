import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

// Inputs shared by the standalone viewer and the Cycles export. The live-only
// viewer continues working if a chart no longer describes this version.
export async function gateBakeKey() {
  const files = [
    "assets/ground.bin", "package-lock.json", "src/Layout.json", "src/daylight.json",
    "src/architecture.js", "src/facing.js", "src/ground.js", "src/masonry.js",
    "src/north-east-gate.js", "src/slate.js", "src/surveyed-buildings.js",
    "../../newcastle/threejs/src/facing.js",
  ];
  const base = new URL("../", import.meta.url);
  const contents = await Promise.all(files.map(file => readFile(new URL(file, base))));
  const hash = createHash("sha256");
  files.forEach((file, i) => hash.update(file).update("\0").update(contents[i]).update("\0"));
  return hash.digest("hex");
}
