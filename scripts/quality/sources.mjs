// Repeat the geometry and route checks without regenerating assets.
// Use --list to inspect exactly what will run. npm run check and build
// cover the common catalogue, rights, shared assets and lighting first.
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {root} from '../community/content.mjs'
import {inventory} from './inventory.mjs'

const list=process.argv[2]==='--list'
assert.equal(process.argv.length,list?3:2,'Only --list is supported')
const commands=[]
function add(file,...args){
  assert(existsSync(join(root,file)),'Missing check '+file)
  commands.push([file,...args])
}
function tests(base,names){
  for(const name of names.split(' '))add(base+'/'+name+'-test.mjs')
}
for(const site of await inventory()){
  if(site.family==='heritage'||site.family==='newport')add('scripts/reconstructions/'+site.id+'.mjs','--check')
}
tests('scripts/heritage','placement finish environment newport-environment newport/city arrises meadow recesses facing carpentry')
add('scripts/heritage/tour/test.mjs')
tests('scripts/wards','frame landing resident-sightlines portal supported-edges stone-contact trestles verge entrance-optics entrance')
add('scripts/wards/routes.mjs')
tests('castles/coity/threejs/tools','route occupied-ground relief ruin-edges crown-beds')
tests('castles/newcastle/threejs/tools','tour-path')
tests('castles/ogmore/threejs/tools','walk-path ground crossing paused-flight shore shingle slate pasture')
add('scripts/quality/clearance.mjs')
const failed=[]
for(const [file,...args] of commands){
  if(list){console.log([file,...args].join(' '));continue}
  const subdir=file.match(/^castles\/[^/]+\/threejs\//)?.[0] || ''
  console.log('Checking',file,...args)
  const result=spawnSync(process.execPath,[file.slice(subdir.length),...args],{
    cwd:join(root,subdir),windowsHide:true,stdio:'inherit'})
  if(result.error)console.error(result.error.message)
  if(result.status!==0)failed.push(file)
}
if(!list){
  console.log(commands.length+' source checks, '+failed.length+' failures',...failed)
  if(failed.length)process.exitCode=1
}
