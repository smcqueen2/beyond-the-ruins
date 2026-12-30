import {hinge} from '../../castles/ogmore/threejs/src/joints.js'
import {rootTurn} from './root-visit.mjs'

const {sin,cos,PI,atan,min,max}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// Two short steps beside Coity's cart. Shift the hips to the standing
// leg before lifting the other boot. Returning along the same poses
// puts the other foot down first, including on a direct seek.
export function carterStance(T,size,ground){
  const v=(...p)=>new T.Vector3(...p)
  const up=v(0,1,0),yaw=new T.Quaternion()
  const surface=ground?(x,z)=>ground(size*x,size*z)/size:()=>0
  const move=(bone,from,to)=>bone.position.copy(to).sub(from.applyQuaternion(bone.quaternion))
  const align=(bone,from,to)=>bone.quaternion.setFromUnitVectors(
    from.normalize().applyQuaternion(yaw),to.normalize()).multiply(yaw)
  function foot(sign,f){
    const phase=(f-(sign>0?.06:.58))/.36
    const swing=.038*sin(PI*max(0,min(1,phase)))**2
    // Keep both ends of the sole still through lift-off and contact.
    const bearing=rootTurn*ease((phase-.13)/.74)
    const c=cos(bearing),s=sin(bearing)
    const x=.103*sign,X=x*c,Z=-x*s
    const at=(u,w)=>surface(X+u*c+w*s,Z-u*s+w*c)
    const height=at(0,0),along=(at(0,.18)-at(0,-.076))/.256
    const side=(at(.049,0)-at(-.049,0))/.098
    const ankle=v(X,height+.079+swing,Z)
    return {sign,x,ankle,height,bearing,swing,rock:0,pitch:-atan(along),across:atan(side),
      gx:c*side+s*along,gz:c*along-s*side}
  }
  return function step(bones,shade,turn=0){
    const f=turn/rootTurn
    const shift=.053*(ease(f/.17)-2*ease((f-.31)/.38)+ease((f-.83)/.17))
    yaw.setFromAxisAngle(up,turn)
    const feet=[foot(-1,f),foot(1,f)]
    const lift=min(0,...feet.map(a=>a.height))-.004-.01*Math.abs(shift)/.053
    const centre=v(-shift,lift,0).applyQuaternion(yaw)
    // The elbows, hands and onions are solved together before turning.
    // Apply a single rigid transform to that entire assembly.
    bones[0].position.set(0,0,0)
    bones[0].quaternion.identity()
    for(let i=0;i<=10;i++){
      bones[i].quaternion.premultiply(yaw)
      bones[i].position.applyQuaternion(yaw).add(centre)
    }
    for(const {sign,x,ankle,bearing,pitch,across} of feet){
      const i=sign<0?11:14
      const thigh=bones[i],calf=bones[i+1],boot=bones[i+2]
      const hip=v(x,.84,0).applyQuaternion(yaw).add(centre)
      const knee=hinge(hip,ankle,.406,.366,v(.064*sign,0,1).applyQuaternion(yaw))
      align(thigh,v(0,-.4,.019),knee.clone().sub(hip))
      align(calf,v(0,-.36,-.019),ankle.clone().sub(knee))
      boot.rotation.set(pitch,bearing,across,'YXZ')
      move(thigh,v(x,.84,0),hip)
      move(calf,v(x,.44,.019),knee)
      move(boot,v(x,.08,0),ankle)
    }
    shade.move(feet)
  }
}
