// Run resident-review.mjs in both modes before assembling this offline pair.
import {copyFile,readFile,writeFile} from 'node:fs/promises'

const roles=[
 ['walker','Ward walker','Russet wool and a belt pouch. Watch the hem as his leading knee rises.',{ward:'At rest',stride:'In stride',turn:'Turning back'}],
 ['carrier','Basket carrier','A linen apron and a pale hood. Follow both hands as the basket touches down.',{basket:'At the stall',lower:'Lowering',ground:'On the ground',lift:'Lifting'}],
 ['shepherd','Shepherd','Ochre wool and a banded hood. The shepherd pauses by the flock before turning back.',{return:'Returning',pasture:'On the bank',flock:'Beside the flock'}]
]
const images={}
for(const [,,,views] of roles){
 for(const key in views){
  images[key]=await Promise.all(['full','lite'].map(async mode=>
   'data:image/webp;base64,'+(await readFile('work/people-'+mode+'/'+key+'.webp')).toString('base64')))
 }
}
const notice=await readFile('WATCHMAN-LICENSE.txt','utf8')
const html=`<!doctype html>
<!-- ${notice} -->
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The household at Ogmore · Beyond the Ruins</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#14211f;color:#fff8e8;font:16px/1.45 system-ui,sans-serif}
main{max-width:1160px;margin:auto;padding:clamp(12px,2.2vw,30px)}
header,nav,footer,section{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
small{color:#edca87;text-transform:uppercase;font-weight:600;letter-spacing:.15em;font-size:.72rem}
h1{font:normal clamp(28px,4vw,48px)/1.04 Georgia,serif;margin:10px 0 18px}
a{color:#f5d393;text-underline-offset:.26em}
button{background:transparent;color:inherit;font:inherit;border:1px solid #6a8076;border-radius:5px;min-height:42px;padding:7px 14px;cursor:pointer}
button:hover{border-color:#f1d191}
button[aria-pressed=true]{color:#14211f;background:#f5dfa9;border-color:#f5dfa9}
nav,section{gap:6px;justify-content:flex-start}
figure{margin:14px 0;position:relative;background:#0e1915}
img{width:100%;aspect-ratio:16/9;display:block}
figcaption{position:absolute;top:12px;left:12px;font-size:.82rem;background:#14211fde;border-radius:3px;padding:5px 10px}
p{flex:1;min-width:min(100%,290px);color:#d1ddd8;margin:0}
footer{border-top:1px solid #53645c;padding:15px 0;margin-top:16px;font-size:.87rem;color:#b3c7bc}
@media(max-width:560px){button{padding:6px 8px;font-size:14px}figcaption{top:5px;left:5px;font-size:.69rem;padding:3px 6px}}
</style>
<main>
<small>Beyond the Ruins &nbsp; / &nbsp; Ogmore Castle &nbsp; · &nbsp; c. 1280</small>
<header><h1>The castle household</h1><a id="visit">Open in 3D →</a></header>
<header><nav id="roles" aria-label="Resident"></nav><nav id="modes" aria-label="Detail level"></nav></header>
<figure><img id="frame" alt=""><figcaption id="label"></figcaption></figure>
<header><section id="views"></section><p id="note"></p></header>
<footer><span>Original clothing and movement · Faces adapted from Microsoft Rocketbox</span><a href="Ogmore-residents.html?residents=full">Start the tour</a></footer>
</main>
<script>
const roles=${JSON.stringify(roles)},images=${JSON.stringify(images)}
const $=id=>document.getElementById(id)
let role=0,mode=0,shot=0
function buttons(id,labels,current,change){
 const target=$(id)
 if(target.childElementCount!==labels.length){
  target.replaceChildren(...labels.map((_,i)=>{
   const b=document.createElement('button')
   b.onclick=()=>{change(i);show()}
   return b
  }))
 }
 labels.forEach((name,i)=>{
  const b=target.children[i]
  b.textContent=name
  b.setAttribute('aria-pressed',String(i===current))
 })
}
function show(){
 const [id,name,note,views]=roles[role],key=Object.keys(views)[shot]
 const labels=['Detailed','Lightweight']
 buttons('roles',roles.map(r=>r[1]),role,i=>{role=i;shot=0})
 buttons('modes',labels,mode,i=>mode=i)
 buttons('views',Object.values(views),shot,i=>shot=i)
 $('frame').src=images[key][mode]
 $('frame').alt=[name,views[key],labels[mode]].join(' · ')
 $('label').textContent=labels[mode]
 $('note').textContent=note
 $('visit').href='Ogmore-residents.html?residents=full#'+id
}
show()
</script></html>`
await writeFile('work/Residents.html',html)
await copyFile('Ogmore.html','work/Ogmore-residents.html')
