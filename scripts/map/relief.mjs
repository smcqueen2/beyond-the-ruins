// Optional, offline cartography step. See docs/map-relief.md for source credits.
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const root = new URL("../../", import.meta.url);
const sharp = createRequire(new URL("castles/ogmore/threejs/package.json", root))("sharp");
const z = 8, west = 122, north = 81, columns = 7, rows = 6;
const width = columns * 256, height = rows * 256;
const heights = new Float32Array(width * height);
const sources = new Set();

async function loadTile(column, row) {
  const url = `https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${z}/${west + column}/${north + row}.png`;
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const files = response.headers.get("x-amz-meta-x-imagery-sources");
  if (!files) throw new Error(`Missing source credits for ${url}`);
  for (const file of files.split(/,\s*/)) sources.add(file.split("/")[0]);

  // Terrarium RGB encodes metres above sea level with a 32,768 m offset.
  const { data, info } = await sharp(await response.arrayBuffer()).raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 256 || info.height !== 256 || info.channels !== 3) throw new Error(`Unexpected tile at ${url}`);
  for (let i = 0; i < 256 * 256; i++) {
    const x = column * 256 + i % 256;
    const y = row * 256 + Math.floor(i / 256);
    heights[y * width + x] = data[i * 3] * 256 + data[i * 3 + 1] + data[i * 3 + 2] / 256 - 32768;
  }
}

for (let column = 0; column < columns; column++) {
  await Promise.all(Array.from({ length: rows }, (_, row) => loadTile(column, row)));
}
console.log("Terrain sources", [...sources].sort());
if ([...sources].some(source => !["etopo1", "srtm", "gmted"].includes(source))) {
  throw new Error("Update the terrain credits before publishing.");
}

function fade(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Combine the local slope with a wider sample to keep long ridges legible
// when scaled down on a phone. The sun is in the north-west, screen y is south.
const shade = Buffer.alloc(width * height, 128);
for (let y = 4; y < height - 4; y++) {
  for (let x = 4; x < width - 4; x++) {
    const i = y * width + x;
    if (heights[i] <= 0) continue;
    const slope = d => heights[i + d] + heights[i + d * width] - heights[i - d] - heights[i - d * width];
    const lighting = Math.tanh((slope(1) + 0.25 * slope(4)) / 220);
    const edge = fade(Math.min(x, width - x, y, height - y) / 162);
    shade[i] = 128 + Math.round(127 * edge * fade(heights[i] / 65) * lighting);
  }
}

// Reduce and quantise the signed light before applying the two ink colours.
const { data, info } = await sharp(shade, { raw: { width, height, channels: 1 } })
  .resize(columns * 192).greyscale().raw().toBuffer({ resolveWithObject: true });
const rgba = Buffer.alloc(data.length * 4);
const shadow = [39, 79, 66], highlight = [255, 249, 221];
for (let i = 0; i < data.length; i++) {
  const level = Math.round((data[i] - 128) / 18);
  if (!level) continue;
  rgba.set(level > 0 ? highlight : shadow, i * 4);
  rgba[i * 4 + 3] = level > 0 ? level * 32 : -level * 17;
}

const image = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
  .webp({ lossless: true, effort: 6 }).toBuffer();
await mkdir(new URL("assets/map/", root), { recursive: true });
await writeFile(new URL("assets/map/relief.webp", root), image);
console.log(info.width, info.height, image.length, "bytes");
