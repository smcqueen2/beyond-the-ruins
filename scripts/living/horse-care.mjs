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

// The seven outdoor rails are approached from different parts of the
// yard. Positions are lateral, forward and vertical in the stall frame.
// The opening instant belongs to the whole incident, including the
// person, horse, lead and the moving hay beneath the muzzle.
const yard={
  'carreg-cennen':{eye:[-.65,3.97,1.52],look:[.31,.87,1.204],scale:1.026,offset:-.023,start:6.6},
  coity:{eye:[.389,3.82,1.734],look:[.33,.87,1.229],scale:.901,offset:.017,start:2.72},
  dinefwr:{eye:[1.83,3.73,1.66],look:[.331,.83,1.225],scale:1.043,offset:.072,start:0},
  kidwelly:{eye:[-1.34,3.68,1.71],look:[.23,.91,1.258],scale:1.044,offset:-.019,start:3.2},
  ogmore:{eye:[-.97,3.74,1.625],look:[.232,.953,1.247],scale:1.02,offset:-.034,start:3.83},
  rhuddlan:{eye:[2.35,3.42,1.774],look:[.367,.96,1.242],scale:1.101,offset:.113,start:8.14},
  'white-castle':{eye:[-.055,3.935,1.89],look:[.28,.978,1.224],scale:.968,offset:.01,start:.45}
}

// Offsets are fractions of the frame height at unit zoom. Keep the
// handler and the nose in view throughout the feeding or grooming arc.
export function careFrame(plan){
  if(plan.indoors)return {scale:.89,offset:plan.key==='daily-life'?.105:-.105}
  if(plan.kind==='stable'){
    const {scale,offset}=yard[plan.id]
    return {scale,offset}
  }
  if(plan.role==='groom')return {scale:1.17,offset:.009}
  return {scale:.915,offset:-.014}
}

// Two pack views catch the stroke in progress.
export function careStart({id,kind,indoors}){
  if(kind==='stable'&&!indoors)return yard[id].start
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
    eye=at(...yard[id].eye)
    look=at(...yard[id].look)
  }else{
    // Move around the nose where a hand is already on the cheek strap.
    if(id==='dolwyddelan')eye=at(-2.92,.79,1.69)
    else if(id==='montgomery')eye=at(-2.78,1.109,1.585)
    else eye=['candleston','dolforwyn','swansea'].includes(id)?at(-1.88,1.94,1.44):at(-2.38,1.69,1.62)
    look=at(role==='groom'?-1.014:-1.105,.39,1.395)
  }
  return {...view,eye,look,note:view.note+' This scene is imagined.',source:plan.key}
}
