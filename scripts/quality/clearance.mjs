// Run node scripts/quality/clearance.mjs after npm run setup.
// This covers the scene.json tours. Wards and individual viewers have
// separate route tests. An eye close to a surface needs visual inspection.
// Static point samples cannot certify the whole frustum or a moving camera.
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {checkID, readJSON, root} from '../community/content.mjs'
import {heightAt} from '../heritage/groves.mjs'
import {routes} from '../heritage/tour/routes.mjs'

const require = createRequire(join(root,'castles/ogmore/threejs/package.json'))
const T = require('three')
const thresholdMetres = .12 // same eye margin as heritage/tour/test.mjs
const searchMetres = 1

// Use the viewer's actual part constructor in memory. An arch's bounding
// box alone would flag the clear space beneath it at two vaulted stops.
// Omit added surface detail, surroundings, animated props and people.
const dir = join(root,'scripts/heritage')
const source = readFileSync(join(dir,'architecture.js'),'utf8')
const bundle = require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {part}',resolveDir:dir},
  bundle:true,write:false,platform:'node',format:'cjs',external:['three','three/*']
})
const library = {}
new Function('module','require',bundle.outputFiles[0].text)(library,require)
const {part,position} = library.exports
const materials = new Map()
function material(name) {
  if (!materials.has(name)) materials.set(name,new T.MeshBasicMaterial({name}))
  return materials.get(name)
}

function inspect(mesh,shots,label) {
  const box = new T.Box3().setFromObject(mesh)
  const {index,attributes:{position:points}} = mesh.geometry
  const vertex = (v,i)=>v.fromBufferAttribute(points,index ? index.getX(i) : i)
  const tri = new T.Triangle(), nearest = new T.Vector3()
  for (const shot of shots) {
    if (box.distanceToPoint(shot.eye)>=shot.contact) continue
    // The constructor uses rigid placement. Distances in the local frame
    // are in the same metres as the camera and terrain.
    const eye = mesh.worldToLocal(shot.eye.clone())
    for (let i=0;i<(index?.count ?? points.count);i+=3) {
      vertex(tri.a,i)
      vertex(tri.b,i+1)
      vertex(tri.c,i+2)
      const distance = tri.closestPointToPoint(eye,nearest).distanceTo(eye)
      assert(Number.isFinite(distance),'Invalid triangle distance for '+label)
      if (distance<shot.contact) {
        shot.contact = distance
        shot.material = label
      }
    }
  }
}

function measure(id,route) {
  checkID(id)
  const folder = join(root,'sites',id)
  const scene = readJSON(folder,'scene.json'), grid = readJSON(folder,'terrain.json')
  assert(scene.parts?.length && scene.views?.length && !scene.model,'Expected a part-based model')
  const views = [{key:'entrance',...route.entrance},...scene.views]
  const samples = []
  for (const phase of ['present','past']) for (const v of views) for (const portrait of [false,true]) {
    const distance = portrait ? route.portraitDistance?.[v.key] ?? 1 : 1
    const xyz = v.eye.map((x,i)=>v.look[i]+distance*(x-v.look[i]))
    // Newport's portrait approach extends into the outer terrain rings.
    const height = xyz[2]-heightAt(grid,xyz[0],xyz[1])
    assert(Number.isFinite(height),'Missing terrain under '+v.key)
    samples.push({id,key:v.key,phase,portrait,height,eye:position(xyz),contact:searchMetres,material:null})
  }
  for (const p of scene.parts) {
    const base = part(p,material,scene.finish==='castle',null,false,null)
    base.updateMatrixWorld()
    const active = !p.phase || p.phase==='both' || p.pastColour
      ? samples : samples.filter(s=>s.phase===p.phase)
    for (const mesh of base.children) inspect(mesh,active,mesh.material.name+' '+p.type)
  }
  return samples.map(({eye,...shot})=>({
    ...shot,flag:Math.min(shot.height,shot.contact)<thresholdMetres
  }))
}

const shots = [], errors = []
for (const [id,route] of Object.entries(routes)) {
  try {
    shots.push(...measure(id,route))
  } catch (error) {
    const message = error.message.replaceAll(root,'')
    errors.push({id,message})
    console.error(id,message)
  }
}
const folder = join(root,'_build/quality')
mkdirSync(folder,{recursive:true})
writeFileSync(join(folder,'clearance.json'),JSON.stringify({thresholdMetres,searchMetres,shots,errors},null,2)+'\n')
const flagged = shots.filter(s=>s.flag)
for (const s of flagged) console.warn(s.id,s.key,s.phase,s.portrait ? 'portrait' : 'desktop',s.height,s.contact)
console.log(new Set(shots.map(s=>s.id)).size,'sites,',shots.length,'eye samples,',flagged.length,'flags,',errors.length,'errors')
if (errors.length || !shots.length) process.exitCode = 1
