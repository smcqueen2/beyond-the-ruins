// An offered palm at Flint, a smaller question at Rhuddlan. The archers
// indicate the ridge and the forge. Grosmont's noble keeps a coin in the
// other hand. Angles in radians, little finger to index, fan, then thumb.
const replies={
  flint:[-.14,-.03,.11,.27,.093,.41],
  rhuddlan:[-.27,-.17,-.04,.12,.043,.24],
  'castell-y-bere':[-.32,-.24,-.17,.34,.055,.22],
  llanblethian:[-.24,-.14,.09,.24,.074,.3],
  grosmont:[-.18,-.12,-.04,.07,.028,.19]
}
const {min,sin,cos}=Math

// Apply in the free hand's rest frame before the existing answering
// gesture. The coil, bow and disc stay on their original hand frames.
export function newsHand(strip,look,hand,s){
  const angles=replies[look.rider?.id]
  if(!angles||!look.rider.attendant||look.mounted||look.grips?.[s>0?1:0]||
     (look.role==='noble'?s>0:s<0))return strip
  return (bone,dye,kind,n,rows,sample)=>{
    if(bone!==hand||kind!==4)return strip(bone,dye,kind,n,rows,sample)
    // The palm starts under the sleeve, the thumb at its base and the
    // other digits at the knuckles. Both meshes use these same anchors.
    const [,y,z]=sample(0,0)
    const palm=z<-.08,thumb=!palm&&z<-.035
    const angle=palm?0:thumb?angles[5]:angles[y<-.018?0:y<0?1:y<.018?2:3]
    const fan=angles[4]*y/.027
    const c=cos(angle),d=sin(angle),u=cos(fan),v=sin(fan)
    return strip(bone,dye,kind,n,rows,(...args)=>{
      const p=sample(...args)
      if(p[2]<=-.049)return p
      if(thumb){
        // Open from the pad. Keep the joint buried at its root.
        const x=s*p[0]+.012,h=p[1]-.029,t=min(1,(p[2]+.049)/.042)
        p[0]+=s*t*((c-1)*x+d*h)
        p[1]+=t*((c-1)*h-d*x)
      }else{
        // The outside edge of the palm cups towards the thumb. Rotate
        // each digit at its own knuckle without lengthening the fingers.
        const cup=.003*min(1,(p[2]+.049)/.042)*(p[1]/.036)**2
        const x=s*p[0]-.006,h=p[1]-y,r=c*p[2]-d*x
        p[0]=s*(.006+c*x+d*p[2]-cup)
        p[1]=y+u*h+v*r
        p[2]=u*r-v*h
      }
      return p
    })
  }
}
