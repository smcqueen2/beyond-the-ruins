import {annotations,narrator} from './guide.js'
import plan from './Layout.json'

const listing='https://cadwpublic-api.azurewebsites.net/reports/listedbuilding/FullReport?id=21793&lang=en'
const monument='https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2234&lang=en'
const crossing='https://cadwpublic-api.azurewebsites.net/reports/sam/FullReport?id=2875&lang=en'
const visit='https://cadw.gov.wales/visit/places-to-visit/ogmore-castle'
const coflein='https://coflein.gov.uk/en/sites/93019'
const landscape='https://heneb.org.uk/hcla/merthyr-mawr-kenfig-and-margam-burrows/ogmore/'
const guidePage=page=>'https://www.peoplescollection.wales/sites/default/files/chs02965OgmoreCastlehistory1974_0.pdf#page='+page

/** Keep each reference with the words the visitor will hear. */
const cite=(text,href)=>({text,href})
const stops=[
 {key:'entrance',view:2,fov:66,title:'Welcome to Ogmore',point:[-5,-9],
  intro:'You’re on the bridge at Ogmore Castle in South Wales. Imagine it’s the year 1280. Who decides whether you get through that gate?',
  story:[
   ['Look up at the tower beside the gate. A narrow ',cite('arrow slit overlooks the bridge',listing),'. Anyone watching from there could see you coming. Try raising the bridge. Only the last stretch of timber lifts, but that’s enough to leave you stranded.'],
   ['When the Norman lord ',cite('William de Londres',landscape),' founded Ogmore around 1100, the defences were earth and timber. The stone gateway came more than a century later.'],
   ['By the time of our visit, ',cite('Patrick de Chaworth',guidePage(2)),' held Ogmore. We know who owned the castle. Who was here to let you in is another matter. The people you’ll meet on this walk are imagined.']
  ],
  evidence:'The stone supports survive. Steps lead down into a hollow beside the gate. It may have been a pit for the inner end of the drawbridge. The chains and pivot show one way it could have worked.',
  source:listing,guide:guidePage(4)},
 {key:'ward',view:3,fov:73,title:'Inside the ward',point:[-5,5],
  intro:'We’re in the inner ward, the courtyard behind the gate. Turn back towards the keep, the great stone tower. Can you spot a line across the wall?',
  story:[
   ['That band of stone marks the top of the original two-storey building. Imagine taking away everything above it. You’re left with ',cite('one of the earliest stone keeps in Wales',coflein),'. Maurice, the son of William de Londres, may have built it early in the 1100s.'],
   ['We can be more certain about another building nearby. In 1141 Maurice founded ',cite('Ewenni Priory','https://cadw.gov.wales/visit/places-to-visit/ewenni-priory'),', a home for Benedictine monks.'],
   ['Here at Ogmore, the builders added a third storey in the early 1200s. The new room had its own fireplace, directly above the one below. Both fires shared ',cite('a single chimney',guidePage(5)),'.']
  ],
  evidence:'The west wall still stands about twelve and a half metres high. On its inner face, patches of plaster and the carved columns of the lower fireplace survive. The other walls are much lower today.',
  source:monument},
 {key:'hall',view:4,title:'The great hall',point:[3,28],
  intro:'Follow the long roof along the river side of the courtyard. This is the hall. Imagine carrying a dish of hot food from one end to the other.',
  story:[
   ['It’s ',cite('about 21 metres long',monument),', three times as long as it is wide. Would you have had to climb a flight of stairs with that dish?'],
   ['We’ve put the hall at ground level. The authors of ',cite('an earlier castle guide',guidePage(7)),' noticed how small the surviving windows were. They wondered if these walls belonged to cellars, with the hall upstairs.'],
   ['The hall dates from the early 1200s. Later that century, ',cite('Hawise de Londres',guidePage(2)),', who inherited Ogmore, married Patrick de Chaworth. Their son, also called Patrick, is the lord of our castle in 1280.']
  ],
  evidence:'Two doorways face each other near one end of the building. The low walls show how much space the hall occupied. Its height, roof and the household meal are our interpretation.',
  source:listing},
 {key:'cellar',view:19,fov:65,aim:-.62,title:'Above the cellar',point:[18,10],
  intro:'Across the yard, the steps down to the cellar tell us something surprising. The ground beneath our feet used to be lower.',
  story:[
   ['The cellar dates from the late 1100s. When builders raised the courtyard, they had to ',cite('add more steps',listing),' to reach the same door. The rooms above may have been living quarters, or a place to keep the estate accounts.'],
   ['Centuries later, someone built a kiln here to burn limestone. In 1929, workers clearing the kiln found ',cite('part of a sandstone cross','https://museum.wales/collections/online/object/4b776955-da00-35ad-a04c-9173c47a54e1/ECM-Ogmore-slab-cross-shaft/'),' built into its base.'],
   ['The ',cite('words carved into the stone',guidePage(8)),' tell us that a man named Arthmail gave a field to the church. The carving dates from around 1000 to 1050, well before the Normans built this castle.']
  ],
  evidence:'The reused stone cannot tell us where the cross first stood. The stone cellar survives. To compare the stonework with our guess at the rooms above, switch off “Timber upper floor” in Advanced settings.',
  source:monument},
 {key:'south',view:55,title:'The south range',point:[14,-10],
  intro:'Just inside the wall is a building with three rooms. If you’d stood here in 1280, you might have been looking at an empty patch of ground.',
  story:[
   ['Why put it here at all? One clue is the ',cite('shape of a doorway',guidePage(7)),'. Its rounded edge resembles one in the hall. The builders also used a similar hard white mortar. Perhaps they built both around the same time.'],
   ['But ',cite('Cadw’s monument record',monument),' places this building much later. If that date is right, the people we’ve just imagined eating in the hall would never have seen it.'],
   ['You can try both versions. In Advanced settings, find South range. Choose Foundations to see the outline, then Absent to clear the ground.']
  ],
  evidence:'The plan calls these rooms “Offices”. Their precise use is unknown. The dashed line marks the less certain western partition. The Foundations view is a slice through our model, so it includes that wall too.',
  source:monument,plan:'https://www.peoplescollection.wales/items/575065'},
 {key:'defences',view:48,title:'The curtain wall',point:[19,-21],
  intro:'Trace the wall around the courtyard. It bends in short, straight sections. Now follow the ditch below it. Where did all that rock go?',
  story:[
   ['You’re looking at it. In the early 1200s, builders cut deeper into the rock and used the stone to build the ',cite('curtain wall',monument),', the wall that enclosed the courtyard. Much of it follows the old earth bank.'],
   ['The deeper ditch let the tide in. Try High tide and watch water from the Ewenny fill the moat. On the river side there was ',cite('no need for a ditch',listing),'.'],
   ['Ogmore was one of ',cite('three castles guarding routes into Glamorgan',visit),' from Welsh-held lands to the west. Coity and Newcastle guarded approaches further inland. Here, the Normans could watch the lower river crossings.']
  ],
  evidence:'The original banks and ditches are still visible. Openings in walls across the ditch let water pass through. The model illustrates the tide. Its speed, depth and the spacing of the battlements are estimates.',
  source:monument},
 {key:'turret',view:16,title:'The stair turret',point:[-16,1],
  intro:'That rounded projection on the keep hides a spiral stair. Before it was built, you had to climb an outdoor stair on the other side.',
  story:[
   ['The new stair brought a small comfort. Partway up, you could turn off into a ',cite('garderobe',guidePage(5)),', a medieval toilet. A low arch down by the ditch marks the outlet.'],
   ['Now think back to the bridge. Across it lay a second yard, the outer bailey. Long after the castle fell into ruin, people still came to that yard to settle disputes.'],
   ['When Patrick de Chaworth died in the 1280s, his ',cite('infant daughter Maud',guidePage(2)),' inherited Ogmore. Through her marriage to Henry of Lancaster, the castle passed to the Lancaster family. It came to the Crown in 1399.'],
   ['Beyond the bridge, a ',cite('courthouse',coflein),' eventually stood over part of a lime kiln. Both came after 1280, so we’ve left them out of this view.']
  ],
  evidence:'The 1974 guide calls Maud by another form of her name, Matilda. It dates her marriage to 1297, while Cadw gives 1298. Cadw dates the outer yard kiln to around 1300. It was separate from the much later one in the cellar.',
  source:listing},
 {key:'stones',view:36,fov:49,aim:-3.1,title:'The stepping stones',point:[-42,26],
  intro:'Look back across the River Ewenny. Why choose a wide stretch of water for a crossing? Here the river spreads out, slows down and runs shallow.',
  story:[
   ['The ',cite('41 stepping stones',crossing),' stretch about 35 metres across the river. The line probably dates back to the Middle Ages, though people have altered it since.'],
   ['Beyond the walls was a village. Before Owain Glyndŵr’s uprising began in 1400, ',cite('records of the settlement',landscape),' tell us of 22 tenants and 27 cottages. Afterwards, only six tenants remained.'],
   ['The ',cite('castle was still in use in the 1530s',listing),', but by 1631 it had long been falling into ruin. People still came here for the ',cite('local court until 1803',coflein),'. In 1928 the ruins passed into ',cite('state care',guidePage(2)),'.'],
   ['We started on a bridge that could stop people in their tracks. We finish beside a line of stones laid to help them on their way. Both tell us why this place mattered.']
  ],
  evidence:'The stones mark a ford, a shallow crossing about half a kilometre from where the Ewenny meets the Ogmore. The model cannot show the exact position of each stone in 1280. Cadw advises visitors against crossing on the stones today.',
  source:visit}
]

// The introduction shares the gate camera without renumbering the historic stops.
const opening={
 key:'ruins',view:stops[0].view,fov:stops[0].fov,title:'Ogmore Castle today',
 intro:'Look beside the gateway. One wall of the keep still towers over the ditch. Inside the castle, low stone walls trace the outline of the great hall, long since open to the sky.',
 story:[['The timber drawbridge has gone, but its ',cite('stone supports',listing),' survive. Keep your eye on the gap as we travel back to around 1280.']],
 evidence:'This model suggests the shape of the surviving walls. Their broken edges are approximate, and the landscape is the one used for the medieval reconstruction.',
 source:listing
}

const $=id=>document.getElementById(id)
/** Render linked words as ordinary text for device narration. */
function transcript(story){
 return story.map(parts=>parts.map(part=>part.text??part).join('')).join(' ')
}

/** Build the reading view without inserting HTML from the tour copy. */
function showStory(stop,point){
 const paragraphs=point?[[point.text]]:[[stop.intro],...stop.story]
 $('story').replaceChildren(...paragraphs.map(parts=>{
  const paragraph=document.createElement('p')
  for(const part of parts){
   if(typeof part==='string'){
    paragraph.append(part)
   }else{
    const link=document.createElement('a')
    link.href=part.href
    link.textContent=part.text
    link.target='_blank'
    link.rel='noopener noreferrer'
    paragraph.append(link)
   }
  }
  return paragraph
 }))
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

export function createTour(select,era){
 const dialog=$('explore'),body=document.body
 const voice=narrator($('listen'),$('readListen'))
 const mark=annotations(point=>show(false,point))
 let index=-1,guided=true
 const currentStop=()=>stops[index]??opening
 const nextLabel=()=>index===-1?'Step beyond the ruins':index===stops.length-1?'Finish tour':'Next stop'
 const initial=stops.findIndex(s=>location.hash==='#tour-'+s.key)
 const resume=()=>go(index)
 function go(i,link=true){
  if(dialog.open)dialog.close()
  $('layers').open=false
  index=i
  guided=true
  const stop=currentStop()
  voice.visit({...stop,story:transcript(stop.story)})
  if (link)history.replaceState(null,'','#tour-'+stop.key)
  $('stop').textContent=index===-1?'Introduction':'Stop '+number(index)+' / '+stops.length.toString().padStart(2,'0')
  $('title').textContent=stop.title
  $('intro').textContent=stop.intro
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
  $('guide').title=guided&&!flying?'Reset this stop':'Return to '+currentStop().title
  $('layers').open=false
 }
 function show(all,point=null,finish=false){
  $('endTour').hidden=!finish
  $('history').hidden=all||finish
  $('readNext').textContent=finish?'Tour again':nextLabel()
  if(finish)voice.stop()
  const s=currentStop()
  $('list').hidden=!all
  $('heading').textContent=all?'Tour stops':finish?'Back at the river':point?.title||s.title
  $('kicker').textContent=finish?'End of the tour':all?'Ogmore Castle':$('stop').textContent
  if(!all&&!finish)showStory(s,point)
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
 $('all').onclick=()=>show(true)
 $('read').onclick=()=>show(false)
 $('guide').onclick=$('resume').onclick=resume
 $('close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 function next(){
  if(index===stops.length-1){show(false,null,true);return}
  if(index!==-1){go(index+1);return}
  dialog.close()
  $('layers').open=false
  voice.pause()
  era.rebuild(()=>go(0))
 }
 const previous=()=>{if(index>=0)go(index-1)}
 $('later').onclick=next
 $('readNext').onclick=()=>$('endTour').hidden?next():go(-1)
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
  project(camera){mark(body.dataset.mode==='tour'?currentStop().key:'',camera)},
  // These lens adjustments belong only to the tour, including flight from a stop.
  get framing(){return guided?currentStop():null},
  custom,mode,resume(){if(guided)resume()}
 }
}
