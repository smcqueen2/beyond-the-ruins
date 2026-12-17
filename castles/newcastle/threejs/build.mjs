import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readGateBake } from './tools/gate-bake-files.mjs';

const root = new URL('./', import.meta.url);
const ogmore = new URL('../../ogmore/threejs/', root);
const require = createRequire(new URL('package.json', ogmore));
const { build } = require('esbuild');
const sharp = require('sharp');
const mode = process.argv[2];
const reviewOutput = ['--clay', '--live'].includes(mode) ? process.argv[3] : undefined;
if (mode && !reviewOutput) throw new Error('Usage: node build.mjs [--clay|--live output.html]');
const bakeFiles = await Promise.all(['sun', 'overcast'].map(async preset =>
  [preset, mode ? null : await readGateBake(undefined, preset)]));
const gateBake = Object.fromEntries(bakeFiles.filter(([, bake]) => bake));

// Use the same licensed surface maps and toolchain as the Ogmore viewer.
const imageFiles = {
  gateStone: ['rock_pitted_mossy-Diffuse.jpg', 1024],
  pores: ['white_plaster_rough_01-Diffuse.jpg', 512],
  grass: ['leafy_grass-Diffuse.jpg', 768],
  grassNormal: ['leafy_grass-nor_gl.jpg', 640],
  path: ['stony_dirt_path-Diffuse.jpg', 768],
  pathNormal: ['stony_dirt_path-nor_gl.jpg', 640],
  bark: ['medieval_wood-Diffuse.jpg', 512],
  sky: ['kloppenheim_03_puresky-tonemapped.jpg', 2048],
};
const images = Object.fromEntries(await Promise.all(
  Object.entries(imageFiles).map(async ([name, [file, width]]) => {
    const asset = fileURLToPath(new URL('assets/' + file, ogmore));
    const image = sharp(asset).resize({ width, withoutEnlargement: true });
    if (name === 'gateStone' || name === 'pores') image.greyscale();
    const bytes = await image.jpeg({ quality: 82 }).toBuffer();
    return [name, 'data:image/jpeg;base64,' + bytes.toString('base64')];
  })
));
// Derive fine tangent-space relief from the CC0 rock image. Wrap the samples at the tile edge.
const normalSize = 512;
const stone = await sharp(fileURLToPath(new URL('assets/rock_pitted_mossy-Diffuse.jpg', ogmore)))
  .resize(normalSize, normalSize).greyscale().raw().toBuffer();
const normals = Buffer.alloc(normalSize ** 2 * 3);
const sample = (x, y) => stone[((y + normalSize) % normalSize) * normalSize + (x + normalSize) % normalSize];
for (let y = 0; y < normalSize; y++) {
  for (let x = 0; x < normalSize; x++) {
    const nx = (sample(x - 1, y) - sample(x + 1, y)) * 0.009;
    const ny = (sample(x, y + 1) - sample(x, y - 1)) * 0.009;
    const length = Math.hypot(nx, ny, 1);
    const i = (y * normalSize + x) * 3;
    normals[i] = Math.round(127.5 * (1 + nx / length));
    normals[i + 1] = Math.round(127.5 * (1 + ny / length));
    normals[i + 2] = Math.round(127.5 * (1 + 1 / length));
  }
}
const normalBytes = await sharp(normals, { raw: { width: normalSize, height: normalSize, channels: 3 } })
  .png().toBuffer();
images.gateNormal = 'data:image/png;base64,' + normalBytes.toString('base64');

const bundle = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['src/app.js'],
  nodePaths: [fileURLToPath(new URL('node_modules/', ogmore))],
  loader: { '.bin': 'binary' },
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
  define: { ASSETS: JSON.stringify(images), CLAY_REVIEW: String(mode === '--clay'), GATE_BAKE: JSON.stringify(gateBake) },
});
const template = await readFile(new URL('src/view.html', root), 'utf8');
const output = bundle.outputFiles[0].text.replace(/[ \t]+$/gm, '').replaceAll('</script', '<\\/script');
await writeFile(reviewOutput ? resolve(reviewOutput) : new URL('Newcastle.html', root),
  template.replace('/*BUNDLE*/', () => output));
if (!reviewOutput) await writeFile(new URL('THREE-LICENSE.txt', root), await readFile(new URL('THREE-LICENSE.txt', ogmore)));
console.log('Built ' + (reviewOutput || 'Newcastle.html') +
  (Object.keys(gateBake).length ? ' with baked daylight' : ' with live light'));
