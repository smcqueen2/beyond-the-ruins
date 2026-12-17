import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const here = path => new URL(path, import.meta.url);
const ogmore = file => here("../../ogmore/threejs/assets/" + file);
const textures = {
  stone: ["old_stone_wall-Diffuse.jpg", 1024],
  stoneNormal: ["old_stone_wall-nor_gl.jpg", 1024],
  grain: ["white_plaster_rough_01-Diffuse.jpg", 512],
  slate: ["roof_slates_03-Diffuse.jpg", 768],
  wood: ["medieval_wood-Diffuse.jpg", 512],
  grass: ["leafy_grass-Diffuse.jpg", 768],
  sky: ["kloppenheim_03_puresky-tonemapped.jpg", 2048],
};

const maps = Object.fromEntries(await Promise.all(Object.entries(textures).map(async ([id, [file, width]]) => {
  const image = sharp(await readFile(ogmore(file))).resize({ width, withoutEnlargement: true });
  if (id === "grain") image.greyscale().linear(.35, 158);
  const resized = await image.jpeg({ quality: 83 }).toBuffer();
  return [id, "data:image/jpeg;base64," + resized.toString("base64")];
})));
const land = (await readFile(here("assets/ground.bin"))).toString("base64");
const result = await build({
  entryPoints: [here("src/app.js").pathname],
  nodePaths: [fileURLToPath(here("node_modules/"))],
  bundle: true,
  minify: true,
  write: false,
  target: "es2022",
  define: { TEXTURES: JSON.stringify(maps), GROUND: JSON.stringify(land) },
});
const licence = await readFile(here("THREE-LICENSE.txt"), "utf8");
const template = await readFile(here("src/view.html"), "utf8");
const script = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
await writeFile(here("Coity.html"), template.replace("/* BUNDLE */", () => script)
  .replace("<!-- THREE-LICENSE -->", () => "<!--\n" + licence + "-->"));
console.log("Built Coity.html");
