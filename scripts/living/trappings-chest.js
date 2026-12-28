// Fit both leathers over the actual shoulder. The last part of each
// strap follows the front of the chest towards the breastbone. Interpolate
// on the same triangles as the coat, including its moving neck weights.
const {cos,sin,PI,min,max}=Math
const tau=2*PI
const bronze=0xd1a05a,hide=0x563121,metal=-1.35
const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))

export function breaststrap({m,body,kind,base,braid,face}){
  if(!['braid','discs','oval','boss','tabs','dispatch'].includes(kind))return
  const {chest,lite}=m,{neck}=chest,n=chest[0].length-1
  const strap=kind==='tabs'?0x493125:kind==='oval'?0x956340:base
  const width=kind==='braid'?.024:kind==='tabs'?.037:.031
  const arc=lite?5:10
  const sample=(u,v,s)=>{
    const i=min(chest.length-2,Math.floor(u)),j=Math.floor(v)
    const p=u-i,q=v-j
    const cell=(a,b)=>chest[a][s>0?b:n-b]
    const a=cell(i,j),b=cell(i+1,j),c=cell(i,j+1),d=cell(i+1,j+1)
    // On the mirrored side the skin's diagonal also changes direction.
    const w=s>0?max(0,p+q-1):min(p,q)
    return a.map((x,k)=>x*(1-p-q+w)+b[k]*(p-w)+c[k]*(q-w)+d[k]*w)
  }
  function at(s,index,v,h=0){
    const i=min(4,index),row=chest[i]
    // The near end turns under the leading edge of the saddlecloth.
    const y=1.272-.012*i+v*width
    let j=1
    while(j<n/2&&row[j][1]>y)j++
    const a=row[j-1][1],b=row[j][1]
    const angle=j-1+(a-y)/(a-b)
    const t=max(0,index-4)/arc
    const ring=i+(3.13+.263*v)*sin(t*PI*.5)
    const around=angle+(n*.5-angle)*t
    const [x,level,z,k]=sample(ring,around,s)
    const out=.009+h
    const tilt=(1-t)*1.265+max(0,4-i)*.073
    return [x+s*out*sin(tilt),level,z+out*cos(tilt),1,body,neck,k]
  }
  for(const s of [-1,1]){
    m.grid(4+arc,lite?2:4,(i,t,u)=>{
      const v=u*2-1
      const [x,y,z,,,,k]=at(s,i,v,.003*(1-v*v))
      const dye=u===0||u===1?braid:strap
      m.vertex(x,y,z,dye,.72+.27*u,-.31,t*5,u,body,neck,k)
    },s<0,false)
    if(!lite){
      for(const edge of [-.83,.83])m.cord(body,braid,path(4+arc,
        t=>at(s,Math.round(t*(4+arc)),edge,.003)),.003,.003,.03,4)
    }
    if(kind==='braid'){
      for(const k of [-1,1])m.cord(body,k>0?braid:face,path(4+arc,
        t=>at(s,Math.round(t*(4+arc)),k*.46*cos(7*t*PI),.007)),.005,.006,.05,4)
    }
  }

  // Hammered edge, shallow dish and a raised centre. Attach the entire
  // boss to its local blend of the two bones so it keeps its shape.
  function disc(s,t,r,tint,stretch=1){
    const [x,y,z,,,,weight]=at(s,4+arc*t,0,.004)
    const a=s*1.265*(1-t),ca=cos(a),sa=sin(a)
    const profile=lite?[[0,.011],[.91,.005],[1,0]]:[[0,.017],[.54,.007],[.77,.005],[.88,.009],[1,0]]
    m.grid(profile.length-1,lite?7:12,(i,_,u,sn,cs)=>{
      const [rad,h]=profile[i],dx=r*rad*sn
      const dye=i===1&&kind==='oval'?face:tint
      m.vertex(x+ca*dx+sa*h,y+stretch*r*rad*cs,z+ca*h-sa*dx,
        dye,i===2?.56:.98,metal,u,rad,body,neck,weight)
    })
  }
  if(kind==='boss'||kind==='discs'||kind==='oval'){
    disc(1,1,kind==='oval'?.044:.04,kind==='discs'?face:bronze,kind==='oval'?1.39:1)
    for(const s of [-1,1]){
      disc(s,.66,kind==='boss'?.031:.018,braid)
      if(kind==='discs')for(const t of [.16,.405])disc(s,t,.021,bronze)
    }
  }else if(kind==='tabs'){
    for(let j=-2;j<=2;j++){
      const s=j>0?1:-1,t=1-.246*Math.abs(j)
      const [x,y,z,,,,weight]=at(s,4+arc*t,-.43,.006)
      const a=s*1.265*(1-t),ca=cos(a),sa=sin(a)
      m.grid(3,2,(i,u,v)=>{
        const dx=(.5-v)*(i===3?.008:.062),h=.005+.013*u
        m.vertex(x+dx*ca+sa*h,y-u*.09,z-dx*sa+ca*h,
          v===.5&&i<3?hide:braid,.74+.18*u,-.2,u,v,body,neck,weight)
      })
      if(!lite)disc(s,t,.012,bronze)
    }
  }else if(kind==='dispatch'){
    const p=at(1,4+arc,0,.01)
    for(const s of [-1,1]){
      m.cord(body,face,path(lite?6:12,t=>{
        const a=t*tau
        return [p[0]+s*.043*sin(a),p[1]-.047*(1-cos(a)),p[2]+.018*sin(a),1,body,neck,p[6]]
      }),.009,.012,.21,4)
      m.cord(body,base,path(4,t=>[p[0]+s*.021*sin(5*t),p[1]-.14*t,p[2]+.011+.018*t,1,body,neck,p[6]]),
        .007,.011,.15,4)
    }
    disc(1,1,.023,bronze)
  }else disc(1,1,.023,braid)
}
