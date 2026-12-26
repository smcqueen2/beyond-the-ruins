import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../../../ogmore/threejs/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const [viewer = 'castles/newcastle/threejs/Newcastle.html', output = '_build/newcastle/review'] = process.argv.slice(2);
const options = new Set(process.argv.slice(4));
assert.ok([...options].every(option => ['--clips-only', '--gate-stills', '--gate-timing', '--ward-stills', '--daylight-stills', '--with-bake'].includes(option)));
const clipsOnly = options.has('--clips-only');
const gateStills = options.has('--gate-stills');
const gateTiming = options.has('--gate-timing');
const wardStills = options.has('--ward-stills');
const daylightStills = options.has('--daylight-stills');
const withBake = options.has('--with-bake');
assert.ok([clipsOnly, gateStills, gateTiming, wardStills, daylightStills].filter(Boolean).length <= 1,
  'Choose --clips-only, --gate-stills, --gate-timing, --ward-stills or --daylight-stills');
const url = pathToFileURL(resolve(viewer)).href;
const source = await readFile(viewer);
await mkdir(output, { recursive: true });

const profiles = {
  desktop: { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 },
  mobileViewport: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

// Intercept only this local review session. Count WebGL submissions for each rendered frame.
function probe({ camera }) {
  const prototype = WebGL2RenderingContext.prototype;
  const state = { frames: [], draws: 0, triangles: 0, firstReadyFrameMs: null };
  window.newcastleReview = state;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = callback => raf.call(window, time => {
    state.draws = state.triangles = 0;
    callback(time);
    if (state.draws) state.frames.push([time, state.draws, state.triangles]);
  });
  for (const [name, countIndex, instancesIndex] of [
    ['drawArrays', 2], ['drawElements', 1], ['drawRangeElements', 3],
    ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4],
  ]) {
    const original = prototype[name];
    prototype[name] = function (...args) {
      const count = args[countIndex];
      const instances = instancesIndex === undefined ? 1 : args[instancesIndex];
      state.draws++;
      if (args[0] === this.TRIANGLES) state.triangles += count / 3 * instances;
      if (args[0] === this.TRIANGLE_STRIP || args[0] === this.TRIANGLE_FAN) {
        state.triangles += Math.max(0, count - 2) * instances;
      }
      return original.apply(this, args);
    };
  }
  new MutationObserver((records, observer) => {
    if (document.body?.dataset.ready !== 'true') return;
    observer.disconnect();
    // First compositor opportunity after the viewer has drawn and removed its loader.
    raf.call(window, () => { state.firstReadyFrameMs = performance.now(); });
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] });
  if (!camera) return;
  const uniforms = new WeakMap();
  const lookup = prototype.getUniformLocation;
  prototype.getUniformLocation = function (program, name) {
    const location = lookup.call(this, program, name);
    if (location && (name === 'viewMatrix' || name === 'projectionMatrix')) uniforms.set(location, name);
    return location;
  };
  const write = prototype.uniformMatrix4fv;
  prototype.uniformMatrix4fv = function (location, transpose, values, ...rest) {
    const name = uniforms.get(location);
    if (name === 'viewMatrix' || (name === 'projectionMatrix' && values[11] === -1)) {
      state[name] = Array.from(values);
    }
    return write.call(this, location, transpose, values, ...rest);
  };
}

async function open(context, camera = false) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  await page.addInitScript(probe, { camera });
  await page.goto(url + '#overview');
  await page.waitForFunction(() => window.newcastleReview.firstReadyFrameMs !== null);
  await page.locator('aside > details > summary').click();
  const reflected = page.locator('#reflected-light');
  if (await reflected.isEnabled()) await reflected.setChecked(withBake);
  if (withBake) {
    assert.equal(await page.locator('.stage').getAttribute('data-gateway-light'), 'baked');
  }
  await page.locator('aside > details > summary').click();
  return { page, errors };
}

const render = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const preset = async (page, view) => {
  await page.locator('#all').click();
  await page.locator(`[data-view="${view}"]`).click();
};

async function drag(page, fraction, durationMs) {
  const { x, y, width, height } = await page.locator('canvas').boundingBox();
  const distance = Math.min(height * fraction, width * 0.69);
  await page.mouse.move(x + width * 0.15, y + height * 0.5);
  await page.mouse.down();
  try {
    // OrbitControls has captured the pointer. Send one repeatable displacement per rAF.
    await page.evaluate(({ distance, durationMs }) => new Promise(done => {
      const canvas = document.querySelector('canvas');
      const bounds = canvas.getBoundingClientRect();
      const start = performance.now();
      function move(now) {
        const ratio = Math.min(1, (now - start) / durationMs);
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          clientX: bounds.x + bounds.width * 0.15 + distance * ratio,
          clientY: bounds.y + bounds.height * 0.5,
          pointerId: 1, pointerType: 'mouse', buttons: 1, bubbles: true,
        }));
        if (ratio < 1) requestAnimationFrame(move);
        else done();
      }
      requestAnimationFrame(move);
    }), { distance, durationMs });
  } finally {
    await page.mouse.up();
  }
}

async function route(page, which) {
  if (which === 'gateWalk') {
    await page.locator('#all').click();
    await page.locator('#walk').click();
    await page.waitForURL('**#ward');
  } else {
    await drag(page, 0.38, 4400);
  }
  await render(page);
}

async function recordClip(page, name, view, move, prepare) {
  await preset(page, view);
  if (prepare) await prepare();
  await render(page);
  await page.evaluate(() => {
    const stream = document.querySelector('canvas').captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 4_000_000 });
    const parts = [];
    recorder.addEventListener('dataavailable', event => parts.push(event.data));
    window.reviewRecording = { recorder, parts };
    recorder.start();
  });
  const key = await page.evaluate(() => window.newcastleReview.frames.length);
  await move();
  const encoded = await page.evaluate(() => new Promise((resolve, reject) => {
    const { recorder, parts } = window.reviewRecording;
    recorder.addEventListener('stop', () => {
      recorder.stream.getTracks().forEach(track => track.stop());
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob(parts, { type: recorder.mimeType }));
    }, { once: true });
    recorder.stop();
  }));
  assert.ok(await page.evaluate(start => window.newcastleReview.frames.length - start, key) > 20);
  await writeFile(resolve(output, name + '.webm'), Buffer.from(encoded, 'base64'));
}

async function approachFromWard(page) {
  await page.evaluate(() => new Promise(done => {
    const canvas = document.querySelector('canvas');
    const start = performance.now();
    let previous = 0;
    function move(now) {
      const ratio = Math.min(1, (now - start) / 3900);
      const delta = (ratio - previous) * -4100;
      previous = ratio;
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: delta, cancelable: true }));
      if (ratio < 1) requestAnimationFrame(move);
      else done();
    }
    requestAnimationFrame(move);
  }));
  await render(page);
}

function stats(frames) {
  const intervals = frames.slice(1).map(([time], index) => time - frames[index][0]).sort((a, b) => a - b);
  assert.ok(intervals.length > 20, `Only ${frames.length} frames rendered during the motion test`);
  const percentile = (values, p) => +values[Math.ceil(values.length * p) - 1].toFixed(2);
  const measures = index => {
    const values = frames.map(row => row[index]).sort((a, b) => a - b);
    return { median: percentile(values, 0.5), min: values[0], max: values.at(-1) };
  };
  return { frames: frames.length, medianMs: percentile(intervals, 0.5), p95Ms: percentile(intervals, 0.95),
    drawCalls: measures(1), triangles: measures(2) };
}

async function captureStills(page, captures, gateOnly) {
  const gateway = [
    ['south-front', 'south', 'sun', true],
    ['portal-sun', 'gateway', 'sun', true], ['portal-overcast', 'gateway', 'overcast', true],
    ['portal-ward-sun', 'gateway', 'sun', true, true], ['portal-ward-overcast', 'gateway', 'overcast', true, true],
  ];
  const gates = [...gateway,
    ['portal-close', 'gateway', 'overcast', true, false, -840],
    ['portal-close-oblique', 'gateway', 'sun', true, false, -840, 0.06],
  ];
  const ward = [
    ['west-tower', 'west', 'sun', true], ['west-ward', 'west-ward', 'overcast', true],
    ['north-built', 'north', 'sun', true], ['north-surviving', 'north', 'sun', false],
    ['east-built', 'bluff', 'sun', true], ['east-surviving', 'bluff', 'sun', false],
    ['ward', 'ward', 'overcast', true], ['foundations', 'foundations', 'overcast', false],
    ['overview', 'overview', 'sun', true],
  ];
  const wardDetail = [
    ['south-front', 'south', 'sun', true], ...ward,
    ['west-slit', 'west', 'sun', true, false, -1050],
    ['west-entry', 'west-ward', 'overcast', true, false, -975],
    ['west-entry-surviving', 'west-ward', 'overcast', false, false, -975],
    ['east-batter-close', 'bluff', 'sun', false, false, -820],
    ['footing-crowns', 'foundations', 'overcast', false, false, -910],
  ];
  const daylightStudy = [...gateway, ...['sun', 'overcast'].flatMap(preset => [
    ['west-entry-' + preset, 'west-ward', preset, true, false, -975],
    ['west-slit-' + preset, 'west', preset, true, false, -1050],
    ['ward-' + preset, 'ward', preset, true],
    ['east-built-' + preset, 'bluff', preset, true],
    ['east-surviving-' + preset, 'bluff', preset, false],
    ['foundations-' + preset, 'foundations', preset, false],
  ])];
  const shots = gateOnly ? gates : wardStills ? wardDetail : daylightStills ? daylightStudy : [...gateway, ...ward];
  for (const [name, view, daylight, built, reverse = false, zoom = 0, orbit = 0] of shots) {
    await preset(page, view);
    await page.locator('aside > details > summary').click();
    await page.locator('#daylight').selectOption(daylight);
    await page.locator('#completion').setChecked(built);
    await page.locator('#footings').setChecked(view === 'foundations');
    await page.locator('aside > details > summary').click();
    if (reverse) await drag(page, 0.5, 700);
    if (orbit) await drag(page, orbit, 350);
    if (zoom) {
      await page.locator('canvas').hover();
      await page.mouse.wheel(0, zoom);
    }
    await render(page);
    const camera = await page.evaluate(() => {
      const { viewMatrix, projectionMatrix } = window.newcastleReview;
      const canvas = document.querySelector('canvas');
      const eye = [0, 4, 8].map(i => -viewMatrix.slice(i, i + 3)
        .reduce((total, v, j) => total + v * viewMatrix[j + 12], 0));
      const forward = [2, 6, 10].map(i => -viewMatrix[i]);
      const target = eye.map((coordinate, axis) => coordinate + forward[axis]);
      return { eye, forward, viewMatrix, projectionMatrix, canvas: [canvas.width, canvas.height], target,
        verticalFov: 2 * Math.atan(1 / projectionMatrix[5]) * 180 / Math.PI };
    });
    if (reverse) {
      const outside = captures.find(shot => shot.name === 'portal-sun').camera.forward;
      assert.ok(camera.forward.reduce((sum, v, axis) => sum + v * outside[axis], 0) < -0.9, 'Reverse camera faces the passage');
    }
    const still = await page.locator('canvas').screenshot({ style: '.ui{visibility:hidden!important}' });
    await sharp(still).webp({ quality: 88 }).toFile(resolve(output, name + '.webp'));
    captures.push({ name, view, daylight, exposure: daylight === 'sun' ? 1.12 : 1.08,
      lighting: await page.locator('.stage').getAttribute('data-gateway-light') ?? 'live',
      reconstructedMasonry: built, recordedFoundations: view === 'foundations', camera });
  }
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', args: ['--enable-gpu'] });
try {
  const report = { viewer: { bytes: source.length, sha256: createHash('sha256').update(source).digest('hex') },
    browser: `Chrome ${browser.version()}`, profiles: {}, captures: [] };
  const measured = (clipsOnly || gateStills || wardStills || daylightStills) ? [] :
    gateTiming ? [['desktop', profiles.desktop]] : Object.entries(profiles);
  for (const [name, profile] of measured) {
    const context = await browser.newContext({ ...profile, reducedMotion: 'no-preference' });
    await context.route(/^https?:/, request => request.abort());
    const { page, errors } = await open(context);
    const device = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const gl = canvas.getContext('webgl2');
      const extension = gl.getExtension('WEBGL_debug_renderer_info');
      return { adapter: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        canvas: [canvas.width, canvas.height], scrollWidth: document.documentElement.scrollWidth,
        gatewayLighting: document.querySelector('.stage').dataset.gatewayLight ?? 'live',
        gatewayTriangles: +(document.querySelector('.stage').dataset.gatewayTriangles ?? 0),
        firstReadyFrameMs: +window.newcastleReview.firstReadyFrameMs.toFixed(1) };
    });
    assert.doesNotMatch(device.adapter, /SwiftShader|llvmpipe|Basic Render/i);
    assert.equal(device.scrollWidth, profile.viewport.width);
    const routes = {};
    const tracks = gateTiming ? [['gateWalk', 'gateway']] : [['gateWalk', 'gateway'], ['eastBluffOrbit', 'bluff']];
    for (const [which, view] of tracks) {
      for (let run = 0; run < 4; run++) {
        await preset(page, view);
        await render(page);
        await page.evaluate(() => { window.newcastleReview.frames.length = 0; });
        await route(page, which);
        const frames = await page.evaluate(() => window.newcastleReview.frames);
        if (run) (routes[which] ??= []).push(stats(frames));
      }
      console.log(name, which, routes[which].map(run => run.p95Ms).join(', '), 'ms p95');
    }
    report.profiles[name] = { ...profile, ...device, routes };
    assert.deepEqual(errors, []);
    await context.close();
  }

  if (!gateTiming) {
    const context = await browser.newContext({ ...profiles.desktop, reducedMotion: 'no-preference' });
    await context.route(/^https?:/, request => request.abort());
    const { page, errors } = await open(context, true);
    await page.addStyleTag({ content: '.stage > :not(canvas) { visibility: hidden !important; }' });
    if (clipsOnly) {
      await recordClip(page, 'gate-walk', 'gateway', () => route(page, 'gateWalk'));
      await recordClip(page, 'ward-approach', 'gateway', () => approachFromWard(page), () => drag(page, 0.5, 700));
      await recordClip(page, 'portal-orbit', 'gateway', () => drag(page, 0.12, 3200));
      await recordClip(page, 'bluff-orbit', 'bluff', () => route(page, 'eastBluffOrbit'));
    } else {
      await captureStills(page, report.captures, gateStills);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  if (!clipsOnly) await writeFile(resolve(output, 'review.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
