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
  for (const [preset, name] of [['sun', 'raking-sun'], ['overcast', 'overcast']]) {
    const json = name + '.json', image = name + '.png';
    assert.equal(await readGateBake(directory, preset), null, 'Absent bake');
    const manifest = JSON.parse(await readFile(new URL('../bake/' + json, import.meta.url)));
    const png = await readFile(new URL('../bake/' + image, import.meta.url));
    assert.equal(Object.keys(manifest.charts).length, 14, 'Passage and ward charts are present');
    await writeFile(join(scratch, json), JSON.stringify({ ...manifest, sourceKey: 'stale' }));
    await writeFile(join(scratch, image), png);
    assert.equal(await readGateBake(directory, preset), null, 'Stale source key');
    await writeFile(join(scratch, json), JSON.stringify(manifest));
    await writeFile(join(scratch, image), 'broken');
    assert.equal(await readGateBake(directory, preset), null, 'Broken atlas hash');
    await writeFile(join(scratch, image), png);
    assert.ok(await readGateBake(directory, preset), 'Current manifest and atlas');
  }
} finally {
  await rm(scratch, { recursive: true });
}

async function difference(a, b) {
  const [x, y] = await Promise.all([a, b].map(bytes => sharp(bytes).removeAlpha().raw().toBuffer()));
  assert.equal(x.length, y.length, 'Lighting does not reframe the camera');
  return x.reduce((sum, value, i) => sum + Math.abs(value - y[i]), 0) / x.length;
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', args: ['--enable-gpu'] });
try {
  // Hold the household still through the doorway. Otherwise characters
  // move between the reference frame and the restored daylight capture.
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce',
  });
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
    await page.locator('aside > details > summary').click();
  };
  const still = async state => {
    assert.equal(await stage.getAttribute('data-gateway-light'), state);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    // Exclude the settings overlay, retaining the full render viewport.
    return page.locator('canvas').screenshot({ style: '.ui{visibility:hidden!important}' });
  };

  await open(viewer);
  const receiverTriangles = +(await stage.getAttribute('data-gateway-triangles'));
  assert.ok(receiverTriangles > 2889, 'The ward adds mapped stone triangles beyond the four-chart pilot');
  const daylight = page.locator('#daylight');
  assert.equal(await stage.getAttribute('data-gateway-light'), 'baked');
  await check.uncheck();
  const without = await still('live');
  await check.check();
  const withBake = await still('baked');
  const measured = {};
  for (const preset of ['sun', 'overcast']) {
    await daylight.selectOption(preset);
    const baked = await still('baked');
    await check.uncheck();
    measured[preset] = await difference(baked, await still('live'));
    assert.ok(measured[preset] > 0.15, 'Baked irradiance changes the ' + preset + ' image');
    await check.check();
    for (const [selector, active] of [['#completion', false], ['#footings', true]]) {
      const layer = page.locator(selector);
      await layer.setChecked(active);
      const fallback = await still('live');
      assert.ok(await page.locator('#gateway-light-note').isVisible());
      await check.uncheck();
      assert.ok(await difference(fallback, await still('live')) < 0.03, 'Fallback has the original fill');
      await check.check();
      await layer.setChecked(!active);
      assert.ok(await difference(baked, await still('baked')) < 0.03, 'Restore returns to the same bake');
    }
  }
  await daylight.selectOption('sun');
  assert.ok(await difference(withBake, await still('baked')) < 0.03, 'Switching back restores the sun atlas');

  await open(live);
  assert.ok(await check.isDisabled(), 'Missing bake leaves the live viewer usable');
  assert.ok(await difference(without, await still('live')) < 0.03);
  assert.deepEqual(errors, []);
  console.log(receiverTriangles + ' mapped stone triangles. Mean 8-bit channel change ' +
    Object.entries(measured).map(([preset, value]) => preset + ' ' + value.toFixed(3)).join(', ') +
    '. Verified both presets, layer fallback, and missing, stale and damaged bake data.');
} finally {
  await browser.close();
}
