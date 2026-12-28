import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {expression} from '../../castles/ogmore/threejs/src/expression.mjs'
import {portrait,skin} from '../../castles/ogmore/threejs/src/resident-materials.js'
import {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'
import {hinge} from '../../castles/ogmore/threejs/src/joints.js'
import {drape} from '../../castles/ogmore/threejs/src/drape.mjs'
import {costume} from './people-tailor.js'
import {stride} from './people-walk.js'

const {PI,sin,cos,min,max}=Math
const sources=new Map()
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
  'porter','groom','gardener','scribe','pilgrim','smith','archer','weaver','villager']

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
    ||['villager','merchant','gardener','fishmonger'].includes(role)&&rand()>.56
  const source=lady?'carrier':armour||role==='archer'||role==='noble'?'watchman':
    ['smith','pilgrim','fishmonger','scribe'].includes(role)?'shepherd':pick(['walker','walker','shepherd'])
  const hat=['gardener','pilgrim'].includes(role)?'brim':
    ['noble','merchant','scribe','archer'].includes(role)||rand()>.6?'cap':'bare'
  const apron=['smith','baker','fishmonger','merchant','weaver'].includes(role)
  const grips=[['rider','knight','pilgrim','archer','groom','smith','weaver','scribe','fishmonger'].includes(role),
    ['rider','smith','gardener','scribe'].includes(role)]
  const size=mounted||role==='smith'||role==='gardener'||role==='pilgrim'||role==='knight'?1:
    (lady?.904:.949)+rand()*.067
  const visor=mounted
  return wardrobe({role,source,mounted,armour,rich,lady,hat,apron,grips,size,visor,
    coat:coat??pick(wool),trim:trim??pick(braid),hair:pick(hair),skin:pick([0xb77d5b,0xc88d68,0xbc8062]),
    profile:pick(profiles),broad:lady?.94:role==='smith'?1.076:.965+.082*rand(),
    cut:rand(),step:(rand()-.5)*.117,phase:17*rand(),pace:.911+.161*rand(),
    jaw:(rand()-.5)*.18,depth:(rand()-.5)*.014,tone:.843+.157*rand(),
    fringe:rand(),collar:rand(),skinWarmth:rand(),frill:rand(),
    cheeks:rand()-.5,nose:rand()-.5,second:pick(profiles),blend:.16+.32*rand()},seed)
}

// The eye centres of the four local heads are 176–182 mm above their
// neck origin before fitting. This neutral height is also a camera target.
const eyes=1.64
export function eyeLevel(role,seed){
  return eyes*identity(role,seed).size-(role==='rider'?.767:0)
}

// These portraits have smile and cheek controls but no speaking jaw.
// Fit a small lower-lip and chin movement to the fitted portrait only.
// The four lip seams sit at different heights in the local GLB meshes.
function speakingJaw(face,source){
  const line={watchman:.102,walker:.105,shepherd:.110,carrier:.118}[source]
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

function fitFace(source,look){
  const face=source.clone()
  face.geometry=source.geometry.clone()
  const p=face.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const jaw=min(1,max(0,(.156-y)/.082))
    // The source neck is cut at the original shoulder seam. Draw those
    // flared edges inside the new linen collar even when turning to work.
    const taper=1-.55*ease((.043-y)/.046)
    const nose=ease((z-.107)/.028)*Math.exp(-((x/.026)**2)-(((y-.133)/.026)**2))
    const cheek=ease((z-.036)/.048)*Math.exp(-(((Math.abs(x)-.053)/.032)**2)-(((y-.128)/.027)**2))
    p.setX(i,x*(1+jaw*look.jaw+.144*cheek*look.cheeks+.22*nose*look.nose)*taper)
    p.setZ(i,(z+look.depth*jaw+.014*nose*look.nose+.009*cheek*look.cheeks)*taper)
  }
  face.geometry.computeVertexNormals()
  if(look.lady)face.material=source.material.clone()
  else{
    portrait(face,look.profile,residentLook)
    if(!look.armour){
      // Use the existing beard mask on the deforming lips and jaw. The
      // tint and silvering here belong to this material instance alone.
      const prepare=face.material.onBeforeCompile
      face.material.onBeforeCompile=shader=>{
        prepare(shader)
        shader.uniforms.hairTint.value.setHex(look.hair).multiplyScalar(.59)
        shader.uniforms.beard.value.set([.06,.48,.98,.89][look.beard],look.beard===3?.95:.045)
      }
    }
  }
  if(look.source==='watchman'&&look.profile!==look.second){
    const keys=face.morphTargetDictionary,shape=face.morphTargetInfluences
    if(keys[look.profile]!==undefined)shape[keys[look.profile]]=1-look.blend
    if(keys[look.second]!==undefined)shape[keys[look.second]]=look.blend
  }
  face.material.color.multiplyScalar(look.tone)
  face.material.color.b*=.88+.18*look.skinWarmth
  skin(face,look.armour||look.hat==='brim',residentLook)
  face.position.set(0,0,0)
  face.scale.setScalar(.84)
  face.castShadow=face.receiveShadow=true
  const id=look.source==='watchman'?look.profile:look.source
  const motion=expression(face,id,residentLook.focus)
  if(!look.partner)return {face,animate:motion}
  speakingJaw(face,look.source)
  const keys=face.morphTargetDictionary,weights=face.morphTargetInfluences
  return {face,animate(t,dip,turn,gaze){
    motion(t,dip,turn,0,gaze)
    weights[keys.Smile]=gaze.smile
    weights[keys.Speak]=gaze.speak
  }}
}

const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const cue=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// Both actors hear the same phrases. Their breaths, accents and blinks
// keep individual timing. No accumulated state, including across LOD swaps.
function exchange({partner,role,size},time,t,near){
  const {x,z,dy,beat=0,side,wares=Math.hypot(x,z)>1.72,mate}=partner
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
  const study=inspect(q),glance=inspect(q+.17)
  const bearing=Math.atan2(x,z)
  const pitch=Math.atan2(eyes*size-dy,Math.hypot(x,z))
  const goods=wares?(first?.03:bearing*.49):paper?.01:bearing*.84
  const down=wares?(first?.71:.49):paper?.72:mate==='scribe'?.32:.216
  const turn=.83*(bearing+(goods-bearing)*study)+.018*sin(t*1.22)+.014*gesture*side
  const dip=.81*pitch+(.64*down-.81*pitch)*study+.137*nod+.012*sin(1.64*t)
    +.023*speech*sin(4.87*t)
  let gaze
  if(near){
    const blink=t%8.73
    const syllable=.46+.3*sin(21.5*t+.83*sin(7*t))+.18*cos(15*t)+.06*sin(37*t)
    const smile=first?cue(p,5.42,6.11,6.89,7.54):cue(p,15.63,16.28,17.4,18.19)
    gaze={
      yaw:(bearing+(goods-bearing)*glance-turn)/.34+.025*sin(t*6.5),
      down:(pitch+(down-pitch)*glance-dip+.041*nod)/.35,
      blink:cue(blink,2.46,2.53,2.55,2.67)+cue(blink,7.25,7.32,7.35,7.48),
      lift:.085+.23*gesture+.11*nod,focus:.09+.21*glance,
      smile:.048+.19*smile+.061*gesture,speak:Math.max(0,syllable)*speech
    }
  }
  return {turn,dip,nod,gesture,study,gaze}
}

// A smith works in sets of three with a longer inspection between them.
// These contacts share the forge's scene clock, independent of the seed.
function forge(t){
  const p=t%7
  let swing=.43,force=0
  for(const beat of [1,2.25,3.5]){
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

// Hand frames in metres, X then Y then Z rotation. Actor-local +Z is
// forwards. Aim the eyes before the head and transfer weight before reach.
function actions(look,time,near){
  const {role}=look,t=time*look.pace+look.phase
  const pair=look.partner&&exchange(look,time,t,near)
  const breath=sin(t*1.71),p=t%14.3
  if(look.garden)return {t,breath,...cultivate(look.garden,time,t)}
  const a=pair?.gesture??cue(p,1.41,2.32,3.49,4.63)
  const b=pair?(role==='merchant'||role==='noble' ? .53*pair.study : pair.gesture):
    cue(p,7.08,7.91,10.86,11.74)
  const nod=cue(p,2.39,2.76,2.84,3.22)+cue(p,8.12,8.53,8.6,8.93)
  const work=pair?.study??(.5-.5*cos(t*1.81)),wave=.5-.5*cos(t*1.09)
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
      left=[-.143,.999,.437,.33,.4,1.53]
      right=[.033+.191*swing,.932+.568*swing,.436-.163*swing,-1.06*swing,-.102,1.56]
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
    case 'porter':
      left=[-.226,.98+.029*wave,.332,-.31,0]
      right=[.226,.98+.029*wave,.332,-.31,0]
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
  return {t,breath,turn,dip,lean,twist,roll,left,right,gaze:pair?.gaze}
}

function articulate(T,look,{bones},time,animate,near,route,shade){
  const pose=actions(look,time,near)
  const walk=look.walking?stride(T,look,bones,pose,route):null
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
  const dip=pose.dip+(walk?.nod||0)
  const twist=pose.twist+(walk?.twist||0)
  const roll=pose.roll+(walk?.roll||0)
  const lean=pose.lean+(walk?.lean||0)
  const [,chest,skull]=bones
  const hem=bones[9]
  if(!near&&(walk||look.garden)){
    hem.rotation.set(0,0,0)
    hem.position.set(0,0,0)
  }
  const lower=look.garden?crouch(T,bones,pose,look.lady):null
  chest.position.set(-.013*sin(.73*t)+(walk?.sway||0),1+.003*breath+(walk?.lift||0)
    -(lower?lower.drop+.058*lean:0),lower?-lower.sit:0)
  chest.rotation.set(lean,twist,roll)
  chest.updateMatrix()
  skull.position.set(0,.49,0).applyMatrix4(chest.matrix)
  skull.rotation.set(dip,turn,.46*roll,'YXZ')
  animate?.(t,min(1,dip),turn,pose.gaze)
  if(near){
    const cloth=drape(t,d=>({angle:twist,spin:.18*cos(.73*(t-d)),
      stride:walk?walk.weight*sin(2*PI*(walk.phase-d*(route?.speed||0))):
        riding*sin(hoof-d*2*PI*(route?.speed||0)/1.23)}),.71)
    hem.rotation.set(.033*cloth.left,-.12*twist,.009*cloth.right)
    hem.position.set(cloth.drag,lower?hem.position.y:0,.012*cloth.right+(lower?hem.position.z:0))
    if(look.mounted)hem.position.z-=riding*(.081+.019*sin(2*hoof-.81))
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
  for(const sign of [-1,1]){
    const i=sign<0?3:6,hand=bones[i+2]
    const [x,y,z,pitch=0,yaw=0,bank=0]=sign<0?left:right
    hand.position.set(x,y,z)
    hand.rotation.set(pitch,yaw,bank,'YXZ')
    if(sign<0&&look.garden&&!look.garden.sash)hand.rotateY(.975)
    const start=new T.Vector3(.18*look.broad*sign,.381,0).applyMatrix4(chest.matrix)
    const wrist=new T.Vector3(.013*sign,0,-.064).applyQuaternion(hand.quaternion)
    const end=wrist.clone().add(hand.position)
    const reach=end.clone().sub(start)
    if(reach.length()>.561){
      end.copy(start).add(reach.setLength(.561))
      hand.position.copy(end).sub(wrist)
    }
    const elbow=hinge(start,end,.303,.259,new T.Vector3(.43*sign,-1,-.61))
    const upper=bones[i],lower=bones[i+1]
    upper.position.copy(start)
    upper.quaternion.setFromUnitVectors(down,elbow.clone().sub(start).normalize())
    lower.quaternion.setFromUnitVectors(down,end.clone().sub(elbow).normalize())
    lower.position.set(0,.303,0).applyQuaternion(lower.quaternion).add(elbow)
  }
}

function contact(T,step){
  const g=new T.BufferGeometry(),p=[],c=[],index=[]
  function pad(x,z,w,d,opacity){
    const start=p.length/3
    for(let j=0;j<=3;j++)for(let i=0;i<12;i++){
      const angle=i*PI/6,f=j/3
      p.push(x+w*f*sin(angle),0,z+d*f*cos(angle))
      c.push(.023,.016,.012,opacity*(1-f*f)**2)
      const a=p.length/3-1,b=i===11?a-11:a+1
      if(j)index.push(a-12,a,b,b,b-12,a-12)
    }
    return start
  }
  pad(0,0,.53,.415,.23)
  const marks=[-1,1].map(s=>pad(s*.131,s*step+.049,.14,.235,.55))
  const points=new T.Float32BufferAttribute(p,3),inks=new T.Float32BufferAttribute(c,4)
  g.setAttribute('position',points).setAttribute('color',inks).setIndex(index)
  g.boundingSphere=new T.Sphere(new T.Vector3(),.77)
  const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  const mesh=new T.Mesh(g,m)
  mesh.position.y=.009
  function move(feet){
    feet.forEach(({ankle,sign,swing,height},j)=>{
      for(let i=marks[j];i<marks[j]+48;i++){
        points.setXYZ(i,p[3*i]+ankle.x-sign*.131,height,p[3*i+2]+ankle.z-sign*step)
        inks.setW(i,c[4*i+3]*max(0,1-9*swing))
      }
    })
    points.needsUpdate=inks.needsUpdate=true
  }
  return {mesh,move}
}

/** The host supplies the shared scene clock, visibility and near threshold.
 * +Z faces forward. Origin at the soles, or on the saddle for a rider. */
export function person(T,{role='merchant',seed=1,coat,trim,urls={},redraw=()=>{},register,lite=false,walking=false,partner,garden}={}){
  const look=identity(role,seed,coat,trim)
  look.walking=walking&&!look.mounted
  if(partner&&!look.walking&&!look.mounted&&role!=='smith')look.partner=partner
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
  const shade=look.mounted?null:contact(T,look.step)
  if(look.mounted)root.position.y=-.767
  else root.add(shade.mesh)
  const far=costume(T,look,false)
  root.add(far.body)
  let close,animate,ready,lastTime,lastRig,lastRoute,wanted=false
  async function load(url){
    try{
      const {face,animate:express}=fitFace(await head(url),look)
      close=costume(T,look,true)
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
    if(wanted&&url&&!ready)ready=load(url)
    const rig=wanted&&close?close:far
    if(close)close.body.visible=rig===close
    far.body.visible=rig===far
    if(lastTime===t&&lastRig===rig&&lastRoute===route)return
    lastTime=t
    lastRig=rig
    lastRoute=route
    articulate(T,look,rig,t,rig===close?animate:null,rig===close,route,shade)
  }
  update(0,false)
  function palm(out,right=false){
    group.updateMatrix()
    return out.copy(lastRig.bones[right?8:5].position).multiplyScalar(look.size)
      .add(root.position).applyMatrix4(group.matrix)
  }
  return {group,update,palm,get ready(){return ready}}
}
