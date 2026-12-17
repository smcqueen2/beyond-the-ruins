import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const files = [
  'src/Layout.json', 'src/land.bin', 'src/daylight.json', 'src/site.js',
  'src/architecture.js', 'src/facing.js', 'src/gate-materials.js', 'src/gate-light-surfaces.js',
  'tools/export-gate-light.js', 'tools/export-gate-light.mjs', 'tools/bake-gate-light.py',
];

export function sha(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export async function sourceKey() {
  const sources = await Promise.all(files.map(async file => [file, sha(await readFile(new URL(file, root)))]));
  return sha(JSON.stringify(sources));
}

export async function readGateBake(directory = new URL('bake/', root)) {
  let json, image;
  try {
    [json, image] = await Promise.all(['raking-sun.json', 'raking-sun.png']
      .map(file => readFile(new URL(file, directory))));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  try {
    const bake = JSON.parse(json);
    if (bake.sourceKey !== await sourceKey() || bake.pngSha256 !== sha(image) || bake.preset !== 'sun') return null;
    return {
      width: bake.width, height: bake.height, range: bake.range, charts: bake.charts,
      atlas: 'data:image/png;base64,' + image.toString('base64'),
    };
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}
