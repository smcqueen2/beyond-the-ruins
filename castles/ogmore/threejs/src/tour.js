import {annotations} from './guide.js'
import {opening,stops} from './stories.js'
import {listing,monument,linkTitle} from './citations.js'
import {listening} from './listening.js'
import {chapters} from './reading.js'
import {tourEra} from '../../../../scripts/tour-era.js'
import {tourActions} from '../../../../scripts/tour-actions.js'
import plan from './Layout.json'

const $=id=>document.getElementById(id)
// Use the same markup in the reading pane and transcript. Text stays plain
// for narration and a reference opens without losing the current viewpoint.
function inline(part){
 if(typeof part==='string')return part
 const link=document.createElement('a')
 link.href=part.href
 link.textContent=part.text
 link.title=linkTitle(part.href)
 link.target='_blank'
 link.rel='noopener noreferrer'
 return link
}
function paragraph(parts){
 const p=document.createElement('p')
 p.append(...parts.map(inline))
 return p
}
function showStory(stop,point){
 const paragraphs=point?[[point.text]]:[[stop.intro],...stop.story]
 $('story').replaceChildren(...paragraphs.map(paragraph))
 $('readListen').hidden=Boolean(point)
}

const number=i=>String(i+1).padStart(2,'0')
function drawPlan(){
 const points=arr=>arr.map(([x,y])=>[x,-y].join(',')).join(' ')
 const polygon=name=>'<polygon class="'+name+'" points="'+points(plan[name])+'"/>'
 $('plan').innerHTML='<path class="river" d="M-61 1 Q-32 -40 39 -46"/>'+
   ['outer','ward','bridge','gate','keep','cellar','hall'].map(polygon).join('')+
   '<path d="M7 11L20 5L23 11L10 17Z"/><polyline class="stones" points="'+points(plan.stones)+'"/>'
}

export function createTour(select,era,walk,onTour,walkSound){
 const dialog=$('explore'),body=document.body
 const voice=listening(()=>{if(index<stops.length-1)next()},walkSound)
 const mark=annotations(point=>show(false,point))
 const comparison=tourEra($('timeline'),era.compare,{after:$('title'),entry:TOUR_HOUSEHOLD,pause:voice.pause})
 let index=-1,guided=true
 const currentStop=()=>stops[index]??opening
 const chapter=$('chapter'),expand=$('expand')
 function updateFade(){
  chapter.classList.toggle('more',chapter.scrollHeight-chapter.scrollTop>chapter.clientHeight+2)
 }
 chapter.addEventListener('scroll',updateFade,{passive:true})
 new ResizeObserver(updateFade).observe(chapter)
 new ResizeObserver(([entry])=>{
  chapter.style.setProperty('--invitation',Math.ceil(entry.contentRect.height)+22+'px')
 }).observe($('intro'))
 function enlarge(on){
  expand.setAttribute('aria-expanded',String(on))
  expand.querySelector('span').textContent=on?'Show castle':'Expand'
 }
 expand.onclick=()=>enlarge(expand.getAttribute('aria-expanded')!=='true')
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!dialog.open&&!walk.active&&body.dataset.mode==='tour')enlarge(false)
 })
 const nextLabel=()=>index===-1?'Step beyond the ruins':index===stops.length-1?'Finish tour':'Next stop'
 const initial=stops.findIndex(s=>location.hash==='#tour-'+s.key)
 const resume=()=>go(index)
 function leaveEra(){
  comparison.hide()
  era.reset()
 }
 function enterEra(){
  if(!guided){leaveEra();return}
  if(index===-1)era.show()
  else era.reset()
  comparison.show(index===-1,index===-1?next:undefined,index===0)
 }
 function go(i,link=true){
  if(dialog.open)dialog.close()
  $('layers').open=false
  index=i
  guided=true
  const stop=currentStop()
  if (link)history.replaceState(null,'','#tour-'+stop.key)
  $('stop').textContent=index===-1?'Introduction':'Stop '+number(index)+' / '+stops.length.toString().padStart(2,'0')
  $('title').textContent=stop.title
  const [lead,...paragraphs]=chapters[stop.key].paragraphs
  $('intro').replaceChildren(...lead.map(inline))
  $('copy').replaceChildren(...paragraphs.map(paragraph))
  $('book').href=$('allChapters').href='Guide.html#'+stop.key
  chapter.scrollTop=0
  requestAnimationFrame(updateFade)
  for(const el of document.querySelectorAll('button[data-stop]')){
   if(+el.dataset.stop===index)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
  }
  $('earlier').hidden=index===-1
  $('advance').textContent=nextLabel()
  $('later').title=nextLabel()+' (→)'
  $('resume').textContent='Resume tour'
  body.dataset.stop=stop.key
  select(stop.view)
  mode(false)
  voice.visit(stop)
 }
 function custom(view){
  guided=false
  delete body.dataset.stop
  $('resume').textContent='Guided tour'
  select(view)
  mode(false)
 }
 function mode(flying){
  if(flying)leaveEra()
  $('fly').title=flying?(guided?'Return to the tour (F)':'Return to orbit (F)'):'Fly from here (F)'
  if(flying||!guided)voice.stop()
  body.dataset.mode=flying?'flight':guided?'tour':'view'
  if(guided&&!flying)onTour()
  $('guide').setAttribute('aria-pressed',String(guided&&!flying))
  $('guide').title=guided&&!flying?'Reset this stop':'Return to '+currentStop().title
  $('layers').open=false
 }
 const actions=tourActions({explore:()=>$('fly').click(),replay:()=>go(-1)})
 $('endTour').append(actions)
 function show(all,point=null,finish=false){
  $('endTour').hidden=!finish
  $('history').hidden=all||finish
  $('readNext').textContent=nextLabel()
  if(finish)voice.stop()
  const s=currentStop()
  $('list').hidden=!all
  $('heading').textContent=all?'Tour stops':finish?'Back at the river':point?.title||s.title
  $('kicker').textContent=finish?'End of the tour':all?'Ogmore Castle':$('stop').textContent
  if(!all&&!finish)showStory(s,point)
  // A feature can have different evidence and links from the surrounding stop.
  const {evidence,notes,source=listing,label,guide,reading,plan:planUrl}=point?.reference??s
  $('evidence').replaceChildren(...(notes??[evidence]).map(inline))
  $('source').href=source
  $('source').textContent=label||(source===listing?'Cadw architectural listing ↗':source===monument?'Cadw monument record ↗':'Visit Ogmore with Cadw ↗')
  $('guideSource').hidden=!guide
  if(guide){
   $('guideSource').href=guide
   $('guideSource').textContent='1974 guide, p. '+guide.split('#page=')[1]+' ↗'
  }
  $('extraSources').replaceChildren(...(reading??[]).map(([name,href])=>inline({text:name+' ↗',href})))
  voice.highlight()
  $('sourcePlan').hidden=!planUrl
  if(planUrl)$('sourcePlan').href=planUrl
  // Finish can also be selected from the already open reading panel.
  if(!dialog.open)dialog.showModal()
  else if(finish)actions.querySelector('a').focus()
  if(!finish)dialog.scrollTop=0
 }
 drawPlan()
 const introButton=document.createElement('button')
 introButton.dataset.stop=-1
 introButton.textContent=opening.title
 introButton.onclick=()=>go(-1)
 $('stops').append(introButton)
 for(const [i,s] of stops.entries()){
  for(const id of ['bars','stops','markers']){
   const b=document.createElement('button')
   b.dataset.stop=i
   b.setAttribute('aria-label',number(i)+' '+s.title)
   b.title=s.title
   b.onclick=()=>go(i)
   if(id==='stops'){
    const n=document.createElement('span')
    n.textContent=number(i)
    b.append(n,s.title)
   }else if(id==='markers'){
    b.style.left=(s.point[0]+57)+'%'
    b.style.top=(52-s.point[1])+'%'
    b.textContent=i+1
    b.tabIndex=-1
   }
   $(id).append(b)
  }
 }
 $('stops').append($('allChapters'))
 $('all').onclick=()=>show(true)
 $('read').onclick=()=>show(false)
 $('guide').onclick=$('resume').onclick=resume
 $('close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 function travel(to){
  if(walk.active)return
  if(dialog.open)dialog.close()
  $('layers').open=false
  leaveEra()
  voice.depart(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  walk.play(currentStop(),stops[to],()=>go(to))
 }
 function next(){
  if(index===stops.length-1){show(false,null,true);return}
  if(index!==-1){travel(index+1);return}
  dialog.close()
  $('layers').open=false
  voice.depart(false)
  comparison.hide()
  era.rebuild(()=>go(0))
 }
 const previous=()=>{if(index>0)travel(index-1);else if(index===0)go(-1)}
 $('later').onclick=next
 $('readNext').onclick=next
 $('earlier').onclick=previous
 $('depart').onclick=()=>{dialog.close();$('fly').click()}

 return {
  start(view){
   if(initial>=0)go(initial,false)
   else if(view==null||view===opening.view){
    const intro=['','#entrance','#ruins','#tour-ruins'].includes(location.hash)
    go(intro&&new URLSearchParams(location.search).get('fly')!=='1'?-1:0,false)
   }else custom(view)
  },
  get active(){return guided},
  step(delta,current){if(guided)delta>0?next():previous();else custom(current+delta)},
  project(camera){mark(body.dataset.mode==='tour'&&!walk.active?currentStop().key:'',camera)},
  // These lens adjustments belong only to the tour, including flight from a stop.
  get framing(){return guided?currentStop():null},
  custom,mode,enterEra,leaveEra,resume(){if(guided)resume()}
 }
}
