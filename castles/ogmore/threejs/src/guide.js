import {Vector3} from 'three'

// Local east, north and elevation in metres. Keep each annotation tied to a
// feature as the camera moves. Leave a clear view on the far side of a stop.
const features={
 entrance:[
  [-5.7,-9.2,10.4,'The lifting span','Watch the last section of the crossing when you raise the bridge. The stone supports survive, but the chains and pivot are a possible solution.'],
  [-8.7,-.6,19.8,'The keep windows','Deep recesses let light into the thick-walled tower. Imagine sitting in the window seat, looking out over the approach.',{
   evidence:'The surviving keep helps us place the windows. The view from a furnished seat is imagined.'
  }],
  [4,-12.8,13.8,'The parapet','The gaps let defenders look out while sheltering behind the stone. The spacing and height here are reconstructed.',{
   evidence:'Parts of the curtain wall survive, especially on the east. The wall walk and the pattern of the battlements are inferred.'
  }],
  [-5.6,-3.4,28.5,'The banner','How can a shield help date a manuscript? Patrick de Chaworth’s arms are number 149 in the Camden Roll. Patrick had just succeeded his brother, and another man whose shield appears there died in 1280. Those two lives help date the roll to within a few years.',{
   evidence:'The stripes and small birds follow the heraldry. We cannot tell whether a banner actually flew at Ogmore.',
   source:'https://searcharchives.bl.uk/catalog/040-004066384',label:'British Library · Camden Roll'
  }]
 ],
 ward:[[-2,5,19.7,'A taller tower','Look for the horizontal band below the top windows. Imagine hauling supplies into a dark basement through a trapdoor in the floor above. The ground-level doorway familiar to visitors today was probably a later addition.']],
 hall:[[3,24,12,'A place at the table','What might have been on a table here? Museum Wales holds a fragment of unglazed medieval pottery from Ogmore Castle, weighing just over 47 grams. We can put it at the castle, but we cannot place it in this particular room.',{
  evidence:'The angle and covering of the roof are interpretive. The potsherd gives us neither the menu nor a date for a meal.',
  source:'https://museum.wales/collections/online/object/b225df7e-370f-3868-b0e1-de4af98dd2a4/Medieval-pottery-vessel/',label:'Museum Wales · 34.745/24'
 }]],
 cellar:[[15,9,12,'Timber above stone','The vaulted cellar is real. Try hiding the timber upper floor in Advanced settings to see what the masonry alone tells us.']],
 south:[[14,-9,11,'Three rooms?','We show three rooms. Look for the smaller room at the north-east end. The position of the western partition is less certain.']],
 defences:[[16,-13,13.5,'The curtain','The change of direction follows the earlier earth bank. Below the wall, the quarried ditch could admit river water.']],
 turret:[[-13,6,18,'The stair','The projecting turret enclosed a stair. It also provided a place for a latrine over the ditch.']],
 stones:[[-39.5,19,4.7,'The crossing','The line of stones survived the decline of the castle. So did a surprising part of castle life. People were still coming to the courthouse in the outer yard in 1803, long after the great hall fell into ruin.',{
  evidence:'The castle was abandoned between the 1530s and 1631. The court continued to operate for at least another 170 years.',
  source:'https://coflein.gov.uk/en/sites/93019',label:'Royal Commission · Ogmore Castle'
 }]]
}

export function annotations(open){
 const layer=document.getElementById('points'),point=new Vector3(),direction=new Vector3()
 let last='',initial
 return (key,camera)=>{
  if(key!==last){
   last=key
   initial=camera.getWorldDirection(new Vector3())
   layer.replaceChildren(...(features[key]||[]).map(([x,y,z,title,detail,reference])=>{
    const b=document.createElement('button')
    b.title=title
    b.setAttribute('aria-label',title)
    b.setAttribute('aria-haspopup','dialog')
    b.onclick=()=>open({title,text:detail,reference})
    b.place=()=>point.set(x,z,-y).project(camera)
    return b
   }))
  }
  if(!key)return
  const turned=initial.dot(camera.getWorldDirection(direction))<.8
  const occupied=[]
  const top=document.querySelector('nav').getBoundingClientRect().bottom+20
  const era=document.getElementById('timeline').getBoundingClientRect()
  const bottom=document.querySelector('.narrative').getBoundingClientRect().top-16
  for(const b of layer.children){
   const p=b.place(),x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
   const overButton=x>era.left-20&&x<era.right+20&&y>era.top-20&&y<era.bottom+20
   b.hidden=overButton||turned||Math.abs(p.z)>1||x<20||x>innerWidth-20||y<top||y>bottom&&(innerWidth<=780||x<innerWidth*.39)||
    y>innerHeight-94||occupied.some(([u,v])=>Math.hypot(u-x,v-y)<40)
   if(!b.hidden){
    b.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
    occupied.push([x,y])
   }
  }
 }
}

// Narration is opt-in. A stop can supply a recording URL instead of speech.
export function narrator(...buttons){
 let enabled=false,current,clip,utterance
 function cancel(){
  clip?.pause()
  clip=null
  if(utterance){utterance=null;window.speechSynthesis.cancel()}
 }
 function updateButtons(label){
  for(const button of buttons){
   button.setAttribute('aria-pressed',String(enabled))
   button.textContent=label
  }
 }
 // Short utterances let device voices pause naturally and avoid long passages
 // being cut off. Ignore late events from a previous stop or a muted guide.
 function speak(sentences,index=0){
  const line=new SpeechSynthesisUtterance(sentences[index])
  utterance=line
  line.lang='en-GB'
  line.rate=.94
  line.onend=()=>{
   if(utterance!==line)return
   utterance=null
   if(index+1<sentences.length)speak(sentences,index+1)
  }
  line.onerror=()=>{if(utterance===line)failed()}
  window.speechSynthesis.speak(line)
 }
 function say(){
  cancel()
  updateButtons(enabled?'Mute guide':'Listen')
  if(!enabled)return
  if(current.audio){
   clip=new Audio(current.audio)
   const playing=clip
   clip.play().catch(()=>{if(playing===clip)failed()})
  }else if(window.speechSynthesis&&window.SpeechSynthesisUtterance){
   const text=current.title+'. '+current.intro+' '+current.story
   speak(text.split(/(?<=[.!?])\s+/))
  }else failed()
 }
 function failed(){
  enabled=false
  cancel()
  updateButtons('Audio unavailable')
 }
 for(const button of buttons)button.onclick=()=>{enabled=!enabled;say()}
 window.addEventListener('pagehide',cancel)
 return {pause:cancel,stop:()=>{enabled=false;say()},visit:s=>{current=s;say()}}
}
