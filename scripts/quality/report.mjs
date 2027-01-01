// After capture and visual inspection. Write review artefacts only in _build.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {root} from '../community/content.mjs'
import {inventory} from './inventory.mjs'
import {assess,criteria,validateRun} from './ratings.mjs'
import {plate,sheetTop} from './plate.mjs'

const out=join(root,'_build/quality')
mkdirSync(out,{recursive:true})
const arg=process.argv[2],sites=await inventory()
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trim()
const load=file=>JSON.parse(readFileSync(join(out,file+'.json'),'utf8'))
const save=(file,contents)=>writeFileSync(join(out,file),contents)
const json=data=>JSON.stringify(data,null,2)+'\n'
if(arg==='--template'){
  const template={revision:git('rev-parse','HEAD'),date:new Date().toISOString().slice(0,10),blockers:[],dispositions:{},
    reviews:Object.fromEntries(sites.map(s=>[s.id,['?????','','']]))}
  writeFileSync(join(out,'review-template.json'),json(template),{flag:'wx'})
  console.log('Fill out a copy of _build/quality/review-template.json after inspecting the images.')
  process.exit(0)
}
assert(arg,'Provide the review JSON file, or use --template')
const {revision,date,reviews,blockers,dispositions}=JSON.parse(readFileSync(resolve(arg),'utf8'))
assert(/^[a-f0-9]{40}$/.test(revision)&&/^\d{4}-\d{2}-\d{2}$/.test(date),'Record a base revision and ISO date')
assert.deepEqual(Object.keys(reviews).sort(),sites.map(s=>s.id).sort(),'Review each castle exactly once')
assert(blockers.every(id=>Object.hasOwn(reviews,id)),'Unknown blocker')
const sourceChanges=git('diff','--name-only',revision,'--','sites','castles','assets','scripts',':(exclude)scripts/quality')
assert(!sourceChanges,'Rebuild and review changed source files before reporting: '+sourceChanges)
const recover=load('fallback'),clearance=load('clearance'),bookmarks=load('bookmarks')
assert.deepEqual(bookmarks.map(r=>r.id).sort(),sites.map(s=>s.id).sort(),'Missing bookmark checks')
assert.deepEqual(recover.map(r=>r.id).sort(),sites.map(s=>s.id).sort(),'Missing fallback results')
assert.deepEqual(clearance.errors,[])
const modes=['phone','desktop','lite']
const order=['High','Medium','Low','Review','Reference']
const alerts=[]
const counts={stops:0,pairs:0,inside:0,samples:0,lights:0}
const table=[],pairs=[]
for(const s of sites){
  const {id,stops,approach,framing}=s
  Object.assign(s,assess(id,reviews[id],blockers.includes(id)))
  s.fallback=recover.find(r=>r.id===id)
  const subjects=clearance.shots.filter(r=>r.id===id)
  if(['heritage','newport'].includes(s.family)){
    assert.equal(subjects.length,4*stops.length,id+' missing proximity samples')
    s.closest=Math.min(...subjects.map(p=>Math.min(p.height,p.contact)))
  }
  const source=readFileSync(join(root,'_build/pages',s.path.split(/[?#]/)[0]))
  const hash=createHash('sha256').update(source).digest('hex')
  counts.stops+=stops.length
  const remarks=[]
  const links=bookmarks.find(r=>r.id===id)
  assert.deepEqual(links.cases.map(r=>[r.key,r.mode]),
    links.collisions.filter(c=>c.drawer).flatMap(c=>[[c.key,'phone'],[c.key,'desktop']]),id+' missing bookmark samples')
  for(const c of links.cases)if(c.error)remarks.push(c.mode+' direct link #'+c.key+' '+c.error)
  if(s.fallback.error)remarks.push('Fallback '+s.fallback.error)
  if(subjects.some(p=>p.flag))remarks.push('Review clearance')
  for(const mode of modes){
    const d=s[mode]=load(id+'-'+mode)
    validateRun(s,d,mode)
    assert.equal(d.hash,hash,id+' stale page')
    counts.pairs+=d.rows.length
    counts.samples+=d.checks
    if(d.light)counts.lights++
    remarks.push(...d.issues.map(issue=>mode+' '+issue))
    for(const row of d.rows){
      if(row.inside!==undefined)counts.inside++
      pairs.push([id,mode,row.key,row.ruin.average,row.ruin.deviation,row.castle.average,row.castle.deviation,row.delta,row.inside])
    }
  }
  if(remarks.length){
    assert(dispositions[id]?.trim(),id+' unresolved flags '+remarks.join(', '))
    s.disposition=dispositions[id]
    alerts.push([id,remarks.join(', '),s.disposition])
  }else assert(!dispositions[id],id+' stale explanation')
  const {phone,desktop,lite}=s
  if(s.family==='ward'){
    const {x,y}=framing.phone.threshold
    assert(x>40&&x<372,id+' threshold outside middle band')
    s.sheetTop=await sheetTop(join(out,id+'-phone-past.webp'))
    s.margin=+(s.sheetTop-y).toFixed(1)
  }
  const gap=approach.portrait?.terrainGap??approach.compactTerrainGap??approach.terrainGap
  s.phoneGap=gap
  table.push([id,s.name,s.family,s.priority,...s.ratings,stops.length,gap,approach.terrainGap,framing.phone.span3m,
    framing.desktop.span3m,framing.phone.threshold?.y,s.sheetTop,s.margin,s.parts,s.brokenCourses,s.closest,...[phone,desktop,lite].flatMap(d=>[
      d.width,d.height,d.triangles,d.calls,d.screenTriangles,d.bytes,d.resources,d.checks,d.deviation,d.light?.delta,d.light?.returnDelta]),
    s.fallback.stills??0,s.fallback.reading,s.observations,s.action,remarks.join(' / '),s.disposition])
}
const csv=rows=>'\ufeff'+rows.map(row=>row.map(value=>{
  const text=String(value??'')
  return '"'+(typeof value==='string' && /^[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'
}).join(',')).join('\r\n')+'\r\n'
const headers=['buffer_width','buffer_height','triangles','draws','screen_triangles','resource_bytes','resources','states',
  'luma_sd','light_delta','return_delta']
save('measurements.csv',csv([['id','name','family','priority',...criteria,'guide_positions','phone_ground_m',
  'desktop_ground_m','phone_span_px','desktop_span_px','ward_threshold_y','ward_sheet_y','ward_margin_px','parts','broken_courses','nearest_capped_m',
  ...modes.flatMap(m=>headers.map(k=>m+'_'+k)),'fallback_stills','reading','observations','action','alerts','disposition'],...table]))
save('pairs.csv',csv([['id','layout','stop','present_mean','present_sd','past_mean','past_sd','change','inside_sd'],...pairs]))
save('report.json',json({revision,date,counts,sites}))
const lines=['# Castle comparisons','',date+' · revision `'+revision.slice(0,10)+'` · '+sites.length+
  ' tours · '+counts.stops+' guided positions including introductions · '+counts.pairs+' pairs across both layouts.',
  '','[Review protocol](../../realism/catalogue-review.md) · [Opening and run measurements](measurements.csv) · [All guided pairs](pairs.csv) · [Direct links](bookmarks.json)',
  '','Open a castle name for its phone and desktop captures. The phone views run left to right, the desktop views top to bottom. Both start with the present and then show the first reconstruction. The two lower strips compare each subsequent desktop stop in order, with the present above the reconstruction. The lower strips omit controls.',
  '','Read the five letters in order as **framing, silhouette, masonry, ground and lighting**. A means comparable clarity, B a local weakness, C a conspicuous gap and ? an unresolved comparison. The span is the projected width of an imaginary 3 m reference at the phone camera’s aim depth. It describes scale at that distance.',
  '','## Reference and priorities','']
const cell=v=>String(v).replaceAll('|','&#124;').replaceAll('\n',' ')
const reference=sites.find(s=>s.id==='ogmore')
for(const priority of ['Reference',...order.slice(0,-1)]){
  const group=sites.filter(s=>s.priority===priority)
  if(!group.length)continue
  lines.push('### '+priority+' · '+group.length,'',
    '| Castle | Ratings | Span (px) | What is visible | Next check or change |',
    '| --- | --- | ---: | --- | --- |')
  for(const s of group)lines.push('| ['+cell(s.name)+'](frames/'+s.id+'.webp) · [sources](../../../'+s.evidence+
    ') | '+s.ratings+' | '+s.framing.phone.span3m.toFixed(1)+' | '+cell(s.observations)+' | '+cell(s.action)+' |')
  lines.push('')
}
lines.push('## Technical observations','',counts.samples+' canvas checks, '+counts.lights+' light cycles and '+counts.inside+
  ' inside landings. The canvas total includes the landings and repeated states used to verify the return journey. The technical observations below are separate from the visual grades.','')
if(alerts.length){
  lines.push('| Site | Flag | Assessment |','| --- | --- | --- |',...alerts.map(row=>'| '+row.map(cell).join(' | ')+' |'),'')
}else lines.push('No automated flags remained.','')
lines.push('## Opening measurements','',
  'Each row uses the same emulated phone size. Eye height is above model terrain, which can lie below a deck or water. Relative span divides the virtual ruler by Ogmore’s. Resource sizes are decimal MB excluding the HTML document. Triangles and draws count the sampled render including offscreen work. Large scenes can cost more while looking less legible.','','| Site | Eye (m) | Span vs Ogmore | Buffer | MB | Triangles | Draws | Paired stops per layout |','| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |')
for(const s of sites){
  const p=s.phone
  lines.push('| '+[s.name,s.phoneGap.toFixed(2),(s.framing.phone.span3m/reference.framing.phone.span3m).toFixed(2)+'×',
    p.width+' × '+p.height,(p.bytes/1e6).toFixed(2),p.triangles.toLocaleString('en-GB'),p.calls,p.rows.length].map(cell).join(' | ')+' |')
}
const wards=sites.filter(s=>s.family==='ward').sort((a,b)=>a.margin-b.margin)
lines.push('','## Where the entrance meets the phone panel','',
  'At the first reconstruction, the centre of the outer threshold projects below the panel edge in **'+wards.filter(s=>s.margin<0).length+
  ' of '+wards.length+'** shared ward tours. The figure uses the route’s own front edge and the observed sheet on the 412 × 763 layout. A negative number means hidden. A small positive number leaves little margin. The threshold is a consistent landmark for this viewer family. The actual question may concern something higher up.','',
  '| Ward | Threshold y | Sheet y | Space above sheet (CSS px) |','| --- | ---: | ---: | ---: |',
  ...wards.map(s=>'| '+s.name+' | '+s.framing.phone.threshold.y.toFixed(1)+' | '+s.sheetTop.toFixed(1)+' | '+s.margin.toFixed(1)+' |'))
save('matrix.md',lines.join('\n')+'\n')
mkdirSync(join(out,'frames'),{recursive:true})
for(const s of sites)await plate(out,s,join(out,'frames',s.id+'.webp'))
console.log(counts,order.map(label=>[label,sites.filter(s=>s.priority===label).length]))
