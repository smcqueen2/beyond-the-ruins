// Fictional events involving the stationary riders and the people
// already on foot beside them. Each lens shares one group's local axes.
// eye and aim are [right, forward, height] in metres. The last two
// numbers set the portrait lens scale and shift in the ward viewer.
const across=[-1.9,-2.1,1.71,-.7,.29,1.93,1.11,.101]
const spear=[-2.81,1.08,1.85,-.57,.2,1.9,.876,-.124]
const table={
  'castell-y-bere':['News from the ridge',
    'The archer has spotted a laden horse on the climb. The rider waits to let it pass between the towers.',
    [-1.99,-1.93,1.77,-.65,.26,1.909,1.05,.138]],
  coity:['A place for the baggage',
    'The party has brought more linen than the household expected. The guard directs the rider to the barn.',across],
  criccieth:['A sail in the bay',
    'A sail has appeared off the headland. The guard asks the rider to take word along the coast.',spear],
  flint:['Ahead of the cart',
    'The groom offers to take the horse. The rider has news of the cart carrying pots.',
    [-2.61,.87,1.72,-.5,.12,1.91,.89,.06]],
  grosmont:['A second order',
    'The noble has counted the beds upstairs. The rider must return to the weaver for another length of linen.',
    [-2.83,.94,1.83,-.5,.2,1.9,.92,-.094]],
  harlech:['A change of orders',
    'Another load of provisions has arrived below the rock. The guard asks the rider to find more hands to carry it up.',
    [-2.65,.94,1.72,-.5,.12,1.91,.764,-.103]],
  llanblethian:['A delay at the forge',
    'The archer brings word that the repair will take longer. The rider still hopes to leave before dusk.',
    [-1.87,-1.78,1.78,-.65,.26,1.89,.836,.141]],
  ogmore:['Before the crossing',
    'The knight asks the rider to hold the party here until the carter has taken the provisions across.',across],
  raglan:['How many more guests?',
    'One carriage has already reached the court. The guard wants to know how many guests are still on the road.',across],
  rhuddlan:['A horse for the return',
    'A messenger has come in with news. The groom asks whether to bring a fresh horse for the ride back.',
    [-2.83,.94,1.83,-.5,.2,1.9,.96,.005]],
  'white-castle':['Leave the horse here',
    'The rider listens as the guard explains the two crossings. The last part of the journey will be on foot.',spear]
}

// On six sites the patrol passes a separate mounted party. The camera
// at the centre and the view over the ears both follow this second horse.
export const patrols={
  chepstow:['Word for the upper gate','A rider with a letter wallet has news of a visitor at the lower end of the castle.'],
  coity:['Another mouth to feed','The rider has brought a folded feed bag. The grain is over by the barn in the other ward.'],
  denbigh:['Escort from the borough','Look for the checks along the saddlecloth as the escort makes another turn in the yard.'],
  dinefwr:['First out of the stalls','The first horse is ready. The groom has drawn the strap of the red pad one hole tighter.'],
  flint:['Along the Dee','A flask hangs by the saddle. The rider is preparing for a long wait on the road beside the estuary.'],
  harlech:['Relieving the watch','A roll of grey wool lies behind the rider. The next watch will be out in the wind.'],
  kidwelly:['The colours of the party','Red and ochre scallops on the saddlecloth match the browbands hanging by the manger beyond the wall.'],
  llanblethian:['Trying the repair','Look for a pale piece of new leather among the old straps. The rider gives the repair a gentle trial.'],
  rhuddlan:['The empty loops','The leather case is hanging by the manger. Two loops mark its usual place on the saddle.'],
  tenby:['Before the boats leave','The rider has spare cord for the boatmen. The last loaves are still coming down the hill.'],
  'white-castle':['Bread for the late watch','A cloth bundle holds a round loaf for the men who will be on watch after dark.']
}

export function meeting(id){
  const [label,note]=table[id]
  return {kind:'meeting',key:'daily-meeting',label,note}
}

export function meetingCamera({at,id,key}){
  const [x,z,y,u,v,h]=table[id][2]
  const view=meeting(id)
  return {...view,eye:at(x,z,y),look:at(u,v,h),source:key,note:view.note+' This meeting is imagined.'}
}

export function meetingFrame(id){
  const [,,,,,,scale,offset]=table[id][2]
  return {scale,offset}
}

// Aim at a point on the existing activity, in its own local metres.
// A horse passes the same worker from both sides of the circuit. The
// angle across the rider's forward direction controls the glance.
const watch={
  chepstow:['falcon',0,0,1.63],
  coity:['talk',.72,.05,1.55],
  denbigh:['cloth',0,-.47,1.54],
  dinefwr:['bread',0,-.47,1.58],
  flint:['cart',-.46,1.37,1.56],
  harlech:['fish',0,-.47,1.52],
  llanblethian:['smith',0,-.44,1.42],
  rhuddlan:['fish',0,-.47,1.58],
  tenby:['cart',-.46,1.37,1.54],
  'white-castle':['stable',1.51,.86,1.58]
}

export function watchPoint(plans){
  const {id}=plans[0]
  // The inner curtain at Kidwelly hides the visitors. Look up towards
  // the near face of the western tower from the outer circuit.
  if(id==='kidwelly')return [-33.1,-.9,4.23]
  const [kind,x,z,h]=watch[id]
  const plan=plans.find(p=>p.kind===kind)
  return plan.at(x,z,h+plan.ground(x,z))
}

export function attention([x,n,h],pose,ground){
  const dx=x-pose.x,dn=n-pose.n,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw)
  const turn=Math.atan2(dx*c+dn*s,dx*s-dn*c)
  const fade=(.784-Math.abs(turn))/.397
  if(fade<=0)return
  const a=Math.min(1,fade),dip=Math.atan2(ground+2.34-h,Math.hypot(dx,dn))
  return {turn,dip,weight:a*a*(3-2*a)}
}
