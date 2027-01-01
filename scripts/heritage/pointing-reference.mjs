// Optional verification only. Compare the frozen joint fields with the
// r188 canvas sampler. Never regenerate geometry from a new colour grade.
// Run with Node 24 after a build. The optional argument is a staged folder
// of original castle-surfaces, e.g. from the PR #46 baseline.
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const require = createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {chromium} = require('playwright-core')
const source = resolve(process.argv[2] || '_build/pages/assets/castle-surfaces')
const out = resolve('_build/pointing-reference')
await mkdir(out,{recursive:true})
const browser = await chromium.launch({channel:'msedge'})
try {
  const page = await browser.newPage()
  console.log('Edge',browser.version())
  for (const suffix of ['','-small']) {
    const jpeg = await readFile(resolve(source,'stone'+suffix+'.jpg'))
    const bytes = await page.evaluate(async src=>{
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      const n = canvas.width = canvas.height = 192
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image,0,0,n,n)
      const pixels = ctx.getImageData(0,0,n,n).data
      return Array.from({length:n*n},(_,i)=>pixels[4*i+1])
    },'data:image/jpeg;base64,'+jpeg.toString('base64'))
    const file = 'pointing'+suffix+'.bin', mask = Buffer.from(bytes)
    await writeFile(resolve(out,file),mask)
    console.log(file,createHash('sha256').update(mask).digest('hex'))
    const reference = await readFile(new URL('./pointing/'+file,import.meta.url))
    const diff = bytes.map((v,i)=>Math.abs(v-reference[i]))
    console.log(diff.filter(Boolean).length,'changed samples, largest deviation',Math.max(...diff))
    assert.equal(mask.length,reference.length)
    if (!mask.equals(reference)) process.exitCode = 1
  }
} finally {
  await browser.close()
}
