// These fictional errands and greetings share the wide view's cast and
// clock. Lens entries use group metres [right, forward, height] for eye
// and aim, followed by the portrait scale ceiling and lateral shift.
const carts={
  coity:['Onions for the barn',
    'The carter lifts a plait of onions from the load. The leeks are still in their basket.',
    [-2.674,3.092,1.63,-1.17,.53,1.31,.762,-.051]],
  flint:['A sound rim',
    'Two jugs travelled here in straw. The carter checks a smaller one for chips along the lip.',
    [-1.883,3.089,1.44,-.576,1.246,1.31,1.46,.024]],
  kenfig:['Room in the street',
    'A trader has lifted two rolls of cloth off the cart. A gap opens up among the bundles behind the horse.',
    [-3.156,2.661,1.45,-.937,.789,1.32,.825,-.17]],
  ogmore:['Dry wool at the crossing',
    'The outer wrapping took a soaking on the way across the river. The carter tilts the bundle to check the red wool beneath a loose fold.',
    [-1.842,2.857,1.42,-.531,1.202,1.28,1.47,.018]],
  rhuddlan:['One fastening short',
    'The guard holds up a bent staple. There is a gap among the iron fittings that came with the timber.',
    [-3.103,2.813,1.62,-.906,.829,1.29,.81,-.207]],
  skenfrith:['By weight at the wharf',
    'The carter keeps one hand on the harness and holds out an iron weight to weigh the sacks.',
    [-1.851,2.861,1.53,-.462,1.272,1.25,1.46,-.03]],
  tenby:['A stop on the hill',
    'Bread has come up from the town. The carter checks the wedge that holds a wheel still on the climb.',
    [-3.121,3.023,1.77,-.906,.807,1.32,.866,-.182]]
}

// The last three numbers put each host beside the opening, relative
// to the horse [right, forward, yaw]. The first three visitors face
// towards the rear. The last two face the horse from the back bench.
const greetings={
  chepstow:['Gloves for the journey',
    'The seal is still on the letter. A pair of gloves waits outside the carriage for the journey ahead.',
    [.606,2.30,1.60,1.108,.231,1.579,1.22,0], [1.23,-2.62,-1.04]],
  denbigh:['One more bed',
    'The clerk brings the accounts. A woman of the household has her wax tablet ready to add a guest to the list.',
    [3.024,-.452,1.44,.883,.217,1.56,1.27,0], [1.24,-2.60,-1]],
  kidwelly:['A wave at the gate',
    'The visitor raises a hand under the canopy. Her host answers with a hand to his breast.',
    [1.295,2.316,1.79,1.038,.322,1.675,1.38,0], [1.23,-2.45,-1.12]],
  laugharne:['A cutting for the garden',
    'The steward has brought fruit. The woman waiting at the carriage has a young cutting wrapped for planting.',
    [3.498,1.401,1.68,1.774,-.138,1.68,1.045,-.002], [1.22,-2.58,-2.34]],
  raglan:['Gold along the edge',
    'The guest has brought fine cloth to court. Her host holds up a length of braid to match against it.',
    [3.601,1.16,1.25,1.756,-.28,1.604,1.095,0], [1.22,-2.74,-2.28]]
}

export function roadView(id){
  const kind=greetings[id]?'welcome':'carter'
  const [label,note]=greetings[id]||carts[id]
  return {key:'daily-'+kind,kind,label,note}
}

export function roadCamera({id,at,key}){
  const [x,z,y,u,v,h]=(greetings[id]||carts[id])[2]
  const view=roadView(id)
  return {...view,eye:at(x,z,y),look:at(u,v,h),source:key,note:view.note+' This scene is imagined.'}
}

export function roadFrame(id){
  const [,,,,,,scale,offset]=(greetings[id]||carts[id])[2]
  return {scale,offset}
}

// Both vehicle types have the same shaft alignment. Keep the horse
// forward so the whole travelling party fits within the host yard.
export function draughtOrigin(){
  const yaw=-1.11
  return {yaw,x:1.49*Math.sin(yaw),z:1.49*Math.cos(yaw)}
}

// The cart workers stay by the flank. The five wagon hosts stand at
// different points outside the side rail, facing the occupied bench.
export function roadPosition(id,{x,z,yaw}){
  if(!greetings[id])return [-.46,1.37,-1.39]
  const [u,v,angle]=greetings[id][3]
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return [x+c*u+s*v,z+c*v-s*u,yaw+angle]
}

// The rail follows the tilted chassis. Read it before the renderer
// traverses the yard and express the result in the actor's parent space.
export function railPoint(animal){
  const frame=animal.bench.parent
  return out=>{
    frame.updateMatrix()
    animal.root.updateMatrix()
    return out.set(.63,1.379,-2.49).applyMatrix4(frame.matrix).applyMatrix4(animal.root.matrix)
  }
}
