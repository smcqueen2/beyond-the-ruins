import {readFile,writeFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {evidence} from './evidence.mjs'

const root=new URL('../../',import.meta.url)
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+'\n;catalogue',{})
const rows=[]
for(const {name,id,preview,destination} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const path='../../castles/'+id
  const {views,period}=(await import(path+'/scene.mjs')).default
  const notes=await evidence(id,views)
  const data=JSON.parse(await readFile(new URL(path+'/threejs/bake/bounce.json',import.meta.url)))
  const refs=new Set(Object.values(notes).flatMap(note=>Object.values(note.links)))
  const url='https://beyond-the-ruins.pages.dev/'+destination
  const sources='['+views.length+' stops, '+refs.size+' sources]('+path+'/evidence/README.md)'
  const pair='['+views[1][1]+']('+path+'/threejs/review/daylight.webp)'
  const size=Object.values(data.resources).reduce((sum,v)=>sum+v.bytes,0)
  rows.push('| ['+name+']('+url+') | '+period+' | '+sources+' | '+pair+' | '+data.charts+' | '+(data.coverage*100).toFixed(1)+'% | '+(size/1048576).toFixed(2)+' |')
}
const report=`# Daylight and evidence by castle

The ${rows.length} tours below share a viewer. Each has its own model, archaeological notes, camera route and Cycles bake. Follow the castle name to open the tour, or the evidence link for the archaeological basis and limits of each stop. Source counts record distinct URLs cited in the stop table.

Each comparison shows the **same view with the bake off on the left and on at the right**. Both sides retain live sunlight, shadows and a sky visibility estimate. The camera, time of day and exposure are fixed. The images record the reviewed build and can be regenerated with the [review commands](README.md).

Charts are individually mapped patches of building fabric. Coverage estimates the mapped share by summing the bounding rectangle of each planar face. It includes hidden surfaces and excludes terrain, which has its own mapping. It does not measure historical confidence, actual visible area or lighting quality. Transfer size includes the two PNG files and compressed UV data in MiB.

| Tour | Period | Evidence | Lighting comparison | Charts | Coverage | MiB |
| --- | --- | --- | --- | ---: | ---: | ---: |
${rows.sort().join('\n')}

[Ogmore](../../castles/ogmore/threejs/), [Coity](../../castles/coity/threejs/) and [Newcastle](../../castles/newcastle/) have separate viewers and lighting studies. Their bake scopes and review procedures differ. See each castle's own documentation.
`
const file=new URL('./Lighting.md',import.meta.url)
if(process.argv.includes('--check'))assert.equal((await readFile(file,'utf8')).replaceAll('\r\n','\n'),report,'Regenerate Lighting.md with node scripts/wards/lighting-report.mjs')
else await writeFile(file,report)
console.log(rows.length,'lighting comparisons')
