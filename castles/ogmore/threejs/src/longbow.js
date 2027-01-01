import {Euler,MathUtils,Quaternion,Vector3} from 'three'

// Metres in the grip frame, +Z forward. Mirror only the lateral bend
// for a bow held on the other side of the body. The string joins the
// two nocks and passes inside the grip, clear of the bow arm.
export function stave(t,side=1){
 return new Vector3(-side*.178*t*t,.84*t,-.034*t*t)
}

export function bowstring(y){
 return stave(1).setY(y)
}

// A moving guard needs more room for the knee and hem than a standing
// one. Both bring the same grip across the chest for inspection.
export function guardBow(carry,reach,pitch,inspect){
 const {lerp}=MathUtils
 const grip=new Vector3(lerp(reach,.107,inspect),1.218+carry-.038*inspect,lerp(reach,.432,inspect))
 const rotation=new Quaternion().setFromEuler(new Euler(lerp(pitch,.12,inspect),-.18*inspect,.14*inspect,'YXZ'))
 return {grip,rotation}
}
