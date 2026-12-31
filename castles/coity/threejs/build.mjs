import {householdFor} from '../../../scripts/households/build.mjs'
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { gateBakeKey } from "./tools/gate-bake-key.mjs";
import { loader } from "../../../scripts/journey-loader.mjs";
import { standaloneNarration } from "../../../scripts/narration/standalone.mjs";
import { chapters } from "./src/stories.js";

const here = path => new URL(path, import.meta.url);
const ogmore = file => here("../../ogmore/threejs/assets/" + file);
const textures = {
  stone: ["old_stone_wall-Diffuse.jpg", 1024],
  stoneNormal: ["old_stone_wall-nor_gl.jpg", 1024],
  grain: ["white_plaster_rough_01-Diffuse.jpg", 512],
  mineral: ["rock_pitted_mossy-Diffuse.jpg", 768],
  slate: ["roof_slates_03-Diffuse.jpg", 768],
  wood: ["medieval_wood-Diffuse.jpg", 512],
  grass: ["leafy_grass-Diffuse.jpg", 768],
  dirt: ["stony_dirt_path-Diffuse.jpg", 768],
  soilAtlas: ["ground-nor_gl.jpg", 768],
  sky: ["kloppenheim_03_puresky-tonemapped.jpg", 2048],
};

const maps = Object.fromEntries(await Promise.all(Object.entries(textures).map(async ([id, [file, width]]) => {
  const image = sharp(await readFile(ogmore(file))).resize({ width, withoutEnlargement: true });
  if (id === "soilAtlas") {
    const bytes = await image.jpeg({ quality: 83, mozjpeg: true }).toBuffer();
    return [id, "data:image/jpeg;base64," + bytes.toString("base64")];
  }
  if (id === "grain") image.greyscale().linear(.35, 158);
  if (id === "mineral") image.greyscale();
  const normal = id === "stoneNormal";
  const resized = await image.webp({ quality: normal ? 92 : id === "mineral" ? 78 : 84 }).toBuffer();
  return [id, "data:image/webp;base64," + resized.toString("base64")];
})));
// The portrait shaders sample an eight-strip reflection atlas at explicit
// mip levels. Keep Ogmore's original resolution, layout and colour space.
maps["ward-steel"] = "data:image/jpeg;base64," + (await readFile(ogmore("ward-steel.jpg"))).toString("base64");
const land = (await readFile(here("assets/ground.bin"))).toString("base64");
async function pilotBake() {
  try {
    const { compatibleExports = [], sceneSha256, ...stamp } = JSON.parse(await readFile(here("bake/daylight.json"), "utf8"));
    const key = await gateBakeKey();
    // Alternate fingerprints are admitted only after reproducing the same
    // export, as with edits to the shared coursing source outside Coity's modes.
    let matches = stamp.key === key || compatibleExports.some(entry => entry.key === key);
    if (!matches && sceneSha256) {
      const { exportGateScene } = await import("./tools/export-gate.mjs");
      const scene = JSON.stringify(await exportGateScene());
      matches = createHash("sha256").update(scene).digest("hex") === sceneSha256;
    }
    if (stamp.preset !== "daylight" || !matches) {
      console.warn("Gate atlas is stale. Using live lighting.");
      return null;
    }
    const png = await readFile(here("bake/daylight.png"));
    if (createHash("sha256").update(png).digest("hex") !== stamp.pngSha256) {
      console.warn("Gate atlas does not match its manifest. Using live lighting.");
      return null;
    }
    return { ...stamp, data: "data:image/png;base64," + png.toString("base64") };
  } catch (error) {
    if (error.code !== "ENOENT") console.warn("Gate atlas could not be read. Using live lighting.");
    return null;
  }
}
const bake = await pilotBake();
const actors = {};
for (const id of ["walker", "carrier", "watchman", "shepherd"]) {
  const bytes = await readFile(ogmore(id+".glb"));
  actors[id] = "data:model/gltf-binary;base64,"+bytes.toString("base64");
}
const result = await build({
  entryPoints: [fileURLToPath(here("src/app.js"))],
  nodePaths: [fileURLToPath(here("node_modules/"))],
  plugins: [{
    name:"coity-household",
    setup(builder) {
      // Bind the shared performance to Coity's actual terrain triangles.
      builder.onResolve({filter:/^\.\/land\.js$/}, () => ({
        path:fileURLToPath(here("src/household-ground.js"))
      }));
      builder.onResolve({filter:/^three$/}, () => ({
        path:fileURLToPath(here("node_modules/three/build/three.module.js"))
      }));
    }
  }],
  bundle: true,
  minify: true,
  write: false,
  target: "es2022",
  define: { TOUR_HOUSEHOLD: JSON.stringify(householdFor('coity')), TEXTURES: JSON.stringify(maps), GROUND: JSON.stringify(land), GATE_BAKE: JSON.stringify(bake) },
});
const licence = await readFile(here("THREE-LICENSE.txt"), "utf8") + "\n" +
  await readFile(here("../../ogmore/threejs/WATCHMAN-LICENSE.txt"), "utf8");
const template = await readFile(here("src/view.html"), "utf8");
const script = "window.RESIDENTS="+JSON.stringify(actors)+";\n"+
  standaloneNarration("coity", chapters) +
  result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
await writeFile(process.env.BTR_STAGING ? process.env.BTR_STAGING+"/Coity.html" : here("Coity.html"), template.replace("/* BUNDLE */", () => script)
  .replace("<body>", () => "<body>\n"+loader("Coity Castle","coity"))
  .replace("<!-- THREE-LICENSE -->", () => "<!--\n" + licence + "-->"));
console.log("Built Coity.html");
