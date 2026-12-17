import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const ogmore = new URL('../../ogmore/threejs/', root);
const require = createRequire(new URL('package.json', ogmore));
const { build } = require('esbuild');
const sharp = require('sharp');

// Use the same licensed surface maps and toolchain as the Ogmore viewer.
const imageFiles = {
  rubble: ['old_stone_wall-Diffuse.jpg', 1536],
  rubbleNormal: ['old_stone_wall-nor_gl.jpg', 1024],
  rock: ['rock_pitted_mossy-Diffuse.jpg', 768],
  grass: ['leafy_grass-Diffuse.jpg', 768],
  path: ['stony_dirt_path-Diffuse.jpg', 768],
  sky: ['kloppenheim_03_puresky-tonemapped.jpg', 2048],
};
const images = Object.fromEntries(await Promise.all(
  Object.entries(imageFiles).map(async ([name, [file, width]]) => {
    const asset = fileURLToPath(new URL('assets/' + file, ogmore));
    const image = sharp(asset).resize({ width, withoutEnlargement: true });
    if (name === 'rock') image.greyscale().linear(0.39, 147);
    if (name === 'rubble') image.greyscale();
    const bytes = await image.jpeg({ quality: 82 }).toBuffer();
    return [name, 'data:image/jpeg;base64,' + bytes.toString('base64')];
  })
));
const bundle = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['src/app.js'],
  nodePaths: [fileURLToPath(new URL('node_modules/', ogmore))],
  loader: { '.bin': 'binary' },
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'inline',
  define: { ASSETS: JSON.stringify(images) },
});
const template = await readFile(new URL('src/view.html', root), 'utf8');
const output = bundle.outputFiles[0].text.replace(/[ \t]+$/gm, '').replaceAll('</script', '<\\/script');
await writeFile(new URL('Newcastle.html', root), template.replace('/*BUNDLE*/', () => output));
await writeFile(new URL('THREE-LICENSE.txt', root), await readFile(new URL('THREE-LICENSE.txt', ogmore)));
console.log('Built Newcastle.html');
