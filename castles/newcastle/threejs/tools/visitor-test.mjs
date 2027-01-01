import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { chapters } from '../src/chapters.mjs';

const require = createRequire(new URL('../../../ogmore/threejs/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const [input, output] = process.argv.slice(2);
const url = input ? pathToFileURL(resolve(input)).href : new URL('../Newcastle.html', import.meta.url).href;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu'] });
const errors = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1400, height: 900 },
      reducedMotion: mobile ? 'reduce' : 'no-preference', isMobile: mobile, hasTouch: mobile,
      deviceScaleFactor: mobile ? 3 : 1,
    });
    if (mobile) await page.addInitScript(() => { delete Uint8Array.fromBase64; });
    await page.route(/^https?:/, route => { errors.push(route.request().url()); return route.abort(); });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
    const get = s => page.locator(s);
    const compare = async era => {
      const button = get('#tour-era [data-era=' + era + ']');
      const before = page.url();
      if (mobile) await button.tap();
      else await button.click();
      await page.waitForSelector('body[data-era=' + era + ']');
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(page.url(), before);
    };
    const choose = async s => {
      await get('#all').click();
      await get(s).click();
    };
    const capture = async name => {
      if (output) await page.screenshot({ path: join(output, (mobile ? 'phone-' : '') + name + '.png') });
    };
    await page.goto(url + (mobile ? '#ruins' : ''));
    await page.waitForSelector('body[data-ready=true][data-era=ruin]');
    assert.equal(await get('#loading').count(), 0);
    if (mobile) {
      for (const [width, height] of [[320, 568], [844, 390], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(() => {
          const scene = document.getElementById('scene');
          return Math.abs(scene.width - scene.getBoundingClientRect().width * 1.5) < 1;
        });
        const button = await get('#step').boundingBox();
        assert.ok(button && button.y >= 0 && button.y + button.height <= height,
          'Entrance action fits ' + width + ' × ' + height);
        const period = await get('#tour-era').boundingBox();
        assert.ok(period && period.x >= 0 && period.x + period.width <= width &&
          period.y >= 0 && period.y + period.height <= height, 'Comparison fits ' + width + ' × ' + height);
        const modes = await get('.modes').boundingBox();
        assert.ok(period.y > modes.y + modes.height, 'Comparison clears the mode switch');
        await capture('entrance-' + width);
      }
    }
    const lighting = () => get('.stage').getAttribute('data-gateway-light');
    async function checkLinks(key) {
      const chapter = chapters.find(c => c.key === key);
      const links = get((key === 'ruins' ? '#opening' : '#tour') + ' a');
      assert.deepEqual(await links.evaluateAll(items => items.map(a => [a.textContent, a.href])),
        chapter.paragraphs.flat().filter(p => p.href).map(p => [p.text, p.href]));
      assert.ok(await links.evaluateAll(items => items.every(a => a.target === '_blank' &&
        a.relList.contains('noopener') && a.relList.contains('noreferrer'))));
    }
    await checkLinks('ruins');
    assert.equal(await lighting(), 'live');
    assert.equal(await get('#year').textContent(), 'Present day');
    assert.equal(await get('#view-name').textContent(), 'South gateway');
    assert.equal(await get('body').getAttribute('data-walker'), 'off');
    assert.equal(await get('body').getAttribute('data-attendant'), 'off');
    await capture('present');
    await compare('castle');
    assert.ok(await get('#opening').isVisible());
    assert.equal(await get('#step').textContent(), 'Begin tour');
    await compare('ruin');
    await get('#expand').click();
    assert.equal(await get('#opening .context').isVisible(), true);
    await get('#expand').click();
    await get('#hide').click();
    assert.equal(await get('#reader').isVisible(), false);
    await get('#reveal').click();
    assert.equal(await get('#step').textContent(), 'Step beyond the ruins');
    if (mobile) await get('#step').tap();
    else await get('#step').click();
    if (!mobile) {
      await page.waitForSelector('body[data-era=building]');
      assert.ok(await get('#tour-era').isHidden());
      await page.waitForFunction(() => Number(document.querySelector('#year').textContent) < new Date().getFullYear());
      assert.ok(await get('#tour').isHidden());
      assert.ok(await get('#step').isDisabled());
      assert.ok(parseFloat(await get('#timeline').evaluate(el => el.style.getPropertyValue('--turn'))) < 0);
    }
    if (!mobile) {
      await get('#passage').waitFor({state:'visible'});
      assert.ok(await get('#reader').isHidden());
      assert.ok(await get('#tour-era').isHidden());
      await get('[data-speed="2"]').click();
      await page.keyboard.press('4');
      assert.equal(await get('[data-speed="4"]').getAttribute('aria-pressed'), 'true');
      await page.waitForFunction(() => document.getElementById('distance').value > 2);
      await capture('rise');
    }
    await page.waitForURL('**#tour-overview');
    await page.waitForSelector('body[data-attendant=ready]');
    assert.equal(await get('#year').textContent(), 'c. 1190');
    assert.equal(await get('body').getAttribute('data-era'), 'castle');
    assert.equal(await lighting(), 'baked');
    for (const stop of ['overview', 'gateway', 'ward', 'west-ward', 'west', 'bluff', 'foundations']) {
      await page.waitForURL('**#tour-' + stop);
      assert.ok(await get('#passage').isHidden());
      await page.waitForFunction(() => {
        const canvas = document.getElementById('scene');
        const ratio = Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4 ? 1.5 : 1.75);
        return canvas.width === Math.floor(canvas.clientWidth * ratio) &&
          canvas.height === Math.floor(canvas.clientHeight * ratio);
      });
      await checkLinks(stop);
      await capture('tour-' + stop);
      assert.equal(await lighting(), stop === 'foundations' ? 'live' : 'baked');
      assert.equal(await get('#stop-evidence').evaluate(el => el.open), false);
      assert.equal(await get('#confidence').textContent(), await get('#interpretation').textContent());
      assert.ok((await get('#interpretation').textContent()).length > 60);
      assert.match(await get('#references a').first().getAttribute('href'), /^https:\/\/(cadwpublic-api\.azurewebsites\.net|medievalheritage\.eu)\//);
      const ruins = stop === 'foundations';
      assert.equal(await get('#compare-note').isVisible(), ruins);
      if (ruins) {
        assert.ok(await get('#compare-today').isVisible());
        assert.equal(await get('#model-note').textContent(), chapters.at(-1).evidence);
        assert.equal(await get('#model-reading').textContent(), chapters.at(-1).evidence);
        assert.ok(await get('#references a[href$="#page=6"]').count());
      }
      assert.equal(await get('#tour-era [aria-pressed=true]').getAttribute('data-era'), ruins ? 'ruin' : 'castle');
      if (!mobile && stop === 'overview') {
        await get('#tour-era [data-era=ruin]').click();
        await page.waitForSelector('body[data-era=changing]');
        await compare('castle');
      }
      await compare(ruins ? 'castle' : 'ruin');
      assert.equal(await lighting(), ruins ? 'baked' : 'live');
      // With reduced motion the era attribute changes synchronously.
      // The viewer projects the marker at the next scene draw.
      await page.evaluate(() => new Promise(done => requestAnimationFrame(done)));
      assert.ok(await get('#marker').isHidden());
      assert.ok(await get('#tour').isVisible());
      if (ruins) {
        assert.ok(await get('#compare-today').isHidden());
        assert.ok(await get('#compare-castle').isVisible());
        await capture('court-rebuilt');
      }
      if (stop === 'bluff') await capture('bluff-ruins');
      await compare(ruins ? 'ruin' : 'castle');
      assert.equal(await lighting(), ruins ? 'live' : 'baked');
      if (stop === 'bluff') {
        await get('#read').click();
        await get('#stop-evidence summary').click();
        assert.ok(await get('#interpretation').isVisible());
        await get('#notes .dialog-head button').click();
        assert.equal(await get('body').getAttribute('data-attendant'), 'ready');
      }
      if (stop === 'ward') {
        await page.waitForSelector('#motion:visible');
        assert.equal(await get('body').getAttribute('data-walker'), mobile ? 'paused' : 'moving');
        if (!mobile) await get('#motion').click();
        assert.equal(await get('body').getAttribute('data-walker'), 'paused');
        await capture('ward');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (['gateway', 'west', 'foundations'].includes(stop)) await capture(stop);
      if (mobile) await get('#next').tap();
      else await get('#next').click();
      if (!mobile && stop !== 'foundations') {
        assert.ok(await get('#tour-era').isHidden());
        assert.equal(await get('[data-speed="4"]').getAttribute('aria-pressed'), 'true');
        if (stop === 'overview') await get('#skipWalk').click();
        else if (stop === 'west-ward') await page.keyboard.press('Escape');
      }
    }
    assert.ok(await get('#tour').isHidden());
    assert.ok(await get('#tour-era').isHidden());
    assert.equal(await lighting(), 'baked');
    const home = get('#finish a.primary');
    assert.equal(await home.textContent(), 'Back to homepage');
    assert.equal(await home.getAttribute('href'), 'https://beyond-the-ruins.pages.dev/#explore');
    assert.ok(await get('#finish a.primary:focus').isVisible());
    await capture('finish');
    if (mobile) await get('#finish .dialog-head button').tap();
    else await page.keyboard.press('Escape');
    await get('#finish').waitFor({ state: 'hidden' });
    await page.waitForURL('**#overview');
    await choose('[data-view=foundations]');
    assert.ok(await get('#footings').isChecked());
    await choose('[data-view=buildings]');
    await page.waitForURL('**#buildings');
    assert.ok(!(await get('#footings').isChecked()));
    assert.equal(await get('body').getAttribute('data-era'), 'castle');
    await capture('buildings');
    await choose('[data-view=attendant]');
    await page.waitForURL('**#attendant');
    await page.waitForSelector('body[data-attendant=ready][data-walker=paused]');
    await capture('attendant');
    await choose('[data-view=walker]');
    await get('#motion').waitFor({state:'visible'});
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture('walker');
    await get('#motion').click();
    assert.equal(await get('body').getAttribute('data-walker'), 'moving');
    assert.ok(await get('#tour-era').isHidden());
    await choose('[data-view=overview]');
    await get('#fly').click();
    assert.ok(await get('#pad').isVisible());
    assert.ok(await get('#tour-era').isHidden());
    if (mobile) await get('[data-fly=w]').tap();
    else await page.keyboard.press('w');
    await page.keyboard.press('Escape');
    assert.ok(await get('#pad').isHidden());
    await page.goto(url + '#tour-west');
    await page.waitForSelector('#tour:not([hidden])');
    if (mobile) {
      await page.setViewportSize({width:320, height:568});
      await page.emulateMedia({reducedMotion:'no-preference'});
    }
    await get('#previous').click();
    await get('#passage').waitFor({state:'visible'});
    assert.ok(await get('#passage').evaluate(el => el.scrollWidth <= el.clientWidth));
    if (mobile) {
      await get('[data-speed="2"]').tap();
      await capture('moving');
      await get('#skipWalk').tap();
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.setViewportSize({width:390, height:844});
    }
    await page.waitForURL('**#tour-west-ward');
    await get('#tour-era [data-era=ruin]').click();
    await choose('[data-view=bluff]');
    assert.ok(await get('#tour').isHidden());
    assert.ok(await get('#tour-era').isHidden());
    assert.equal(await lighting(), 'baked');
    await choose('#walk');
    await page.waitForURL('**#ward');
    await get('#replay').click();
    await page.waitForURL('**#entrance');
    assert.equal(await get('body').getAttribute('data-era'), 'ruin');
    assert.equal(await get('body').getAttribute('data-walker'), 'off');
    assert.equal(await get('#year').textContent(), 'Present day');
    assert.ok(await get('#step').isEnabled());
    if (!mobile) {
      await get('#step').click();
      await page.waitForSelector('body[data-era=building]');
    }
    await page.goto(url + '#tour-overview');
    await page.waitForSelector('body[data-era=castle] #tour:not([hidden])');
    assert.equal(await get('#year').textContent(), 'c. 1190');
    await compare('ruin');
    await get('#fly').click();
    assert.ok(await get('#pad').isVisible());
    assert.ok(await get('#tour-era').isHidden());
    assert.equal(await lighting(), 'baked');
    await page.close();
    console.log(mobile ? 'Reduced motion and touch passed' : 'Desktop tour and flight passed');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
