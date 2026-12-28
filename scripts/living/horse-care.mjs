// Each close view follows an existing actor and animal. The key names
// belong to the visitor. The stalls inside Dinefwr share the same roof.
const stable={
  'carreg-cennen':['After the climb','The iron comb hangs ready. A groom lets out the lead as the horse reaches for hay.'],
  coity:['A feed by the barn','A scoop hangs on the post. The groom has brought water for a horse from the road.'],
  dinefwr:['A pad for the saddle','The groom waits in the first stall. The pad on the rail will soften the weight of the saddle.'],
  kidwelly:['Room for a guest','More visitors have arrived. The groom sets aside the coloured browbands before the next horse comes in.'],
  ogmore:['Mud from the crossing','A damp cloth hangs on the rail. The groom has been rubbing the mud from a horse after the crossing.'],
  rhuddlan:['A message for the gate','A leather case awaits the messenger. Watch the slack in the rope as the horse turns towards the manger.'],
  'white-castle':['A rider goes on foot','The rider has left a hood on the rail. The groom tends the horse while its owner crosses to the inner ward.']
}
const farStall=['A loose buckle','A strap lies open by the second stall. The groom steadies the lead while the horse pulls at the hay.']
const terrace=['Waiting on the terrace','One horse is still at the outside rail. Its groom waits for the others to come out of the long building.']

const pack={
  candleston:['Space for the cloth','The groom checks the bridle before the return journey. One side of the pack still has room for the new cloth.'],
  'carreg-cennen':['A shoe for the smith','A worn horseshoe is travelling up the ridge with the grain. The groom keeps hold of the lead as the horse turns.'],
  cilgerran:['Fish for the household','A pilgrim points out the load of fish. A porter will take the catch the rest of the way.'],
  dinefwr:['Bread for the road','A porter cradles bread for the journey. There is more to pack before the horses can leave the terrace.'],
  dolforwyn:['A broken fastening','The archer inspects a damaged fitting. Until the smith can mend it, the chest must travel tied shut.'],
  dolwyddelan:['Loaves for the pass','The bread has come from the oven by the wall. The horse turns towards the groom as they wait for another load.'],
  montgomery:['An apple out of place','An apple has slipped down the side of the pack. The groom has both hands busy with the bridle.'],
  newcastle:['Greens for the kitchen','The groom calms the horse beside a load of onions and leeks. The cook is waiting for the herbs.'],
  pennard:['A jug among the pots','The porter lifts a jug out of its packing. The pots have survived the journey over the sand.'],
  swansea:['A tally for the cloth','The groom waits for word of where to take the wool. The two halves of a notched tally should fit together.']
}

export function careView({id,kind,key}){
  if(kind==='pack'){
    const [label,note]=pack[id]
    return {kind:'bridle',key:'daily-bridle',label,note}
  }
  if(kind!=='stable')return
  const second=id==='dinefwr'&&key==='daily-life-6'
  const third=id==='dinefwr'&&key==='daily-life-7'
  const [label,note]=second?farStall:third?terrace:stable[id]
  return {kind:'rail',key:second?'daily-rail-2':third?'daily-rail-3':'daily-rail',label,note}
}

// Offsets are fractions of the frame height at unit zoom. Keep the
// handler and the nose in view throughout the feeding or grooming arc.
export function careFrame(plan){
  if(plan.indoors)return {scale:.89,offset:plan.key==='daily-life'?.105:-.105}
  if(plan.kind==='stable')return {scale:.9,offset:-.035}
  if(plan.role==='groom')return {scale:1.17,offset:.009}
  return {scale:.915,offset:-.014}
}

// Two opening views catch the stroke in progress. The horse and both
// hands receive the same time, including when motion is paused.
export function careStart({id,kind}){
  return kind!=='pack'?0:id==='dolwyddelan'?9.467:id==='montgomery'?5.8:0
}

export function careCamera(plan){
  const view=careView(plan)
  if(!view)return
  const {id,at,role,indoors,kind}=plan
  let eye,look
  if(indoors){
    const side=view.key==='daily-rail'?1:-1
    eye=at(side*2.71,1.39,1.6)
    look=at(side*.738,.67,1.247)
  }else if(kind==='stable'){
    // Leave room on the left for the head to dip into the crib.
    eye=at(.06,3.69,1.8)
    look=at(.338,.916,1.306)
  }else{
    // Move around the nose where a hand is already on the cheek strap.
    if(id==='dolwyddelan')eye=at(-2.92,.79,1.69)
    else if(id==='montgomery')eye=at(-2.78,1.109,1.585)
    else eye=['candleston','dolforwyn','swansea'].includes(id)?at(-1.88,1.94,1.44):at(-2.38,1.69,1.62)
    look=at(role==='groom'?-1.014:-1.105,.39,1.395)
  }
  return {...view,eye,look,note:view.note+' This scene is imagined.',source:plan.key}
}
