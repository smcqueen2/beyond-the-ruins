// Local-only jump list, written after staging. No effect on production.
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {filters,plateKey,subjects} from './plates.mjs'
import {work} from './work.mjs'
import {portraits} from './portraits.mjs'
import {cast} from './cast.mjs'
import {falconry} from './falconry.mjs'
import {duties} from './duties.mjs'
import {craft} from './craft.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue')
const pages=join(root,'_build/pages')
const out=join(pages,'life')
const labels={falcon:'Falconer',poultry:'Farmyard birds',pack:'Packhorse',mount:'Mounted knight',carriage:'Carriage',cart:'Horse and cart',stable:'Horses at the rails',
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
    const caption=kind==='delivery'?'Carry a load':kind==='craft'?(craft[id][0]==='smith'?'At the anvil':'At the counter'):
      key==='daily-portrait'?'Portrait':key==='daily-saddle'?'From the saddle':
      key==='daily-ride'?'Follow a rider':kind==='glasshouse'&&id==='chepstow'?'Greenhouse':
      labels[kind]+(number?' '+(number+1):'')
    if(key===target)subject=caption
    let plate=''
    if(file&&file!==id&&stills.has(file+'.webp')&&stills.has(file+'-before.webp')){
      plate=' data-still="'+file+'.webp" data-empty="'+file+'-before.webp"'
    }
    let title='',story=''
    if(filters.length){
      if(kind==='portrait'){
        title=portraits[id][1]
        story=portraits[id][2]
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
      }else if(key==='daily-ride'){
        story='Watch a mounted rider make a circuit of the yard, slow to a halt and set off again.'
      }else if(i)story=work[id][kind]||''
      if(!i||!story){title=leadTitle;story=note}
      plate+=' data-feature="'+text(filters.join('|'))+'" data-title="'+text(title||caption)+'" data-note="'+text(story)+'"'
    }
    return '<a data-kind="'+kind+'"'+plate+' href="'+viewer+'#'+key+'">'+text(caption)+'</a>'
  })
  cards.push(`<article id="${id}">
    <a class="photo" aria-label="${text(name)} · ${text(subject)}" href="${viewer}#${target}"><img loading="lazy" src="${image}"${before} alt=""></a>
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
button:hover{border-color:#edcf97}label{font-size:14px;display:flex;align-items:center;gap:6px;padding:9px 6px}input{accent-color:#e7c791}label:first-of-type{margin-left:auto}
:focus-visible{outline:3px solid white;outline-offset:-2px}@media(max-width:740px){header a{font-size:19px}header span{font-size:10px}label:first-of-type{margin-left:0}body{padding:0 16px 50px}}
.intro{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:32px 0 12px}
h1{margin:0}#find{border:1px solid #61746b;color:#f5ecd4;background:#172e29;border-radius:24px;padding:11px 16px;font:16px system-ui;max-width:100%;color-scheme:dark}
#find::placeholder{color:#c2c9c4}nav a.match{box-shadow:inset 0 0 0 1px #edcf97;border-color:#edcf97}
#results:empty{display:none}@media(max-width:740px){#find{width:100%}form{margin:15px 0}.intro{margin-top:22px}button{padding:9px 12px}header{padding:17px 0}}
</style></head><body>
<header><a href="../">Beyond the Ruins</a><span>Local preview</span></header>
<div class="intro"><h1>Daily life at the castles</h1>
<input type="search" id="find" placeholder="Find a castle" aria-label="Find a castle" autocomplete="off"></div>
<p>Visit ${count} scenes across ${ids.length} castles. Choose a scene to start at ground level, then use free flight to explore. Use the activity filters to see each household at work. The cast, costumes, work and equipment are imagined. The greenhouse at Chepstow and growing frame at Laugharne are creative additions.</p>
<form aria-label="Find an activity">
${filters.map(([label,match])=>'<button type="button" aria-pressed="'+(!match)+'" data-match="'+match+'">'+text(label)+'</button>').join('')}
<label><input id="lite" type="checkbox">Lightweight</label>
<label><input id="off" type="checkbox">Hide new scenes</label></form>
<p id="results" aria-live="polite"></p>
<main>${cards.join('')}</main>
<script>
const find=document.querySelector('#find'),buttons=document.querySelectorAll('button')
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
for(const button of buttons)button.onclick=()=>{
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
  if(!button.dataset.match)find.value=''
  filter()
}
find.oninput=filter
window.addEventListener('pageshow',filter)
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
</script></body></html>`)
console.log('Local daily life preview',out,count,'scenes')
