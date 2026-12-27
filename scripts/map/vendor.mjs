// Run npm ci && npm run build in scripts/map to refresh the static browser dependencies.
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const outdir = fileURLToPath(new URL("../../assets/map/", import.meta.url));
const { metafile } = await build({
  stdin: {
    contents: `
      export { default as L } from "leaflet";
      export { default as Supercluster } from "supercluster";
      export { VectorTile } from "@mapbox/vector-tile";
      export { default as Pbf } from "pbf";
      import "leaflet/dist/leaflet.css";
    `,
    resolveDir: import.meta.dirname,
  },
  bundle: true, minify: true, format: "esm", metafile: true,
  entryNames: "vendor", outdir, loader: { ".png": "dataurl" },
  legalComments: "none", banner: { js: "/*! See vendor-licenses.txt for licences. */" },
});

const packages = new Set(Object.keys(metafile.inputs)
  .map(path => path.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]).filter(Boolean));
const notices = [];
for (const path of [...packages].sort()) {
  const { name, version } = JSON.parse(await readFile(path + "/package.json"));
  const licence = await readFile(path + (name === "@mapbox/vector-tile" ? "/LICENSE.txt" : "/LICENSE"), "utf8");
  notices.push(name + " " + version + "\n\n" + licence.trim().replace(/\r/g, "").replace(/[ \t]+$/gm, ""));
}
await writeFile(outdir + "/vendor-licenses.txt", notices.join("\n\n--------------------\n\n") + "\n");
