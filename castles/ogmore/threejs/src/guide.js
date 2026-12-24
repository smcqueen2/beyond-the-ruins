import {Vector3} from 'three'

// Local east, north and elevation in metres. Keep each annotation tied to a
// feature as the camera moves. Leave a clear view on the far side of a stop.
const features={
 entrance:[
  [-5.7,-9.2,10.4,'The lifting span','Watch the last section of the crossing when you raise the bridge. The stone supports survive, but the chains and pivot are a possible solution.'],
  [-8.7,-.6,15,'The keep windows','Deep recesses let light into the thick-walled tower. Imagine sitting in the window seat, looking out over the approach.',{
   evidence:'The surviving keep helps us place the windows. The view from a furnished seat is imagined.'
  }],
  [4,-12.8,13.8,'The parapet','The gaps let defenders look out while sheltering behind the stone. The spacing and height here are reconstructed.',{
   evidence:'Parts of the curtain wall survive, especially on the east. The wall walk and the pattern of the battlements are inferred.'
  }],
  [-5.6,-3.4,28.5,'The banner','The stripes and small birds represent the arms of Patrick de Chaworth. We cannot tell whether a banner actually flew here.',{
   evidence:'The heraldry informed the design. The position of the flag and its presence here around 1280 are artistic choices.',
   source:'../../../ruin.html?castle=ogmore#historical-confidence',label:'Ogmore reconstruction notes'
  }]
 ],
 ward:[[-2,5,19.7,'A taller tower','Look for the horizontal band below the top windows. The extra floor changed the silhouette of the whole castle.']],
 hall:[[3,24,12,'The hall roof','The low walls give us the width of the room. The angle and covering of the roof are an interpretation.']],
 cellar:[[15,9,12,'Timber above stone','The vaulted cellar is real. Try hiding the timber upper floor in Advanced settings to see what the masonry alone tells us.']],
 south:[[14,-9,11,'Three rooms?','We show three rooms. Look for the smaller room at the north-east end. The position of the western partition is less certain.']],
 defences:[[16,-13,13.5,'The curtain','The change of direction follows the earlier earth bank. Below the wall, the quarried ditch could admit river water.']],
 turret:[[-13,6,18,'The stair','The projecting turret enclosed a stair. It also provided a place for a latrine over the ditch.']],
 stones:[[-43,19,4.7,'The crossing','Look along the line of stones. They trace a way across the river today, though their positions in 1280 are uncertain.']]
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
