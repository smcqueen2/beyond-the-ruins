// Exercise the full tour template and its sightlines without running submitted code.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {records,readJSON,root} from '../../community/content.mjs'
import {court} from '../placement.mjs'
import {guidedTour} from './build.mjs'
import {routes} from './routes.mjs'

const {CatmullRomCurve3,Vector3} = createRequire(join(root,'castles/ogmore/threejs/package.json'))('three')
const point = v=>new Vector3(...v)
const escape = v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const tmp = await mkdtemp(join(tmpdir(),'guided-'))
let chaptersSeen=0,visits=0
try {
  const byId = new Map(records().map(r=>[r.site.id,r]))
  for (const [id,route] of Object.entries(routes)) {
    const {site,chapters,dir} = byId.get(id)
    const scene = readJSON(dir,'scene.json'), terrain = readJSON(dir,'terrain.json')
    const {opening,entrance,approaches,features,present} = route
    const keys = chapters.map(c=>c.key)
    assert.deepEqual(scene.views.map(v=>v.key),keys,id+' needs a camera at every stop')
    assert.deepEqual(Object.keys(features).sort(),['entrance',...keys].sort(),id+' evidence map')
    assert(present.every(key=>keys.includes(key)),id+' unknown present-day stop')
    assert(opening.text.includes('\n\n') && route.reflection && route.conclusion,id+' opening and ending')
    const encounters = chapters.filter(c=>c.encounter)
    assert(encounters.length>=3,id+' needs three household visits')
    const html = await guidedTour({site,chapters,scene,terrain,out:tmp,shared:false,escape})
    assert.equal(html.includes('id="boat"'),id==='newport')
    assert(!html.includes('{{') && !html.includes('undefined'),id+' unresolved template')
    assert.deepEqual([...html.matchAll(/<article [^>]*data-key="([^"]+)"/g)].map(m=>m[1]),['entrance',...keys])
    assert.equal((html.match(/class="encounter"/g)||[]).length,encounters.length)
    assert.equal((html.split('<figure>')[1].split('</figure>')[0].match(/<circle cx=/g)||[]).length,keys.length+1,id+' missing plan position')
    for(const c of chapters) {
      assert(html.includes('href="Guide.html#'+c.key+'"'))
      assert(c.sources.length && c.sources.every(s=>html.includes('href="'+escape(s.url)+'"')),id+'/'+c.key+' sources')
      for(const p of c.text.split(/\n\s*\n/)) assert(html.includes('<p>'+escape(p)+'</p>'),id+'/'+c.key+' transcript')
    }
    chaptersSeen+=keys.length
    visits+=encounters.length
    if(id==='newport') continue // The dock has its own camera and tide review.
    // Both eras can be visible during restoration. Include every piece in
    // the conservative clearance check and explicitly sample the curved path.
    const {column} = court({...scene,parts:scene.parts.map(p=>({...p,phase:'both'}))},terrain)
    const first = scene.views[0], nodes=approaches['entrance-'+first.key]
    assert(Array.isArray(nodes),id+' needs a route out of the opening')
    const curve = new CatmullRomCurve3([entrance.eye,...nodes,first.eye].map(point))
    for(let step=0;step<=200;step++) {
      const eye = curve.getPointAt(step/200)
      const look = point(entrance.look).lerp(point(first.look),step/200)
      assert(eye.distanceTo(look)>2,id+' camera crosses its target')
      for(const [low,high,material] of column(eye.x,eye.y))
        assert(eye.z>high+.3 || eye.z<low-.3,id+' approach intersects '+material+' at sample '+step)
    }
  }
  await readFile(join(tmp,'WATCHMAN-LICENSE.txt'))
} finally {
  await rm(tmp,{recursive:true,force:true})
}
console.log('Guided tours ·',Object.keys(routes).length,'openings,',chaptersSeen,'keyed stops,',visits,'visits, sources, transcripts and approach clearance')
