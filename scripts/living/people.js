import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {expression} from '../../castles/ogmore/threejs/src/expression.mjs'
import {portrait,skin} from '../../castles/ogmore/threejs/src/resident-materials.js'
import {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'
import {hinge} from '../../castles/ogmore/threejs/src/joints.js'
import {drape} from '../../castles/ogmore/threejs/src/drape.mjs'
import {costume,tongs} from './people-tailor.js'
import {stride} from './people-walk.js'
import {contact} from './people-contact.js'
import {cycle,strikes} from './forge-clock.mjs'
import {cooking} from './cook-motion.mjs'
import {passenger,travelling} from './passenger-motion.mjs'
import {equip,making,gripTurn} from './artisan-motion.mjs'
import {prepareHandler,handling} from './handler-motion.js'
import {mounting,watch,answer} from './rider-motion.js'
import {outfit,roadside} from './people-road.js'
import {portraitSources} from './portraits.mjs'
import {visitMarket} from './market-pose.mjs'
import {visitRoots} from './root-pose.mjs'
import {carterStance} from './root-step.mjs'
import {servicePose,offerPears,thumbPose,showSample} from './linen-pose.mjs'
import {linenPose} from './linen.mjs'
import {matchSkin,outline,shape,portraitLook,complexion,reactions} from './face-detail.js'

const {PI,sin,cos,min,max}=Math
const sources=new Map()

// When the practice viewer has already started a full guard, reuse its
// original, unposed face for a later background portrait. Each person
// still clones their own geometry and expression weights in fitFace.
export function sharePortrait(url,model){
  if(sources.has(url))return
  const face=model.then(({scene})=>scene.getObjectByName('Face'))
  sources.set(url,face)
  // A failed guard download must leave the cropped loader available.
  face.catch(()=>sources.delete(url))
}

// As in Coity and Newcastle, load only the cropped head from the existing
// asset URL. Never change the source geometry or the shared face maps.
function head(url){
  if(!sources.has(url)){
    const loader=new GLTFLoader().register(({json})=>({
      name:'LivingPortrait',
      beforeRoot(){
        const i=json.nodes.findIndex(n=>n.name==='Face')
        if(i<0)throw Error('No portrait in resident file')
        json.scenes=[{nodes:[i]}]
        json.scene=0
      }
    }))
    sources.set(url,loader.loadAsync(url).then(({scene})=>scene.getObjectByName('Face')))
  }
  return sources.get(url)
}

const wool=[0x465f53,0x813b30,0x90603e,0x5a6980,0x764344,0x946e32,0x365161,0x546446]
const braid=[0x482d27,0x614635,0x913e29,0x455153,0x2f413b,0x635537,0x713d39]
const hair=[0x422c21,0x79492d,0x543928,0x6a5239,0x9b7450]
const profiles=['guard','lookout','archer','bowman','sentry']
const dyes=[0x6b3145,0x385652,0x853425,0x614331,0x405472,0x955022,0x454050,0x675e36]
const headwear={
  mason:['coif','turned','bare','coif','felt','cap','bare','turned'],
  carpenter:['coif','bare','turned','felt'],
  cooper:['cap','turned','coif','felt','bare'],
  cook:['coif','felt','turned','cap'],
  falconer:['cap','hood','felt','turned'],
  archer:['hood','felt','turned','coif','bare'],
  scribe:['coif','turned','bare','hood','felt'],
  porter:['coif','hood','bare','felt','turned'],
  noble:['cap','band','felt','turned','bare'],
  pilgrim:['brim','brim','hood','brim','felt'],
  worker:['felt','bare','turned','hood','coif']
}

// Keep each company's main livery. Pick the hood, cap and facing
// independently so that the whole household need not wear gold.
function wardrobe(look,seed){
  if(look.armour||look.lady)return look
  const cloth=Math.imul(seed,0x9e3779b9)>>>0
  const hats=headwear[look.role]||headwear.worker
  if(look.role==='cooper'&&look.frill<.3)look.source='shepherd'
  if(look.role!=='gardener')look.hat=hats[(cloth>>>15)%hats.length]
  look.trim=dyes[(cloth>>>6)%dyes.length]
  look.felt=dyes[(cloth>>>9)%dyes.length]
  if(look.felt===look.trim)look.felt=look.coat
  look.crop=(cloth>>>12)%3
  look.beard=(cloth>>>4)%4
  if(look.beard===3&&look.source!=='walker')look.hair=0x64554b
  return look
}
export const occupations=['rider','knight','noble','lady','merchant','fishmonger','baker',
  'porter','groom','gardener','scribe','pilgrim','smith','archer','weaver','villager','falconer','cook','passenger',
  'mason','carpenter','cooper']

const craft=role=>role==='mason'||role==='carpenter'||role==='cooper'

function identity(role,seed,coat,trim){
  let state=2166136261
  for(const c of role+':'+seed)state=Math.imul(c.charCodeAt(0)^state,16777619)
  function rand(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const pick=a=>a[Math.floor(a.length*rand())]
  const mounted=role==='rider',armour=mounted||role==='knight'
  const rich=['lady','noble'].includes(role)
  const lady=['lady','weaver','baker'].includes(role)
    ||['villager','merchant','gardener','fishmonger','cook'].includes(role)&&rand()>.56
  const source=lady?'carrier':armour||role==='archer'||role==='noble'?'watchman':
    ['smith','pilgrim','fishmonger','scribe'].includes(role)?'shepherd':pick(['walker','walker','shepherd'])
  const hat=['gardener','pilgrim'].includes(role)?'brim':
    ['noble','merchant','scribe','archer'].includes(role)||rand()>.6?'cap':'bare'
  const apron=['smith','baker','fishmonger','merchant','weaver','cook'].includes(role)
  const grips=[['rider','knight','pilgrim','archer','groom','smith','weaver','scribe','fishmonger','falconer','cook'].includes(role),
    ['rider','smith','gardener','scribe','falconer'].includes(role)]
  const size=mounted||role==='smith'||role==='gardener'||role==='pilgrim'||role==='knight'||role==='falconer'||role==='cook'||craft(role)?1:
    (lady?.904:.949)+rand()*.067
  const visor=mounted
  const look=wardrobe({role,seed,source,mounted,armour,rich,lady,hat,apron,grips,size,visor,
    coat:coat??pick(wool),trim:trim??pick(braid),hair:pick(hair),skin:pick([0xb77d5b,0xc88d68,0xbc8062]),
    profile:pick(profiles),broad:lady?.94:role==='smith'?1.076:.965+.082*rand(),
    cut:rand(),step:(rand()-.5)*.117,phase:17*rand(),pace:.911+.161*rand(),
    jaw:(rand()-.5)*.18,depth:(rand()-.5)*.014,tone:.843+.157*rand(),
    fringe:rand(),collar:rand(),skinWarmth:rand(),frill:rand(),
    cheeks:rand()-.5,nose:rand()-.5,second:pick(profiles),blend:.16+.32*rand()},seed)
  outline(look)
  return look
}

// The eye centres of the four local heads are 176–182 mm above their
// neck origin before fitting. This neutral height is also a camera target.
const eyes=1.64
export function eyeLevel(role,seed){
  if(role==='passenger')return .805
  return eyes*identity(role,seed).size-(role==='rider'?.767:0)
}

// These portraits have smile and cheek controls but no speaking jaw.
// Fit a small lower-lip and chin movement to the fitted portrait only.
// The four lip seams sit at different heights in the local GLB meshes.
function speakingJaw(face,line){
  const p=face.geometry.attributes.position,delta=p.clone()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const weight=ease((line+.002-y)/.005)*ease((y-.031)/.035)
      *ease((z-.05)/.076)*ease((.065-Math.abs(x))/.044)
    delta.setXYZ(i,0,-.0061*weight,-.0013*weight)
  }
  delta.name='Speak'
  const index=face.morphTargetInfluences.length
  face.geometry.morphAttributes.position.push(delta)
  face.morphTargetDictionary.Speak=index
  face.morphTargetInfluences.push(0)
}

function fitFace(source,look,f,visit){
  const face=source.clone()
  face.geometry=source.geometry.clone()
  // The cropped GLB carries unit weights on every target, including
  // blinks and the four mutually exclusive watchman identities. Start
  // each private fit at rest before applying its chosen profiles.
  face.morphTargetInfluences.fill(0)
  if(look.partner||look.cook||look.seat||look.artisan||look.rider||look.road||look.service||look.linen||visit)speakingJaw(face,f.lip)
  if(look.lady)face.material=source.material.clone()
  else portrait(face,look.profile,portraitLook)
  if(look.source==='watchman'&&look.profile!==look.second){
    const keys=face.morphTargetDictionary,shape=face.morphTargetInfluences
    if(keys[look.profile]!==undefined)shape[keys[look.profile]]=1-look.blend
    if(keys[look.second]!==undefined)shape[keys[look.second]]=look.blend
  }
  shape(face,look,f)
  skin(face,look.armour||look.hat==='brim',residentLook)
  complexion(face,look.rider&&look.mounted&&!look.visor?{...look,armour:false}:look,f)
  face.position.set(0,0,0)
  face.scale.setScalar(.84)
  face.castShadow=face.receiveShadow=true
  const id=look.source==='watchman'?look.profile:look.source
  const motion=expression(face,id,residentLook.focus)
  return {face,animate:reactions(face,f,motion)}
}

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Both actors hear the same phrases. Their breaths, accents and blinks
// keep individual timing. No accumulated state, including across LOD swaps.
function exchange({partner,role,size},time,t,near){
  const {x,z,dy,beat=0,side,wares=Math.hypot(x,z)>1.72,mate,market}=partner
  const first=side>0,p=(time+beat)%18.8
  // A question and answer, a pause to inspect the goods, then two
  // shorter replies. A gesture leads each phrase and relaxes before it ends.
  const speech=first?
    cue(p,.54,.72,3.19,3.42)+cue(p,8.84,9.03,10.25,10.44)+cue(p,14.32,14.56,16.81,17):
    cue(p,3.95,4.11,6.76,6.95)+cue(p,11.09,11.28,13.24,13.39)
  const gesture=first?
    cue(p,.27,.97,1.88,3.37)+.63*cue(p,8.23,8.95,9.45,10.66)+.81*cue(p,14.13,14.91,16.12,17.4):
    .83*cue(p,3.61,4.43,5.72,6.64)+cue(p,10.78,11.66,12.91,13.69)
  const nod=first?
    cue(p,5.91,6.19,6.23,6.52)+.54*cue(p,6.49,6.67,6.69,6.94)+.76*cue(p,13.13,13.41,13.46,13.88):
    .72*cue(p,2.61,2.91,2.95,3.27)+cue(p,10.01,10.27,10.32,10.61)+.84*cue(p,16.61,16.9,16.97,17.29)
  // Look towards the work before motion reaches the shoulders. A buyer
  // follows the seller's gaze a little later. In the court a scribe may
  // check a roll, or the listener glance at a lifted hand.
  const paper=role==='scribe'
  const inspect=q=>cue(q,6.94,7.44,8.65,9.22)+.71*cue(q,14.65,15.26,15.72,16.49)
  const q=p-(first?0:.33)
  let study=inspect(q),glance=inspect(q+.17)
  const bearing=Math.atan2(x,z)
  const pitch=Math.atan2(eyes*size-dy,Math.hypot(x,z))
  let goods=wares?(first?.03:bearing*.49):paper?.01:bearing*.84
  let down=wares?(first?.71:.49):paper?.72:mate==='scribe'?.32:.216
  if(market){
    const [u,h,v]=market.subject
    // First see the sample the seller lifts, then follow the pointing
    // hand towards the actual stock. Eyes arrive before the chin.
    const show=t=>cue(t,.47,.96,first?1.26:1.87,first?1.79:2.41)
    study+=show(q)
    glance+=show(q+.17)
    const lifted=p<3.2&&market.kind!=='fish'
    if(lifted){
      goods=first?({cloth:-.23,bread:.11}[market.kind]??.36):Math.atan2(u-.09,v+.129)
      down=first?.46:Math.atan2(eyes*size-dy*.834,Math.hypot(u-.09,v+.129))
    }else{
      goods=Math.atan2(u,v)
      down=Math.atan2(eyes*size-h,Math.hypot(u,v))
    }
  }
  const turn=.83*(bearing+(goods-bearing)*study)+.018*sin(t*1.22)+.014*gesture*side
  const dip=.81*pitch+(.64*down-.81*pitch)*study+.137*nod+.012*sin(1.64*t)
    +.023*speech*sin(4.87*t)
  let gaze
  if(near){
    const blink=t%8.73
    const syllable=.46+.3*sin(21.5*t+.83*sin(7*t))+.18*cos(15*t)+.06*sin(37*t)
    const smile=first?cue(p,5.42,6.11,6.89,7.54):cue(p,15.63,16.28,17.4,18.19)
    gaze={
      yaw:(bearing+(goods-bearing)*glance-turn)/.34,
      down:(pitch+(down-pitch)*glance-dip+.041*nod)/.35,
      blink:max(cue(q,6.71,6.78,6.81,6.94),cue(blink,2.46,2.53,2.55,2.67),cue(blink,7.25,7.32,7.35,7.48)),
      lift:.085+.23*gesture+.11*nod+.079*smile,focus:.09+.21*glance+.093*nod,
      smile:.048+.19*smile+.061*gesture,speak:Math.max(0,syllable)*speech
    }
  }
  return {turn,dip,nod,gesture,study,gaze,p}
}

// A stall uses the same dialogue clock as a conversation in the court.
// The seller's first offer, the shared look at the stock and the buyer's
// second proposal have separate arcs. No goods change hands.
function bargain({role,cut,size,partner},pair,t,breath){
  const {side,market:{kind,subject}}=partner
  const {turn,dip,nod,gesture,study,gaze,p}=pair
  const [x,y,z]=subject
  const seller=side>0,delay=.22*cut
  const q=p-delay
  const present=cue(q,.19,.94,2.07,3.27)+.78*cue(q,13.96,14.81,16.07,17.47)
  const reach=cue(q,6.88,7.86,8.62,9.87)
  const ask=cue(q,3.37,4.33,5.09,6.37)
  const price=cue(q,10.51,11.63,12.58,13.69)
  const accent=cue(q,1.21,1.57,1.62,1.97)+cue(q,9.17,9.48,9.54,9.91)
  const reconsider=cue(q,4.77,5.48,5.88,6.55)+cue(q,11.39,11.83,12.09,12.67)
  const wave=sin(t*1.7)
  let lean=.01*breath+.034*study+.014*nod
  let roll=.015*sin(.81*t)+.022*side*nod
  let twist=.27*turn
  let left,right
  if(seller){
    const baker=kind==='bread',pot=kind==='pottery',weaver=kind==='cloth'
    // Tip forward before the hand opens, then ease back to listen.
    lean+=.084*present+(.166+.028*cut)*reach-.041*reconsider
    roll+=.036*reach-.042*present
    twist+=.065*present-.153*reach
    const lift=.19*present+.055*accent+.052*reach
    const forward=.192*present+.142*reach+.025*accent
    if(baker){
      // Both palms follow the underside of the same small loaf.
      const mid=.023+.082*present+.034*reach+.012*wave
      const h=1.074+lift+.032*reach+.01*breath
      const d=.277+forward+.064*reach
      left=[mid-.064,h,d,0,0,PI/2]
      right=[mid+.064,h,d,0,0,-PI/2]
    }else if(pot||kind==='produce'){
      // Roll the open bowl just enough to catch the light. Use the free
      // hand to single out a similar item in the basket or on the shelf.
      const yaw=-.54+.72*present+.37*reach+.061*wave
      right=[.149+.064*present+.044*reach,1.122+lift+.014*wave,.273+forward,
        (pot?.163:.084)*present-.041,yaw,-1.51+.069*wave]
      const h=Math.max(y+.162,pot?1.293:1.183)/size
      left=[-.168+(.098+.26*x)*reach-.142*gesture,1.028+(h-1.028)*reach+.174*gesture,
        .229+(Math.min(.579,z-.068)-.229)*reach+.122*gesture,
        .29-.207*reach-.43*gesture,.56-.198*reach-.42*gesture,.18+.81*gesture-.72*reach]
    }else{
      // Sweep a length from the bobbin. Keep the fish knife close to
      // the apron while the other hand points out the day's catch.
      left=weaver?[-.179+.073*present-.108*reach,1.083+lift+.036*present,.27+forward,
        .061-.334*present,.105+.15*present,-.282-.68*present+.336*reach]:
        [-.259-.024*present,1.001+.019*wave,.186+.022*reach,.12,-.17,.25]
      const spread=weaver?.22*present:.034*present
      const h=Math.max(y+(weaver?.135:.168),1.107)/size
      right=[.189+(x-.189)*reach+spread,1.015+(h-1.015)*reach+.172*present+.056*accent,
        .233+.346*reach+(weaver?.112:.203)*present+.077*accent,
        .33-.178*reach-.31*present,-.608+.327*reach+.49*present,.19+.633*reach-.92*present]
    }
  }else{
    // Pause over the goods before making a counteroffer. The hand
    // retracts a little, then comes out again to stress the reply.
    lean+=.124*reach+.069*ask+.082*price-.085*reconsider
    twist-=.173*ask+.106*price
    roll+=.052*reconsider-.034*ask+.031*reach
    const lift=.178*ask+.237*price+.041*reconsider+.011*wave
    const d=.228*ask+.187*price-.088*reconsider+.03*reach
    const coin=role==='merchant'||role==='noble'
    const lady=role==='lady'
    if(role==='porter'){
      // Keep the parcel in both hands and hitch it higher to answer.
      const h=.985+.016*wave+.056*ask+.093*price
      const u=.031*ask-.039*price
      const depth=.324+.052*reach-.031*price
      left=[u-.226,h,depth,-.31]
      right=[u+.226,h,depth,-.31]
      lean-=.071
    }else if(role==='gardener'){
      right=[.263,1.111,.198]
      left=[-.162+.134*ask-.097*price,1.015+lift,.24+d,
        .26-.23*ask-.37*price,.746-.386*price,.125-.39*ask+1.03*price]
      twist+=.253*ask+.174*price
    }else{
      if(role==='pilgrim')left=[-.341,1.13,.327]
      else if(role==='archer')left=[-.281,1.095+.017*wave,.229,.017*breath]
      else left=[-.171+.047*reconsider-.119*price,1.027+.111*price+.012*wave,
        .192+.143*price,.233-.274*price,.634-.436*price,.132+.95*price]
      right=[(lady?.088:.179)+(.089+.065*cut)*ask+.063*price-.035*reach,
        (coin?1.112:1.036)+lift,.251+d,coin?.044-.076*price:.26-.293*ask-.467*price,
        -.58+.747*ask+.509*price-.16*reconsider,coin?-1.41:.122+.384*ask-1.426*price]
    }
  }
  return {t,breath,turn,dip,lean,twist,roll,left,right,gaze}
}

// A smith works in sets of three with a longer inspection between them.
// These contacts share the forge's scene clock, independent of the seed.
function forge(t){
  const p=t%cycle
  let swing=.43,force=0
  for(const beat of strikes){
    const f=p-beat
    swing+=.57*cue(f,-.92,-.43,-.31,0)-.43*cue(f,-.29,0,.06,.42)
    force+=cue(f,-.28,0,.07,.41)
  }
  return {swing,force}
}

// The garden tools are authored from the palm down to their cutting
// edges. Start each stroke at the soil and solve back to both hands.
function cultivate(garden,time,t){
  const {sash,tall,dy=0,length,hook}=garden
  const p=time%11.6
  const reach=cue(p,.38,1.32,1.63,2.46)+cue(p,3.23,4.21,4.58,5.35)+cue(p,7.21,8.03,8.37,9.19)
  const press=cue(p,.96,1.55,2.46,3.04)+cue(p,3.94,4.46,5.36,6.05)+cue(p,7.81,8.32,9.2,9.95)
  const bend=cue(p,.04,1.27,5.59,6.89)+cue(p,7.02,7.96,9.68,10.98)
  const inspect=cue(p,5.41,6.18,6.63,7.44)+cue(p,9.28,10.1,10.57,11.37)
  const angle=sash?.205+.041*reach:.311+.153*reach+(tall?.084:0)
  const s=sin(angle),c=cos(angle)
  const x=sash?.12+.004*sin(t):.184+.008*sin(1.3*t)
  const z=sash?.783+.019*reach:(tall?.741:.654)+.125*reach
  const y=dy+.219+(1-press)*(sash?.123:.163)
  const right=[x,y+c*length-s*hook,z-s*length-c*hook,-angle]
  const brace=cue(p,.42,1.35,5.63,6.44)+cue(p,7.31,8.02,9.43,10.39)
  // At the low frame the free hand rests on the front timber. On the
  // open beds it grasps the handle 17 cm above the lower hand.
  const left=sash?[-.172,1.033+brace*(dy-.2225),.237+.245*brace,.32-.27*brace,.41*(1-brace),-1.49*brace]:
    [x,right[1]+.17*c,right[2]-.17*s,-angle]
  return {left,right,bend,lean:.213+(sash?.291:.414)*bend+.036*press,
    dip:.39+.456*bend+.242*inspect,turn:.148+.059*reach-.31*inspect,
    twist:-.103+.081*reach,roll:(sash?.021:-.042)*bend+.012*sin(t*.9)}
}

// Both boots stay planted. Move the pelvis back as the knees come
// forward, using the same two link lengths as a walking actor.
function crouch(T,bones,pose,lady){
  const drop=.016+.096*pose.bend,sit=.022+.063*pose.bend
  const v=(...p)=>new T.Vector3(...p)
  bones[0].position.set(0,-drop,-sit)
  for(const sign of [-1,1]){
    const x=sign*.103,i=sign<0?10:13
    const hip=v(x,.84-drop,-sit),ankle=v(x,.08,0)
    const knee=hinge(hip,ankle,.406,.366,v(.062*sign,0,1))
    const thigh=bones[i],calf=bones[i+1]
    thigh.quaternion.setFromUnitVectors(v(0,-.4,.019).normalize(),knee.clone().sub(hip).normalize())
    calf.quaternion.setFromUnitVectors(v(0,-.36,-.019).normalize(),ankle.clone().sub(knee).normalize())
    thigh.position.copy(hip).sub(v(x,.84,0).applyQuaternion(thigh.quaternion))
    calf.position.copy(ankle).sub(v(x,.08,0).applyQuaternion(calf.quaternion))
  }
  const hem=bones[9]
  hem.position.set(0,lady?-.014:-.38*drop,.034+(lady?.056:.037)*pose.bend)
  return {drop,sit}
}

// The visitor can find the moving basket without requiring its owner
// to have been drawn first. Passing both dyes preserves the seed draws
// of a walker dressed by company.js.
const waveAt=t=>.5-.5*cos(t*1.09)
const basketHeight=wave=>.98+.029*wave
export function porterLoad(seed){
  const {size,pace,phase}=identity('porter',seed,0,0)
  return {size,y:time=>basketHeight(waveAt(time*pace+phase))}
}

// Hand frames in metres, X then Y then Z rotation. Actor-local +Z is
// forwards. Aim the eyes before the head and transfer weight before reach.
function actions(look,time,near,route){
  const {role}=look,t=time*look.pace+look.phase
  const pair=look.partner&&exchange(look,time,t,near)
  const breath=sin(t*1.71),p=t%14.3
  if(look.service)return servicePose(t,breath,route?.visit)
  if(look.road)return {t,breath,...roadside(look,time,t,breath,route?.visit)}
  if(look.rider&&look.mounted)return {t,breath,...watch(look,time,t,route)}
  if(look.handler)return {t,breath,...handling(look,t,breath)}
  if(look.artisan)return {t,breath,...making(look,time,t)}
  if(look.seat)return {t,breath,...travelling(look,time,t,breath)}
  if(look.cook)return {t,breath,...cooking(look,time,t)}
  if(look.partner?.market)return bargain(look,pair,t,breath)
  if(look.garden)return {t,breath,...cultivate(look.garden,time,t)}
  const a=pair?.gesture??cue(p,1.41,2.32,3.49,4.63)
  const b=pair?(role==='merchant'||role==='noble' ? .53*pair.study : pair.gesture):
    cue(p,7.08,7.91,10.86,11.74)
  const nod=cue(p,2.39,2.76,2.84,3.22)+cue(p,8.12,8.53,8.6,8.93)
  const work=pair?.study??(.5-.5*cos(t*1.81)),wave=waveAt(t)
  let turn=.39*a-.31*b+.037*sin(.7*t),dip=.025+.107*nod+.03*sin(1.4*t)
  let lean=.012*breath,twist=.32*turn,roll=.017*sin(.81*t)
  let left=[-.242,.81+.024*wave,.114,1.26,.18],right=[.231,.829+.019*wave,.15,1.19,-.15]
  switch(role){
    case 'rider':
      left=[-.062,1.097,.34,-.17,.38]
      right=[.062,1.097,.34,-.17,-.38]
      lean+=.072+.013*sin(time*3.32)
      dip+=.086+.064*b
      break
    case 'knight':
    case 'pilgrim':
      left=[-.341,1.13,.327]
      right=[.151+.143*a,1.016+.211*a,.179+.218*a,.36-.57*a,-.76+.63*a]
      dip+=role==='pilgrim'?.176:.012
      break
    case 'archer':
      left=[-.321,1.095+.017*wave,.291,.058*breath]
      right=[.219-.126*b,.906+.378*b,.152+.073*b,.86-1.06*b,-.64]
      turn*=1.41
      break
    case 'smith':{
      const {swing,force}=forge(time)
      const {pitch,length}=tongs
      left=[-.135,.85+look.forgeDy+length*sin(pitch),.76-length*cos(pitch),pitch,0,PI/2]
      right=[.033+.191*swing,.932+look.forgeDy+.568*swing,.436-.163*swing,-1.06*swing,-.102,1.56]
      lean=.153+.173*force-.164*swing
      twist=.105*swing-.16*force
      turn=.058*work
      dip=.324+.168*force+.09*work
      break
    }
    case 'gardener':
      right=[.237,1.086,.179+.192*work,-.172]
      left=pair?[-.164-.043*a,1.04+.139*a,.203+.105*a,.32-.39*a,.83-.43*a]:
        [-.164,1.04,.203,.32,.83]
      lean+=.12+.161*work
      dip+=.246+.182*work
      turn*=.49
      break
    case 'groom':
      left=[-.262,.976,.18,.1,.25]
      right=[.21-.119*work,1.158+.138*wave,.402+.098*work,.08,-.44]
      lean+=.111*work
      dip+=.18*(1-b)
      break
    case 'falconer':
      left=[-.302,1.238+.022*wave,.355,0,0,0]
      right=[.105,1.015+.022*wave,.333,0,0,0]
      turn=-.56+.13*wave
      dip=.025+.063*wave
      break
    case 'porter':
      left=[-.226,basketHeight(wave),.332,-.31,0]
      right=[.226,basketHeight(wave),.332,-.31,0]
      lean-=.048
      dip+=.193*wave
      break
    case 'scribe':
      left=[-.147,1.146,.303,.14,.1]
      right=[.126-.058*wave,1.226+.13*a,.34+.025*work,.23,-.22,-.29]
      dip+=.336*(1-a)
      lean+=.088
      break
    case 'fishmonger':
    case 'weaver':
      left=[-.237,1.06+(pair&&role==='fishmonger'?.023:.156)*a,.309,.252,.19]
      right=[.162-.055*wave,1.12-.063*work,.359+.17*work,.58,-.29]
      if(pair){right[1]+=.15*a;right[2]+=.083*a;right[3]-=.66*a}
      lean+=.186*work
      dip+=.248*(1-a)
      break
    case 'baker':
      left=[.083,1.079,.228,.3,1.12]
      right=[-.082+.267*a,1.186+.064*a,.218+.193*a,.24-.44*a,-1.14+1.03*a]
      dip+=.104*wave
      break
    case 'lady':
      left=[-.051,1.031,.223,.13,.97]
      right=[.039+.129*b,1.075+.192*b,.221+.083*b,.22-.46*b,-.97+.39*b]
      break
    case 'merchant':
    case 'noble':
      left=[-.19-.1*b,1.009+.199*b,.208+.194*b,.39-.41*b,.77-.72*b]
      right=[.144+.057*wave,1.121+.164*a,.317+.186*a,.05,-.28,-1.34]
      // Tip the open hand a little towards the listener. The curled
      // fingertips still support the edge of the disc as the arm rises.
      if(role==='noble'&&look.partner?.portrait)right[3]=.22+.07*a
      lean+=.07*a
      dip+=.143*(1-a)
      break
    default:
      right=[.203-.105*b,.889+.431*b,.159+.156*b,.87-1.13*b,-.41-.21*b]
      dip+=.069*wave
  }
  if(pair){
    turn=pair.turn
    dip=pair.dip
    lean=.53*lean+.02*pair.gesture+.036*pair.study+.016*pair.nod
    twist=.31*turn+.037*pair.gesture*look.partner.side
    roll+=.036*look.partner.side*pair.nod
  }
  const pose={t,breath,turn,dip,lean,twist,roll,left,right,gaze:pair?.gaze}
  if(role==='falconer'&&route?.watch){
    const w=route.watch
    // Carry both fists together so the bird and the free end of each
    // leather stay fixed to the gloves while the keeper checks the grip.
    for(const hand of [left,right]){
      hand[0]-=.019*w.lift
      hand[1]+=.058*w.lift
      hand[2]+=.022*w.lift
    }
    pose.turn=w.turn+.042*sin(.91*t)
    pose.dip=w.dip+.024*breath
    pose.twist=.147*pose.turn
    pose.roll-=.036*w.focus
    if(near)pose.gaze={yaw:.44*w.turn,down:.63*w.dip,blink:w.blink,
      lift:.08+.29*w.follow,focus:.16+.35*w.focus,smile:.07+.11*w.lift,speak:0}
  }
  if(look.rider?.attendant)answer(look,pose,time)
  return pose
}

function articulate(T,look,{bones,clavicles},time,animate,near,route,shade){
  const pose=actions(look,time,!!animate,route)
  const walk=look.walking?stride(T,look,bones,pose,route):null
  if(walk&&route?.visit?.site==='kenfig')visitMarket(look,pose,route.visit,walk.lift)
  if(route?.visit?.site==='coity'){
    if(walk&&look.role==='porter')visitRoots(look,pose,route.visit,walk.lift)
    else if(look.role==='gardener')visitRoots(look,pose,route.visit,0)
  }
  if(route?.visit?.site==='chepstow'){
    if(look.linen)offerPears(pose,route.visit,walk.lift)
    else if(look.role==='merchant')showSample(pose,route.visit)
  }
  const riding=look.mounted?ease(Math.abs(route?.speed||0)/.46):0
  const hoof=2*PI*(route?.distance||0)/1.23
  if(riding){
    // Follow the two vertical impulses of stud.js while keeping both
    // hands on the reins. Counter the saddle's roll on each hind step.
    pose.roll-=.027*riding*sin(hoof)
    pose.twist+=.043*riding*cos(hoof-.24)
    pose.lean+=.029*riding*cos(2*hoof-.53)
    pose.dip-=.022*riding*cos(2*hoof-.51)
  }
  const {t,breath,turn,left,right}=pose
  if(pose.goods){
    bones[10].position.copy(pose.goods.position)
    bones[10].quaternion.copy(pose.goods.rotation)
  }
  const dip=pose.dip+(walk?.nod||0)
  const twist=pose.twist+(walk?.twist||0)
  const roll=pose.roll+(walk?.roll||0)
  const lean=pose.lean+(walk?.lean||0)
  const [,chest,skull]=bones
  const hem=bones[9]
  if(!near&&(walk||look.garden||look.artisan||look.stance)){
    hem.rotation.set(0,0,0)
    hem.position.set(0,0,0)
  }
  const lower=look.garden||look.artisan?crouch(T,bones,pose,look.lady):null
  chest.position.set(-.013*sin(.73*t)+(walk?.sway||0),1+.003*breath+(walk?.lift||0)
    -(lower?lower.drop+.058*lean:0),lower?-lower.sit:0)
  if(look.seat)chest.position.set(-.004*sin(.73*t),.166+.002*breath,0)
  chest.rotation.set(lean,twist,roll)
  chest.updateMatrix()
  skull.position.set(0,.49,0).applyMatrix4(chest.matrix)
  skull.rotation.set(dip,turn,.46*roll,'YXZ')
  animate?.(t,min(1,dip),turn,pose.gaze)
  if(near&&!look.seat){
    const cloth=drape(t,d=>({angle:twist,spin:.18*cos(.73*(t-d)),
      stride:walk?walk.weight*sin(2*PI*(walk.phase-d*(route?.speed||0))):
        riding*sin(hoof-d*2*PI*(route?.speed||0)/1.23)}),.71)
    hem.rotation.set(.033*cloth.left,-.12*twist,.009*cloth.right)
    hem.position.set(cloth.drag,lower?hem.position.y:0,.012*cloth.right+(lower?hem.position.z:0))
    if(look.mounted)hem.position.z-=riding*(look.rider?.019+.008*sin(2*hoof-.81):.081+.019*sin(2*hoof-.81))
  }
  if(walk){
    const [a,b]=walk.feet
    hem.position.x+=walk.sway*.58
    hem.position.y+=walk.lift*.46
    hem.position.z+=.41*max(0,a.knee.z-.096,b.knee.z-.096)
    hem.rotation.y+=.83*(a.knee.z-b.knee.z)
    shade.move(walk.feet)
  }
  const down=new T.Vector3(0,-1,0)
  const local=clavicles?chest.matrix.clone().invert():null
  for(const sign of [-1,1]){
    const i=sign<0?3:6,hand=bones[i+2]
    const [x,y,z,pitch=0,yaw=0,bank=0]=sign<0?left:right
    hand.position.set(x,y,z)
    hand.rotation.set(pitch,yaw,bank,'YXZ')
    if(sign<0&&look.garden&&!look.garden.sash)hand.rotateY(.975)
    if(sign>0&&look.artisan)hand.rotateY(gripTurn)
    const start=new T.Vector3(.18*look.broad*sign,.381,0).applyMatrix4(chest.matrix)
    const wrist=new T.Vector3(.013*sign,0,-.064).applyQuaternion(hand.quaternion)
    const end=wrist.clone().add(hand.position)
    const reach=end.clone().sub(start)
    if(reach.length()>.561){
      end.copy(start).add(reach.setLength(.561))
      hand.position.copy(end).sub(wrist)
    }
    if(clavicles){
      // Solve from the same grip as before, then move the shoulder under
      // the cloth. Use the wrist in torso space so a turn or lean alone
      // doesn't raise the sleeve. The translation keeps a pin's weighted
      // attachment to the underlying triangle exact, even on a coarse cut.
      const bone=bones[sign<0?10:11],p=bone.position.copy(end).applyMatrix4(local)
      const lift=ease((p.y-.031)/.232),reach=ease((p.z-.124)/.29)
      const load=look.mounted?(pose.gather||0)*(sign<0?1:.38):0
      p.set(-sign*.0035*reach,.016*lift+.003*reach+.006*load,.019*reach+.004*lift+.009*load)
        .applyQuaternion(chest.quaternion)
      start.add(p)
      p.add(chest.position)
      bone.quaternion.copy(chest.quaternion)
    }
    const elbow=hinge(start,end,.303,.259,new T.Vector3((look.seat?.353:.43)*sign,-1,-.61))
    const upper=bones[i],lower=bones[i+1]
    upper.position.copy(start)
    upper.quaternion.setFromUnitVectors(down,elbow.clone().sub(start).normalize())
    lower.quaternion.setFromUnitVectors(down,end.clone().sub(elbow).normalize())
    lower.position.set(0,.303,0).applyQuaternion(lower.quaternion).add(elbow)
  }
  // The lifted apple stays on the basket mesh. Follow the solved
  // carrier hand even during a turn or a return to the distance rig.
  if(look.service)thumbPose(T,bones,pose.open)
  if(look.linen)linenPose(bones,route?.visit?.site==='chepstow'?route.visit.lift:0)
  else if(walk&&bones[16]){
    const fruit=bones[16],palm=bones[5]
    fruit.position.copy(palm.position)
    fruit.quaternion.copy(palm.quaternion)
    const delta=route?.visit?.delta
    if(delta){
      fruit.position.x+=delta[0]
      fruit.position.y+=delta[1]
      fruit.position.z+=delta[2]
    }
  }
  if(look.stance)look.stance(bones,shade,route?.visit?.site==='coity'?route.visit.turn:0)
}

/** The host supplies the shared scene clock, visibility and near threshold.
 * +Z faces forward. Origin at the soles, saddle or passenger cushion. */
export function person(T,{role='merchant',seed=1,coat,trim,urls={},redraw=()=>{},register,lite=false,walking=false,partner,garden,forgeDy=0,duty,ground,cook,seat,artisan,handler,rider,road,service}={}){
  const look=identity(role,seed,coat,trim)
  if(service&&role==='villager'){
    Object.assign(look,{service:true,lady:false,source:'shepherd',hat:'turned',felt:0x813e32,apron:true,
      coat:0x334d6e,trim:0xc49a50,beard:0,crop:1,step:.036,size:1,broad:.964})
  }
  if(craft(role))equip(look,artisan)
  if(handler)prepareHandler(T,look,handler,ground)
  if(rider)mounting(T,look,rider)
  if(road)outfit(T,look,road)
  if(road?.id==='coity')look.stance=carterStance(T,look.size,ground)
  if(role==='passenger')passenger(look,seat,trim)
  if(role==='smith')look.forgeDy=forgeDy
  if(role==='cook'){
    look.cook={dy:0,...cook}
    // Stand with the left foot back, clear of the near hearth stones.
    look.step=.062+.01*look.cut
  }
  look.walking=walking&&!look.mounted&&!look.seat&&!look.artisan
  if(look.walking&&role==='porter'){
    look.duty=duty
    look.linen=duty?.site==='chepstow'&&duty.kind==='fruit'
  }
  if(partner&&!look.walking&&!look.mounted&&role!=='smith'){
    look.partner=partner
    if(partner.portrait){
      look.source=portraitSources[partner.portrait]?.[role]??look.source
      if(look.source==='watchman'&&look.profile===look.second){
        // Preserve the primary profile and blend. The offset skips
        // the primary without consuming another costume seed draw.
        const offset=1+seed%(profiles.length-1)
        look.second=profiles[(profiles.indexOf(look.profile)+offset)%profiles.length]
      }
    }
  }
  if(garden&&role==='gardener'&&!look.walking&&!partner){
    const sash=garden.kind==='glasshouse'&&!garden.tall
    look.garden={...garden,sash,length:.735,hook:sash?0:.046}
    if(garden.tall)look.hat='coif'
    else if(sash)look.hat='turned'
    look.grips[0]=!sash
    look.step=0
  }
  const group=new T.Group(),root=new T.Group()
  group.name='Household · '+role
  group.add(root)
  root.scale.setScalar(look.size)
  const shade=look.mounted||look.seat?null:contact(T,look,ground)
  if(look.mounted)root.position.y=-.767
  else if(shade)root.add(shade.mesh)
  // All role and site overrides have now selected the head.
  const traits=matchSkin(T,look)
  const far=costume(T,look,false,traits)
  shade?.fit(far.body)
  root.add(far.body)
  let close,animate,ready,lastTime,lastRig,lastRoute,lastExpression,wanted=false
  async function load(url,visit){
    try{
      const {face,animate:express}=fitFace(await head(url),look,traits,visit)
      close=costume(T,look,true)
      shade?.fit(close.body)
      close.bones[2].add(face)
      close.body.traverse(o=>{if(o.isMesh)o.layers.enable(3)})
      animate=express
      root.add(close.body)
      update(lastTime,wanted,lastRoute)
      // Ogmore registers existing descendants once on first sight. The
      // portrait now joins the moving pass and its uncached shadows too.
      register?.(close.body)
      redraw()
      return true
    }catch(error){
      console.warn('Using the distance costume for '+role,error)
      return false
    }
  }
  function update(t,near=true,route){
    wanted=near&&!lite
    const url=urls[look.source]||urls.walker
    if(wanted&&url&&!ready)ready=load(url,route?.visit?.site==='kenfig'||route?.visit?.site==='coity')
    const rig=wanted&&close?close:far
    if(close)close.body.visible=rig===close
    far.body.visible=rig===far
    const expression=rig===close?animate:near?far.respond:null
    if(lastTime===t&&lastRig===rig&&lastRoute===route&&lastExpression===expression)return
    if(!expression)far.respond?.()
    lastExpression=expression
    lastTime=t
    lastRig=rig
    lastRoute=route
    articulate(T,look,rig,t,expression,rig===close,route,shade)
  }
  update(0,false)
  function palm(out,right=false){
    group.updateMatrix()
    return out.copy(lastRig.bones[right?8:5].position).multiplyScalar(look.size)
      .add(root.position).applyMatrix4(group.matrix)
  }
  function toolPoint(out,right){
    const hand=lastRig.bones[right?8:5]
    group.updateMatrix()
    if(right)out.set(-look.artisan.face*cos(gripTurn),look.artisan.reach,-look.artisan.face*sin(gripTurn))
    else out.set(0,-look.artisan.grip,0)
    return out.applyQuaternion(hand.quaternion).add(hand.position).applyMatrix4(group.matrix)
  }
  const item={group,update,palm,get ready(){return ready}}
  if(look.artisan){
    item.striker=out=>toolPoint(out,true)
    item.tip=out=>toolPoint(out,false)
  }
  return item
}
