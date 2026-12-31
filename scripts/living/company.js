import {falconry} from './falconry.mjs'
import {peregrine} from './falcon.js'
import {watchFrom} from './falcon-watch.mjs'
import {duties,loadFor} from './duties.mjs'
import {saddle} from './saddle.mjs'
import {meetingCamera,patrols,attention,watchPoint} from './riding-party.mjs'
import {portraits} from './portraits.mjs'
import {careCamera,careStart} from './horse-care.mjs'
import {guilds} from './guilds.mjs'
import {workstation} from './guild-work.js'
import {draughtOrigin,roadCamera,roadPosition,railPoint} from './road.mjs'
import {arrival,acrossBench} from './arrival.mjs'
import {travelling} from './travelling.js'
import {cast} from './cast.mjs'
import {craft} from './craft.mjs'
import {kitchens} from './kitchens.mjs'
import {hearth} from './hearth.js'
import {cabinLight} from './cabin-light.js'
import {stableLight} from './stable-light.js'
import {forgeLight} from './forge-light.js'
import {marketSubject} from './trade-market.js'
import {work} from './work.mjs'
import {errands,journey,hash} from './errands.mjs'
import {marketGlance,marketVisit} from './market-visit.mjs'
import {rootVisit} from './root-visit.mjs'
import {linenCamera,marketCamera,rootsCamera} from './market-view.mjs'
import {linenContact} from './linen-contact.mjs'
import {linenVisit,station as linenStation} from './linen-visit.mjs'
import {person,eyeLevel} from './people.js'
import {trade,stableRoom} from './trade.js'
import {hounds} from './hounds.mjs'
import {hound} from './hound.js'
import {poultry} from './poultry.js'
import {makeHorse} from './stud.js'
import {castleSound} from './sound.js'
import {clipBehind} from './culling.mjs'

const rad=Math.PI/180
const names={
  poultry:'Scratching for grain',pack:'Unloading the packhorse',mount:'A knight in the saddle',carriage:'The travelling household',
  cart:'A carter and draught horse',stable:'At the horse rails',smith:'The smith at work',
  fish:'A delivery of fish',bread:'The day’s bread',cloth:'Wool and linen',pottery:'Earthenware for the kitchen',
  produce:'At the vegetable stall',garden:'The kitchen plot',glasshouse:'A growing frame',talk:'A word in the court'
}
const coats=['bay','chestnut','grey','black','dun','roan','flaxen','seal']
const hues=[0x755034,0x455846,0x984e33,0x4c6171,0xa47741,0x753943,0x6a6353,0x53645e]

// Scene layout, camera and feet share a single local coordinate frame.
// Local +Z is the counter front, +X points to the viewer's right.
export function scenes(id,height){
  const [title,colour,trim,lead,...plan]=cast[id]
  return plan.map(([line,x,n,a,floor],i)=>{
    const [kind,role,guest]=line.split(':')
    // One cook per study. Keep that portrait if other work moves in the list.
    const seed=hash(id+'/'+(kind==='kitchen'?kind:line+'/'+i))
    const angle=a*rad,c=Math.cos(angle),s=Math.sin(angle)
    const h=floor??height(x,n)
    const at=(u,v,w)=>[x+c*u+s*v,n+s*u-c*v,h+w]
    function ground(u,v){
      if(floor!==undefined)return 0
      const [east,north]=at(u,v,0)
      return height(east,north)-h
    }
    const enclosed=id==='dinefwr'&&kind==='stable'&&h>1.89
    const carriage=kind==='carriage'||kind==='cart'
    const horse=carriage||kind==='mount'||kind==='pack'||kind==='stable'
    const bed=kind==='garden'||kind==='glasshouse'
    const birds=kind==='poultry'
    const tall=id==='chepstow'&&kind==='glasshouse'
    const r=carriage?7.4:horse?5.45:kind==='talk'?3.52:bed?4.45:4.82
    // Off-axis views separate the horse's front legs and keep the
    // attendant, spears and open growing frame legible in silhouette.
    let eye=at(0,r,horse?1.68:1.55)
    if(kind==='workshop')eye=at(...guilds[id].eye)
    else if(kind==='kitchen')eye=at(...kitchens[id].eye)
    else if(kind==='falcon')eye=at(-.17,1.255,1.6)
    else if(kind==='hound')eye=at(hounds[id][10]?1.72:-1.78,1.31,.82)
    else if(birds)eye=at(0,3.6,1.13)
    else if(enclosed)eye=at(i===0?4.82:-4.82,.86,1.55)
    // See the length of the stall and the bend of the neck at the crib.
    // Step inside the turn of the second porter's route at Rhuddlan.
    else if(kind==='stable'&&id!=='dinefwr'){
      if(id==='rhuddlan')eye=at(-1.94,4.04,1.73)
      else if(id==='carreg-cennen')eye=at(1.88,5.12,1.77)
      else if(id==='kidwelly')eye=at(-1.68,5.19,1.78)
      else eye=at(-2.2,4.98,1.77)
    }else if(tall)eye=at(-2.1,4.51,1.87)
    else if(kind==='glasshouse')eye=at(-2.62,3.17,1.92)
    // At Candleston look along the bed so the nearby cloth customer
    // stays out of the foreground.
    else if(bed&&id==='candleston')eye=at(3.6,1.8,1.83)
    else if(bed)eye=at(2.89,2.96,1.91)
    else if(carriage&&id==='coity')eye=at(-4.65,5.65,1.91)
    else if(carriage&&['skenfrith','kidwelly'].includes(id))eye=at(-2.12,7.07,1.82)
    else if(carriage&&id==='raglan')eye=at(1.46,6.16,1.96)
    else if(id==='rhuddlan'&&kind==='talk')eye=at(1.59,3.14,1.55)
    else if(id==='harlech'&&kind==='mount')eye=at(.93,5.37,1.68)
    const look=kind==='workshop'?at(0,0,.914):kind==='kitchen'?at(.085,-.05,.925):
      kind==='hound'?at(0,.085,.477*hounds[id][6]):kind==='falcon'?at(-.14,.2,1.46):bed?at(kind==='garden'?-.16:.19,.24,tall?1.09:.81):
      at(0,0,birds?.31:kind==='mount'?1.34:kind==='talk'||kind==='smith'?.99:1.12)
    const note=i===0?lead+' The people and their activities are imagined.':
      kind==='workshop'?guilds[id].note+' This work is imagined.':
      kind==='kitchen'?kitchens[id].note+' This scene is imagined.':
      kind==='hound'?hounds[id][1]+' This scene is imagined.':
      kind==='falcon'?falconry[id][1]+' This meeting is imagined.':
      kind==='talk'?portraits[id][2]+' This encounter is imagined.':
      tall?work[id].glasshouse:
      kind==='glasshouse'?'This glazed growing frame is a creative addition. It is not documented here or intended as a period reconstruction.':
      work[id][enclosed?'indoor':kind]+' This scene is imagined.'
    const key=i?'daily-life-'+(i+1):'daily-life'
    const label=kind==='workshop'?guilds[id].title:kind==='kitchen'?kitchens[id].title:
      kind==='hound'?hounds[id][0]:kind==='falcon'?falconry[id][0]:kind==='talk'?portraits[id][1]:tall?'A greenhouse by the farm':i?names[kind]+(enclosed?' indoors':''):title
    return {id,key,label,note,eye,look,kind,role,guest,
      colour:kind==='workshop'?guilds[id].coat:kind==='kitchen'?kitchens[id].coat:colour,trim,carriage,horse,bed,
      seed,angle,height,ground,at,tall,birds,indoors:enclosed,origin:at(0,0,0)}
  })
}

// Beside the buyer, just outside the awning. Keep the hands and the
// worker's face in frame without introducing a second copy of the cast.
function atWork(plans){
  const [kind,x,z,title,story]=craft[plans[0].id]
  const {at,ground,role,seed}=plans.find(p=>p.kind===kind)
  const smith=kind==='smith'
  const height=eyeLevel(role,actorSeed(seed,1))+ground(0,smith?-.44:-.47)
  const eye=at(x,z,ground(x,z)+(smith?1.49:1.59))
  const look=at(0,-.21,(height+(smith?.78:.98))/2)
  return {key:'daily-craft',label:title,eye,look,
    note:story+' This scene is imagined.'}
}

// A shoulder-height camera shares one of the existing scenes. Keep the
// speaking partner just beside the lens and aim slightly below the eyes.
export function viewpoints(plans){
  const pair=plans.find(p=>p.kind==='talk')
  const [right,label,story]=portraits[pair.id]
  const sign=right?1:-1
  const u=right?.72:-.73,v=right?.05:-.08
  const role=right?pair.guest:pair.role
  const look=pair.at(u,v,pair.ground(u,v)+eyeLevel(role,actorSeed(pair.seed,right?2:1))-.21)
  const eye=pair.at(-.48*sign,.96,1.58)
  const note=story+' The scene, clothes and features are imagined.'
  const views=plans.slice()
  if(pair.id==='kenfig')views.push(marketCamera(pair.height))
  if(pair.id==='coity')views.push(rootsCamera(pair.height))
  if(pair.id==='chepstow')views.push(linenCamera(pair.height))
  for(const plan of plans){
    const care=careCamera(plan)
    if(care)views.push(care)
  }
  const mounted=plans.find(p=>p.kind==='mount')
  if(mounted)views.push(meetingCamera(mounted))
  const station=plans.find(p=>p.kind==='workshop')
  if(station){
    // Stand beside the bench and look down at the working edge.
    // Both viewpoints use the same bench and the same absolute clock.
    const {at,id}=station
    const {detail,task,near}=guilds[id]
    views.push({key:'daily-mallet',label:detail,
      eye:at(...near),look:at(-.022,-.087,1.196),
      note:task+' This work is imagined.'})
  }
  const vehicle=plans.find(p=>p.carriage)
  if(vehicle){
    views.push(roadCamera(vehicle))
    if(vehicle.kind==='carriage')views.push(acrossBench(vehicle,horsePosition(vehicle)))
  }
  const kitchen=plans.find(p=>p.kind==='kitchen')
  if(kitchen){
    const {at,id}=kitchen
    // Look down past the cook's face just ahead of the shoulder. Both
    // angles use the same spoon, preparation table and simulation time.
    views.push({key:'daily-pot',label:kitchens[id].detail,
      eye:at(.639,-.394,1.55),look:at(-.084,.015,.748),
      note:kitchens[id].description+' This meal is imagined.'})
  }
  return [...views,{key:'daily-portrait',eye,look,label:'Portrait · '+label,note},atWork(plans),delivery(plans)]
}

// Ride the same gait as the carrier. The eyes follow only a fraction
// of each step, with a level horizon even during a turn in place.
export function delivery(plans){
  const {id,height}=plans[0]
  const index=errands[id].findIndex(([role])=>role==='porter')
  const route=errands[id][index],seed=hash(id+'/route/'+index)
  const [,label,story]=duties[id],level=eyeLevel('porter',seed)
  function carry(time){
    const {x,n,yaw,length,distance,speed}=journey(route,time,seed)
    const steps=Math.max(1,Math.round(length/(1.024*level/1.64)))
    const beat=2*Math.PI*steps*distance/length
    const sway=.014*speed*Math.cos(beat)
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const h=height(x,n)+level-.025+.009*speed*Math.sin(2*beat)
    const eye=[x+c*sway,n+s*sway,h]
    if(id==='kenfig'||id==='coity'){
      // Glance towards the other person with the porter. Keep the horizon
      // level and the nearer basket handle in the corner of the frame.
      const cart=id==='coity'?rootVisit(time):null
      const glance=cart?cart.glance:marketGlance(time)
      const turn=yaw+(cart?.35:.18)*glance
      // At the cart the porter turns further. Follow the lifting hands
      // up from the lower corner of the frame to the onion plait.
      const tilt=cart?-.36+.51*cart.basket:.23
      return {eye,look:[eye[0]+4*Math.sin(turn),eye[1]-4*Math.cos(turn),h-2.19+tilt*glance]}
    }
    // Look up to the server across the lifting linen. The porter is
    // already facing the other person and need not turn the camera.
    const stop=id==='chepstow'?linenVisit(time):null
    const raise=stop ? .48*stop.glance+.33*stop.far : 0
    return {eye,look:[eye[0]+4*s,eye[1]-4*c,h-2.19+raise]}
  }
  return {key:'daily-errand',label,note:story+' This errand is imagined. Drag to look away.',carry,...carry(0)}
}

const actorSeed=(seed,number)=>(seed+number*7919)>>>0
// A single point on the real counter in each participant's own frame.
// Their feet can be at different heights even under the same awning.
export function marketFor({id:site,kind,ground},x,z,yaw){
  const target=marketSubject(site,kind)
  if(!target)return
  const [u,h,v]=target,c=Math.cos(yaw),s=Math.sin(yaw)
  return {site,kind,subject:[(u-x)*c-(v-z)*s,h-ground(x,z),(u-x)*s+(v-z)*c]}
}

function horsePosition({kind,carriage}){
  if(carriage)return draughtOrigin()
  return {yaw:kind==='stable'?0:-.95,x:0,z:0}
}

function company(T,group,plan,{urls,tex,lite,redraw,register}){
  const {kind,role,guest,colour,trim,seed,horse,carriage,bed,ground}=plan
  if(kind==='hound'){
    const dog=hound(T,{site:plan.id,seed,ground,lite})
    group.add(dog.root)
    return dog.update
  }
  if(plan.birds){
    const flock=poultry(T,{seed,ground,lite,count:3+seed%3})
    group.add(flock.root)
    const offset=({chepstow:1,coity:20.8,dinefwr:6.8,kenfig:3,ogmore:15.6})[plan.id]??0
    return t=>flock.update(t+offset)
  }
  const actions=[]
  const kitchen=kind==='kitchen'
  const forge=(kind==='smith'||kitchen)&&!lite?forgeLight(T,plan):null
  if(forge)actions.push(forge.update)
  const stall=kind==='stable'?stableLight(T,group,plan,lite):null
  let index=0,care,mount,team,watch,press
  function actor(role,x,z,yaw,coat,parent=group,partner){
    const number=++index
    const y=parent===group?ground(x,z):0
    const garden=bed?{site:plan.id,kind,tall:plan.tall,dy:-y}:undefined
    const artisan=kind==='workshop'?{site:plan.id,dy:-y}:undefined
    const cook=role==='cook'?{site:plan.id,dy:-y}:undefined
    const seat=role==='passenger'?{site:plan.id}:undefined
    const cabin=seat&&!lite?cabinLight(T,parent,arrival[plan.id].light):null
    const lighting=stall||cabin||((cook||role==='smith')&&forge)
    const detail=body=>{
      if(lighting)lighting.receive(body)
      register?.(body)
      clipBehind(T,body)
    }
    // Ground in the actor's own right/forward frame, in world metres.
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const floor=parent===group?(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-y:undefined
    const handler=care?{...care,x,y,z,yaw}:undefined
    const rider=mount&&(role==='rider'?mount:{id:plan.id,attendant:true,role})
    const road=team&&!seat?{...team,x,y,z,yaw}:undefined
    const item=person(T,{role,seed:actorSeed(seed,number),rider,handler,road,partner,garden,cook,seat,artisan,coat,trim,urls,redraw,lite,ground:floor,
      forgeDy:role==='smith'?-y:undefined,register:detail})
    parent.add(item.group)
    if(lighting)lighting.receive(cabin?parent:item.group)
    item.group.position.set(x,y,z)
    item.group.rotation.y=yaw
    const offset=rider||handler||road||partner||cook||seat||artisan||role==='smith'||plan.tall?0:number*.521+(seed%173)*.103
    const visiting=plan.id==='coity'&&(kind==='cart'||kind==='produce'&&role==='gardener')||
      plan.id==='chepstow'&&kind==='produce'&&role==='merchant'
    actions.push((t,near,visit)=>item.update(t+offset,near,watch?{watch}:visiting?{visit}:undefined))
    if(cabin)actions.push(()=>cabin.update(item))
    return item
  }
  const accent=hues[(seed>>>4)%hues.length]
  function pair(first,second){
    function cast([role,x,z,yaw,coat],[mate,u,v],side){
      const c=Math.cos(yaw),s=Math.sin(yaw)
      const dy=ground(u,v)-ground(x,z)+eyeLevel(mate,actorSeed(seed,side===1?2:1))
      actor(role,x,z,yaw,coat,group,{
        x:(u-x)*c-(v-z)*s,z:(u-x)*s+(v-z)*c,dy,beat:(seed%131)*.1,
        portrait:kind==='talk'?plan.id:undefined,
        side,wares:kind!=='talk',mate,market:kind!=='talk'?marketFor(plan,x,z,yaw):undefined
      })
    }
    cast(first,second,1)
    cast(second,first,-1)
  }
  if(kind==='workshop'){
    const worker=actor(role,0,-.478,0,colour)
    actions.push(workstation(T,group,plan,worker,lite,tex))
  }else if(kitchen){
    actions.push(hearth(T,group,plan,lite,tex,forge))
    actor(role,0,-.56,0,colour)
  }else if(kind==='falcon'){
    const attend=watchFrom(plan)
    actions.push(t=>{watch=attend(t)})
    const keeper=actor(role,0,0,0,colour)
    const bird=peregrine(T,{seed,site:plan.id,lite})
    group.add(bird.root)
    const glove=new T.Vector3()
    actions.push(t=>bird.update(t,keeper.palm(glove),watch))
  }else if(kind==='talk'){
    pair([role,-.73,-.08,1.11,colour],[guest,.72,.05,-1.26,accent])
  }else if(kind==='stable'||!horse){
    const wares=trade(T,{site:plan.id,key:plan.key,kind,seed,colour,tex,lite,ground,tall:plan.tall,indoors:plan.indoors})
    group.add(wares.root)
    forge?.receive(wares.root)
    if(kind==='stable'){
      stall?.receive(wares.root,true)
      press=wares.press
    }
    actions.push(wares.update)
    if(bed){
      // The two neighbours at Chepstow start on opposite beats and
      // wear different outer wool, even from the farmyard camera.
      const glass=kind==='glasshouse'
      actor(role,glass?.7:-.63,1.23,glass?-2.83:2.7,plan.tall?hues[3]:accent)
    }
    else if(kind==='smith'){
      actor(role,0,-.44,0,colour)
      actor(guest,1.32,.73,-2.23,accent)
    }else if(kind!=='stable'){
      // Leave a clear view of the customer's hands and the seller's face.
      pair([role,0,-.47,0,colour],[guest,.86,1.31,-2.23,accent])
    }
  }
  if(horse){
    const stable=kind==='stable'
    const location=horsePosition(plan)
    const {yaw,x,z}=location
    const s=Math.sin(yaw),c=Math.cos(yaw),H=ground(x,z)
    const {indoors}=plan
    const side=indoors&&plan.key!=='daily-life'?-1:1
    const leadSide=role==='groom'?(stable?side:-1):0
    const animal=makeHorse(T,{site:plan.id,leadSide,mode:stable?'idle':kind,coat:coats[(seed>>>9)%coats.length],
      seed,cloth:colour,lite,ground:(u,v)=>ground(x+c*u+s*v,z+c*v-s*u)-H})
    group.add(animal.root)
    animal.root.position.set(x,H,z)
    animal.root.rotation.y=yaw
    if(stable||kind==='pack'){
      // The groom follows the current head position, even after seeking
      // straight to a still. Set the loose end only after posing the hand.
      care={id:plan.id,key:plan.key,kind,side:stable?side:-1,indoors,
        cheek:animal.cheek,muzzle:animal.muzzle,feeding:animal.feeding}
    }
    actions.push(t=>animal.update(t))
    if(stable){
      stall?.receive(animal.root)
      if(press){
        const lip=stall?.lip||new T.Vector3()
        actions.push(()=>press(animal.muzzle(lip),animal.tug))
      }
    }
    if(kind==='mount'){
      mount={id:plan.id,patrol:false,role,turn:0,grip:animal.grip}
      actor('rider',0,0,0,colour,animal.saddle)
    }
    if(carriage)team={id:plan.id,kind,keeper:animal.keeper,
      rail:plan.id==='kidwelly'?railPoint(animal):undefined}
    const attendant=stable?actor(role,side*1.51,indoors?.03:.86,-side*(indoors?1.14:1.61),accent):
      carriage?actor(role,...roadPosition(plan.id,location),accent):
      leadSide?actor(role,-1.47,.06,1.03,accent):actor(role,-1.69,-.12,1.04,accent)
    if(kind==='carriage'){
      const kit=travelling(T,{site:plan.id,colour,trim,seed,tex,lite})
      animal.bench.add(kit.root)
      actor('passenger',0,0,0,arrival[plan.id].coat,animal.bench)
    }
    if(leadSide){
      const palm=new T.Vector3()
      actions.push(()=>animal.hold(attendant.palm(palm)))
    }
  }
  const start=kitchen?kitchens[plan.id].start:careStart(plan)
  return (t,near,visit)=>{for(const action of actions)action(t+start,near,visit)}
}

// Horizontal limits from the horse's muzzle to the back of the wagon,
// projected with the shared viewer's 48 degree vertical field of view.
// Values are half-frame widths at square aspect and unit zoom. A cart
// has less body behind the axle than the covered passenger wagons.
export function wagonFrame(plan){
  const [front,back]=plan.id==='raglan'?[1.15,1.11]:
    plan.id==='kidwelly'?[.93,.73]:
    plan.id==='skenfrith'?[.93,.61]:
    plan.kind==='cart'?[.99,.71]:[.99,.88]
  // Aim midway between those limits. Three.js expresses its view
  // offset as a fraction of the whole frame.
  return {scale:1.85/(front+back),offset:(back-front)*.25}
}

// Watch the moving rider from inside the exercise space. A fixed station
// avoids dragging a camera through walls on the outside of each turn.
export function riding(id,height){
  const index=errands[id].findIndex(([role])=>role==='rider')
  if(index<0)return
  const route=errands[id][index],seed=hash(id+'/route/'+index)
  const [,x,n]=route
  const aboard=time=>saddle(route,time,seed,height)
  const {eye,look}=aboard(0)
  const seat={key:'daily-saddle',label:'From the saddle',eye,look,
    note:'Look over the ears of a walking horse. Use the motion control to pause. Drag to leave the saddle view. This ride is imagined.'}
  const [label,story]=patrols[id]
  const note=story+' Drag to look away. This ride is imagined.'
  return {seat,aboard,label,note,eye:[x,n,height(x,n)+1.54],look(time){
    const rider=journey(route,time,seed)
    return [rider.x,rider.n,height(rider.x,rider.n)+1.32]
  }}
}

// Reserve the strip swept by the original tracking camera and walker.
// Test the entire errand once so people never blink out mid-stride.
function crossing({eye,look,path},x,n,radius){
  const [a,b,u,v]=path||[look[0],look[1],eye[0],eye[1]]
  const length=Math.hypot(u-a,v-b)
  const dx=(u-a)/length,dn=(v-b)/length
  const half=path?length*(.5-Math.min(.22,1/length)):0
  const e=eye[0]-look[0],f=eye[1]-look[1]
  x-=look[0]+e*.5
  n-=look[1]+f*.5
  const across=Math.abs(x*dn-n*dx)-Math.abs(e*dn-f*dx)*.5
  const along=Math.abs(x*dx+n*dn)-half-Math.abs(e*dx+f*dn)*.5
  return Math.hypot(Math.max(0,across),Math.max(0,along))<radius+.32
}
function crossesRoute(shot,[role,x,n,u,v]){
  if(!shot)return false
  const rider=role==='rider'
  const samples=Math.ceil((rider?2*Math.PI*u:Math.hypot(u-x,v-n))*3)
  for(let i=0;i<=samples;i++){
    const f=i/samples
    const east=rider?x+u*Math.cos(f*2*Math.PI):x+f*(u-x)
    const north=rider?n+u*Math.sin(f*2*Math.PI):n+f*(v-n)
    if(crossing(shot,east,north,rider?2.1:.59))return true
  }
  return false
}

function passing(T,root,plans,route,index,options,post){
  const plan=plans[0]
  const {height,trim,colour}=plan
  const {urls,redraw,lite,register}=options
  const seed=hash(plan.id+(post?'/'+index:'/route/'+index))
  const role=post?'villager':route[0],mounted=role==='rider'
  const target=mounted&&watchPoint(plans)
  const group=new T.Group()
  group.name=role+' · '+plan.id+' · '+index
  root.add(group)
  const bounds=new T.Sphere(new T.Vector3(),mounted?2.6:1.28)
  let personAtWork,horse,previous,close=false
  let mx,mn,base,c,s
  const ground=(u,v)=>height(mx+c*u+s*v,mn+s*u-c*v)-base
  const blocked=options.shots.filter(shot=>post?crossing(shot,post.x,post.n,.55):crossesRoute(shot,route)).map(shot=>shot.key)
  return (camera,frustum,t,compact,full,tracking,exchange)=>{
    if(tracking&&blocked.includes(tracking)){group.visible=false;return}
    const visit=post||route[6]===exchange?.site?exchange:undefined
    const pose=visit?{...(role==='porter'?visit.porter:visit.partner),visit}:journey(route,t,seed)
    mx=pose.x;mn=pose.n;base=height(mx,mn)
    group.position.set(mx,base,-mn)
    bounds.center.copy(group.position)
    bounds.center.y+=mounted?1.4:.98
    const range=camera.position.distanceTo(bounds.center)
    group.visible=frustum.intersectsSphere(bounds)&&(full||range<(compact?54:105))
    if(!group.visible)return
    c=Math.cos(pose.yaw);s=Math.sin(pose.yaw)
    const near=full||range<(compact?10:15)+(close?2:0)
    if(!personAtWork){
      let rider
      if(mounted){
        const turn=(seed%2?1:-1)/route[3]
        const coat=plan.id==='kidwelly'?'grey':plan.id==='harlech'?'seal':coats[seed%coats.length]
        horse=makeHorse(T,{site:plan.id,seed,mode:'mount',turn,cloth:colour,coat,lite,ground})
        rider={id:plan.id,patrol:true,turn,grip:horse.grip}
      }
      personAtWork=person(T,{role,seed,rider,coat:mounted?colour:hues[(seed>>>7)%hues.length],
        duty:role==='porter'?loadFor(plan.id,index,errands[plan.id]):undefined,
        trim,urls,redraw,lite,register,walking:!mounted&&!post,service:!!post,ground:post?ground:undefined})
      if(mounted){
        horse.saddle.add(personAtWork.group)
        group.add(horse.root)
      }else group.add(personAtWork.group)
      register?.(group)
    }
    if(previous===t&&near===close)return
    previous=t;close=near
    group.rotation.y=pose.yaw
    horse?.update(t,pose.speed,pose.distance)
    if(mounted)pose.attention=attention(target,pose,base)
    pose.ground=ground
    personAtWork.update(t,near,pose)
  }
}

// Leave the original terrain, light atlas, scene clock and restoration
// layers in control. Build a group on its first on-screen appearance.
export function settlement(T,scene,plans,options){
  const params=new URLSearchParams(location.search)
  const lite=options.lite||params.get('residents')==='lite'
  const compact=lite||options.compact
  const full=params.get('residents')==='full'
  const enabled=params.get('life')!=='off'
  const root=new T.Group()
  root.name='Daily life · '+plans[0].id
  scene.add(root)
  if(enabled&&plans.some(p=>p.indoors)){
    const room=stableRoom(T,{tex:options.tex,lite})
    room.position.set(29.3,1.896,-9.9)
    room.rotation.y=-Math.PI/18
    root.add(room)
    stableLight(T,room,null,lite).receive(room)
    options.register?.(room)
  }
  const shots=options.shots||[]
  const visit=plans[0].id==='kenfig'?marketVisit:plans[0].id==='coity'?rootVisit:
    plans[0].id==='chepstow'?linenContact:null
  let previousTime,exchange
  const routes=errands[plans[0].id]
    .map((route,index)=>passing(T,root,plans,route,index,{...options,lite,shots}))
  if(plans[0].id==='chepstow')routes.push(passing(T,root,plans,null,'service',{...options,lite,shots},linenStation))
  const groups=plans.map(plan=>{
    const group=new T.Group(),[x,n,h]=plan.origin
    group.name=plan.label
    group.position.set(x,h,-n)
    group.rotation.y=plan.angle
    root.add(group)
    const bounds=new T.Sphere(new T.Vector3(x,h+1.2,-n),plan.carriage?4.2:2.85)
    const reach=plan.carriage?3.65:plan.kind==='talk'?1.1:2.05
    const blocked=shots.filter(shot=>crossing(shot,x,n,reach)).map(shot=>shot.key)
    const linked=plan.id==='coity'&&(plan.kind==='cart'||plan.kind==='produce')||
      plan.id==='chepstow'&&plan.kind==='produce'
    return {plan,group,bounds,blocked,linked}
  })
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  const sound=castleSound(groups,enabled)
  // A graphics failure can replace the tour with the still-image fallback.
  if(sound)document.addEventListener('webglcontextlost',sound.stop,true)
  function update(camera,time,visible,tracking=false){
    root.visible=enabled&&!!visible
    sound?.(camera,time,root.visible,tracking)
    const state=root.visible?'castle':'off'
    if(document.body.dataset.dailyLife!==state)document.body.dataset.dailyLife=state
    if(!root.visible)return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(visit&&time!==previousTime){
      exchange=visit(time,plans[0].height)
      previousTime=time
    }
    for(const pass of routes)pass(camera,frustum,time,compact,full,tracking,exchange)
    for(const slot of groups){
      const {group,bounds,plan}=slot
      const range=camera.position.distanceTo(bounds.center)
      group.visible=!(tracking&&slot.blocked.includes(tracking))&&frustum.intersectsSphere(bounds)&&(full||range<(compact?85:155))
      if(!group.visible)continue
      if(!slot.perform){
        slot.perform=company(T,group,plan,{...options,lite})
        options.register?.(group)
      }
      const near=full||range<(compact?10:15)+(slot.near?2:0)
      // Deterministic stepping for small, distant silhouettes only.
      const t=near||slot.linked?time:Math.floor(time*12)/12
      if(t!==slot.time||near!==slot.near){
        slot.perform(t,near,slot.linked?exchange:undefined)
        slot.near=near
        slot.time=t
      }
    }
  }
  update.startTour=()=>sound?.startTour()
  update.walkSound=sound?.walkSound
  return update
}
