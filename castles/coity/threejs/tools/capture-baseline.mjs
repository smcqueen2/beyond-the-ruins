import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, cp, mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { arch, release } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const coity = "castles/coity/threejs";
const dependencies = createRequire(new URL("../../../ogmore/threejs/package.json", import.meta.url));
const { chromium } = dependencies("playwright-core");
const final = process.argv.includes("--final");
const revision = final ? "46e893cd24c59063cc7694b102eec126b4d4e6ba" : "170fd6984a8fedacdca43ea3d0e87c8eeab2fb05";
const architecture = process.argv.includes("--architecture");
const candidate = final || architecture || process.argv.includes("--candidate");
const destination = process.argv.slice(2).find(value => !value.startsWith("--"));
const folder = final ? "_build/coity-final/capture" : architecture ? "_build/coity-pass7/capture" :
  candidate ? "_build/coity-pass5" : "_build/coity-pass4";
const output = resolve(destination ?? join(repo, folder));
const archivedViewer = final ? "Coity-release.html" : architecture ? "Coity-architecture.html" :
  candidate ? "Coity-gate-study.html" : "Coity-third-pass.html";
const media = join(output, "media");
const ffmpeg = process.env.FFMPEG || "ffmpeg";
const desktop = { viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 };
const phone = {
  viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
};
const gates = [
  ["northeast"], ["portal"], ["portal-diffuse", "portal", { lighting: "diffuse" }],
  ["portal-raking", "portal", { lighting: "raking" }], ["gate-reverse"],
  ["portal-evidence", "portal", { inferred: true }],
];
const architectureViews = [
  ["west"], ["middle"], ["keep"], ["inner"], ["hall-south"], ["south"], ["chapel"],
  ["chapel-earlier", "chapel", { gable: "earlier" }], ["barn"], ["vault"], ["upper-vault"], ["overview"],
  ["inner-evidence", "inner", { inferred: true }], ["upper-vault-inspection", "upper-vault", { inspection: true }],
];
const finalViews = [
  ...["west", "inner", "overview", "bank", "portal", "gate-passage", "south", "upper-vault"].map(name => [name, name, { baked: true }]),
  ["portal-live", "portal", { baked: false }], ["gate-passage-live", "gate-passage", { baked: false }],
  ["inner-live", "inner", { baked: false }], ["portal-diffuse", "portal", { lighting: "diffuse", baked: true }],
  ["portal-raking", "portal", { lighting: "raking", baked: true }],
  ["barn", "barn", { baked: false }], ["barn-supplies", "barn", { supplies: true, baked: false }],
];
const capture = final ? finalViews : architecture ? architectureViews :
  candidate ? [...gates, ["gate-passage"], ["portal-geometry", "portal", { lighting: "raking", geometry: true }]] : [
  ...gates,
  ["west"], ["middle"], ["keep"], ["vault"], ["upper-vault"], ["inner"], ["south"], ["chapel"],
  ["chapel-earlier", "chapel", { gable: "earlier" }], ["overview"],
];
const sourceInputs = [
  coity, "castles/newcastle/threejs/src/facing.js",
  ...["old_stone_wall-Diffuse.jpg", "old_stone_wall-nor_gl.jpg", "white_plaster_rough_01-Diffuse.jpg",
    "roof_slates_03-Diffuse.jpg", "medieval_wood-Diffuse.jpg", "leafy_grass-Diffuse.jpg",
    "kloppenheim_03_puresky-tonemapped.jpg", ...(final ? ["stony_dirt_path-Diffuse.jpg"] : [])]
    .map(name => "castles/ogmore/threejs/assets/" + name),
];
const sha256 = data => createHash("sha256").update(data).digest("hex");
const encoderVersion = execFileSync(ffmpeg, ["-version"], { encoding: "utf8" }).split("\n")[0];
await mkdir(media, { recursive: true });
const scratch = await mkdtemp(join(output, "source-"));
const git = (...args) => execFileSync("git", args, { cwd: repo, maxBuffer: 72 * 1024 * 1024 });
let browser;

async function instrumentedViewer() {
  const archive = git("archive", revision, ...sourceInputs);
  execFileSync("tar", ["-xf", "-", "-C", scratch], { input: archive });
  const work = join(scratch, coity);
  const original = await readFile(join(candidate ? join(repo, coity) : work, "Coity.html"));
  await writeFile(join(output, archivedViewer), original);
  if (candidate) {
    await cp(join(repo, coity, "src"), join(work, "src"), { recursive: true });
    const shared = "castles/ogmore/threejs";
    await cp(join(repo,shared,"src"), join(scratch,shared,"src"), { recursive:true });
    for (const file of ["assets/walker.glb","assets/carrier.glb","WATCHMAN-LICENSE.txt"]) {
      await copyFile(join(repo,shared,file),join(scratch,shared,file));
    }
    await copyFile(join(repo, coity, "build.mjs"), join(work, "build.mjs"));
    await mkdir(join(work, "tools"), { recursive: true });
    await copyFile(new URL("gate-bake-key.mjs", import.meta.url), join(work, "tools/gate-bake-key.mjs"));
    if (final) {
      await cp(join(repo, coity, "bake"), join(work, "bake"), { recursive: true });
      await copyFile(new URL("export-gate.mjs", import.meta.url), join(work, "tools/export-gate.mjs"));
    }
  }
  await symlink(join(repo, coity, "node_modules"), join(work, "node_modules"), "dir");
  await copyFile(new URL("review-controls.js", import.meta.url), join(work, "src/review-controls.js"));
  const app = join(work, "src/app.js");
  const source = await readFile(app, "utf8");
  const start = "      const distance = routeLength * progress;";
  const end = "\n      render();";
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, "The pinned west approach could not be located.");
  const cameraPath = source.slice(a, b).replace(/^  /gm, "");
  const instrumented = (source.slice(0, a) + "      seekApproach(progress);" + source.slice(b))
    .replace("  function playTour() {", "  function seekApproach(progress) {\n" + cameraPath + "\n  }\n\n  function playTour() {")
    .replace("  resize();\n  updateLighting();", `  reviewControls({
    camera, controls, renderer, scene, seekApproach, select, render, groundHeight, plan,
    roof: roofs, chapel: chapelRoof, highlight, light: illumination, updateEvidence, updateLighting,
    ${final ? "breeze: detail.breeze," : ""}
  });
  resize();
  updateLighting();`);
  assert.ok(instrumented.includes("  reviewControls({"), "The review controls could not be installed.");
  await writeFile(app, 'import { reviewControls } from "./review-controls.js";\n' + instrumented);
  execFileSync(process.execPath, ["build.mjs"], { cwd: work });
  return { original, review: pathToFileURL(join(work, "Coity.html")).href };
}

async function startPage(profile, url) {
  const page = await browser.newPage(profile);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route(/^https?:/, route => {
    errors.push("Unexpected network request for " + route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    for (const method of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const original = prototype[method];
      prototype[method] = function (...args) {
        const result = Reflect.apply(original, this, args);
        if (globalThis.coityFirstDraw === undefined && this.canvas === document.querySelector("canvas") &&
            this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) === null) {
          globalThis.coityFirstDraw = performance.now();
        }
        return result;
      };
    }
  });
  await page.goto(url);
  await page.waitForFunction(() => !document.querySelector("fieldset").disabled && globalThis.coityFirstDraw !== undefined);
  assert.deepEqual(errors, []);
  return { page, errors };
}

async function rendererDetails(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const gl = canvas.getContext("webgl2");
    const extension = gl.getExtension("WEBGL_debug_renderer_info");
    const platform = extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return {
      renderer: platform,
      contextVersion: gl.getParameter(gl.VERSION),
      canvas: [canvas.width, canvas.height],
      cssCanvas: [canvas.clientWidth, canvas.clientHeight],
      firstDrawSubmissionMs: globalThis.coityFirstDraw,
    };
  });
}

function percentile(values, percent) {
  const ordered = [...values].sort((a, b) => a - b);
  return +ordered[Math.ceil(percent * ordered.length) - 1].toFixed(2);
}

function timing(sample) {
  const { timestamps, calls, durationMs } = sample;
  const intervals = timestamps.slice(1).map((value, i) => value - timestamps[i]);
  assert.ok(intervals.length > 30, "Too few submitted frames to profile.");
  return {
    durationMs, frames: timestamps.length,
    medianIntervalMs: percentile(intervals, .5),
    p95IntervalMs: percentile(intervals, .95),
    medianDrawCalls: percentile(calls, .5),
    p95DrawCalls: percentile(calls, .95),
    timestampsMs: timestamps.map(value => +value.toFixed(2)), drawCalls: calls,
  };
}

async function pixelDifference(first, second) {
  const a = await sharp(first).removeAlpha().raw().toBuffer();
  const b = await sharp(second).removeAlpha().raw().toBuffer();
  assert.equal(a.length, b.length);
  let total = 0;
  let changed = 0;
  let maximum = 0;
  for (let i = 0; i < a.length; i++) {
    const difference = Math.abs(a[i] - b[i]);
    total += difference;
    if (difference) changed++;
    maximum = Math.max(maximum, difference);
  }
  return { meanAbsolute8Bit: +(total / a.length).toFixed(6), changedChannels: changed, maximum };
}

async function recordMotion(page, id, lighting) {
  const settings = await page.evaluate(([name, light]) => coityReview.prepare(name, light), [id, lighting]);
  const fps = 24;
  const file = id + ".mp4";
  const encoder = spawn(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe",
    "-framerate", String(fps), "-vcodec", "mjpeg", "-i", "pipe:0", "-an", "-vf", "scale=1200:-2",
    "-c:v", "libx264", "-preset", "fast", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    join(media, file)], { stdio: ["pipe", "ignore", "inherit"] });
  const result = new Promise(resolve => {
    encoder.on("error", error => resolve(error));
    encoder.on("close", code => resolve(code));
  });
  let pipeError;
  encoder.stdin.on("error", error => { pipeError = error; });
  const frameCount = Math.round(settings.durationMs * fps / 1000);
  try {
    for (let i = 0; i < frameCount; i++) {
      const jpeg = await page.evaluate(progress => coityReview.frame(progress), i / (frameCount - 1));
      await new Promise((resolve, reject) => encoder.stdin.write(Buffer.from(jpeg, "base64"),
        error => error ? reject(error) : resolve()));
    }
  } finally {
    encoder.stdin.end();
  }
  assert.equal(await result, 0);
  if (pipeError) throw pipeError;
  console.log("Recorded " + file);
  return { ...settings, file, fps, frameCount, encodedWidth: 1200 };
}

try {
  const { original, review } = await instrumentedViewer();
  browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=metal", "--disable-software-rasterizer"] });
  const file = pathToFileURL(join(output, archivedViewer)).href;
  const cold = [];
  let originalStill;
  for (let i = 0; i < 3; i++) {
    const { page, errors } = await startPage(desktop, file + "#portal");
    cold.push(await rendererDetails(page));
    if (i === 0) originalStill = await page.locator("canvas").screenshot();
    assert.deepEqual(errors, []);
    await page.close();
  }
  assert.match(cold[0].renderer, /Metal Renderer: Apple|NVIDIA|Radeon|Intel/i);
  assert.doesNotMatch(cold[0].renderer, /SwiftShader|llvmpipe|Software/i);
  console.log("Desktop renderer " + cold[0].renderer);

  const mobile = await startPage(phone, file + "#portal");
  const mobileEvidence = await rendererDetails(mobile.page);
  assert.ok(await mobile.page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  assert.deepEqual(mobile.errors, []);
  await mobile.page.close();

  const { page, errors } = await startPage(desktop, review + "#portal");
  const reviewStill = await page.locator("canvas").screenshot();
  const comparison = await pixelDifference(originalStill, reviewStill);
  assert.ok(comparison.meanAbsolute8Bit < .15, JSON.stringify(comparison));
  const profiles = {};
  const routes = ["portal-traverse", "west-approach"];
  for (const route of routes) {
    profiles[route] = [];
    for (let i = 0; i < 2; i++) {
      const result = timing(await page.evaluate(name => coityReview.measure(name), route));
      profiles[route].push(result);
      console.log(route, i + 1, result.medianIntervalMs, result.p95IntervalMs, result.medianDrawCalls);
    }
  }
  const simulatedTouchProfiles = {};
  if (final) {
    const touch = await startPage(phone, review + "#portal");
    for (const route of routes) {
      const result = timing(await touch.page.evaluate(name => coityReview.measure(name), route));
      simulatedTouchProfiles[route] = result;
      console.log("Touch viewport", route, result.medianIntervalMs, result.p95IntervalMs, result.medianDrawCalls);
    }
    assert.deepEqual(touch.errors, []);
    await touch.page.close();
  }
  const report = {
    ...(candidate ? { baselineRevision: revision } : { revision }),
    viewerBytes: original.length, viewerSha256: sha256(original),
    browser: "Chrome " + browser.version(), hardware: arch() + " Darwin " + release(), encoderVersion,
    desktop, firstDrawTrials: cold, mobileViewportOnly: { ...phone, ...mobileEvidence },
    originalToReviewPortal: comparison, profiles, ...(final ? { simulatedTouchProfiles } : {}),
    captures: {}, motions: {},
  };
  await writeFile(join(output, "baseline.json"), JSON.stringify(report, null, 2) + "\n");
  for (const [name, view = name, setting] of capture) {
    report.captures[name] = await page.evaluate(([id, options]) => coityReview.apply(id, options), [view, setting]);
    const image = await page.locator("canvas").screenshot();
    await sharp(image).webp({ quality: 86 }).toFile(join(media, name + ".webp"));
  }
  if (final) {
    const baseline = git("show", revision + ":" + coity + "/Coity.html");
    const baselineFile = join(output, "Coity-pass7.html");
    const referenceUrl = pathToFileURL(baselineFile).href;
    await writeFile(baselineFile, baseline);
    report.baselineViewerSha256 = sha256(baseline);
    for (const name of ["west", "inner", "overview", "portal", "south", "upper-vault"]) {
      const reference = await startPage(desktop, referenceUrl + "#" + name);
      await sharp(await reference.page.locator("canvas").screenshot()).webp({ quality: 86 })
        .toFile(join(media, "pass-7-" + name + ".webp"));
      assert.deepEqual(reference.errors, []);
      await reference.page.close();
    }
  }
  const motions = final ? [["west-approach", "daylight"], ["wind-locked", "daylight"], ["wind-traverse", "daylight"],
    ["portal-traverse", "daylight"]] : architecture ? [["west-approach", "daylight"]] : [["portal-traverse", "raking"],
    candidate ? ["portal-walk", "daylight"] : ["west-approach", "daylight"]];
  for (const [id, light] of motions) {
    report.motions[id] = await recordMotion(page, id, light);
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, "baseline.json"), JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser?.close();
  await rm(scratch, { recursive: true, force: true });
}
