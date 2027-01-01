// node scripts/quality/gallery.mjs [input directory] [output.html]
// Bundle the review, opening WebPs and small diagnostic JPEGs at their captured resolutions.
import assert from 'node:assert/strict'
import {appendFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'

const [, , input='_build/quality', out='_build/Castle-comparison.html']=process.argv
const {revision,date,sites}=JSON.parse(readFileSync(join(input,'report.json'),'utf8'))
assert(/\.html$/i.test(out),'Use an HTML output path')
assert(sites.some(site=>site.id==='ogmore'),'Include the reference castle')
assert.equal(new Set(sites.map(site=>site.id)).size,sites.length,'Duplicate castle id')
for (const {id} of sites) assert(/^[a-z0-9-]+$/.test(id),'Unexpected castle id')

// Include just the review fields. All display strings go through textContent.
function measures(data={}) {
  const {width,height,triangles,calls,bytes,checks,issues=[]}=data ?? {}
  return {width,height,triangles,calls,bytes,checks,issues}
}
const records=sites.map(({id,name,family,priority,observations,action,flags,ratings,disposition,phone,desktop})=>
  ({id,name,family,priority,observations,action,flags,ratings,disposition,phone:measures(phone),desktop:measures(desktop)}))
const requirements=Array.from(readFileSync(new URL('../../docs/realism/catalogue-review.md',import.meta.url),'utf8')
  .matchAll(/^\| (\d+\. [^|]+) \| ([^|]+) \| ([^|]+) \|\r?$/gm),m=>m.slice(1))
assert.equal(requirements.length,12,'Review the catalogue requirements before exporting')

function gallery({revision,date,sites,requirements}) {
  const get=id=>document.getElementById(id)
  const text=(id,value)=>{get(id).textContent=value}
  const make=(tag,value)=>{
    const node=document.createElement(tag)
    node.textContent=value
    return node
  }
  const reference=sites.find(site=>site.id==='ogmore')
  for(const [title,requirement,evidence] of requirements){
    get('requirements').append(make('h3',title),make('p',requirement),make('p','Evidence to keep — '+evidence))
  }
  const site=get('site'), filter=get('filter'), sort=get('sort')
  const zoom=get('zoom'), guide=get('guide')
  const priorities=['High','Medium','Low','Review','Reference']
  const eraLabel={present:'Present day',past:'First reconstruction'}
  let mode='phone', era='present', list, frames, side
  text('count',sites.length+' castles')
  text('revision',[date,revision?.slice(0,8)].filter(Boolean).join(' · '))

  function options(title,values,match) {
    const group=document.createElement('optgroup')
    group.label=title
    for (const value of values) {
      const subset=sites.filter(record=>match(record,value))
      if (!subset.length) continue
      const option=new Option(value+' ('+subset.length+')',title+'-'+value)
      group.append(option)
      option.records=subset
    }
    filter.append(group)
  }
  options('Priority',priorities,(item,value)=>item.priority===value)
  options('Concern',[...new Set(sites.flatMap(item=>item.flags))].sort(),(item,value)=>item.flags.includes(value))

  function populate() {
    const previous=site.value
    list=[...(filter.selectedOptions[0].records ?? sites)]
    list.sort((a,b)=>{
      const order=sort.value==='priority' ? priorities.indexOf(a.priority)-priorities.indexOf(b.priority) : 0
      return order || a.name.localeCompare(b.name,'en-GB')
    })
    site.replaceChildren(...list.map(record=>new Option(record.name,record.id)))
    if (list.some(item=>item.id===previous)) site.value=previous
    get('prev').disabled=get('next').disabled=list.length<2
    render()
  }
  function step(delta) {
    site.selectedIndex=(site.selectedIndex+delta+list.length)%list.length
    render()
  }

  const number=n=>Number.isFinite(n)?n.toLocaleString('en-GB'):'—'
  const pixels=data=>data.width && data.height?data.width+' × '+data.height:'—'
  const bytes=data=>Number.isFinite(data.bytes)?(data.bytes/1e6).toFixed(2)+' MB':'—'
  function displayMeasures(item) {
    const table=get('measurements'), issues=get('issues')
    const compare=item!==reference
    table.tHead.rows[0].cells[2].hidden=!compare
    table.tHead.rows[0].cells[1].textContent=compare?'Selected':'Ogmore'
    const body=table.tBodies[0]
    body.replaceChildren()
    const rows=[
      ['Buffer (px)',pixels],['Triangles',data=>number(data.triangles)],
      ['Draw calls',data=>number(data.calls)],['Resources',bytes],['Era states checked',data=>number(data.checks)]
    ]
    for (const [label,format] of rows) {
      const row=body.insertRow()
      const heading=make('th',label)
      heading.scope='row'
      row.append(heading,make('td',format(item[mode])))
      if (compare) row.append(make('td',format(reference[mode])))
    }
    issues.replaceChildren()
    for (const note of item[mode].issues ?? []) issues.append(make('li',note))
    if(item.disposition)issues.append(make('li',item.disposition))
    get('technical').hidden=!issues.children.length
  }

  // Decode later views only while the panel is open, for one castle and screen size.
  const samples=get('samples'), pairs=get('pairs')
  function stops() {
    const item=list[site.selectedIndex]
    const source=get('samples-'+item.id+'-'+mode)
    samples.hidden=!source
    if (!source || !samples.open) {
      pairs.replaceChildren()
      delete pairs.dataset.source
      return
    }
    if (pairs.dataset.source===source.id) return
    pairs.dataset.source=source.id
    const rows=JSON.parse(source.textContent)
    text('sampleInfo',item.name+' · '+(mode==='phone'?'Emulated phone':'Desktop')+' · '+rows.length+(rows.length===1?' stop':' stops'))
    pairs.replaceChildren(...rows.map(([key,ruin,castle],index)=>{
      const row=document.createElement('li')
      row.dataset.key=key
      row.append(make('h3',(index+1)+' · '+key))
      for (const [label,jpeg] of [['Present day',ruin],['Reconstruction',castle]]) {
        const figure=document.createElement('figure')
        figure.append(make('figcaption',label))
        if (jpeg) {
          const img=new Image()
          img.alt=item.name+' · '+key+' · '+label
          img.src='data:image/jpeg;base64,'+jpeg
          figure.append(img)
        } else figure.append(make('span','Unavailable'))
        row.append(figure)
      }
      return row
    }))
  }
  samples.ontoggle=stops

  // When the reference itself is selected, its two eras make the useful pair.
  function frame(castle,period,caption) {
    const asset=get(castle.id+'-'+mode+'-'+period)
    const name=castle.name
    const alt=name+' · '+(mode==='phone'?'Emulated phone':'Desktop')+' · '+eraLabel[period]
    return {name,caption,alt,src:asset?.textContent}
  }
  function render() {
    const item=list[site.selectedIndex]
    document.body.dataset.mode=mode
    text('position',(site.selectedIndex+1)+' / '+list.length)
    text('selected',item.name)
    text('priority',item.priority==='Review'?'Incomplete review':item.priority==='Reference'?'Reference':item.priority+' priority')
    get('priority').dataset.level=item.priority
    text('observations',item.observations)
    text('action',item.action)
    const grades={A:'Comparable',B:'Local issue',C:'Clear gap','?':'Unresolved'}
    const names=['Framing','Silhouette','Masonry','Ground','Lighting']
    get('grades').replaceChildren(...names.map((name,i)=>{
      const row=make('tr',''),letter=item.ratings[i]
      row.append(make('th',name),make('td',letter+' · '+grades[letter]))
      return row
    }))
    get('tags').replaceChildren(...item.flags.map(tag=>make('li',tag)))
    displayMeasures(item)
    stops()
    for (const button of document.querySelectorAll('[data-era],button[data-mode]')) {
      const chosen=button.dataset.mode===mode || button.dataset.era===era
      button.setAttribute('aria-pressed',chosen)
    }
    const other=era==='present'?'past':'present'
    frames=item===reference ?
      [frame(item,era,eraLabel[era]),frame(item,other,eraLabel[other])] :
      [frame(item,era,'Selected'),frame(reference,era,'Reference')]
    frames.forEach(({name,caption,alt,src},i)=>{
      const photo=get('photo'+i), img=photo.querySelector('img')
      text('caption'+i,caption)
      text('name'+i,name)
      photo.disabled=!src
      photo.setAttribute('aria-label',src?'Enlarge '+alt:'Capture missing for '+alt)
      img.hidden=!src
      img.alt=alt
      if (src) img.src=src
      else img.removeAttribute('src')
    })
  }

  function enlarge(i) {
    side=i
    text('detail',frames[i].alt)
    get('full').src=frames[i].src
    get('full').alt=frames[i].alt
    get('swap').disabled=!frames[1-i].src
    if (!zoom.open) {
      magnify(false)
      zoom.showModal()
    }
  }
  function magnify(actual) {
    get('viewport').classList.toggle('actual',actual)
    text('size',actual?'Fit to screen':'Actual size')
  }
  get('photo0').onclick=()=>enlarge(0)
  get('photo1').onclick=()=>enlarge(1)
  get('swap').onclick=()=>enlarge(1-side)
  get('size').onclick=()=>magnify(!get('viewport').classList.contains('actual'))
  get('about').onclick=()=>guide.showModal()
  get('prev').onclick=()=>step(-1)
  get('next').onclick=()=>step(1)
  filter.onchange=sort.onchange=populate
  site.onchange=render
  for (const button of document.querySelectorAll('button[data-mode]')) {
    button.onclick=()=>{mode=button.dataset.mode;render()}
  }
  for (const button of document.querySelectorAll('button[data-era]')) {
    button.onclick=()=>{era=button.dataset.era;render()}
  }
  document.addEventListener('keydown',event=>{
    if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('select') || guide.open || zoom.open) return
    if (event.key!=='ArrowLeft' && event.key!=='ArrowRight') return
    event.preventDefault()
    step(event.key==='ArrowLeft'?-1:1)
  })
  populate()
}

const styles=`
:root {
  color-scheme:light; --paper:#f7f5ed; --ink:#163934; --pine:#102e2b; --line:#c9d0c6; --muted:#52675f;
  --gold:#f2d396; --serif:Georgia,'Times New Roman',serif;
  font:16px/1.45 system-ui,sans-serif; color:var(--ink); background:var(--paper)
}
* {box-sizing:border-box}
body,h1,h2,h3,p,ul {margin:0}
[hidden] {display:none!important}
button,select {font:inherit; cursor:pointer; color:inherit; border:1px solid var(--line); background:#fffef9; border-radius:7px; min-height:42px; padding:0 .7rem}
button:hover:not(:disabled),select:hover {border-color:var(--ink)}
button:disabled {cursor:default; opacity:.7}
:focus-visible {outline:3px solid #be6200; outline-offset:3px}
.shell {width:min(1460px,95%); margin:auto}
body[data-mode=phone] .shell {max-width:clamp(1050px,108vh + 245px,1410px)}
header {background:var(--pine); color:var(--gold)}
header .shell,header h1,.tools,.browse,.pair,.choice,.caption,.heading,.dialogBar {display:flex; align-items:center}
header .shell {min-height:61px; gap:1.2rem}
header h1 {font:normal 1.3rem var(--serif); gap:.7rem; margin-right:auto}
header h1 span {padding-left:.8rem; border-left:1px solid #ffffff40; color:#fff9ee; font:500 .88rem system-ui}
header small {font-size:.82rem; color:#d2e3d7}
header button,.dialogBar button {color:var(--gold); background:transparent; border-color:#ffffff4a; min-height:36px; font-size:.86rem}
header button:hover:not(:disabled),.dialogBar button:hover:not(:disabled) {border-color:var(--gold)}
.tools {align-items:end; font-size:.88rem; padding:17px 0 20px; gap:.85rem}
.field {min-width:0}
.field>label,.field>.label,.kicker,section h3,.guide h3 {display:block; font:bold .7rem/1.25 system-ui; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); margin-bottom:6px}
.field select {width:100%; min-width:0}
.picker {flex:1}
#position {float:right; font-variant-numeric:tabular-nums; letter-spacing:.04em}
.browse {gap:5px}
.browse button {min-width:42px; padding:0; font-size:1.2rem}
.browse select {font-weight:600}
.filter {width:155px}
.sort {width:106px}
.choice {border-radius:8px; padding:3px; background:#e5e9df}
.choice button {min-height:36px; background:transparent; border-color:transparent; font-weight:500; border-radius:6px; padding:0 10px}
.choice button[aria-pressed=true] {background:var(--ink); color:white}
.board {border-top:1px solid var(--line)}
[data-mode=phone] .board {display:grid; grid-template-columns:minmax(0,1fr) minmax(355px,34%); gap:clamp(25px,3vw,48px)}
.pair {gap:18px; align-items:stretch}
.photo {background:none; border:0; border-radius:0; padding:0; overflow:hidden; min-width:0; flex:1; display:flex; flex-direction:column; cursor:zoom-in}
.caption {width:100%; padding:12px 2px; text-align:left; gap:9px; flex:1; font:1.3rem var(--serif)}
.caption .kicker {margin:0 0 0 auto; font-size:.65rem; text-transform:uppercase; letter-spacing:.09em}
.caption svg {flex-shrink:0}
.frame {display:grid; width:100%; aspect-ratio:1280/800; background:#dce2d8; border-radius:9px; overflow:hidden; place-items:center}
[data-mode=phone] .frame {aspect-ratio:412/763}
.frame img {width:100%; display:block}
.photo:disabled .frame:after {content:'Capture unavailable'; font-size:.9rem}
.photo:hover:enabled .frame {outline:3px solid #59766b; outline-offset:-3px}
.panel {padding-top:22px; display:grid; align-content:start; gap:1.5rem}
[data-mode=desktop] .panel {grid-template-columns:1fr 1fr; gap:4rem}
.heading {flex-wrap:wrap; gap:.55rem .85rem; margin-bottom:10px}
.heading h2,.guide h2 {font:normal clamp(1.6rem,2.1vw,2.15rem)/1.16 var(--serif); letter-spacing:-.02em}
#priority {font-size:.78rem; font-weight:650; color:#215341; background:#dae8da; padding:.3em .8em; border-radius:20px}
#priority[data-level=High] {color:#812c20; background:#f6ded2}
#priority[data-level=Medium],#priority[data-level=Review] {color:#664b0d; background:#f3e4b6}
#tags {list-style:none; display:flex; gap:.55rem; flex-wrap:wrap; color:var(--muted); font-size:.85rem; font-weight:600}
#tags:not(:empty) {margin-bottom:10px}
#tags li+li:before {content:'·'; margin-right:.55rem}
.panel h3 {margin:1.1rem 0 .4rem}
.panel h3:first-child {margin-top:0}
.rubric {margin-top:12px; color:var(--muted)}
.rubric summary {cursor:pointer; font-size:.92rem; font-weight:600}
.panel p {line-height:1.5; font-size:.96rem}
table {border-collapse:collapse; font-size:.875rem; width:100%; font-variant-numeric:tabular-nums}
th,td {padding:6px 0; border-bottom:1px solid var(--line); text-align:right}
thead th {font-size:.8rem}
th:first-child {text-align:left}
tbody th {font-weight:400}
#issues {padding-left:1.2rem; font-size:.88rem; overflow-wrap:anywhere}
.panel .note {color:var(--muted); font-size:.82rem; margin-top:10px}
#samples {margin-top:24px; border-top:1px solid var(--line)}
#samples summary {cursor:pointer; font:1.3rem var(--serif); padding:15px 0}
#samples p,#pairs figcaption {color:var(--muted); font-size:.85rem}
#sampleInfo {font-weight:650; margin-bottom:4px}
#pairs {padding:0; margin:18px 0 0; list-style:none; display:grid; gap:24px 14px; grid-template-columns:repeat(auto-fill,minmax(min(100%,410px),1fr))}
[data-mode=phone] #pairs {grid-template-columns:repeat(auto-fill,minmax(min(100%,234px),1fr))}
#pairs li {display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px 8px; align-content:start}
#pairs h3 {grid-column:1/-1; font-size:.95rem; overflow-wrap:anywhere}
#pairs figure {margin:0}
#pairs img {display:block; max-width:100%; margin-top:4px; border-radius:4px}
#pairs span {font-size:.82rem}
footer {border-top:1px solid var(--line); color:var(--muted); margin-top:24px; padding:16px 0 30px; font-size:.82rem}
dialog {color:inherit; background:var(--paper); border:0; border-radius:12px; padding:0}
dialog::backdrop {background:#041a19dc}
.guide {padding:clamp(18px,4vw,36px); width:min(92%,600px); max-height:90dvh}
.guide h3 {margin-top:1.5rem}
.guide button {margin-top:1.2rem}
.guide p+p {margin-top:.6rem}
#zoom {width:96vw; max-width:none; height:95dvh; max-height:none; background:var(--pine); color:white}
#zoom[open] {display:flex; flex-direction:column}
.dialogBar {flex-wrap:wrap; padding:.7rem 1rem; gap:.55rem}
.dialogBar h2 {font:normal 1.15rem var(--serif); margin-right:auto}
#viewport {flex:1; min-height:0; display:flex; background:#091816; overflow:auto}
#viewport img {margin:auto; max-width:100%; max-height:100%; object-fit:contain; flex:none}
#viewport.actual img {max-width:none; max-height:none}
@media(max-width:1060px) {
  .tools {display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:10px; padding:12px 0}
  .picker {grid-column:span 2}
  .filter,.sort {width:auto}
  .switch {grid-column:span 2}
  .switch .label {position:absolute; clip-path:inset(50%)}
  .choice button {flex:1}
  [data-mode=phone] .board {display:block}
  [data-mode=phone] .shell {width:min(94%,800px)}
  .panel,[data-mode=desktop] .panel {grid-template-columns:1fr 1fr; gap:1.5rem}
  .caption {font-size:1.1rem}
}
@media(max-width:750px) {
  header .shell {min-height:54px; gap:.6rem}
  header h1 {font-size:1.1rem; gap:.4rem}
  header h1 span,#revision {display:none}
  .tools {display:grid; grid-template-columns:1fr 1fr; gap:9px}
  .picker {grid-column:1/-1}
  .switch {grid-column:span 1}
  .choice button {padding:0 4px; font-size:.81rem; min-height:40px}
  .choice button+button {flex:1.6}
  .pair {gap:9px}
  .caption {flex-wrap:wrap; gap:2px; padding:10px 0; align-content:end; font-size:1rem}
  .caption .kicker {margin:0; width:100%; font-size:.63rem; order:-1}
  .caption svg {display:none}
  .panel,[data-mode=desktop] .panel {grid-template-columns:1fr}
  .dialogBar {padding:.7rem}
  .dialogBar h2 {width:100%}
  .dialogBar button {font-size:.82rem; padding:0 .55rem}
}
@media(max-width:540px) {
  .tools {grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)}
  .filter {grid-column:2; grid-row:2}
  .filter label,.sort label {position:absolute; clip-path:inset(50%)}
  .choice button+button {flex:1.2}
  .switch:last-child button+button {flex:1.5}
  .choice button {font-size:.76rem; padding:2px}
  .choice {height:48px}
  .caption .kicker {height:1.5em}
}
@media(max-width:365px) {
  #count {display:none}
  .choice button {font-size:.7rem}
  .caption {font-size:.94rem}
  .dialogBar {gap:.3rem}
  .dialogBar button {padding:0 .4rem; font-size:.74rem}
}
`

function photo(index) {
  return `<button class="photo" id="photo${index}" aria-haspopup="dialog">
    <span class="caption">
      <span id="name${index}"></span>
      <span class="kicker" id="caption${index}"></span>
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5"/><path d="M13 13l6 6M5 8h6M8 5v6"/>
      </svg>
    </span>
    <span class="frame"><img alt=""></span>
  </button>`
}
const html=`<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>Castle review · Beyond the Ruins</title>
<style>${styles}</style>
<body data-mode="phone">
<header>
  <div class="shell">
    <h1>
      <svg width="27" height="29" viewBox="0 0 28 30" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <path d="M2 28V3h5v5h5V3h4v5h5V3h5v25h-7v-8q0-4-5-7-5 3-5 7v8zM5.5 14v5M22.5 14v5"/>
      </svg>
      Beyond the Ruins <span>Castle review</span>
    </h1>
    <small id="count"></small><small id="revision"></small>
    <button id="about" aria-haspopup="dialog">Guide</button>
  </div>
</header>
<main class="shell">
  <nav aria-label="Compare castles" class="tools">
    <div class="field picker">
      <label for="site">Castle <span id="position"></span></label>
      <div class="browse">
        <button id="prev" aria-label="Previous castle">←</button>
        <select id="site"></select>
        <button id="next" aria-label="Next castle">→</button>
      </div>
    </div>
    <div class="field filter">
      <label for="filter">Filter</label>
      <select id="filter"><option value="all">All castles</option></select>
    </div>
    <div class="field sort">
      <label for="sort">Sort by</label>
      <select id="sort"><option value="name">Name</option><option value="priority">Priority</option></select>
    </div>
    <div class="field switch">
      <div class="label" id="deviceLabel">Screen</div>
      <div class="choice" role="group" aria-labelledby="deviceLabel">
        <button data-mode="phone">Phone</button><button data-mode="desktop">Desktop</button>
      </div>
    </div>
    <div class="field switch">
      <div class="label" id="eraLabel">Tour view</div>
      <div class="choice" role="group" aria-labelledby="eraLabel">
        <button data-era="present">Present day</button><button data-era="past">First reconstruction</button>
      </div>
    </div>
  </nav>
  <div class="board">
    <div class="pair">${photo(0)}${photo(1)}</div>
    <section class="panel" aria-labelledby="selected">
      <div>
        <div class="heading" aria-live="polite" aria-atomic="true"><h2 id="selected"></h2><span id="priority"></span></div>
        <ul id="tags"></ul>
        <p id="observations"></p>
        <h3>Next step</h3>
        <p id="action"></p>
        <details class="rubric">
          <summary>Five visual ratings</summary>
          <table aria-label="Visual review against Ogmore"><tbody id="grades"></tbody></table>
        </details>
      </div>
      <div>
        <h3>Opening measurements</h3>
        <table id="measurements" aria-label="Opening and review data">
          <thead><tr><th scope="col">Measure</th><th scope="col">Selected</th><th scope="col">Ogmore</th></tr></thead>
          <tbody></tbody>
        </table>
        <p class="note">Triangle and draw counts include all WebGL triangle submissions in the sampled render, including any offscreen and shadow passes. Era states count the views checked across the tour. A dash means no measurement was available.</p>
        <div id="technical" hidden><h3>Technical observations</h3><ul id="issues"></ul></div>
      </div>
    </section>
  </div>
  <details id="samples" hidden>
    <summary>Compare both eras at the guided stops</summary>
    <p id="sampleInfo" aria-live="polite"></p>
    <p>Small diagnostic captures without the tour panels. Each pair shows the same stop, identified by its key. Use the screen selector above to change all the pairs.</p>
    <ol id="pairs"></ol>
  </details>
  <footer>Select either opening image to enlarge it. Use the left and right arrow keys to change castles. Phone views are emulated. Human review is still required.</footer>
</main>
<dialog id="guide" class="guide" aria-labelledby="how">
  <form method="dialog">
    <h2 id="how">Reading the comparison</h2>
    <h3>Tour images</h3>
    <p>Compare each opening with Ogmore on the right. Choose Ogmore itself to see both of its eras together. A tour’s first reconstruction can use a different viewpoint from its opening.</p>
    <p>Phone captures use a 412 × 763 emulated viewport at 1.5 pixel density. Desktop captures use 1280 × 800 at 1. Each tour keeps its own lighting and framing. Select an image, then use Swap to compare at full size.</p>
    <h3>Review order</h3>
    <p><b>High</b> indicates a blocked view, misleading era, failed interaction or several conspicuous visual gaps. <b>Medium</b> marks a clear local weakness in a usable tour. <b>Low</b> covers minor polish or no conspicuous gap in the samples.</p>
    <p><b>Incomplete review</b> means evidence is missing. Human assessment is needed for all castles.</p>
    <details class="rubric"><summary>12 requirements for every castle</summary><div id="requirements"></div></details>
    <h3>Reading the numbers</h3>
    <p>The buffer gives the opening scene’s resolution. Triangle and draw counts include all WebGL triangle submissions in the sampled render. This includes any shadow passes and offscreen work such as Ogmore’s postprocessing. Resource sizes exclude the main HTML. These figures alone cannot establish visual quality or historical accuracy.</p>
    <h3>Sources</h3>
    <p>AI-assisted review of local renders by Beyond the Ruins. Project content uses CC BY-SA 4.0 and code uses MIT. Third-party assets retain their terms. See LICENSE-CONTENT.md, docs/rights.json and the site evidence in the project.</p>
    <button>Close</button>
  </form>
</dialog>
<dialog id="zoom" aria-labelledby="detail">
  <form method="dialog" class="dialogBar">
    <h2 id="detail"></h2>
    <button id="swap" type="button">Swap</button>
    <button id="size" type="button">Actual size</button>
    <button>Close</button>
  </form>
  <div id="viewport" tabindex="0"><img id="full" alt=""></div>
</dialog>
`

// Store each image once, separately from the small searchable records.
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,html)
let count=0
for (const {id} of sites) for (const mode of ['phone','desktop']) for (const era of ['present','past']) {
  const key=[id,mode,era].join('-')
  let image
  try {
    image=readFileSync(join(input,key+'.webp'))
  } catch (error) {
    if (error.code!=='ENOENT') throw error
    console.warn('Missing capture',key)
    continue
  }
  assert(image.toString('ascii',0,4)==='RIFF' && image.toString('ascii',8,12)==='WEBP','Invalid WebP '+key)
  appendFileSync(out,`<script type="text/plain" id="${key}">data:image/webp;base64,${image.toString('base64')}</script>\n`)
  count++
}
// Keep the small JPEGs in one non-executable block per site and screen.
// No raw samples or duplicated image data in the main report.
let thumbnails=0
for (const site of sites) for (const mode of ['phone','desktop']) {
  const rows=site[mode]?.rows
  if (!rows?.length) continue
  const pairs=rows.map(({key})=>{
    assert(typeof key==='string' && /^[a-zA-Z0-9_-]+$/.test(key),'Unexpected stop key')
    const images=['ruin','castle'].map(era=>{
      const name=[site.id,mode,key,era].join('-')+'.jpg'
      let image
      try {
        image=readFileSync(join(input,'samples',name))
      } catch (error) {
        if (error.code!=='ENOENT') throw error
        console.warn('Missing diagnostic capture',name)
        return null
      }
      assert(image[0]===255 && image[1]===216,'Invalid JPEG '+name)
      thumbnails++
      return image.toString('base64')
    })
    return [key,...images]
  })
  appendFileSync(out,`<script type="application/json" id="samples-${site.id}-${mode}">${JSON.stringify(pairs)}</script>\n`)
}
const data=JSON.stringify({revision,date,sites:records,requirements}).replaceAll('<','\\u003c')
appendFileSync(out,`<script>(${gallery})(${data})</script>\n</body></html>\n`)
console.log(sites.length+' sites, '+count+' openings, '+thumbnails+' diagnostic captures. Saved '+out)
