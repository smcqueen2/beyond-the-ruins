import * as T from 'three'

// Only the detailed Ogmore actor opts in. Preserve the shared cues,
// basket path, and the simpler grips used on other figures.
export function fitCarrier(root,rig){
 const body=root.getObjectByName('Garment')
 rig.grasp=carrierGrip(body)
 rig.fold=carrierFold(body,rig.basket)
}

// The apple is 88 mm across. Hold it between thumb and fingertips,
// with the centre expressed in the hand's bind frame. Turn the wrist
// while lifting it clear of the neighbouring loaves.
function carrierGrip(body){
 // Keep the wrist tucked into the cuff through the bend. In the bind
 // pose the hand is rigid all the way up to its open end, inside the wool.
 const {position,skinIndex,skinWeight}=body.geometry.attributes
 const bones=body.skeleton.bones
 for(const side of ['L','R']){
  const joint=k=>bones.indexOf(body.skeleton.getBoneByName(k+side))
  const palm=joint('Hand'),forearm=joint('Lower')
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)!==palm||position.getY(i)<=.791)continue
   const weight=.82*T.MathUtils.smoothstep(position.getY(i),.791,.83)
   skinIndex.setY(i,forearm)
   skinWeight.setXY(i,1-weight,weight)
  }
 }
 const centre=new T.Vector3(),apple=new T.Vector3(-.022,-.106,.018)
 const palm=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ')
 return (s,hand,pick,lift)=>{
  angle.set(-.54-pick*(.04+.91*lift),s*.105-pick*(.885-.345*lift),
   -s*.255+pick*(.383-.09*lift))
  palm.setFromEuler(angle)
  centre.set(.015*s,-.079,-.002).lerp(apple,pick).applyQuaternion(palm)
  // Undo the lightweight grip offset. Return the wrist to the arm solver.
  // The fingertips clear the outside strand before travelling inwards.
  hand.x+=pick*(.4*(1-pick)**6-.029)
  hand.y-=.011+.005*pick
  hand.z+=.014*pick
  hand.sub(centre)
  return palm
 }
}

// Gather the front of the skirt against the back of the moving basket.
// The authored pose is a loose skirt over the knees. Both cloth layers
// must stay behind the wicker even when the knees open in the crouch.
function carrierFold(body,basket){
 const geometry=body.geometry
 const {position,skinIndex,skinWeight}=geometry.attributes
 const bones=body.skeleton.bones,hem=body.skeleton.getBoneByName('Hem'),skirt=body.skeleton.getBoneByName('Skirt')
 const edge=bones.indexOf(hem),top=bones.indexOf(skirt)
 const gather=body.morphTargetDictionary.Gather,settle=body.morphTargetDictionary.Settle
 const shapes=geometry.morphAttributes.position,front=[]
 const p=new T.Vector3(),a=p.clone(),b=p.clone()
 for(let i=0;i<position.count;i++){
  const bone=skinIndex.getX(i)
  if((bone!==edge&&bone!==top)||position.getZ(i)<.05)continue
  const mix=bone===edge?skinWeight.getX(i):1-skinWeight.getX(i)
  const bind=p.fromBufferAttribute(position,i).clone()
  const pleat=a.fromBufferAttribute(shapes[gather],i).clone()
  const release=b.fromBufferAttribute(shapes[settle],i).clone()
  const clearance=(pleat.y||pleat.z) ? .015 : .039
  front.push({i,bind,pleat,release,clearance,mix})
 }
 if(!front.length)return
 let last
 return t=>{
  if(t===last)return
  last=t
  skirt.updateMatrix()
  hem.updateMatrix()
  const g=body.morphTargetInfluences[gather],s=body.morphTargetInfluences[settle]
  for(const {i,bind,pleat,release,clearance,mix}of front){
   p.copy(bind).addScaledVector(pleat,g).addScaledVector(release,s)
   a.copy(p).applyMatrix4(hem.matrix)
   b.copy(p).applyMatrix4(skirt.matrix)
   b.lerp(a,mix).sub(basket.position)
   const y=T.MathUtils.clamp(b.y,0,.31),outside=Math.abs(y-b.y)
   // A quadratic section follows the taper of the willow. Keep the
   // wide triangles capping the lower hem on the plane behind it.
   const max=(bind.y<.28?0:1.82)*b.x*b.x-.146-.175*y-clearance+outside*.53
   const depth=b.z-max
   // Ease through the last 4 cm, then undo the blended z scale.
   // Always work from the original folds so seeking stays reversible.
   const shift=depth>.04?depth:Math.max(0,depth+.04)**2/.16
   position.setZ(i,bind.z-shift/(1+mix*(hem.matrix.elements[10]-1)))
  }
  position.clearUpdateRanges()
  position.addUpdateRange(3*front[0].i,3*(front.at(-1).i-front[0].i+1))
  position.needsUpdate=true
 }
}
