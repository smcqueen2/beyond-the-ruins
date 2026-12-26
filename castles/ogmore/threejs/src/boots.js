import * as T from 'three'

// Reshape the practice pair's copy of the watchman's shoes. Preserve
// the authored sole, upper and cuff topology, including split normals
// along the sole edge. Work once in the binding pose, in metres.
export function fitBoots(body){
 const g=body.geometry
 const {position:p,cutPattern,normal,color,_surface,skinIndex,skinWeight}=g.attributes
 const {smoothstep:s}=T.MathUtils
 const tint=new T.Color()
 const changed=[]
 const calves=['CalfL','CalfR'].map(name=>body.skeleton.bones.findIndex(b=>b.name===name))
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)
  if(y>.22)continue
  const sign=Math.sign(p.getX(i)),centre=.108*sign
  const x=p.getX(i)-centre,z=p.getZ(i)
  let u,v,h
  if(_surface.getX(i)===0){
   // Tuck the hose inside the leather as the shin moves over the foot.
   const scale=y<.12?.66:.78
   u=x*scale
   v=z*scale
   h=y
  }else if(_surface.getX(i)===2){
   if(y<.11){
    // Recover the angle on the original boot. The third ring on the
    // upper starts farther back at the instep. Keep each seam continuous.
    const instep=y>.08
    const a=Math.atan2(x/(instep?.062:.068),(z-(instep?.026:.06))/(instep?.098:.143))
    const w=Math.sin(a),t=.5+.5*Math.cos(a)
    const heel=1-s(t,.07,.38),toe=s(t,.74,.995),ball=s(t,.4,.62)*(1-s(t,.71,.96))
    const arch=s(t,.13,.35)*(1-s(t,.35,.54))
    const inside=s(-w*sign,-.2,.63)
    // Sole rings sit at 0, 18 and 27 mm. The upper starts at 20 mm.
    const base=y<.0185||(y>.025&&y<.029)
    const radius=.052+.021*heel+.012*ball-.021*toe-.009*arch*inside
    const size=base?(y<.002?.985:y<.02?1.04:1):.963
    u=size*w*radius-.013*sign*t**4
    v=-.075+.304*t
    const spring=.012*toe+.009*arch*(.4+.6*inside)
    if(base){
     h=spring+(y<.002?0:y<.02?.011:.016)
     tint.setHex(y<.002?0x2d1b14:y<.02?0x775134:0x3e2417)
    }else{
     const scuff=toe*.26+.07*Math.sin(8*a)+.05*Math.cos(17*a)
     tint.setHex(0x633c27).multiplyScalar(.88+scuff)
     if(y<.04)h=.014+spring
     else if(!instep){
      h=.056+.011*heel-.017*toe
      v-=.009*t
     }else{
      // Smooth throat, low toe box and a pronounced heel counter.
      v=-.067+.227*t
      h=.099-.039*s(t,.48,.99)+.004*heel
      u=w*(.05+.006*heel+.01*ball)-.004*t*sign
     }
    }
   }else{
    const a=Math.atan2(x,z)
    // The turned cuff has a wider rim than the tube it overlaps.
    const low=y<.15,band=y>.183&&(y<.187||Math.hypot(x/.069,z/.071)>.995)
    const radius=low?.052:band?.063:.056
    u=radius*Math.sin(a)
    v=(radius+.002)*Math.cos(a)
    h=low?.122:y<.183?.169:band?(y<.19?.174:.195):.24
    // The greave and cuff travel with the tibia, keeping the ankle
    // closed even at maximum dorsiflexion in the final deep lunge.
    if(!low){
     skinIndex.setX(i,calves[sign<0?0:1])
     skinWeight.setXYZW(i,1,0,0,0)
    }
    tint.setHex(band?0x352017:0x593420).multiplyScalar(.93+.091*Math.cos(4*a))
   }
   color.setXYZ(i,tint.r,tint.g,tint.b)
  }else continue
  p.setXYZ(i,centre+u,h,v)
  cutPattern.copyAt(i,p,i)
  changed.push(i)
 }
 // Transfer fresh normals only to the fitted parts, keeping the
 // exported shading elsewhere intact.
 const surface=new T.BufferGeometry()
 surface.setAttribute('position',p)
 surface.setIndex(g.index)
 surface.computeVertexNormals()
 for(const i of changed)normal.copyAt(i,surface.attributes.normal,i)
}
