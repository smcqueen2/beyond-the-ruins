import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readGateBake } from './gate-bake-files.mjs';

const require = createRequire(new URL('../../../ogmore/threejs/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const [viewer, live] = process.argv.slice(2);
if (!viewer || !live) throw new Error('Usage: node check-gate-light.mjs baked.html live-only.html');

const scratch = await mkdtemp(join(tmpdir(), 'newcastle-bake-'));
try {
  const directory = pathToFileURL(scratch + '/');
  assert.equal(await readGateBake(directory), null, 'Absent bake');
  const manifest = JSON.parse(await readFile(new URL('../bake/raking-sun.json', import.meta.url)));
  const png = await readFile(new URL('../bake/raking-sun.png', import.meta.url));
  await writeFile(join(scratch, 'raking-sun.json'), JSON.stringify({ ...manifest, sourceKey: 'stale' }));
  await writeFile(join(scratch, 'raking-sun.png'), png);
  assert.equal(await readGateBake(directory), null, 'Stale source key');
  await writeFile(join(scratch, 'raking-sun.json'), JSON.stringify(manifest));
  await writeFile(join(scratch, 'raking-sun.png'), 'broken');
  assert.equal(await readGateBake(directory), null, 'Broken atlas hash');
  await writeFile(join(scratch, 'raking-sun.png'), png);
  assert.ok(await readGateBake(directory), 'Current manifest and atlas');
} finally {
  await rm(scratch, { recursive: true });
}

async function difference(a, b) {
  const [x, y] = await Promise.all([a, b].map(bytes => sharp(bytes).removeAlpha().raw().toBuffer()));
  assert.equal(x.length, y.length, 'Lighting does not reframe the camera');
  return x.reduce((sum, value, i) => sum + Math.abs(value - y[i]), 0) / x.length;
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  await context.route(/^https?:/, request => {
    errors.push(request.request().url());
    return request.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  const stage = page.locator('.stage');
  const check = page.locator('#reflected-light');
  const open = async filename => {
    await page.goto(pathToFileURL(resolve(filename)).href + '#gateway');
    await page.waitForSelector('body[data-ready="true"]');
  };
  const still = async state => {
    assert.equal(await stage.getAttribute('data-gateway-light'), state);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    return page.locator('canvas').screenshot();
  };

  await open(viewer);
  const receiverTriangles = +(await stage.getAttribute('data-gateway-triangles'));
  assert.ok(receiverTriangles > 30, 'The gateway carries mapped triangles');
  const without = await still('live');
  await check.check();
  const withBake = await still('baked');
  const measured = await difference(without, withBake);
  assert.ok(measured > 0.15, 'Baked irradiance produces a visible difference');

  for (const [change, restore] of [
    [() => page.locator('#daylight').selectOption('overcast'), () => page.locator('#daylight').selectOption('sun')],
    [() => page.locator('#completion').uncheck(), () => page.locator('#completion').check()],
    [() => page.locator('#footings').check(), () => page.locator('#footings').uncheck()],
  ]) {
    await change();
    const fallback = await still('live');
    assert.ok(await page.locator('#gateway-light-note').isVisible());
    await check.uncheck();
    assert.ok(await difference(fallback, await still('live')) < 0.03, 'Fallback has the original fill');
    await check.check();
    await restore();
    assert.ok(await difference(withBake, await still('baked')) < 0.03, 'Restore returns to the same bake');
  }

  await open(live);
  assert.ok(await check.isDisabled(), 'Missing bake leaves the live viewer usable');
  assert.ok(await difference(without, await still('live')) < 0.03);
  assert.deepEqual(errors, []);
  console.log(receiverTriangles + ' mapped triangles. Mean image change ' + measured.toFixed(3) +
    '. Verified preset, masonry, foundations, missing, stale and damaged bake fallbacks.');
} finally {
  await browser.close();
}
