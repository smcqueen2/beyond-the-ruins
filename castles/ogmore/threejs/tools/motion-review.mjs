import fs from 'node:fs'
const read=(t,g)=>JSON.parse(fs.readFileSync('reports/'+t+'-'+g+'.json'))
fs.mkdirSync('review/motion',{recursive:true})
const chips=['nv','intel']
const views=['South range','Inner ward','River crossing']
const names=['GeForce GTX 970M','Intel HD Graphics 4600']
function board(g,i){
 const a=read('prior',g),b=read('steady',g)
 const crops=[a,b].map((r,j)=>{
  const src=r.tag+'-'+g+'-detail.png'
  fs.copyFileSync('work/'+src,'review/motion/'+src)
  const d=r.held
  return '<figure><img width="536" height="280" alt="'+(j?'Current':'Earlier')+' view of the south range windows" src="review/motion/'+src+'"><figcaption>'+(j?'Steady motion':'Previous release')+' &nbsp; · &nbsp; '+d.width+' × '+d.height+'</figcaption></figure>'
 }).join('')
 const row=(x,j)=>{
  const y=b.rows[j]
  return '<tr><td>'+views[j]+'</td><td>'+x.fps.toFixed(1)+'</td><td>'+y.fps.toFixed(1)+'</td><td>'+Math.round((1-y.triangles/x.triangles)*100)+'% fewer</td></tr>'
 }
 return '<section id="'+g+'" '+(i?'hidden':'')+'><div class="pair">'+crops+'</div><p>While holding the camera still in travel mode, the average change in the masonry crop between frames was <b>'+mean(a.drift)+' → '+mean(b.drift)+'</b> levels out of 255. Lower means less shimmer.</p><table><thead><tr><th>Orbit path</th><th>Prior FPS</th><th>New FPS</th><th>Triangles</th></tr></thead><tbody>'+a.rows.map(row).join('')+'</tbody></table><p>During rotation the drawing buffer changed from '+a.rows[0].width+' × '+a.rows[0].height+' in the earlier build to '+b.rows[0].width+' × '+b.rows[0].height+' in this one.</p></section>'
}
function mean(arr){return (arr.reduce((s,x)=>s+x,0)/arr.length).toFixed(2)}
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ogmore Castle · Camera motion</title>
<style>
*{box-sizing:border-box}body{width:min(1090px,93vw);margin:34px auto 50px;background:#101917;color:#f5edde;font:15px/1.55 'Segoe UI',sans-serif}
header,nav,.pair{display:flex;gap:16px;align-items:center;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid #36443f;padding-bottom:16px}
small{letter-spacing:.19em;text-transform:uppercase;font-size:11px;color:#edd09c}h1{font:normal clamp(33px,4vw,48px)/1.2 Georgia,serif;letter-spacing:-.035em;margin:3px 0}
a,b{color:#edd09c}a{text-decoration:none}a:hover{text-decoration:underline}nav{gap:8px}button,.launch{font:inherit;padding:8px 14px;color:#f5edde;background:#1f2b27;border:1px solid #56645e;border-radius:6px;cursor:pointer}button[aria-pressed=true],.launch{background:#edd09c;color:#19221f}
figure{margin:15px 0 0;flex:1}img{display:block;max-width:100%;height:auto;border-radius:6px}figcaption{margin-top:6px;color:#edd09c}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:9px;border-bottom:1px solid #36443f}th:first-child,td:first-child{text-align:left}th{color:#edd09c;font-weight:500}p,details{max-width:94ch;color:#c8d2cc}summary{cursor:pointer;color:#edd09c}
@media(max-width:740px){.pair{display:block}body{margin-top:16px}button,td,th{font-size:13px;padding:6px 4px}}
</style></head><body><header><div><small>Ogmore Castle · Motion study</small><h1>Turning the camera</h1></div><nav><a href="Review.html">Gallery</a><a class="launch" href="Ogmore.html?stats=1#offices">Orbit the courtyard ↗</a><a class="launch" href="Ogmore.html?stats=1&amp;fly=1#breeze">Fly by the river ↗</a></nav></header>
<p>Compare the same window detail with the mouse button held down. These are crops of the live viewer at the same display size. Choose a graphics card to see its measurements.</p>
<nav>${chips.map((g,i)=>'<button aria-pressed="'+!i+'" data-gpu="'+g+'">'+names[i]+'</button>').join('')}</nav>
${chips.map(board).join('')}
<p>Use <b>Details → Motion size</b> for a different resolution. Press <b>P</b> to show the graphics card and frame rate. On Windows, Launch-Ogmore.cmd requests the faster GPU. Pause and release the camera to see the full still render.</p>
<details><summary>How we measured</summary><p>Windows, headless Edge, WebGL 2 and a 1440 × 810 viewport. Each warm orbit follows the same horizontal sine sweep for 4.5 seconds. FPS counts rendered frames over wall time. Triangles are median submissions, including active secondary passes. The drift score averages five consecutive RGB root-mean-square differences across a static 910 × 305 crop, with no timing reads during image collection. Neither measurement predicts performance on other hardware.</p><a href="Performance.md">Implementation and raw data</a></details>
<script>
const buttons=[...document.querySelectorAll('button')]
function show(){
 const id=location.hash==='#intel'?'intel':'nv'
 for(const b of buttons){
  const on=b.dataset.gpu===id
  b.setAttribute('aria-pressed',on)
  document.getElementById(b.dataset.gpu).hidden=!on
 }
}
for(const b of buttons)b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.gpu);show()}
window.onhashchange=show
show()
</script></body></html>`
fs.writeFileSync('Motion.html',html)
