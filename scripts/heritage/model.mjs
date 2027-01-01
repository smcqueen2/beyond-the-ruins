import assert from 'node:assert/strict'
import { lstat, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { stoneLimit } from './fractures.mjs'

const MiB = 1024 * 1024
const phases = ['both', 'present', 'past']
const kinds = ['box', 'floor', 'wall', 'roof', 'window', 'door', 'column', 'arch', 'ring', 'cone']
const materials = ['stone', 'coursed', 'brick', 'slate', 'plaster', 'timber', 'glass', 'metal', 'earth', 'water', 'grass', 'rock', 'path']

function fields(value, names, label) {
  assert(value && typeof value === 'object' && !Array.isArray(value), label + ' must be an object')
  for (const k of Object.keys(value)) assert(names.includes(k), label + ' has unknown field ' + k)
}
function vector(v, name, positive = false) {
  assert(Array.isArray(v) && v.length === 3 && v.every(n =>
    Number.isFinite(n) && Math.abs(n) <= 100000 && (!positive || n > 0)), name + ' needs three finite ' + (positive ? 'positive ' : '') + 'numbers')
}
function colour(v, name) {
  if (v !== undefined) assert(typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v), name + ' needs a #rrggbb colour')
}
function placement(p, label) {
  if (p.at !== undefined) vector(p.at, label + '.at')
  if (p.rotate !== undefined) assert(Number.isFinite(p.rotate), label + ' rotation must be in degrees')
  if (p.phase !== undefined) assert(phases.includes(p.phase), label + ' phase must be both, present or past')
}

export function checkScene(scene, chapters = []) {
  fields(scene, ['parts', 'views', 'model', 'terrain', 'ground', 'finish', 'groves', 'glazing'], 'scene.json')
  if (scene.finish !== undefined) assert.equal(scene.finish, 'castle', 'Unknown surface finish')
  colour(scene.ground, 'ground')
  if (scene.glazing !== undefined) {
    assert(scene.finish==='castle' && Array.isArray(scene.glazing) && scene.glazing.length<=96,
      'Use up to 96 restored window panels with the castle finish')
    for (const pane of scene.glazing) {
      fields(pane,['at','rotate','width','height','rise'],'glazing panel')
      vector(pane.at,'glazing sill')
      assert(Number.isFinite(pane.rotate) &&
        [pane.width,pane.height,pane.rise].every(v=>Number.isFinite(v) && v<=30) &&
        pane.width>.05 && pane.height>.05 && pane.rise>=0, 'Invalid glazing dimensions or angle')
    }
  }
  if (scene.terrain !== undefined) assert.equal(typeof scene.terrain, 'boolean', 'Use terrain: true for terrain.json')
  if (scene.groves !== undefined) {
    assert(scene.terrain && scene.finish === 'castle' && Array.isArray(scene.groves) && scene.groves.length <= 48,
      'Use up to 48 illustrative groves with castle finish and a terrain grid')
    for (const g of scene.groves) assert(Array.isArray(g) && g.length === 4 && g.every(Number.isFinite) &&
      Math.abs(g[0]) <= 100000 && Math.abs(g[1]) <= 100000 &&
      g[2]>0 && g[2]<=100 && g[3]>0 && g[3]<=30, 'Supply east, north, spread and height for each grove')
  }
  if (scene.model !== undefined) {
    fields(scene.model, ['at', 'rotate', 'phase'], 'model')
    placement(scene.model, 'model')
  }
  const parts = scene.parts === undefined ? [] : scene.parts
  assert(Array.isArray(parts) && parts.length <= 1500 && (parts.length || scene.model), 'Supply 1–1500 building parts or a model object for model.glb')
  let stones = 0
  for (const [i, p] of parts.entries()) {
    const label = 'parts[' + i + ']'
    fields(p, ['type', 'at', 'size', 'rotate', 'pitch', 'phase', 'colour', 'pastColour', 'material', 'thickness', 'sides', 'broken'], label)
    assert(kinds.includes(p.type), label + ' type must be one of ' + kinds.join(', '))
    vector(p.at, label + '.at')
    vector(p.size, label + '.size', true)
    placement(p, label)
    if (p.material !== undefined) assert(materials.includes(p.material), label + ' material must be one of ' + materials.join(', '))
    if (p.broken !== undefined) {
      assert(p.broken === true && scene.finish === 'castle' && p.phase === 'present' &&
        ['box','wall'].includes(p.type) && !p.pitch && ['stone','coursed'].includes(p.material) &&
        p.size.every(n => n>=.1 && n<=4), label + ' broken course needs a level present-day masonry box or wall, 0.1–4 m per side')
      stones += stoneLimit(p.size)
      assert(stones <= 800, 'Broken courses exceed the 800 stone budget')
    }
    if (p.material === 'path') assert(scene.finish === 'castle' && ['floor','box'].includes(p.type),
      label + ' path needs a castle floor or box')
    if (p.material === 'coursed') assert(scene.finish === 'castle' && !['window','door'].includes(p.type),
      label + ' coursed masonry needs a solid part with castle finish')
    colour(p.colour, label)
    if (p.pitch !== undefined) assert(p.type === 'box' && Number.isFinite(p.pitch) &&
      Math.abs(p.pitch) <= 90, label + ' pitch requires a box and an angle from -90 to 90')
    if (p.sides !== undefined) assert(['ring','column','cone'].includes(p.type) &&
      Number.isInteger(p.sides) && p.sides >= 5 && p.sides <= 32, label + ' needs 5–32 sides on a ring, column or cone')
    if (p.type === 'ring') {
      assert(Number.isFinite(p.thickness) && p.thickness > 0 && p.thickness * 2 < Math.min(p.size[0], p.size[1]),
        label + ' needs a ring thickness smaller than both radii')
    } else assert(p.thickness === undefined, 'Only rings have a thickness')
    if (p.pastColour !== undefined) {
      colour(p.pastColour, label + '.pastColour')
      assert(!p.phase || p.phase === 'both', 'Use pastColour only on a shared part')
    }
  }
  if (scene.views !== undefined) {
    assert(Array.isArray(scene.views) && scene.views.length <= 200, 'Use up to 200 views')
    const keys = new Set()
    for (const [i, v] of scene.views.entries()) {
      const label = 'views[' + i + ']'
      fields(v, ['eye', 'look', 'key'], label)
      vector(v.eye, label + '.eye')
      vector(v.look, label + '.look')
      assert(Math.hypot(...v.eye.map((a, j) => a - v.look[j])) > .1, label + ' eye and target are too close')
      if (v.key !== undefined) {
        assert(chapters.some(c => c.key === v.key) && !keys.has(v.key), label + ' needs a unique matching chapter key')
        keys.add(v.key)
      }
    }
  }
  return scene
}

export function checkTerrain(t) {
  fields(t, ['size', 'step', 'heights', 'rings', 'crs', 'east', 'north', 'datum', 'source', 'licence'], 'terrain.json')
  assert(Number.isInteger(t.size) && t.size >= 3 && t.size <= 257 && t.size % 2 === 1, 'Terrain needs an odd grid size from 3 to 257')
  assert(Number.isFinite(t.step) && t.step > 0 && t.step <= 1000, 'Terrain spacing must be in metres')
  assert([t.east, t.north, t.datum].every(Number.isFinite), 'Terrain needs centre easting, northing and elevation datum')
  assert(typeof t.crs === 'string' && /^\w+:\d+$/i.test(t.crs), 'Supply the projected coordinate reference system, e.g. EPSG:27700')
  for (const key of ['source', 'licence']) {
    assert(typeof t[key] === 'string' && t[key].trim() && t[key].length <= 1000, 'Terrain needs ' + key)
  }
  assert(Array.isArray(t.heights) && t.heights.length === t.size ** 2
    && t.heights.every(n => Number.isFinite(n) && Math.abs(n) <= 20000), 'Terrain has invalid or missing elevations')
  if (t.rings !== undefined) {
    assert(Array.isArray(t.rings) && t.rings.length && t.rings.length<=48, 'Use 1–48 outer terrain rings')
    let last = (t.size-1)*t.step/2
    for (const r of t.rings) {
      fields(r,['radius','heights'],'Terrain ring')
      assert(Number.isFinite(r.radius) && r.radius>=last+.1 && r.radius<=100000, 'Invalid terrain ring radius')
      assert(Array.isArray(r.heights) && r.heights.length===4*(t.size-1)
        && r.heights.every(h=>Number.isFinite(h) && Math.abs(h)<=20000), 'Invalid terrain ring heights')
      last = r.radius
    }
    assert(t.rings.at(-1).heights.every(h=>h===0), 'End the terrain rings at datum')
  }
  return t
}

// A static glTF 2 scene only. Embedded resources use the GLB binary chunk.
// The runtime independently disallows any requests made by the glTF loader.
export function checkGLB(bytes) {
  const u32 = i => bytes.readUInt32LE(i)
  assert(bytes.length >= 28 && bytes.length <= 20 * MiB && u32(0) === 0x46546c67 && u32(4) === 2 &&
    u32(8) === bytes.length && u32(16) === 0x4e4f534a, 'Expected a GLB 2 file up to 20 MiB')
  const end = 20 + u32(12)
  assert(end % 4 === 0 && end + 8 < bytes.length && u32(end + 4) === 0x004e4942 &&
    end + 8 + u32(end) === bytes.length, 'GLB needs one embedded binary chunk')
  const data = JSON.parse(bytes.toString('utf8', 20, end), (key, value) => {
    assert(!['uri', '__proto__', 'constructor', 'prototype'].includes(key), 'GLB cannot contain a URI or unsafe key')
    if (key === 'extensions') assert(Object.keys(value).length === 0, 'Export GLB without extensions or compression')
    return value
  })
  assert(data.asset?.version === '2.0' && data.buffers?.length === 1 &&
    data.buffers[0].byteLength <= u32(end) && data.buffers[0].byteLength >= u32(end) - 3, 'Invalid embedded glTF buffer')
  for (const k of ['animations', 'skins', 'extensionsRequired', 'extensionsUsed']) assert(!data[k]?.length, 'Static GLB cannot use ' + k)
  assert(Array.isArray(data.scenes) && data.scenes.length === 1 && data.scenes[data.scene ?? 0]?.nodes?.length &&
    Array.isArray(data.meshes) && data.meshes.length && Array.isArray(data.nodes) && data.nodes.length <= 2000,
    'GLB needs one scene and at most 2000 nodes')
  for (const view of data.bufferViews || []) {
    const offset = view.byteOffset ?? 0
    assert(view.buffer === 0 && Number.isInteger(offset) && offset >= 0 &&
      Number.isInteger(view.byteLength) && view.byteLength > 0 &&
      offset + view.byteLength <= data.buffers[0].byteLength, 'Invalid GLB buffer range')
  }
  let pixels = 0
  for (const image of data.images || []) {
    const view = data.bufferViews?.[image.bufferView]
    assert(view && ['image/jpeg', 'image/png'].includes(image.mimeType), 'Use embedded PNG or JPEG textures')
    const start = end + 8 + (view.byteOffset ?? 0)
    const img = bytes.subarray(start, start + view.byteLength)
    const [w, h] = imageSize(img, image.mimeType)
    pixels += w * h
    assert(w > 0 && h > 0 && w <= 4096 && h <= 4096 && pixels <= 16777216, 'GLB texture budget exceeded')
  }
  const sizes = new Map([[5120,1],[5121,1],[5122,2],[5123,2],[5125,4],[5126,4]])
  const types = new Map([['SCALAR',1],['VEC2',2],['VEC3',3],['VEC4',4]])
  for (const a of data.accessors || []) {
    const view = data.bufferViews?.[a.bufferView]
    assert(!a.sparse && view && Number.isInteger(a.count) &&
      a.count > 0 && a.count <= 1500000, 'Use dense GLB accessors up to 1.5 million elements')
    const bytes = sizes.get(a.componentType) * types.get(a.type)
    const stride = view.byteStride ?? bytes
    const offset = a.byteOffset ?? 0
    assert(Number.isInteger(offset) && offset >= 0 && Number.isInteger(stride) &&
      stride >= bytes && stride <= 252 && offset + stride*(a.count-1) + bytes <= view.byteLength,
      'GLB accessor exceeds its buffer view')
  }
  let triangles = 0, batches = 0
  const visited = new Set()
  function visit(index, depth) {
    const node = data.nodes[index]
    assert(Number.isInteger(index) && node && !visited.has(index) && depth <= 64, 'Invalid glTF scene hierarchy')
    visited.add(index)
    if (node.mesh !== undefined) for (const p of data.meshes[node.mesh].primitives) {
      const pos = data.accessors[p.attributes.POSITION]
      if (p.indices !== undefined) {
        const index = data.accessors[p.indices]
        assert(index?.type === 'SCALAR' && [5121,5123,5125].includes(index.componentType), 'Use unsigned GLB indices')
      }
      const count = p.indices === undefined ? pos?.count : data.accessors[p.indices].count
      assert(pos?.type === 'VEC3' && pos.componentType === 5126 && !p.targets && (p.mode ?? 4) === 4 && count % 3 === 0, 'Use static triangular GLB meshes')
      assert(Object.values(p.attributes).every(i => Number.isInteger(i) && data.accessors[i]?.count === pos.count),
        'GLB vertex attributes must match the position count')
      triangles += count / 3
      assert(++batches <= 3000 && triangles <= 500000, 'Use at most 3000 GLB draws and 500,000 triangles')
    }
    for (const child of node.children || []) visit(child, depth + 1)
  }
  for (const i of data.scenes[data.scene ?? 0].nodes) visit(i, 0)
  assert(triangles > 0 && triangles <= 500000, 'Use 1–500,000 visible GLB triangles')
}

function imageSize(img, mimeType) {
  if (mimeType === 'image/png') {
    assert(img.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && img.toString('ascii', 12, 16) === 'IHDR', 'Invalid PNG')
    for (let offset = 8; offset+12 <= img.length; offset += img.readUInt32BE(offset)+12) {
      const kind = img.toString('ascii', offset+4, offset+8)
      assert(!['eXIf','tEXt','iTXt','zTXt','acTL'].includes(kind), 'Strip PNG metadata and animation before embedding textures')
    }
    return [img.readUInt32BE(16), img.readUInt32BE(20)]
  }
  assert(img.readUInt16BE(0) === 0xffd8, 'Invalid JPEG')
  let offset = 2
  while (offset + 8 < img.length && img[offset] === 0xff) {
    const marker = img[offset + 1]
    assert(marker !== 0xe1 && marker !== 0xed, 'Strip JPEG metadata before embedding textures')
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return [img.readUInt16BE(offset + 7), img.readUInt16BE(offset + 5)]
    const length = img.readUInt16BE(offset + 2)
    if (length < 2) break
    offset += length + 2
  }
  throw new Error('Could not read JPEG dimensions')
}

export async function loadModel(dir, chapters = []) {
  async function read(file, limit, optional = false) {
    const path = join(dir, file)
    const stat = await lstat(path).catch(error => {
      if (!optional || error.code !== 'ENOENT') throw error
    })
    if (!stat) return
    assert(stat.isFile() && stat.size <= limit * MiB, file + ' must be a regular file up to ' + limit + ' MiB')
    return readFile(path)
  }
  const json = await read('scene.json', 2, true)
  const glb = await read('model.glb', 20, true)
  assert(json || glb, 'Provide scene.json or model.glb')
  const scene = checkScene(json ? JSON.parse(json) : {model:{}}, chapters)
  assert.equal(!!scene.model, !!glb, 'Supply model.glb and set "model": {} together')
  if (glb) checkGLB(glb)
  const grid = await read('terrain.json', 2, true)
  assert.equal(!!grid, !!scene.terrain, 'Supply terrain.json and set "terrain": true together')
  const terrain = grid ? checkTerrain(JSON.parse(grid)) : null
  return { scene, glb, terrain }
}
