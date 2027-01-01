// Serve the repository or staged site, then run node scripts/map/test.mjs.
// SITE_URL can also point to a published project subdirectory.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const root = new URL("../../", import.meta.url);
const { chromium } = createRequire(new URL("castles/ogmore/threejs/package.json", root))("playwright-core");
// Staged builds can include community records beyond the original Welsh collection.
let ruins;
const base = process.env.SITE_URL?.replace(/\/?$/, "/") || "http://127.0.0.1:8783/";

// A fit is complete when every result is represented and every marker fits inside the map.
async function checkFit(page, area = "", country = "") {
  const ids = ruins.filter(r => r.location && (!area || r.area === area) && (!country || r.country === country)).map(r => r.id);
  if (!ids.length) {
    assert.ok(await page.locator("#ruin-grid").isVisible());
    assert.ok(await page.locator("#ruin-map").isHidden());
    return;
  }
  await page.waitForFunction(ids => {
    const canvas = document.querySelector("#map-canvas").getBoundingClientRect();
    const pins = new Set();
    let count = 0;
    for (const marker of document.querySelectorAll(".ruin-pin[data-ruin], .ruin-cluster[data-count]")) {
      const rect = marker.getBoundingClientRect();
      if (!rect.width || rect.left < canvas.left - 1 || rect.right > canvas.right + 1 ||
          rect.top < canvas.top - 1 || rect.bottom > canvas.bottom + 1) return false;
      if (marker.dataset.ruin) {
        if (pins.has(marker.dataset.ruin)) return false;
        pins.add(marker.dataset.ruin);
      } else count += Number(marker.dataset.count);
    }
    return count + pins.size === ids.length && [...pins].every(id => ids.includes(id));
  }, ids).catch(error => { throw new Error(`Map did not fit ${ids.length} ruins in ${area || "all areas"}`, { cause: error }); });
  assert.equal(await page.locator("#view-map").getAttribute("aria-pressed"), "true");
  assert.ok(await page.locator("#ruin-grid").isHidden());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function check(page, touch) {
  const errors = [], requests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/\/assets\/map[./-]|versatiles\.org|\.(pbf|mvt|pmtiles)(\?|$)/.test(request.url())) requests.push(request.url());
  });
  const activate = locator => touch ? locator.tap() : locator.press("Enter");
  const area = page.locator("#area");
  const cards = page.locator("#ruin-grid .ruin:visible");
  await page.goto(base + "#explore");
  ruins = await page.evaluate(() => catalogue.ruins);
  assert.ok(ruins.length >= 28);
  assert.equal(await page.locator("#view-list").getAttribute("aria-pressed"), "true");
  assert.equal(await cards.count(), ruins.length);
  assert.equal(await cards.locator("a.ruin-card").count(), ruins.length);
  assert.equal(await page.locator('#ruin-grid a:not(.ruin-card), #ruin-grid button, #ruin-grid a[href*="/threejs/"]').count(), 0);
  assert.ok(await page.locator("#ruin-map").isHidden());
  assert.deepEqual(requests, [], "List view fetched map assets");

  await activate(page.locator("#view-map"));
  await checkFit(page);
  // Keep this traversal deterministic when two new sites share a point abroad.
  const restrictToUK = ruins.some(site => site.location && site.country && site.country !== "United Kingdom");
  if (restrictToUK) {
    await page.locator("#q").fill("United Kingdom");
    await page.waitForURL(url => url.searchParams.get("q") === "United Kingdom");
    await checkFit(page, "", "United Kingdom");
  }
  const oldPins = await page.locator(".ruin-pin").evaluateAll(nodes => nodes.map(n => n.dataset.ruin));
  const clusters = page.locator(".ruin-cluster[data-count]");
  const smallest = await clusters.evaluateAll(nodes => Math.min(...nodes.map(n => +n.dataset.count)));
  assert.ok(smallest >= 2 && Number.isFinite(smallest), "Expected clustered results");
  await activate(page.locator(`.ruin-cluster[data-count="${smallest}"]`).first());
  const newPin = await page.waitForFunction(previous => {
    const box = document.querySelector("#map-canvas").getBoundingClientRect();
    return [...document.querySelectorAll(".ruin-pin")].find(pin => {
      const r = pin.getBoundingClientRect();
      return !previous.includes(pin.dataset.ruin) && r.left >= box.left && r.top >= box.top &&
        r.right <= box.right && r.bottom <= box.bottom;
    })?.dataset.ruin;
  }, oldPins);
  const id = await newPin.jsonValue();
  const ruin = ruins.find(r => r.id === id);
  const pin = page.locator(`.ruin-pin[data-ruin="${id}"]`);
  assert.ok(await pin.evaluate(node => node.tabIndex >= 0), "Pin must be reachable by keyboard");
  await activate(pin);
  const preview = page.locator(".map-preview");
  await preview.waitFor();
  assert.equal(await preview.locator("h3").textContent(), ruin.name);
  await page.waitForFunction(name => ![...document.querySelectorAll(".place-label.castle")]
    .some(label => label.textContent === name), ruin.name);
  assert.equal(await preview.locator(".leaflet-popup-content a").count(), 1);
  const detail = ruin.page || "ruin.html?site=" + id;
  assert.equal(await preview.locator("a.ruin-card").getAttribute("href"), detail);
  if (ruin.image) await preview.locator(".ruin-media img").evaluate(img => img.decode());
  await page.waitForFunction(() => {
    const card = document.querySelector(".map-preview").getBoundingClientRect();
    const map = document.querySelector("#map-canvas").getBoundingClientRect();
    return card.left >= map.left && card.right <= map.right && card.top >= map.top && card.bottom <= map.bottom;
  });
  await page.keyboard.press("Escape");
  await preview.waitFor({ state: "hidden" });
  await activate(pin);
  await activate(touch ? preview.locator(".status") : preview.locator("a.ruin-card"));
  await page.locator("#ruin-detail").waitFor();
  assert.equal(page.url(), new URL(detail, base).href);
  assert.equal(await page.locator("#ruin-name").textContent(), ruin.name);
  if (ruin.status === "ready") {
    const tour = new URL(ruin.destination, base);
    assert.equal(await page.locator("#ruin-viewer").evaluate(link => link.href), tour.href);
    assert.equal(await page.locator('.detail-links a[href$="Guide.html"]').evaluate(link => link.href),
      new URL("Guide.html", tour).href);
  }
  await page.goBack();
  if (restrictToUK) await activate(page.locator("#clear-filters"));
  await area.selectOption("");
  await activate(page.locator("#map-reset"));
  await checkFit(page);

  for (const value of new Set(ruins.map(r => r.area))) {
    await area.selectOption(value);
    await checkFit(page, value);
  }
  const selected = await area.inputValue();
  await activate(page.locator("#view-list"));
  assert.ok(await page.locator("#ruin-map").isHidden());
  assert.equal(await cards.count(), ruins.filter(r => r.area === selected).length);
  const other = ruins.find(r => r.location && r.area !== selected).area;
  await area.selectOption(other);
  await activate(page.locator("#view-map"));
  await checkFit(page, other);
  await page.goto(base + "?view=map&area=Bridgend+area%2C+South+Wales#explore");
  await checkFit(page, "Bridgend");
  assert.equal(await area.inputValue(), "Bridgend");
  await activate(page.locator("#view-list"));
  assert.equal(new URL(page.url()).searchParams.get("area"), "Bridgend");
  assert.equal(await cards.count(), ruins.filter(r => r.area === "Bridgend").length);
  const ogmoreHref = ruins.find(r => r.id === "ogmore").page || "ruin.html?site=ogmore";
  const ogmore = cards.locator('a[href="' + ogmoreHref + '"]');
  assert.equal(await ogmore.locator(".card-area").innerText(), "Bridgend");
  await activate(touch ? ogmore.locator("img") : ogmore);
  await page.locator("#ruin-detail").waitFor();
  assert.equal(await page.locator("#ruin-area").textContent(), "Bridgend");
  assert.equal(await page.locator("#ruin-name").textContent(), "Ogmore Castle");
  await page.goto(base + "ruin.html?castle=ogmore#credits");
  await page.locator("#credits").waitFor();
  assert.equal(await page.locator("#ruin-name").textContent(), "Ogmore Castle");
  await page.goto("about:blank");
  await page.goto(base + "?view=map#explore");
  await checkFit(page);
  await page.waitForSelector("#map-canvas canvas.leaflet-tile-loaded", { state: "attached" });
  await page.waitForSelector(".map-message", { state: "hidden" });
  await page.locator(".map-relief").evaluate(img => img.decode());
  const tile = page.locator("#map-canvas canvas.leaflet-tile-loaded").first();
  const sample = () => tile.evaluate(el => Array.from(el.getContext("2d").getImageData(10, 10, 1, 1).data));
  const original = await sample();
  const fetched = requests.length;
  await activate(page.locator(".theme-toggle"));
  assert.notDeepEqual(await sample(), original);
  await activate(page.locator(".theme-toggle"));
  assert.deepEqual(await sample(), original);
  assert.equal(requests.length, fetched, "Theme switch fetched fresh map tiles");
  assert.deepEqual(errors, []);
  console.log(touch ? "Touch" : "Keyboard", "passed for", ruins.length, "ruins at", base);
}

async function checkExpansion(page) {
  // Only the browser gets these fixtures. Include two ruins sharing a single pin.
  await page.goto("about:blank");
  await page.route("**/assets/ruins.js*", async route => {
    const response = await route.fetch();
    const body = await response.text() + `
      const sampleSite = {
        community: true, area: "Test", country: "Sample", type: "Mill", period: "19th century",
        status: "planned", image: null, summary: "A former mill", significance: "An early steam engine",
        condition: "Lost", purpose: "Spinning", contributors: ["A. Author"],
        confidence: [{feature:"Roof",level:"speculative",basis:"No records",sources:[]}]
      };
      for (const [id, lat, lng] of [["east",37,139],["west",32,-119],["south",-35,150],["near",-35,150]]) {
        catalogue.ruins.push({ ...sampleSite, id, name:id, location:{lat, lng}, approximate:id==="east",
          preview: id==="east" ? "sites/east/Explore.html" : undefined });
      }
      catalogue.ruins.push({...sampleSite, id:"lost", name:"Lost mill", aliases:["Moulin à vent"],
        location:null, guide:"sites/lost/Guide.html"});`;
    await route.fulfill({ response, body });
  });
  await page.goto(base + "?view=map#explore");
  await page.locator('.ruin-cluster[data-count="2"]').waitFor();
  await page.waitForSelector(".map-message", { state: "hidden" });
  for (const id of ["east", "west"]) {
    const pin = await page.locator(`[data-ruin="${id}"]`).boundingBox();
    const map = await page.locator("#map-canvas").boundingBox();
    assert.ok(pin.x >= map.x && pin.x + pin.width <= map.x + map.width);
  }
  await page.locator('#area').selectOption("Test");
  await page.locator('.ruin-cluster[data-count="2"]').click();
  await page.locator('.ruin-cluster[data-count="2"]').click();
  await page.locator(".map-choices").waitFor();
  assert.equal(await page.locator(".map-choices a.ruin-card").count(), 2);
  assert.ok(await page.locator("#sort").isHidden());
  assert.match(await page.locator("#filter-result").textContent(), /5 sites · 4 mapped/);
  await page.locator("#q").fill("moulin a vent");
  await page.getByText(/No public map locations/).waitFor();
  assert.ok(await page.locator("#ruin-map").isHidden());
  assert.equal(await page.locator("#ruin-grid .ruin:visible").count(), 1);
  await page.reload();
  await page.locator("#ruin-grid .ruin:visible a").click();
  assert.equal(await page.locator(".detail-links a:visible").first().getAttribute("href"), "sites/lost/Guide.html");
  assert.ok(await page.locator("#ruin-viewer").isHidden());
  assert.ok(await page.locator("#credits").isHidden());
  assert.match(await page.locator(".site-facts").textContent(), /A\. Author/);
  assert.match(await page.locator("#suggest-correction").getAttribute("href"), /template=correction.yml/);
  assert.match(await page.locator("#site-research").getAttribute("href"), /sites\/lost$/);
  await page.goBack();
  await page.locator("#q").fill("no such building");
  await page.locator("#empty-results").waitFor();
  await page.locator("#clear-filters").click();
  await page.locator("#q").fill("east");
  await page.waitForURL(url => url.searchParams.get("q") === "east");
  await page.locator('[data-ruin="east"].approximate').click();
  await page.locator(".map-preview").getByText(/Approximate location/).click();
  await page.locator("#ruin-preview").waitFor();
  assert.equal(await page.locator("#ruin-preview").getAttribute("href"), "sites/east/Explore.html");
  assert.equal(await page.locator("#guided-preview").count(), 0);
  await page.unrouteAll();
  await page.goto("about:blank");
  await page.route("https://tiles.versatiles.org/**", route => route.abort());
  await page.goto(base + "?view=map&area=Bridgend#explore");
  await page.getByText(/Map detail unavailable/).waitFor();
  await page.locator(".ruin-pin").first().click();
  await page.locator(".map-preview").waitFor();
  await page.locator(".leaflet-popup-close-button").click();
  await page.locator("#view-list").click();
  await page.locator("#clear-filters").click();
  assert.equal(await page.locator("#ruin-grid .ruin:visible").count(), ruins.length);
  console.log("Worldwide fit, filters, missing and approximate locations, guides, previews and outages passed");
}

async function checkRateLimit(page) {
  await page.goto("about:blank");
  await page.unrouteAll();
  let requests = 0;
  await page.route("https://tiles.versatiles.org/**", route => {
    requests++;
    return route.fulfill({ status: 429, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Retry-After", "Retry-After": "120",
    } });
  });
  await page.goto(base + "?view=map#explore");
  await page.getByText(/Map detail unavailable/).waitFor();
  await page.waitForLoadState("networkidle");
  const before = requests;
  assert.ok(before);
  await page.locator("#area").selectOption("Bridgend");
  await checkFit(page, "Bridgend");
  await page.locator("#map-plus").click();
  await page.waitForFunction(() => document.querySelector(".leaflet-tile")?.zoom > 8);
  assert.equal(requests, before, "Tile fetch during Retry-After");
  console.log("Tile rate limit respected");
}

const browser = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  for (const touch of [false, true]) {
    const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 850 };
    const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: "reduce" });
    // An empty vector tile is valid. Keep routine CI independent of the public tile service.
    if (process.env.LIVE_TILES !== "1") {
      await page.route("https://tiles.versatiles.org/**", route => route.fulfill({
        contentType: "application/vnd.mapbox-vector-tile", body: Buffer.alloc(0),
        headers: { "Access-Control-Allow-Origin": "*" },
      }));
    }
    try {
      await check(page, touch);
      if (touch) {
        await checkExpansion(page);
        await checkRateLimit(page);
      }
    }
    finally { await page.close(); }
  }
} finally {
  await browser.close();
}
