// Build disposable live-light copies. Never edit or overwrite a castle release.
import { cp, mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const root = new URL('../../',import.meta.url)
const dest = new URL('_build/realism/',root)
const ogmore = new URL('castles/ogmore/threejs/',root)
const kit = file => new URL(file,import.meta.url)
const image = 'data:image/webp;base64,' + (await readFile(kit('mineral-mask.webp'))).toString('base64')
function edit(text, match, replacement) {
  assert.equal(text.split(match).length,2,'Review staging adapter for ' + match)
  return text.replace(match, () => replacement)
}

for (const id of ['newcastle','coity']) {
  const coity = id === 'coity'
  const name = coity ? 'Coity' : 'Newcastle'
  const src = new URL('castles/' + id + '/threejs/',root)
  const work = new URL(id + '/threejs/',dest)
  await mkdir(work,{recursive:true})
  for (const file of ['src','tools','THREE-LICENSE.txt',...(coity ? ['assets','package-lock.json'] : [])])
    await cp(new URL(file,src),new URL(file,work),{recursive:true})
  await copyFile(kit('wall-finish.mjs'),new URL('src/wall-finish.mjs',work))

  // Use the site's actual texture transforms and template. Reference the
  // installed dependency trees in place and omit all bake inputs.
  let build = await readFile(new URL('build.mjs',src),'utf8')
  if (coity) {
    build = edit(build,'import { build } from "esbuild";\nimport sharp from "sharp";',
      `import { createRequire } from 'node:module'
       const require = createRequire(new URL('${src.href}package.json'))
       const { build } = require('esbuild'), sharp = require('sharp')`)
    build = edit(build,'here("../../ogmore/threejs/assets/" + file)',`new URL('assets/' + file,'${ogmore.href}')`)
    build = edit(build,'here("src/app.js").pathname','fileURLToPath(here("src/app.js"))')
    build = edit(build,'here("node_modules/")',`new URL('node_modules/','${src.href}')`)
    build = edit(build,'const bake = await pilotBake();','const bake = null;')
  } else {
    build = edit(build,"new URL('../../ogmore/threejs/', root)",`new URL('${ogmore.href}')`)
    build = edit(build,'mode ? null : await readGateBake(undefined, preset)','null')
  }
  await writeFile(new URL('build.mjs',work),build)

  const appFile = new URL('src/app.js',work)
  const app = await readFile(appFile,'utf8')
  const T = coity ? 'THREE' : 'T'
  const target = coity ? 'mesh.material === facing || mesh.material === palette.gate.rubble'
    : '/^(gateRubble|gatePlinth) facing /.test(mesh.name)'
  const anchor = coity ? '  scene.add(ground, detail.group, ...layers.values());' : '  const layers = architecture(scene, maps);'
  const demo = `
  const panels = []
  scene.traverse(mesh => { if (mesh.isMesh && (${target})) panels.push(mesh) })
  const texture = await new ${T}.TextureLoader().loadAsync('${image}')
  const mixWall = wallFinish(${T}, panels, ${coity ? '(x,z) => surfaceHeight(x,-z)' : 'height'}, texture)
  document.title = 'Material study · ' + document.title
  const study = document.createElement('button')
  study.id = 'wall-study'
  study.type = 'button'
  study.style.cssText = 'position:fixed;bottom:12px;left:12px;width:auto;z-index:99;border:1px solid #bda375;border-radius:6px;padding:10px 16px;background:#162d27;color:#faf6e9;font:600 14px system-ui;cursor:pointer'
  const label = () => {
    study.textContent = (mixWall.value ? 'B · Mineral finish' : 'A · Original finish') + '   /   Live light   [V]'
    study.setAttribute('aria-pressed',String(!!mixWall.value))
  }
  label()
  study.onclick = () => { mixWall.value = 1 - mixWall.value; label(); render() }
  document.addEventListener('keydown', e => {
    if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyV') study.click()
  })
  document.body.appendChild(study)
  `
  const firstView = coity ? 'portal' : 'west'
  await writeFile(appFile, `import {wallFinish} from './wall-finish.mjs'
if (!location.hash) history.replaceState(null,'','#${firstView}')
` + edit(app,anchor,anchor+demo))
  execFileSync(process.execPath,['build.mjs'],{cwd:fileURLToPath(work),stdio:'inherit'})
  await copyFile(new URL(name+'.html',work),new URL(name+'.html',dest))
}
console.log('Open ' + fileURLToPath(dest) + 'Coity.html#portal or Newcastle.html#west')
