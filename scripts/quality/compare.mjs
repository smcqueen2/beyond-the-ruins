// node scripts/quality/compare.mjs before/quality after/quality comparison.html
// Keep the full visitor interface at the captured resolution. No network or server.
import assert from 'node:assert/strict'
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const [before,after,out]=process.argv.slice(2)
assert(before&&after&&/\.html$/i.test(out),'Provide the two report directories and a new HTML file')
const load=dir=>JSON.parse(readFileSync(join(dir,'report.json'),'utf8'))
const a=load(before),b=load(after)
const ids=run=>run.sites.map(s=>s.id).sort()
assert.deepEqual(ids(a),ids(b),'Catalogue changed between runs')
assert.equal(new Set(ids(b)).size,b.sites.length)
assert(ids(b).includes('ogmore'))
const entries=b.sites.map(({id,name,observations,ratings,margin})=>{
  assert(/^[a-z0-9-]+$/.test(id))
  const prev=a.sites.find(s=>s.id===id)
  return {id,name,observations,ratings,margin,previous:prev.ratings,oldMargin:prev.margin,old:prev.observations}
})
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')
const save=data=>appendFileSync(out,data)
writeFileSync(out,`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Castle tours · Before and after</title>
<style>
*{box-sizing:border-box}body{background:#101e1e;color:#f4f1e7;margin:0 auto;padding:1.2rem 3vw 2rem;max-width:1600px;font:16px/1.45 system-ui,sans-serif}
h1{font:normal clamp(1.7rem,3vw,2.75rem) Georgia,serif;color:#ffe1a1;margin:0 0 .7rem}
nav,section{display:flex;flex-wrap:wrap;gap:.65rem;align-items:center}
button,select{background:#1b3332;border:1px solid #6d867e;font:inherit;padding:.54rem .75rem;color:inherit;border-radius:.5rem;min-height:44px;max-width:100%;cursor:pointer}
select{font-weight:600}button:hover,select:hover{border-color:#ffe1a1}:focus-visible{outline:3px solid #ffe1a1;outline-offset:3px}
#position,small{color:#b7cec5}section{justify-content:center;align-items:start;margin:1.15rem auto;gap:1rem}
article{flex:1;min-width:0;max-width:min(31%,42vh)}
article button{display:block;border:0;padding:0;background:transparent;width:100%;cursor:zoom-in}
img{display:block;width:100%;height:auto;border-radius:5px}h2{font-size:1rem;margin:0 0 .5rem;color:#ffe1a1}
p{margin:.55rem 0;max-width:90ch}.wide article{max-width:49%;min-width:42%}.wide section{justify-content:start}
.wide article:last-child{order:3}dialog{max-width:98vw;max-height:98vh;padding:.5rem;border:1px solid #a59572;background:#101e1e;color:white}
dialog::backdrop{background:#081211ef}dialog img{width:auto;max-width:94vw;max-height:85vh}dialog button{margin-bottom:.45rem}
@media(max-width:740px){section{display:block}article,.wide article{max-width:100%;margin-bottom:1.4rem}article img{max-width:440px;margin:auto}nav{gap:.4rem}#castle{width:100%}}
</style>
<main><h1>Castle tours · Before and after</h1>
<nav aria-label="Comparison">
<button id="prev" aria-label="Previous castle">←</button><button id="next" aria-label="Next castle">→</button>
<span id="position"></span><select id="castle" aria-label="Castle"></select>
<select id="layout" aria-label="Screen"><option value="phone">Phone · 412 × 763</option><option value="desktop">Desktop · 1280 × 800</option></select>
<select id="era" aria-label="View"><option value="past">First reconstruction</option><option value="present">Present day</option></select>
</nav>
<p id="status" aria-live="polite"></p>
<small>Ratings run from framing through silhouette, masonry and ground to lighting. A indicates comparable clarity, B a local weakness and C a conspicuous gap. Select a picture to enlarge it.</small>
<section aria-label="Matched opening views"></section>
<small id="method"></small></main>
<dialog><button autofocus>Close</button><img alt=""></dialog>
<script>
const sites=${json(entries)}
const revisions=${json([a.revision.slice(0,8),b.revision.slice(0,8)])}
const images={}
</script>\n`,{flag:'wx'})
for(const [key,dir] of [['original',before],['current',after]]){
  for(const {id} of entries)for(const layout of ['phone','desktop'])for(const era of ['present','past']){
    const stem=id+'-'+layout+'-'+era
    const data=readFileSync(join(dir,stem+'.webp')).toString('base64')
    save('<script>images['+json(key+'-'+stem)+']="data:image/webp;base64,'+data+'"</script>\n')
  }
}
save(`<script>
const $=selector=>document.querySelector(selector)
const castle=$('#castle'),layout=$('#layout'),era=$('#era'),modal=$('dialog')
for(const s of sites)castle.add(new Option(s.name,s.id))
castle.value='chepstow'
if(castle.selectedIndex<0)castle.selectedIndex=0
const ogmore=sites.find(s=>s.id==='ogmore')
function render(){
  const i=castle.selectedIndex,s=sites[i]
  const key='-'+layout.value+'-'+era.value
  document.body.classList.toggle('wide',layout.value==='desktop')
  $('#position').textContent=(i+1)+' / '+sites.length
  $('#status').textContent=s.name+' · '+s.previous+' → '+s.ratings+
    (key==='-phone-past' && Number.isFinite(s.oldMargin) && Number.isFinite(s.margin)?
      ' · Threshold clearance above the reader in CSS pixels '+s.oldMargin+' → '+s.margin:'')
  $('section').replaceChildren()
  for(const [title,data,edition,caption] of [
    ['Before · '+revisions[0],s,'original',s.old],
    ['After · '+revisions[1],s,'current',s.observations],
    ['Ogmore · reference',ogmore,'current',ogmore.observations]
  ]){
    if(data===ogmore && s===ogmore && title.startsWith('Ogmore'))continue
    const make=tag=>document.createElement(tag)
    const article=make('article'),heading=make('h2'),p=make('p'),image=make('img'),button=make('button')
    heading.textContent=title
    image.alt=title+', '+data.name+', '+layout.value+', '+era.selectedOptions[0].text
    image.src=images[edition+'-'+data.id+key]
    button.append(image)
    button.onclick=()=>{modal.querySelector('img').src=image.src;modal.querySelector('img').alt=image.alt;modal.showModal()}
    p.textContent=caption
    article.append(heading,button,p)
    $('section').append(article)
  }
}
for(const el of [castle,layout,era])el.onchange=render
function move(n){castle.selectedIndex=(castle.selectedIndex+sites.length+n)%sites.length;render()}
$('#prev').onclick=()=>move(-1)
$('#next').onclick=()=>move(1)
modal.querySelector('button').onclick=()=>modal.close()
$('#method').textContent='Local Edge captures with reduced motion. Phone screens are emulated. The notes cover the whole review, including later stops. The two runs span intervening catalogue changes.'
render()
</script></html>`)
console.log(entries.length+' castles, '+8*entries.length+' opening images in '+out)
