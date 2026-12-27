import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { hillModule } from './hill-payload.mjs';

const root = new URL('../', import.meta.url);
const require = createRequire(new URL('../../ogmore/threejs/package.json', root));
const { build, transform } = require('esbuild');

// Exercise both absolute escapes and signed deltas through the minified
// browser module. This also checks crossings through zero and both limits.
const edge = Buffer.alloc(24);
[0,-127,0,128,0,-128,-1,0,32767,-32768,-32767,32767].forEach((h,i) => edge.writeInt16LE(h, i * 2));
for (const bytes of [edge, await readFile(new URL('src/land.bin', root))]) {
  const { code } = await transform(hillModule(bytes), { target: 'es2020', format: 'cjs', minify: true });
  const mod = {};
  new Function('module', code)(mod);
  assert.ok(bytes.equals(mod.exports.default), 'Signed centimetre round trip');
}

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('src/limestone.js', root))],
  platform: 'node', bundle: true, external: ['three'], format: 'cjs', write: false,
});
const api = {};
new Function('module', 'require', outputFiles[0].text)(api, require);
const { bedding } = api.exports;
const n = 512;
const offset = (x, y) => 4 * ((x+n)%n + n*((y+n)%n));
const pixels = () => new Uint8ClampedArray(n*n*4).fill(128);
const even = bedding(pixels());
assert.deepEqual(even.slice(0,4), Uint8Array.of(128,128,255,128));
for (let i = 0; i < even.length; i++) if (even[i] !== even[i%4]) assert.fail('Nonuniform flat plate');

// A pit across both texture seams must have exactly the same gradients
// as one in the middle. Texture V increases upward in the displayed map.
function pit(x, y) {
  const p = pixels();
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) p[offset(x+i,y+j)] = 66;
  return bedding(p);
}
const seam = pit(0,0), centre = pit(n/2,n/2);
assert.ok(seam[3] < 128 && seam[offset(5,0)] < 128 && seam[offset(0,5)+1] > 128);
for (let j = -32; j <= 32; j++) for (let i = -32; i <= 32; i++) {
  for (let c = 0; c < 4; c++) assert.equal(seam[offset(i,j)+c], centre[offset(i+n/2,j+n/2)+c]);
}
console.log('Offline survey round trip and seamless stone relief passed.');
