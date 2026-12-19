import {annotations,narrator} from './guide.js'
import plan from './Layout.json'

const listing='https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793'
const monument='https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en'
const stops=[
 {key:'entrance',view:2,fov:66,title:'Welcome to Ogmore',point:[-5,-9],
  intro:'It’s about 1280. You’re at the gate of the Chaworth family’s castle. Join the household as we cross the bridge, visit the hall and follow the river home.',
  story:'Picture a guard on the wall, servants carrying supplies and a cart waiting in the yard. We can place the family here in this period, though we don’t know who was at home on a particular day. By the early 1200s, a stone gateway stood beside the keep. An arrow slit in the tower overlooked the approach. A guard could watch a visitor cross the timber span, or deny entry by raising the last section. Watch the gate end of the deck as the outer end swings up.',
  evidence:'Cadw records surviving drawbridge supports. The 1974 guide describes steps into a hollow on the castle side, probably a pit for the inner end of the bridge. The opposite support may be much newer. The pivot, chains and weighted timber frame show one way the bridge could have worked.',
  source:listing,guide:'https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page=4'},
 {key:'ward',view:3,fov:73,title:'Inside the ward',point:[-5,5],
  intro:'Look up from the courtyard. The great stone tower began with just two storeys. By the time of this visit, it had grown a third.',
  story:'The keep was already standing here in the early 1100s, before the stone wall enclosed this yard. It was a home as well as a stronghold. On the first floor, carved columns framed a fireplace beneath a curved hood.',
  evidence:'A band of stone on the outer face marks the change in height. Patches of plaster still cling to the inside of the wall. The rooms and furnishings are much harder to recover.',
  source:listing},
 {key:'hall',view:4,title:'The great hall',point:[3,28],
  intro:'Imagine a table laid for the household. This long room backed straight onto the castle wall, with a doorway through to the river side.',
  story:'At about 21 metres long and only 7 metres wide, the hall stretched along the northern edge of the ward. Near one end, two doors faced one another. Someone coming in from the yard could walk across the hall and straight out through the castle defences.',
  evidence:'The low walls preserve the footprint and the doorways. The roof pitch, windows and bustle of a household gathering are our interpretation.',
  source:listing},
 {key:'cellar',view:19,fov:65,aim:-.62,title:'Above the cellar',point:[18,10],
  intro:'The stone cellar is older than the wall behind it. What stood upstairs is a puzzle. Was this a lodging, or a place to keep accounts?',
  story:'A flight of steps leads down under a stone vault. The passage narrows as it reaches the cellar. This substantial building stood inside the earlier earthwork by the late 1100s. Archaeologists have suggested both domestic rooms and an exchequer, where estate finances could be managed.',
  evidence:'The cellar survives. The timber upper floor is one possibility. In Advanced settings, switch off “Timber upper floor” to compare it with the masonry below.',
  source:monument},
 {key:'south',view:55,title:'The south range',point:[14,-10],
  intro:'Look just inside the wall. We’ve shown three rooms here, but was this building already standing in 1280?',
  story:'Plans often call this range the offices. In a medieval household that could mean rooms for service or supplies. A partition separated a small room at one end, and a short stretch of masonry connected the building to the curtain wall.',
  evidence:'The dashed line on the plan marks the less certain western partition. Similar stonework suggests an early date, but the plan also suggests the range may be later than 1280. Try “Foundations” or “Absent” under South range in Advanced settings to see the alternatives.',
  source:monument,plan:'https://www.peoplescollection.wales/items/575065'},
 {key:'defences',view:48,title:'The curtain wall',point:[19,-21],
  intro:'The ditch supplied more than a defence. As workers cut down into bedrock, they quarried the stone for the wall rising above them.',
  story:'In the early 1200s the builders levelled the bank of the old ringwork and deepened its ditch. Water from the river could now enter it. The new stone curtain followed the curve of the earlier enclosure in a series of short, straight lengths.',
  evidence:'Much of the wall stands lower today, with the greatest height surviving on the east. The walk along the top and the spacing of the battlements are inferred.',
  source:monument},
 {key:'turret',view:16,title:'The stair turret',point:[-16,1],
  intro:'Find the rounded tower on the side of the keep. Its staircase let the household reach the upper rooms without stepping outside.',
  story:'An earlier stair climbed the outside of the keep on the opposite face. When the tower grew taller, a new turret brought the stairs inside. It also housed a garderobe, a medieval latrine with an outlet into the ditch.',
  evidence:'A low arch at the foot of the turret marks the outlet. The doorway into the turret survives at the corner of the first-floor room. The upper stonework is reconstructed.',
  source:listing},
 {key:'stones',view:36,fov:49,aim:-3.1,title:'The stepping stones',point:[-42,26],
  intro:'Look back across the Ewenny. From here you can see why the castle stands on this bank, watching over a ford just upstream from the Ogmore.',
  story:'The river was both a defence and a route through the landscape. The crossing lies roughly half a kilometre above the meeting of the two rivers. With the castles at Coity and Newcastle, Ogmore helped guard the approaches to Glamorgan from the west.',
  evidence:'The stones still mark the crossing. Their exact positions and the water level on any particular medieval day are uncertain. From here you can fly along the river or return to the bridge.',
  source:'https://cadw.gov.wales/visit/places-to-visit/ogmore-castle'}
]

const $=id=>document.getElementById(id)
const number=i=>String(i+1).padStart(2,'0')
function drawPlan(){
 const points=arr=>arr.map(([x,y])=>[x,-y].join(',')).join(' ')
 const polygon=name=>'<polygon class="'+name+'" points="'+points(plan[name])+'"/>'
 $('plan').innerHTML='<path class="river" d="M-61 1 Q-32 -40 39 -46"/>'+
   ['outer','ward','bridge','gate','keep','cellar','hall'].map(polygon).join('')+
   '<path d="M7 11L20 5L23 11L10 17Z"/><polyline class="stones" points="'+points(plan.stones)+'"/>'
}

export function createTour(select){
 const dialog=$('explore'),body=document.body
 const voice=narrator($('listen'))
 const mark=annotations(point=>show(false,point))
 let index=0,guided=true
 const initial=stops.findIndex(s=>location.hash==='#tour-'+s.key)
 const resume=()=>go(index)
 function go(i,link=true){
  if(dialog.open)dialog.close()
  $('layers').open=false
  index=(i+stops.length)%stops.length
  guided=true
  const stop=stops[index]
  voice.visit(stop)
  if (link)history.replaceState(null,'','#tour-'+stop.key)
  $('stop').textContent='Stop '+number(index)+' / '+stops.length.toString().padStart(2,'0')
  $('title').textContent=stop.title
  $('intro').textContent=stop.intro
  for(const el of document.querySelectorAll('[data-stop]')){
   if(+el.dataset.stop===index)el.setAttribute('aria-current','step')
   else el.removeAttribute('aria-current')
  }
  $('advance').textContent=$('readNext').textContent=index===stops.length-1?'Finish tour':'Next stop'
  $('resume').textContent='Resume tour'
  body.dataset.stop=stop.key
  select(stop.view)
  mode(false)
 }
 function custom(view){
  guided=false
  delete body.dataset.stop
  $('resume').textContent='Guided tour'
  select(view)
  mode(false)
 }
 function mode(flying){
  $('fly').title=flying?(guided?'Return to the tour (F)':'Return to orbit (F)'):'Fly from here (F)'
  if(flying||!guided)voice.stop()
  body.dataset.mode=flying?'flight':guided?'tour':'view'
  $('guide').setAttribute('aria-pressed',String(guided&&!flying))
  $('guide').title=guided&&!flying?'Reset this stop':'Return to '+stops[index].title
  $('layers').open=false
 }
 function show(all,point=null,finish=false){
  $('endTour').hidden=!finish
  $('history').hidden=all||finish
  $('readNext').textContent=finish?'Tour again':index===stops.length-1?'Finish tour':'Next stop'
  if(finish)voice.stop()
  const s=stops[index]
  $('list').hidden=!all
  $('heading').textContent=all?'Tour stops':finish?'Back at the river':point?.title||s.title
  $('kicker').textContent=finish?'End of the tour':all?'Ogmore Castle':$('stop').textContent
  $('story').textContent=point?.text||s.story
  // A feature can have different evidence and links from the surrounding stop.
  const {evidence,source=listing,label,guide,plan:planUrl}=point?.reference??s
  $('evidence').textContent=evidence
  $('source').href=source
  $('source').textContent=label||(source===listing?'Cadw architectural listing ↗':source===monument?'Cadw monument record ↗':'Visit Ogmore with Cadw ↗')
  $('guideSource').hidden=!guide
  if(guide)$('guideSource').href=guide
  $('sourcePlan').hidden=!planUrl
  if(planUrl)$('sourcePlan').href=planUrl
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 drawPlan()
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
 $('all').onclick=()=>show(true)
 $('read').onclick=()=>show(false)
 $('guide').onclick=$('resume').onclick=resume
 $('close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 const next=()=>index===stops.length-1?show(false,null,true):go(index+1)
 $('later').onclick=next
 $('readNext').onclick=()=>$('endTour').hidden?next():go(0)
 $('earlier').onclick=()=>go(index-1)
 $('depart').onclick=()=>{dialog.close();$('fly').click()}

 return {
  start(view){if(initial>=0||view==null||view===2)go(Math.max(0,initial),false);else custom(view)},
  get active(){return guided},
  step(delta,current){if(guided)delta>0?next():go(index+delta);else custom(current+delta)},
  project(camera){mark(body.dataset.mode==='tour'?stops[index].key:'',camera)},
  // These lens adjustments belong only to the tour, including flight from a stop.
  get framing(){return guided?stops[index]:null},
  custom,mode,resume(){if(guided)resume()}
 }
}
