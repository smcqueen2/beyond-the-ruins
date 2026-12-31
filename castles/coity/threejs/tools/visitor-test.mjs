import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chapters } from "../src/stories.js";
const { chromium, devices } = createRequire(new URL("../../../ogmore/threejs/package.json",import.meta.url))("playwright-core");
const root = new URL("../Coity.html",import.meta.url);
const dir = fileURLToPath(new URL("../node_modules/visitor-review/",import.meta.url));
await mkdir(dir,{ recursive:true });
const browser = await chromium.launch({channel:"msedge",args:process.env.SOFTWARE ?
  ["--enable-unsafe-swiftshader","--use-angle=swiftshader"] : []});
try {
  const page = await browser.newPage({...devices["Pixel 7"],reducedMotion:"reduce"});
  const errors = [];
  page.setDefaultTimeout(150000);
  page.on("pageerror",e => errors.push(e.message.slice(0,400)));
  page.on("console",m => { if(m.type()==="error")errors.push(m.text().slice(0,500)); });
  const click = id => page.locator("#"+id).evaluate(b=>b.click());
  const get = id => page.locator("#"+id).textContent();
  const mode = () => page.locator("#gate-light-state").getAttribute("data-mode");
  const state = name => page.locator("body").getAttribute("data-"+name);
  async function checkChapter(i) {
    const { key, paragraphs } = chapters[i];
    assert.equal(await page.locator("#book").getAttribute("href"),"Guide.html#"+key);
    assert.equal(await page.locator("#book").isVisible(),!page.url().startsWith("file:"));
    assert.deepEqual(await page.locator("#chapter p").allTextContents(),paragraphs.map(parts=>parts.map(p=>p.text??p).join("")));
    const references = paragraphs.flat().filter(p=>p.href);
    assert.ok(references.length);
    assert.deepEqual(await page.locator("#chapter a").evaluateAll(links=>links.map(a=>({text:a.textContent,href:a.href}))),references);
    assert.ok(await page.locator("#chapter a").evaluateAll(links=>links.every(a=>a.target==="_blank"&&a.relList.contains("noopener"))));
  }
  const comparison = page.locator("#tour-era");
  const era = key => comparison.locator('[data-era="'+key+'"]');
  async function compare(key) {
    const title = await get("stop-title"), url = page.url();
    await era(key).tap();
    assert.equal(await era(key).getAttribute("aria-pressed"),"true");
    assert.equal(await state("era"),key);
    assert.equal(await mode(),key==="castle"?"baked":"live");
    assert.equal(await get("stop-title"),title);
    assert.equal(page.url(),url);
  }
  const shot = name => page.screenshot({path:dir+name+".jpg",quality:85});
  // Exercise the local fallback both offline and on a missing hosted track.
  await page.addInitScript(() => {
    window.lines=[];
    const local={lang:"en-GB",localService:true};
    window.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
    Object.defineProperty(window,"speechSynthesis",{ configurable:true,
      value:{getVoices:()=>[local],speak:u=>lines.push(u.text),cancel:()=>lines.push("cancel")} });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function() {
      return this.id==="narration" ? Promise.reject(Error("Offline")) : play.call(this);
    };
  });
  await page.goto(process.argv[2] || root.href);
  await page.waitForSelector("#status[hidden],#loading[data-error]",{state:"attached"});
  assert.equal(await page.locator("#loading").count(),0,errors.join("\n"));
  assert.equal(await state("quality"),"compact");
  assert.equal(await page.locator("#coity").isVisible(),true);
  assert.equal(await state("era"),"ruin");
  assert.equal(await get("year"),"Present day");
  assert.equal(await era("ruin").getAttribute("aria-pressed"),"true");
  assert.equal(await get("later"),"Step beyond the ruins");
  assert.match(await get("stop-intro"),/west gate.*arch survives.*1405.*Henry IV.*Gamage family/);
  assert.match(await page.locator("#monument-link").getAttribute("href"),/FullReport\?id=2853/);
  assert.equal(await mode(),"live");
  assert.equal(await page.locator("#wind").isChecked(),false);
  await checkChapter(0);
  await shot("intro");
  await page.locator("#expand").tap();
  assert.equal(await page.locator("#expand").getAttribute("aria-expanded"),"true");
  assert.equal(await get("account"),await get("story"));
  await page.locator("#expand").tap();
  await page.locator("#hide").tap();
  assert.equal(await page.locator("#guide").isVisible(),false);
  assert.equal(await comparison.isVisible(),false);
  await page.locator("#hide").tap();
  assert.equal(await page.locator("#guide").isVisible(),true);
  await click("listen");
  await page.locator("#later").tap();
  assert.equal(await state("era"),"castle");
  assert.equal(await get("year"),"c. 1500");
  assert.equal(new URL(page.url()).hash,"#tour-west");
  assert.equal(await mode(),"baked");
  await page.waitForFunction(()=>["ready","failed"].includes(document.body.dataset.attendant));
  assert.equal(await state("attendant"),"ready");
  assert.equal(await page.locator("#bars [aria-current=true]").count(),1);
  await shot("west");
  assert.deepEqual(await page.evaluate(()=>lines.slice(0,3)),["At the west gate.","cancel","The west gate."]);
  await compare("ruin");
  await compare("castle");
  assert.equal(await page.evaluate(()=>lines.length),3);
  await click("listen");
  await click("all");
  assert.equal(await page.locator("#stop-list button").count(),13);
  await page.locator("#stop-list button").filter({hasText:"A delivery"}).evaluate(b=>b.click());
  await page.waitForFunction(()=>document.body.dataset.carrier==="full");
  await shot("carrier");
  await click("read");
  assert.match(await get("evidence"),/illustrative|imagined/);
  await page.keyboard.press("Escape");
  await compare("ruin");
  await click("fly");
  assert.equal(await comparison.isVisible(),false);
  assert.equal(await state("era"),"castle");
  assert.equal(await page.locator("#fly").getAttribute("aria-pressed"),"true");
  await page.locator("[data-fly=w]").evaluate(b=>b.click());
  await page.keyboard.press("Escape");
  assert.equal(await get("stop-title"),"A delivery at the porch");
  await compare("ruin");
  await click("explore");
  assert.equal(await comparison.isVisible(),false);
  assert.equal(await state("era"),"castle");
  await page.locator("#view").selectOption("walker");
  await page.waitForFunction(()=>document.body.dataset.walker==="full");
  await shot("walker");
  await page.locator("#view").selectOption("attendant");
  assert.equal(new URL(page.url()).hash,"#attendant");
  assert.equal(await state("attendant"),"ready");
  await shot("attendant");
  await click("household");
  await page.locator("#settings summary").evaluate(b=>b.click());
  await page.locator("#chapel-roof").selectOption("earlier");
  assert.equal(await mode(),"live");
  await page.locator("#chapel-roof").selectOption("later");
  assert.equal(await mode(),"baked");
  for (const light of ["diffuse","raking","daylight"]) {
    await page.locator("#light").selectOption(light);
    assert.equal(await mode(),light==="daylight"?"baked":"live");
  }
  await click("highlight");
  assert.equal(await mode(),"live");
  await click("highlight");
  assert.equal(await mode(),"baked");
  await click("roofs");
  assert.equal(await mode(),"live");
  await click("roofs");
  assert.equal(await mode(),"baked");
  await click("tour");
  await page.keyboard.press("Escape");
  assert.equal(await get("tour"),"Play west approach");
  await page.evaluate(()=>location.hash="tour-portal");
  await page.waitForFunction(()=>document.querySelector("#later").textContent==="Finish tour");
  await click("later");
  assert.equal(await page.locator("#finish a.primary").getAttribute("href"),"https://beyond-the-ruins.pages.dev/#explore");
  await click("finishReplay");
  assert.equal(await state("era"),"ruin");
  assert.equal(await get("year"),"Present day");
  assert.equal(await mode(),"live");
  assert.equal(new URL(page.url()).hash,"#entrance");
  await click("fly");
  assert.equal(await comparison.isVisible(),false);
  assert.equal(await state("era"),"castle");
  await page.keyboard.press("Escape");
  assert.equal(await state("era"),"ruin");
  await era("castle").tap();
  for (let i=1;i<=12;i++) {
    const hash = new URL(page.url()).hash;
    assert.ok(hash.startsWith("#tour-"));
    await checkChapter(i);
    await shot("stop-"+i);
    await compare("ruin");
    await compare("castle");
    if (i<12) {
      await compare("ruin");
      await click("later");
      assert.notEqual(new URL(page.url()).hash,hash);
      assert.equal(await state("era"),"castle");
    }
  }
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.evaluate(() => {
    const ruin = document.querySelector('#tour-era [data-era="ruin"]');
    const castle = document.querySelector('#tour-era [data-era="castle"]');
    ruin.click();
    if (document.body.dataset.era !== "comparing") throw Error("Missing 3D transition");
    requestAnimationFrame(() => castle.click());
  });
  await page.waitForFunction(()=>document.body.dataset.era==="castle");
  assert.equal(await mode(),"baked");
  await page.evaluate(() => {
    document.querySelector('#tour-era [data-era="ruin"]').click();
    document.querySelector("#earlier").click();
  });
  assert.equal(await comparison.isVisible(),false);
  assert.equal(await state("walking"),"gate-reverse");
  assert.ok(await page.locator("#passage").isVisible());
  await page.keyboard.press("f");
  assert.equal(await page.locator("#fly").getAttribute("aria-pressed"),"false");
  await page.locator('[data-speed="4"]').tap();
  await page.waitForFunction(()=>document.querySelector("#distance").value>2);
  await shot("transition");
  await page.locator("#passage").waitFor({state:"hidden",timeout:30000});
  assert.equal(new URL(page.url()).hash,"#tour-gate-reverse");
  assert.equal(await state("era"),"castle");
  assert.equal(await era("castle").getAttribute("aria-pressed"),"true");
  await click("later");
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:320,height:568});
  for (const direction of [-1,1]) {
    for (let i=direction===1?2:11;i>0&&i<=12;i+=direction) {
      await click(direction===1?"later":"earlier");
      assert.equal(await state("walking"),chapters[i].key);
      assert.equal(await page.locator('[data-speed="4"]').getAttribute("aria-pressed"),"true");
      assert.ok(await page.locator("#passage").evaluate(el=>el.scrollWidth<=el.clientWidth));
      if (i===7 && direction===1) {
        await page.waitForFunction(()=>document.querySelector("#distance").value>2.6);
        await shot("enter-vault");
      }
      await page.locator("#skipWalk").tap();
      assert.equal(await state("walking"),null);
      assert.equal(new URL(page.url()).hash,"#tour-"+chapters[i].key);
      assert.equal(await page.locator("canvas").evaluate(el=>el.style.opacity),"");
    }
  }
  await click("earlier");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator("#passage").waitFor({state:"hidden"});
  assert.equal(new URL(page.url()).hash,"#tour-gate-reverse");
  assert.deepEqual(errors,[]);

  // If 3D is unavailable, keep the review controls hidden and let the
  // visitor compare both stills. Re-enable WebGL for the lighter retry.
  const fallback = await browser.newPage({...devices["Pixel 7"],reducedMotion:"reduce"});
  fallback.setDefaultTimeout(150000);
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      if (type === "webgl2" && !location.search.includes("lite=1")) return null;
      return get.call(this,type,...args);
    };
  });
  await fallback.goto(process.argv[2] || root.href);
  await fallback.locator('#loading[data-error="graphics"] .compare').waitFor();
  assert.equal(await fallback.locator("#coity").isVisible(),false);
  await fallback.locator("#loading .compare").tap();
  await fallback.getByText("Reconstruction · Still image").waitFor();
  await fallback.locator("#loading .light").tap();
  await fallback.locator('body[data-quality="lite"] #coity:not([inert])').waitFor();
  assert.equal(await fallback.locator("#gate-bounce").isDisabled(),true);
  await fallback.locator("#later").tap();
  await fallback.locator('body[data-era="castle"]').waitFor();
  assert.equal(await fallback.locator("body").getAttribute("data-attendant"),null);
  assert.equal(new URL(fallback.url()).hash,"#tour-west");
  assert.ok(await fallback.locator('#view option[value="attendant"]').isDisabled());
  await fallback.evaluate(()=>location.hash="carrier");
  await fallback.waitForFunction(()=>document.querySelector("#view").value==="carrier");
  assert.equal(await fallback.locator("body").getAttribute("data-carrier"),"lite");
  console.log("Coity visitor checks passed");
} finally {
  await browser.close();
}
