// Exercise the full tour template and its sightlines without running submitted code.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {records,readJSON,root} from '../../community/content.mjs'
import {hasNarration} from '../../narration.mjs'
import {court} from '../placement.mjs'
import {guidedTour} from './build.mjs'
import {readings} from './readings.mjs'
import {routes} from './routes.mjs'

const {CatmullRomCurve3,Vector3} = createRequire(join(root,'castles/ogmore/threejs/package.json'))('three')
const point = v=>new Vector3(...v)
const escape = v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const tmp = await mkdtemp(join(tmpdir(),'guided-'))
let chaptersSeen=0,visits=0,travels=0
try {
  const byId = new Map(records().map(r=>[r.site.id,r]))
  for (const [id,route] of Object.entries(routes)) {
    const {site,chapters,dir} = byId.get(id)
    const scene = readJSON(dir,'scene.json'), terrain = readJSON(dir,'terrain.json')
    const {entrance,approaches,features,present} = route
    const keys = chapters.map(c=>c.key)
    assert.deepEqual(scene.views.map(v=>v.key),keys,id+' needs a camera at every stop')
    assert.deepEqual(Object.keys(features).sort(),['entrance',...keys].sort(),id+' evidence map')
    assert(present.every(key=>keys.includes(key)),id+' unknown present-day stop')
    assert(route.reflection && route.conclusion,id+' ending')
    const encounters = chapters.filter(c=>c.encounter)
    assert(encounters.length>=3,id+' needs three household visits')
    const html = await guidedTour({site,chapters,scene,terrain,out:tmp,shared:false,escape})
    const scripts = readings(site,chapters)
    assert.equal(new Set(scripts.map(s=>s.key)).size,1+chapters.length+encounters.length,id+' recording keys')
    const tracks = scripts.filter(s=>hasNarration(id,s.key,s.parts))
    assert.deepEqual([...html.matchAll(/ data-narration="([^"]+)"/g)].map(m=>m[1]),
      tracks.map(s=>'../../assets/narration/'+id+'/'+s.key+'.mp3'),id+' recordings')
    const introduction = html.split('data-key="entrance"')[1].split('<a class="guide"')[0]
    assert((introduction.match(/<p>/g)||[]).length>=2,id+' opening')
    if (id==='newport') {
      assert(introduction.includes('Old Green roundabout'))
      assert.equal((introduction.match(/<a href=/g)||[]).length,4)
      // Newport's opening contains plain text and inline links. Compare
      // each run of visible text, including the words inside each link.
      const paragraphs = [...introduction.matchAll(/<p>(.*?)<\/p>/g)].map(([,body])=>
        [...body.matchAll(/(?:^|>)([^<>]+)(?=<|$)/g)].map(([,text])=>text).join(''))
      assert.deepEqual(paragraphs,scripts[0].parts.slice(1).map(escape),
        'Newport opening narration must include link labels')
    }
    assert.equal(html.includes('id="boat"'),id==='newport')
    assert.equal(html.includes('id="follow"'),id==='newport')
    assert(!html.includes('{{') && !html.includes('undefined'),id+' unresolved template')
    assert.deepEqual([...html.matchAll(/<article [^>]*data-key="([^"]+)"/g)].map(m=>m[1]),['entrance',...keys])
    assert.equal((html.match(/class="encounter"/g)||[]).length,encounters.length)
    assert(html.includes('href="Guide.html#entrance"'),id+' missing introduction in the reader')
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
    const views=[{...entrance,key:'entrance'},...scene.views]
    const {portraitDistance,portraitWidth={}}=route
    for(const [key,value] of [...Object.entries(portraitDistance),...Object.entries(portraitWidth)]) {
      assert(views.some(v=>v.key===key) && Number.isFinite(value) && value>0,id+' lens '+key)
    }
    function position(view,portrait) {
      const eye=point(view.eye)
      const distance=portrait && portraitDistance[view.key]
      return distance ? eye.sub(point(view.look)).multiplyScalar(distance).add(point(view.look)) : eye
    }
    for (const view of views) if (portraitDistance[view.key]) {
      const eye = position(view,true)
      for(const [low,high,material] of column(eye.x,eye.y))
        assert(eye.z>high+.12 || eye.z<low-.12,id+' '+view.key+' portrait camera intersects '+material)
    }
    assert(Array.isArray(approaches['entrance-'+keys[0]]),id+' needs a route out of the opening')
    for (const [link,nodes] of Object.entries(approaches)) {
      const n=views.findIndex((v,i)=>i && views[i-1].key+'-'+v.key===link)
      assert(n>0,id+' journey must join consecutive stops at '+link)
      const start=views[n-1], end=views[n]
      travels++
      for (const portrait of [false,true]) {
        const curve=new CatmullRomCurve3([position(start,portrait),...nodes.map(point),position(end,portrait)])
        const count=Math.max(200,Math.ceil(curve.getLength()/.1))
        for(let step=0;step<=count;step++) {
          const eye=curve.getPointAt(step/count)
          const look=point(start.look).lerp(point(end.look),step/count)
          const label=id+' '+link+(portrait?' portrait':'')+' at sample '+step
          assert(eye.distanceTo(look)>2,label+' camera crosses its target')
          for(const [low,high,material] of column(eye.x,eye.y))
            assert(eye.z>high+.3 || eye.z<low-.3,label+' intersects '+material)
        }
      }
    }
  }
  await readFile(join(tmp,'WATCHMAN-LICENSE.txt'))
} finally {
  await rm(tmp,{recursive:true,force:true})
}
console.log('Guided tours ·',Object.keys(routes).length,'openings,',chaptersSeen,'keyed stops,',visits,'visits, sources, transcripts and',travels,'paths in both orientations')
