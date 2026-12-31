import {householdFor} from '../../../scripts/households/build.mjs'
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { hillPayload } from './tools/hill-payload.mjs';
import { readGateBake } from './tools/gate-bake-files.mjs';
import { loader } from '../../../scripts/journey-loader.mjs';
import { standaloneNarration } from '../../../scripts/narration/standalone.mjs';
import { chapters } from './src/chapters.mjs';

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
  soilAtlas: ['ground-nor_gl.jpg', 640],
  bark: ['medieval_wood-Diffuse.jpg', 512],
  sky: ['kloppenheim_03_puresky-tonemapped.jpg', 2048],
};
const images = Object.fromEntries(await Promise.all(
  Object.entries(imageFiles).map(async ([name, [file, width]]) => {
    const asset = fileURLToPath(new URL('assets/' + file, ogmore));
    const image = sharp(asset).resize({ width, withoutEnlargement: true });
    if (name === 'gateStone' || name === 'pores') image.greyscale();
    if (['sky','bark'].includes(name)) {
      const bytes = await image.webp({quality:80, effort:5}).toBuffer();
      return [name, 'data:image/webp;base64,' + bytes.toString('base64')];
    }
    // Use the denser JPEG encoding on the terrain only. Keep the distant
    // grass and path normals at their original resolution behind the wet bed.
    const ground = ['grass','grassNormal','path','pathNormal','soilAtlas'].includes(name);
    const bytes = await image.jpeg(ground ? { quality: 74, mozjpeg: true } : { quality: 82 }).toBuffer();
    return [name, 'data:image/jpeg;base64,' + bytes.toString('base64')];
  })
));
// Leave the filtered strips of the household reflection probe at their
// original spacing and resolution. It adds no new network request.
const probe = await readFile(new URL('assets/ward-steel.jpg', ogmore));
images.steel = 'data:image/jpeg;base64,' + probe.toString('base64');

const bundle = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['src/app.js'],
  nodePaths: [fileURLToPath(new URL('node_modules/', ogmore))],
  target: 'es2020',
  plugins: [hillPayload, {
    // Coity's close shadow pass must use the host's copy of Three, even
    // when both standalone workspaces have installed their dependencies.
    name: 'resident-light',
    setup(api) {
      api.onResolve({ filter: /^three$/ }, () => ({
        path: fileURLToPath(new URL('node_modules/three/build/three.module.js', ogmore)),
      }));
    },
  }],
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
  define: { TOUR_HOUSEHOLD: JSON.stringify(householdFor('newcastle')), ASSETS: JSON.stringify(images), CLAY_REVIEW: String(mode === '--clay'), GATE_BAKE: JSON.stringify(gateBake) },
});
const icon = await readFile(new URL('../../../assets/gate.png', root));
const template = (await readFile(new URL('src/view.html', root), 'utf8'))
  .replace('<body>', () => '<body>\n' + loader('Newcastle Castle', 'newcastle'))
  .replace('../../../assets/gate.png', 'data:image/png;base64,' + icon.toString('base64'));
const models = {};
const licence = await readFile(new URL('WATCHMAN-LICENSE.txt', ogmore), 'utf8');
for (const id of ['walker','carrier','watchman','shepherd']) {
  const bytes = await readFile(new URL('assets/'+id+'.glb', ogmore));
  models[id] = 'data:model/gltf-binary;base64,' + bytes.toString('base64');
}
const output = 'window.RESIDENTS=' + JSON.stringify(models) + ';\n/*! ' + licence + ' */\n' +
  standaloneNarration('newcastle', chapters) +
  bundle.outputFiles[0].text.replace(/^ +(?=\t)|[ \t]+$/gm, '').replaceAll('</script', '<\\/script');
await writeFile(reviewOutput ? resolve(reviewOutput) : process.env.BTR_STAGING ? resolve(process.env.BTR_STAGING,'Newcastle.html') : new URL('Newcastle.html', root),
  template.replace('/*BUNDLE*/', () => output));
if (!reviewOutput && !process.env.BTR_STAGING) await writeFile(new URL('THREE-LICENSE.txt', root), await readFile(new URL('THREE-LICENSE.txt', ogmore)));
if (!reviewOutput && !process.env.BTR_STAGING) await writeFile(new URL('WATCHMAN-LICENSE.txt', root), licence);
console.log('Built ' + (reviewOutput || 'Newcastle.html') +
  (Object.keys(gateBake).length ? ' with baked daylight' : ' with live light'));
