// Local-only jump list, written after staging. No effect on production.
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {plateKey} from './plates.mjs'
import {cast} from './cast.mjs'
import {errands} from './errands.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue')
const pages=join(root,'_build/pages')
const out=join(pages,'life')
const labels={poultry:'Farmyard birds',pack:'Packhorse',mount:'Mounted knight',carriage:'Carriage',cart:'Horse and cart',stable:'Horses at the rails',
  smith:'Forge',fish:'Fish seller',bread:'Baker',cloth:'Cloth merchant',pottery:'Potter',produce:'Greengrocer',
  garden:'Kitchen garden',glasshouse:'Growing frame',talk:'Conversation'}
const text=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const order=['ogmore','kenfig','raglan','dinefwr','coity','harlech','laugharne','carreg-cennen']
const ids=[...order,...Object.keys(cast).filter(id=>!order.includes(id)).sort()]
await mkdir(out,{recursive:true})
const stills=new Set(await readdir(out))
const cards=[]
for(const id of ids){
  const [title,, ,note,...plan]=cast[id]
  const {name,preview}=ruins.find(r=>r.id===id)
  const viewer='../'+(preview||'castles/ogmore/threejs/Ogmore.html')+'?explore=1'
  const anchor=(i,label,cls='')=>'<a class="'+cls+'" href="'+viewer+'#daily-life'+(i?'-'+(i+1):'')+'">'+text(label)+'</a>'
  const kinds=plan.map(([line])=>line.split(':')[0])
  const tags=[...kinds,...errands[id].map(([role])=>role)]
  const ride=tags.includes('rider')?'<a href="'+viewer+'#daily-ride">Follow a rider</a>':''
  const image=stills.has(id+'.webp')?id+'.webp':id==='ogmore'?
    '../castles/ogmore/threejs/guide/ward.webp':'../assets/entrances/'+id+'-castle.webp'
  const target=stills.has(id+'.webp')?plateKey(id):'daily-life'
  const subject=target==='daily-ride'?'Follow a rider':labels[kinds[Number(target.split('-')[2]||1)-1]]
  cards.push(`<article data-tags="${tags.join(' ')}">
    <a class="photo" aria-label="${text(name)} · ${text(subject)}" href="${viewer}#${target}"><img loading="lazy" src="${image}" alt=""></a>
    <div><small>${text(name)}</small><h2>${anchor(0,title)}</h2>
    <p>${text(note)}</p><nav aria-label="${text(name)} scenes">${kinds.map((k,i)=>anchor(i,(id==='chepstow'&&k==='glasshouse'?'Greenhouse':labels[k])+(kinds.indexOf(k)===i?'':' '+(1+kinds.slice(0,i).filter(x=>x===k).length)))).join('')}<a href="${viewer}#daily-portrait">Portrait</a>${ride}</nav></div></article>`)
}
const count=ids.reduce((n,id)=>n+cast[id].length-4+1+Number(errands[id].some(([role])=>role==='rider')),0)
await writeFile(join(out,'index.html'),`<!doctype html><html lang="en-GB"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Daily life · Beyond the Ruins</title><link rel="icon" href="../assets/gate.png">
<style>
*{box-sizing:border-box}body{margin:auto;padding:0 5vw 60px;background:#0d211f;color:#f3e3bb;font:16px/1.5 system-ui;max-width:1600px}
header{display:flex;justify-content:space-between;align-items:center;padding:24px 0;border-bottom:1px solid #40534a}
header a{font:24px Georgia}header span,small{font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.14em;color:#d6b880}
h1,h2{font:normal clamp(38px,6vw,74px)/1.06 Georgia;margin:34px 0 12px}h2{font-size:clamp(24px,2vw,34px);margin:8px 0 10px}
p{max-width:70ch;margin:0 0 1em;color:#d4d9cf}a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:25px}
article{background:#182e29;border-radius:12px;overflow:hidden;box-shadow:0 5px 20px #08161233;display:flex;flex-direction:column}
article[hidden]{display:none}article>div{padding:20px;display:flex;flex-direction:column;flex:1}
.photo{display:block;aspect-ratio:2;overflow:hidden;background:#223f39}img{display:block;width:100%;height:100%;object-fit:cover}
nav,form{display:flex;flex-wrap:wrap;align-items:center;gap:8px}nav{margin-top:auto}
nav a,button{border-radius:24px;padding:7px 12px;border:1px solid #5c7165;background:none;color:inherit;font:500 14px system-ui}
form{margin:26px 0}button{padding:10px 16px;cursor:pointer}button[aria-pressed=true],nav a:hover{background:#edcf97;color:#172723;text-decoration:none}
button:hover{border-color:#edcf97}label{font-size:14px;display:flex;align-items:center;gap:6px;padding:9px 6px}input{accent-color:#e7c791}label:first-of-type{margin-left:auto}
:focus-visible{outline:3px solid white;outline-offset:-2px}@media(max-width:740px){header a{font-size:19px}header span{font-size:10px}label:first-of-type{margin-left:0}body{padding:0 16px 50px}}
</style></head><body>
<header><a href="../">Beyond the Ruins</a><span>Local preview</span></header>
<h1>Daily life at the castles</h1>
<p>Visit ${count} scenes across ${ids.length} castles. Choose a scene to start at ground level, then use free flight to explore. The cast, costumes, work and equipment are imagined. The greenhouse at Chepstow and growing frame at Laugharne are creative additions.</p>
<form aria-label="Find an activity">
<button type="button" aria-pressed="true" data-match="">All castles</button>
<button type="button" aria-pressed="false" data-match="mount rider">Knights</button>
<button type="button" aria-pressed="false" data-match="stable">Stables</button>
<button type="button" aria-pressed="false" data-match="rider">Riding</button>
<button type="button" aria-pressed="false" data-match="cart carriage">Carts and carriages</button>
<button type="button" aria-pressed="false" data-match="bread pottery fish cloth produce smith">Trades</button>
<button type="button" aria-pressed="false" data-match="garden glasshouse">Gardens</button>
<button type="button" aria-pressed="false" data-match="poultry">Farmyard birds</button>
<label><input id="lite" type="checkbox">Lightweight</label>
<label><input id="off" type="checkbox">Hide new scenes</label></form>
<main>${cards.join('')}</main>
<script>
for(const button of document.querySelectorAll('button'))button.onclick=()=>{
  for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button))
  for(const a of document.querySelectorAll('article'))a.hidden=!!button.dataset.match&&!button.dataset.match.split(' ').some(t=>a.dataset.tags.split(' ').includes(t))
}
function update(){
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
