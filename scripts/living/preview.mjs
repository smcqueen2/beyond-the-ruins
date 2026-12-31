// Local-only jump list, written after staging. No effect on production.
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {restoreGallery} from '../community/retention.mjs'
import {filters,plateKey,subjects} from './plates.mjs'
import {work} from './work.mjs'
import {portraits} from './portraits.mjs'
import {cast} from './cast.mjs'
import {arrival} from './arrival.mjs'
import {guilds} from './guilds.mjs'
import {kitchens} from './kitchens.mjs'
import {hounds} from './hounds.mjs'
import {falconry} from './falconry.mjs'
import {duties} from './duties.mjs'
import {craft} from './craft.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue')
const pages=join(root,'_build/pages')
restoreGallery(join(root,'_build'))
const out=join(pages,'life')
const labels={carter:'With the carter',welcome:'At the door',meeting:'Beside the rider',rail:'By the manger',bridle:'Beside the pack',workshop:'Workshop',mallet:'Under the mallet',passenger:'Inside the carriage',pot:'Over the pot',kitchen:'Cooking fire',hound:'Hound',falcon:'Falconer',poultry:'Farmyard birds',pack:'Packhorse',mount:'Mounted knight',carriage:'Carriage',cart:'Horse and cart',stable:'Horses at the rails',
  smith:'Forge',fish:'Fish seller',bread:'Baker',cloth:'Cloth merchant',pottery:'Potter',produce:'Greengrocer',
  garden:'Kitchen garden',glasshouse:'Growing frame',talk:'Conversation'}
const text=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const order=['ogmore','kenfig','raglan','dinefwr','coity','harlech','laugharne','carreg-cennen']
const ids=[...order,...Object.keys(cast).filter(id=>!order.includes(id)).sort()]
await mkdir(out,{recursive:true})
const stills=new Set(await readdir(out))
const cards=[]
let count=0
for(const id of ids){
  const [leadTitle,,,note]=cast[id]
  const {name,preview}=ruins.find(r=>r.id===id)
  const viewer='../'+(preview||'castles/ogmore/threejs/Ogmore.html')+'?explore=1'
  const views=subjects(id)
  count+=views.length
  const target=stills.has(id+'.webp')?plateKey(id):'daily-life'
  const image=stills.has(id+'.webp')?id+'.webp':id==='ogmore'?
    '../castles/ogmore/threejs/guide/ward.webp':'../assets/entrances/'+id+'-castle.webp'
  const before=stills.has(id+'.webp')&&stills.has(id+'-before.webp')?' data-before="'+id+'-before.webp"':''
  let subject
  const links=views.map(({key,kind,file,filters},i)=>{
    const number=views.slice(0,i).filter(v=>v.kind===kind).length
    const caption=views[i].caption??(kind==='delivery'?'Carry a load':kind==='craft'?(craft[id][0]==='smith'?'At the anvil':'At the counter'):
      key==='daily-portrait'?'Portrait':key==='daily-saddle'?'From the saddle':
      key==='daily-ride'?'Follow a rider':kind==='glasshouse'&&id==='chepstow'?'Greenhouse':
      labels[kind]+(number?' '+(number+1):''))
    if(key===target)subject=caption
    let plate=''
    if(file&&file!==id&&stills.has(file+'.webp')&&stills.has(file+'-before.webp')){
      plate=' data-still="'+file+'.webp" data-empty="'+file+'-before.webp"'
    }
    let title='',story=''
    if(filters.length){
      if(['rail','bridle','meeting','patrol','carter','welcome','exchange'].includes(kind)){
        title=views[i].label
        story=views[i].note
      }else if(kind==='portrait'){
        title=portraits[id][1]
        story=portraits[id][2]
      }else if(kind==='workshop'){
        title=guilds[id].title
        story=guilds[id].note
      }else if(kind==='mallet'){
        title=guilds[id].detail
        story=guilds[id].task
      }else if(kind==='passenger'){
        title=arrival[id].title
        story=arrival[id].note
      }else if(kind==='pot'){
        title=kitchens[id].detail
        story=kitchens[id].description
      }else if(kind==='kitchen'){
        title=kitchens[id].title
        story=kitchens[id].note
      }else if(kind==='hound'){
        title=hounds[id][0]
        story=hounds[id][1]
      }else if(kind==='falcon'){
        title=falconry[id][0]
        story=falconry[id][1]
      }else if(kind==='delivery'){
        title=duties[id][1]
        story=duties[id][2]
      }else if(kind==='craft'){
        title=craft[id][3]
        story=craft[id][4]
      }else if(key==='daily-saddle'){
        story='See the yard over the horse’s ears as you ride. Drag to leave the saddle or pause to look around.'
      }else if(i)story=work[id][kind]||''
      if(!i||!story){title=leadTitle;story=note}
      plate+=' data-feature="'+text(filters.join('|'))+'" data-title="'+text(title||caption)+'" data-note="'+text(story)+'"'
    }
    return '<a data-kind="'+kind+'"'+plate+' href="'+viewer+'#'+key+'">'+text(caption)+'</a>'
  })
  cards.push(`<article id="${id}">
    <section class="frame"><a class="photo" aria-label="${text(name)} · ${text(subject)}" href="${viewer}#${target}"><img loading="lazy" src="${image}"${before} alt=""></a>
    ${before?'<button type="button" class="compare" aria-label="Compare casts at '+text(name)+'" aria-haspopup="dialog">Compare</button>':''}</section>
    <div><small>${text(name)}</small><h2><a href="${viewer}#daily-life">${text(leadTitle)}</a></h2>
    <p>${text(note)}</p><nav aria-label="${text(name)} scenes">${links.join('')}</nav></div></article>`)
}
await writeFile(join(out,'index.html'),`<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Daily life · Beyond the Ruins</title><link rel="icon" href="../assets/gate.png">
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 5vw 60px;background:#0d211f;color:#f3e3bb;font:16px/1.5 system-ui;max-width:1600px}
header{display:flex;justify-content:space-between;align-items:center;padding:24px 0;border-bottom:1px solid #40534a}
header a{font:24px Georgia}header span,small{font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.14em;color:#d6b880}
h1,h2{font:normal clamp(38px,6vw,74px)/1.06 Georgia;margin:34px 0 12px}h2{font-size:clamp(24px,2vw,34px);margin:8px 0 10px}
p{max-width:70ch;margin:0 0 1em;color:#d4d9cf}a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:25px}
article{background:#182e29;border-radius:12px;overflow:hidden;box-shadow:0 5px 20px #08161233;display:flex;flex-direction:column}
article[hidden]{display:none}article>div{padding:20px;display:flex;flex-direction:column;flex:1}
.photo{display:block;aspect-ratio:2;overflow:hidden;background:#223f39}img{display:block;width:100%;height:100%;object-fit:cover}
nav,form{display:flex;flex-wrap:wrap;align-items:center;gap:8px}nav{margin-top:auto}
nav a,button{border-radius:24px;padding:7px 12px;border:1px solid #5c7165;background:none;color:inherit;font:500 14px system-ui}
form{margin:26px 0}button{padding:10px 16px;cursor:pointer}button[aria-pressed=true],nav a:hover{background:#edcf97;color:#172723;text-decoration:none}
button:hover{border-color:#edcf97}label{font-size:14px;display:flex;align-items:center;gap:6px;padding:9px 6px}input{accent-color:#e7c791}
:focus-visible{outline:3px solid white;outline-offset:-2px}@media(max-width:740px){header a{font-size:19px}header span{font-size:10px}body{padding:0 16px 50px}}
.intro{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:32px 0 12px}
h1{margin:0}#find{border:1px solid #61746b;color:#f5ecd4;background:#172e29;border-radius:24px;padding:11px 16px;font:16px system-ui;max-width:100%;color-scheme:dark}
#find::placeholder{color:#c2c9c4}nav a.match{box-shadow:inset 0 0 0 1px #edcf97;border-color:#edcf97}
.options{flex:1 0 100%;display:flex;align-items:center;flex-wrap:wrap;gap:0 10px}
.options label{padding-inline:0}
.options input{margin-left:0}
#results{margin:0 0 0 auto;font-size:15px}
#results:empty{display:none}
@media(max-width:740px){
  body>header{padding:12px 0}
  .intro{margin:16px 0 10px;gap:12px}
  h1{font-size:clamp(26px,8.5vw,36px)}
  #find{width:100%;padding:10px 14px}
  body>p{font-size:14px;line-height:1.42;margin-bottom:10px}
  .directions{display:none}
  form{margin:12px 0 6px;gap:5px}
  form button{padding:8px 10px;min-height:39px;font-size:13px}
  form label{min-height:40px;font-size:13px}
  #results{font-size:13px}
}
@media(max-width:380px){form button{padding-inline:7px}}
.frame{position:relative}.compare{position:absolute;right:12px;bottom:12px;background:#071c1aeb;padding:7px 14px;border-color:#d8bb80}
dialog{color:inherit;background:#172e29;border:1px solid #697e71;border-radius:14px;padding:0;width:min(93vw,900px);max-width:96vw;max-height:94dvh;overscroll-behavior:contain}
dialog::backdrop{background:#051514e6}body:has(dialog[open]){overflow:hidden}
dialog header,dialog footer{display:flex;gap:10px;align-items:center;padding:14px 20px}
dialog h2{font-size:clamp(21px,3.2vw,32px);margin:0}dialog button{flex-shrink:0;padding:10px 13px}
dialog footer{justify-content:space-between;flex-wrap:wrap}dialog a{padding:10px 16px;border-radius:24px;background:#edcf97;color:#142a26;font-weight:600}
#pair{position:relative;aspect-ratio:2;background:#0a1b17;isolation:isolate}
#pair img{position:absolute;inset:0;object-fit:contain}#pair img+img{clip-path:inset(0 0 0 var(--split))}
#pair span{position:absolute;top:10px;padding:5px 10px;border-radius:16px;background:#071c1aea;font-size:13px;pointer-events:none}
#pair .left{left:8px;max-width:22%;text-align:center}#pair .right{right:8px}
#pair::after{content:"↔";position:absolute;left:var(--split);top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;border-radius:50%;width:34px;height:34px;background:#f4da9f;color:#081916;font-size:23px;pointer-events:none;box-shadow:0 2px 7px #05151477}
#pair::before{content:"";position:absolute;z-index:1;left:var(--split);height:100%;width:2px;background:#f4da9f;pointer-events:none}
#pair::after{z-index:2}
#split{position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:ew-resize;appearance:none;background:transparent;touch-action:pan-y}
#split::-webkit-slider-thumb{appearance:none;background:transparent;width:1px;height:38px}
#split::-moz-range-thumb{width:1px;height:38px;background:transparent;border:0}
#split::-moz-range-track{background:transparent}
#instructions{font-size:14px;margin:10px auto 0;padding:0 14px;text-align:center}
@media(max-width:370px){dialog footer small{letter-spacing:0;font-size:11px}dialog footer button,dialog footer a{font-size:13px;padding:9px 7px}}
@media(max-width:550px){dialog header,dialog footer{padding:12px;gap:6px}dialog button,dialog a{font:500 14px system-ui;padding:10px}#pair span{font-size:11px;padding:4px 8px}#instructions{font-size:13px}}
/* Keep the controls beside the stills on a phone held sideways.
   Both images and the range control occupy the same 2:1 rectangle. */
@media (orientation:landscape) and (max-height:663px) and (min-width:540px){
  dialog[open]{display:grid;grid-template-columns:minmax(0,1fr) 204px;grid-template-rows:auto 1fr auto;width:min(96vw,calc(182dvh + 206px),1106px)}
  #pair{grid-column:1;grid-row:1/-1;align-self:center;width:100%}
  dialog header,dialog footer{padding:10px;gap:6px}
  dialog header{flex-direction:column-reverse;align-items:flex-start}
  dialog h2{font-size:20px;line-height:1.1}
  dialog button,dialog a{padding:9px 12px;font:500 14px system-ui}
  #instructions{align-self:center;padding:0 10px;margin:6px 0;font:13px/1.35 system-ui;text-align:left}
  #position{order:1}#visit{order:2}#pair span{font-size:12px;padding:5px 8px}
}
</style></head><body>
<header><a href="../">Beyond the Ruins</a><span>Local preview</span></header>
<div class="intro"><h1>Daily life at the castles</h1>
<input type="search" id="find" placeholder="Find a castle" aria-label="Find a castle" autocomplete="off"></div>
<p>Explore ${count} scenes across ${ids.length} castles. <span class="directions">Choose a scene to start at ground level, then use free flight to explore.</span> The people, their work and the glazed garden frames at Chepstow and Laugharne are imagined.</p>
<form aria-label="Find an activity">
${filters.map(([label,match])=>'<button type="button" aria-pressed="'+(!match)+'" data-match="'+match+'">'+text(label)+'</button>').join('')}
<div class="options">
<label><input id="lite" type="checkbox">Lightweight</label>
<label><input id="off" type="checkbox">Hide new scenes</label>
<p id="results" aria-live="polite"></p></div></form>
<main>${cards.join('')}</main>
<dialog aria-labelledby="comparison-title" aria-describedby="instructions">
<header><h2 id="comparison-title"></h2><button id="dismiss" type="button">Close</button></header>
<div id="pair" style="--split:26%">
  <div id="sheets"></div>
  <span class="left">Original cast</span><span class="right">Expanded cast</span>
  <input type="range" min="0" max="100" value="26" id="split" aria-label="Width of the original view" autofocus>
</div>
<p id="instructions">Drag the divider or use the arrow keys. Both views show the restored castle.</p>
<footer><button id="backward" type="button">Previous</button><small id="position"></small>
<button id="forward" type="button">Next</button><a id="visit">Explore in 3D</a></footer>
</dialog>
<script>
const find=document.querySelector('#find'),buttons=document.querySelectorAll('form button')
const simple=text=>text.toLowerCase().replaceAll('-',' ').trim()
const catalogue=[...document.querySelectorAll('article')].map(article=>{
  const photo=article.querySelector('.photo'),img=photo.firstElementChild
  const name=article.querySelector('small').textContent
  const title=article.querySelector('h2 a'),note=article.querySelector('p')
  const lead={still:img.src,empty:img.dataset.before,hash:photo.hash,
    title:title.textContent,note:note.textContent,label:photo.getAttribute('aria-label')}
  const links=[...article.querySelectorAll('nav a')]
  return {article,photo,img,name,title,note,lead,links}
})
function filter(){
  const query=simple(find.value)
  const button=document.querySelector('button[aria-pressed=true]')
  const tags=button.dataset.match.split(' ').filter(Boolean)
  const before=document.querySelector('#off').checked
  let count=0
  for(const {article,photo,img,name,title,note,lead,links} of catalogue){
    const active=tags.length?links.find(a=>a.dataset.feature?.split('|').includes(button.dataset.match)):null
    article.hidden=!simple(name+' '+article.id).includes(query)||!!tags.length&&!active
    if(!article.hidden)count++
    for(const link of links)link.classList.toggle('match',tags.includes(link.dataset.kind))
    // A partial capture keeps the original photograph and its link paired.
    // The heading always takes the reader straight to the selected scene.
    const shown=active?.dataset.still?active:null
    const source=shown?.dataset||lead
    const next=before&&source.empty?source.empty:source.still
    if(img.getAttribute('src')!==next)img.src=next
    photo.hash=shown?.hash||lead.hash
    photo.setAttribute('aria-label',shown?name+' · '+shown.textContent:lead.label)
    title.hash=active?.hash||'#daily-life'
    title.textContent=active?.dataset.title||lead.title
    note.textContent=active?.dataset.note||lead.note
  }
  document.querySelector('#results').textContent=!query&&!tags.length?'':count?count+(count===1?' castle':' castles'):'No matching castles. Choose All castles or try a shorter name.'
}
// Keep a local review link for the selected activity. Offline albums
// use the same controls without modifying their file addresses.
const activity=button=>simple(button.textContent).replaceAll(' ','-')
function choose(button){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
  if(!button.dataset.match)find.value=''
  filter()
}
for(const button of buttons)button.onclick=()=>{
  choose(button)
  if(location.protocol==='file:')return
  const link=new URL(location.href)
  if(button.dataset.match)link.searchParams.set('activity',activity(button))
  else link.searchParams.delete('activity')
  history.replaceState(null,'',link)
}
const initial=[...buttons].find(b=>activity(b)===new URL(location.href).searchParams.get('activity'))
if(initial)choose(initial)
find.oninput=filter
window.addEventListener('pageshow',update)
function update(){
  filter()
  for(const a of document.querySelectorAll('article a')){
    const u=new URL(a.href)
    for(const [key,value] of [['life','off'],['residents','lite'],['lite','1']]){
      if(document.querySelector(key==='life'?'#off':'#lite').checked)u.searchParams.set(key,value)
      else u.searchParams.delete(key)
    }
    a.href=u
  }
}
document.querySelector('form').onchange=update
update()
${await readFile(new URL('./comparison.js',import.meta.url),'utf8')}
</script></body></html>`)
console.log('Local daily life preview',out,count,'scenes')
