// Run after preview.mjs. Collect native canvas frames, without the study button.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json', import.meta.url))
const { chromium } = require('playwright-core')
const sharp = require('sharp')
const out = new URL('../../_build/realism/', import.meta.url)
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge',
  args: process.env.SOFTWARE ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : ['--enable-gpu'] })
const results = []
try {
  for (const [name, view, selector, presets] of [
    ['Coity','portal','#light',['raking','diffuse']],
    ['Newcastle','west','#daylight',['sun','overcast']]
  ]) {
    const page = await browser.newPage({viewport:{width:1500,height:910},reducedMotion:'reduce'})
    const errors = []
    page.on('pageerror',e => errors.push(e.message))
    page.on('console',m => { if (m.type()==='error') { console.error(m.text()); errors.push(m.text()) } })
    page.on('request',r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
    await page.goto(new URL(name+'.html',out).href)
    await page.locator(selector).filter({visible:true}).waitFor()
    await page.waitForFunction(s => document.querySelector(s).matches(':enabled'),selector,{timeout:60000})
    const button = page.locator('#wall-study')
    assert.equal(new URL(page.url()).hash,'#'+view)
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'),'false')
    await button.click()
    await button.evaluate(el => { el.style.visibility = 'hidden' })
    const canvas = page.locator('canvas')
    const capture = async (mode) => {
      assert.equal(await button.getAttribute('aria-pressed'),String(mode))
      return canvas.screenshot({timeout:60000})
    }
    for (const preset of presets) {
      await page.selectOption(selector,preset)
      const stem = name+'-'+view+'-'+preset
      await page.keyboard.press('v')
      const a = await capture(false)
      await page.keyboard.press('v')
      const b = await capture(true)
      await page.keyboard.press('v')
      const restored = await capture(false)
      await page.keyboard.press('v')
      const raw = async bytes => sharp(bytes).removeAlpha().raw().toBuffer()
      const [before, after, repeat] = await Promise.all([a,b,restored].map(raw))
      assert.equal(before.length, after.length)
      assert(before.equals(repeat),stem+' did not restore the reference frame')
      let changed = 0
      for (let i=0;i<before.length;i+=3)
        if (Math.abs(before[i+1]-after[i+1])>3) changed++
      assert(changed>1000,stem+' material change missing')
      const {width,height} = await sharp(a).metadata()
      // Paired crops at native scale. No grading or exposure changes.
      const w = Math.min(600,width), h = Math.min(420,height)
      const crop = {left:Math.floor((width-w)/2),top:Math.floor((height-h)/2),width:w,height:h}
      const pair = await Promise.all([a,b].map(async (frame,i) => ({
        input:await sharp(frame).extract(crop).png().toBuffer(),left:i*(w+6),top:0
      })))
      await sharp({create:{width:2*w+6,height:h,channels:3,background:'#efeadd'}})
        .composite(pair).webp({quality:95}).toFile(fileURLToPath(new URL(stem+'-pair.webp',out)))
      for (const [mode,bytes] of [['a',a],['b',b]]) {
        await sharp(bytes).webp({lossless:true}).toFile(fileURLToPath(new URL(stem+'-'+mode+'.webp',out)))
      }
      console.log(stem,width,height,changed)
      results.push({stem,width,height,changedGreenOver3:changed,restored:true})
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(new URL('checks.json',out),JSON.stringify({browser:browser.version(),results},null,2))
} finally { await browser.close() }
