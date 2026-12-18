import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const require = createRequire(new URL("../../../ogmore/threejs/package.json", import.meta.url));
const { chromium } = require("playwright-core");
const viewer = new URL("../Coity.html", import.meta.url).href;
const output = resolve(process.argv[2] ?? "_build/coity-pass6/review");
const archived = process.argv[3] && resolve(process.argv[3]);
const fallback = process.argv[4] && resolve(process.argv[4]);
const desktop = { viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 };
const phone = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const views = ["portal", "gate-passage", "gate-reverse"];
const sha256 = data => createHash("sha256").update(data).digest("hex");

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=metal", "--disable-software-rasterizer"] });
const errors = [];

async function launch(url, profile = desktop) {
  const page = await browser.newPage(profile);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route(/^https?:/, route => {
    errors.push("Unexpected network request " + route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype;
    const methods = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"];
    globalThis.gateDrawCalls = 0;
    for (const method of methods) {
      const draw = prototype[method];
      prototype[method] = function (...args) {
        const result = Reflect.apply(draw, this, args);
        if (this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) === null) {
          globalThis.gateFirstDraw ??= performance.now();
          globalThis.gateDrawCalls++;
        }
        return result;
      };
    }
  });
  await page.goto(url);
  await page.waitForFunction(() => !document.querySelector("fieldset").disabled && Number.isFinite(globalThis.gateFirstDraw));
  await page.locator("fieldset summary").click();
  const info = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      driver: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      viewport: [innerWidth, innerHeight], canvas: [canvas.width, canvas.height],
      firstDrawMs: globalThis.gateFirstDraw,
      noHorizontalOverflow: document.documentElement.scrollWidth === innerWidth,
    };
  });
  return { page, info };
}

async function capture(page) {
  return page.locator("canvas").screenshot();
}

async function sameImage(before, after) {
  const [a, b] = await Promise.all([before, after].map(image => sharp(image).removeAlpha().raw().toBuffer()));
  assert.ok(a.equals(b), "Expected identical rendered pixels.");
}

function percentile(list, p) {
  const ordered = [...list].sort((a, b) => a - b);
  return +ordered[Math.ceil(p * ordered.length) - 1].toFixed(2);
}

async function measure(page, enabled) {
  await page.locator("#gate-bounce").setChecked(enabled);
  const { time, durations, draws } = await page.evaluate(async () => {
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    const time = [], durations = [], draws = [];
    await new Promise(resolve => {
      let start;
      let frame = 0;
      function step(now) {
        start ??= now;
        const before = performance.now();
        globalThis.gateDrawCalls = 0;
        canvas.dispatchEvent(new WheelEvent("wheel", {
          clientX: rect.x + rect.width / 2, clientY: rect.y + rect.height / 2,
          deltaY: frame % 2 ? -16 : 16, cancelable: true,
        }));
        if (now - start > 350) {
          time.push(now);
          durations.push(performance.now() - before);
          draws.push(globalThis.gateDrawCalls);
        }
        frame++;
        if (now - start < 3350) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
    return { time, durations, draws };
  });
  assert.ok(time.length > 90 && draws.every(n => n > 0));
  const intervals = time.slice(1).map((t, i) => t - time[i]);
  return {
    frames: time.length,
    medianFrameMs: percentile(intervals, .5),
    p95FrameMs: percentile(intervals, .95),
    medianSubmissionMs: percentile(durations, .5),
    p95SubmissionMs: percentile(durations, .95),
    medianDrawCalls: percentile(draws, .5),
  };
}

async function codeLevels(image, fraction) {
  const { width, height } = await sharp(image).metadata();
  const [x, y, w, h] = fraction;
  const data = await sharp(image).extract({
    left: Math.floor(x * width), top: Math.floor(y * height),
    width: Math.floor(w * width), height: Math.floor(h * height),
  }).removeAlpha().raw().toBuffer();
  let total = 0;
  for (let i = 0; i < data.length; i += 3) total += .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2];
  return +(total * 3 / data.length).toFixed(2);
}

try {
  const { page, info } = await launch(viewer + "#portal");
  assert.match(info.driver, /Metal Renderer: Apple|NVIDIA|Radeon|Intel/i);
  const report = { browser: "Chrome " + browser.version(), desktop: info, captures: {}, live: [], baked: [] };
  const choice = page.locator("#gate-bounce");
  const state = page.locator("#gate-light-state");
  assert.ok(await choice.isEnabled());
  assert.ok(!await choice.isChecked());

  const stills = {};
  for (const view of views) {
    await page.selectOption("#view", view);
    await choice.uncheck();
    const live = await capture(page);
    await choice.check();
    assert.equal(await state.getAttribute("data-mode"), "baked");
    const baked = await capture(page);
    assert.ok(!live.equals(baked), "Baked and live views unexpectedly match.");
    stills[view] = { live, baked };
    for (const [mode, image] of Object.entries(stills[view])) {
      const name = view + "-" + mode + ".webp";
      report.captures[view] ??= {};
      report.captures[view][mode] = name;
      await sharp(image).webp({ quality: 88 }).toFile(join(output, name));
    }
  }
  report.passageCodeLevels = {};
  for (const [name, region] of Object.entries({
    shadedLeftJamb: [.25, .30, .12, .25], shadedRightJamb: [.62, .28, .12, .25],
    sunlitExit: [.43, .52, .13, .30],
  })) {
    report.passageCodeLevels[name] = {};
    for (const [mode, image] of Object.entries(stills["gate-passage"])) {
      report.passageCodeLevels[name][mode] = await codeLevels(image, region);
    }
  }

  for (const [id, on, off] of [
    ["#light", "raking", "daylight"], ["#light", "diffuse", "daylight"],
    ["#chapel-roof", "earlier", "later"], ["#roofs", false, true], ["#highlight", true, false],
  ]) {
    const control = page.locator(id);
    const set = value => typeof value === "boolean" ? control.setChecked(value) : control.selectOption(value);
    await set(on);
    assert.equal(await state.getAttribute("data-mode"), "live");
    const fallbackImage = await capture(page);
    await choice.uncheck();
    await sameImage(fallbackImage, await capture(page));
    await choice.check();
    await set(off);
    assert.equal(await state.getAttribute("data-mode"), "baked");
  }
  report.compatibilityFallback = ["raking", "diffuse", "earlier chapel", "hidden roofs", "evidence highlighting"];

  if (archived) {
    const url = pathToFileURL(archived).href;
    const { page: old, info: oldInfo } = await launch(url + "#portal");
    const checksum = sha256(await readFile(archived));
    assert.equal(checksum, "8170b058376eafce6494f4aa668ac3770f21b0c454cc63d35a6abe43dff67c22");
    await sameImage(stills.portal.live, await capture(old));
    for (const view of views.slice(1)) {
      await old.selectOption("#view", view);
      await sameImage(stills[view].live, await capture(old));
    }
    report.liveMatchesArchived = views;
    report.archived = { ...oldInfo, checksum };
    await old.close();
  }

  if (fallback) {
    const { page: live } = await launch(pathToFileURL(fallback).href + "#portal");
    assert.ok(await live.locator("#gate-bounce").isDisabled());
    await sameImage(stills.portal.live, await capture(live));
    report.noAtlasMatchesLive = true;
    await live.close();
  }

  const mobile = await launch(viewer + "#gate-passage", phone);
  assert.ok(mobile.info.noHorizontalOverflow);
  await mobile.page.locator("#gate-bounce").check();
  assert.equal(await mobile.page.locator("#gate-light-state").getAttribute("data-mode"), "baked");
  report.mobileViewportOnly = mobile.info;
  await mobile.page.close();

  for (const enabled of [false, true, true, false]) {
    await page.selectOption("#view", "portal");
    const result = await measure(page, enabled);
    report[enabled ? "baked" : "live"].push(result);
    console.log(enabled ? "Baked" : "Live", result);
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, "measurements.json"), JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser.close();
}
