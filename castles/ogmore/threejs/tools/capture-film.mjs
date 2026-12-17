import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { cut, filmCamera, filmFrames, fps } from './film-camera.mjs';
import { bannerCamera, bannerFrames, dissolve, flyoverEnd, walkEnd } from './banner-camera.mjs';

const viewer = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../../../../_build/ogmore-hero/', import.meta.url));
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const preview = process.argv.includes('--preview');
const bannerOnly = process.argv.includes('--banner');
const size = preview ? [960, 480] : [1920, 960];
const daylight = [0, 1, 2];
const filmLight = 0; // Afternoon

// Use the packed scene's own textures and baked data. Install the camera hook
// in a temporary viewer so the public and offline explorer builds are untouched.
async function captureViewer() {
  const html = await readFile(join(viewer, 'Ogmore.html'), 'utf8');
  const assets = html.indexOf('const ASSETS=');
  const bundleStart = html.indexOf('\n', assets) + 1;
  const bundleEnd = html.indexOf('</script>', bundleStart);
  assert.ok(assets >= 0 && bundleStart > assets && bundleEnd > bundleStart, 'Packed viewer script not found');
  const src = join(viewer, 'src');
  const app = await readFile(join(src, 'app.js'), 'utf8');
  const anchor = ' const refresh=()=>';
  assert.equal(app.split(anchor).length, 2, 'Capture setup point not found');
  const contents = app.replace(anchor, `
 window.filmFrame=([x,y,z,heading,tilt,lens],seconds)=>{
  const a=heading*pi/180,b=tilt*pi/180;
  camera.position.copy(V(x,y,z));
  camera.lookAt(V(x+Math.cos(a)*Math.cos(b),y+Math.sin(a)*Math.cos(b),z+Math.sin(b)));
  camera.near=.055;
  camera.fov=2*Math.atan(36/(2*lens*camera.aspect))*180/pi;
  camera.updateProjectionMatrix();
  pose(seconds);render();session.sync();
  return [renderer.domElement.toDataURL('image/png').split(',')[1],z-height(x,y)];
 };
${anchor}`);
  const bundle = await build({ stdin: { contents, resolveDir: src }, bundle: true, write: false, minify: true });
  const file = join(output, 'Capture.html');
  await writeFile(file, html.slice(0, bundleStart) + bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') + html.slice(bundleEnd));
  return pathToFileURL(file).href;
}

const frameFile = frame => `${String(frame).padStart(4, '0')}.png`;

async function renderFrames(url, directory, frames, light, cameraAt) {
  await mkdir(directory, { recursive: true });
  const args = ['--enable-gpu'];
  if (process.platform === 'darwin') args.push('--use-angle=metal');
  const browser = await chromium.launch({ channel: process.env.OGMORE_BROWSER || 'chrome', args });
  const errors = [];
  try {
    const [width, height] = size;
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.route(/^https?:/, request => request.abort());
    await page.goto(url);
    await page.waitForFunction(() => document.body.dataset.ready || document.querySelector('#loading')?.textContent.startsWith('Could not load'));
    assert.deepEqual(errors, []);
    const setup = await page.evaluate(([light, size]) => {
      const shot = window.phase1.take(6, light, 0, size);
      return { gpu: shot.gpu, fallback: window.lab.fallback(), light: window.lab.current() };
    }, [light, size]);
    assert.ok(!setup.fallback && setup.light === 1, 'Baked lighting was unavailable');
    console.log(`Capturing light ${light} on ${setup.gpu}`);
    let minimum = { clearance: Infinity, frame: -1 };
    for (const [index, frame] of frames.entries()) {
      const [png, clearance] = await page.evaluate(([pose, seconds]) => window.filmFrame(pose, seconds), cameraAt(frame));
      await writeFile(join(directory, frameFile(frame)), Buffer.from(png, 'base64'));
      if (clearance < minimum.clearance) minimum = { clearance, frame };
      if (!preview && index % (4 * fps) === 0) console.log(`Captured ${index + 1}/${frames.length}`);
    }
    assert.deepEqual(errors, []);
    assert.ok(minimum.clearance > 0.15, `Camera too close to the ground: ${JSON.stringify(minimum)}`);
    console.log('Minimum terrain clearance', minimum);
  } finally {
    await browser.close();
  }
}

const encode = args => execFileSync(ffmpeg, ['-v', 'error', '-xerror', '-nostdin', '-y', ...args], { stdio: 'inherit' });
const frameInput = (directory, start = 0) => ['-framerate', String(fps), '-start_number', String(start), '-i', join(directory, '%04d.png')];
const webColor = 'format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709';
const h264 = ['-c:v', 'libx264', '-preset', 'slow', '-movflags', '+faststart'];
const sequence = count => Array.from({ length: count }, (_, frame) => frame);
const originalCamera = frame => [filmCamera(frame), frame / fps];

if (!preview) execFileSync(ffmpeg, ['-version'], { stdio: 'ignore' });
await mkdir(output, { recursive: true });
const url = await captureViewer();
if (preview) {
  if (bannerOnly) {
    const frames = [0, flyoverEnd - 1, ...[0, 48, 108, 168, 204, 228, 264, 287].map(frame => frame + flyoverEnd),
      ...[0, 60, 120, 180, 191].map(frame => frame + walkEnd)];
    await renderFrames(url, join(output, 'banner-preview'), frames, filmLight, bannerCamera);
  } else {
    const frames = [0, 72, 120, 204, 276, 348, 420, 492, cut, 624, 660, 684, 756, 840, 959];
    for (const light of daylight) await renderFrames(url, join(output, `preview-${light}`), frames, light, originalCamera);
  }
} else {
  if (!bannerOnly) {
    const frames = join(output, 'frames');
    await renderFrames(url, frames, sequence(filmFrames), filmLight, originalCamera);
    encode([...frameInput(frames), '-frames:v', String(filmFrames),
      '-vf', `scale=out_color_matrix=bt709:flags=lanczos,${webColor}`,
      ...h264, '-crf', '21', '-maxrate', '7M', '-bufsize', '10M', join(output, 'into-the-ward-threejs.mp4')]);
  }

  const frames = join(output, 'banner-frames');
  await renderFrames(url, frames, sequence(bannerFrames + dissolve), filmLight, bannerCamera);
  // Fade into the second before the opening frame. Include both endpoints,
  // so the final frame is entirely from the lead-in to the next iteration.
  const transitionStart = (bannerFrames - dissolve) / fps;
  const transitionDuration = (dissolve - 1) / fps;
  const filter = `[0:v]format=gbrp[shot];[1:v]format=gbrp[lead];` +
    `[shot][lead]xfade=transition=fade:duration=${transitionDuration}:offset=${transitionStart},` +
    `scale=1280:640:out_color_matrix=bt709:flags=lanczos,${webColor}`;
  encode([...frameInput(frames), ...frameInput(frames, bannerFrames),
    '-filter_complex_threads', '2', '-filter_complex', filter, '-frames:v', String(bannerFrames),
    ...h264, '-crf', '20', '-maxrate', '1550k', '-bufsize', '2500k', join(output, 'ogmore-hero-tour.mp4')]);
  await sharp(join(frames, frameFile(0))).resize(1280, 640).webp({ quality: 85 }).toFile(join(output, 'ogmore-poster-tour.webp'));
}
