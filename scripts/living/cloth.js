import {clothContact} from './cloth-contact.js'

// Position-based dynamics on a regular cut, in metres. Row zero is sewn
// to the rig. A wrapped skirt has one shared column across the back seam.
const dt=1/60
const {sin,cos,sqrt,min,max}=Math

export function createSheet(cols,rows,closed,rest,{
  travel=.105,phase=0,thickness=.008,pinEnd=false,floor=.032,exposure=1,project
}={}){
  const positions=rest.slice(),previous=rest.slice(),guide=rest.slice(),last=rest.slice()
  const pinned=3*cols,links=[],limit=new Float32Array(rest.length/3)
  const end=positions.length-(pinEnd?pinned:0)
  const contact=thickness>0?clothContact(cols,rows,closed,thickness,end):null
  function link(i,j,stiffness){
    if(j<pinned||i>=end||i<pinned&&j>=end)return
    const length=Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2])
    links.push(i,j,length,i<pinned||j>=end?stiffness:.5*stiffness)
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=3*(y*cols+x),right=3*(y*cols+(x+1)%cols)
    limit[i/3]=travel*(pinEnd?2*min(y,rows-1-y):y)/(rows-1)
    // Warp, weft, both bias diagonals and softer two-edge bend springs.
    if(closed||x+1<cols)link(i,right,.89)
    if(y+1<rows){
      link(i,i+pinned,.97)
      if(closed||x+1<cols){
        link(i,right+pinned,.46)
        link(right,i+pinned,.46)
      }
    }
    if(closed||x+2<cols)link(i,3*(y*cols+(x+2)%cols),.19)
    if(y+2<rows)link(i,i+2*pinned,.24)
  }
  const pairs=new Float32Array(links)
  let time,tick
  const obstacles=[],old=[]
  const seam=guide.subarray(0,pinned)
  const cuff=guide.subarray(end)
  const held=positions.subarray(0,pinned),hem=positions.subarray(end)

  function pin(){
    positions.set(seam)
    if(pinEnd)positions.set(cuff,end)
  }

  function colliders(capsules,f){
    for(let j=0;j<capsules.length;j++){
      const c=obstacles[j],a=old[j],b=capsules[j]
      for(let k=0;k<7;k++)c[k]=a[k]+f*(b[k]-a[k])
      for(let k=0;k<3;k++)c[k+3]-=c[k]
      c[7]=1/max(1e-12,c[3]*c[3]+c[4]*c[4]+c[5]*c[5])
    }
  }

  function step(speed){
    const p=positions
    const gust=exposure*(2.6*sin(2.14*tick+phase)+1.4*sin(4.7*tick))
    const drag=exposure*(1.36*cos(2.87*tick+phase)-min(6,3.1*speed))
    previous.set(held)
    if(pinEnd)previous.set(hem,end)
    pin()
    for(let i=pinned;i<end;i+=3){
      const ripple=exposure*sin(6.8*tick+9*rest[i]+6*rest[i+1]+phase)
      const x=p[i],y=p[i+1],z=p[i+2]
      // Damped Verlet. A soft spring towards the animated lining retains
      // the volume of the cut without prescribing the fold motion.
      p[i]+=.93*(x-previous[i])+dt*dt*(gust+1.9*ripple+72*(guide[i]-x))
      p[i+1]+=.93*(y-previous[i+1])+dt*dt*(-9.81+72*(guide[i+1]-y))
      p[i+2]+=.93*(z-previous[i+2])+dt*dt*(drag-1.7*ripple+72*(guide[i+2]-z))
      previous[i]=x
      previous[i+1]=y
      previous[i+2]=z
    }
    solve()
  }

  function solve(reset=false){
    const p=positions
    // A plain seek must preserve the exact fitted pose if nothing is
    // touching. The final pass alone enforces contact and movement limits.
    const fitOnly=reset&&!obstacles.length&&!project
    for(let pass=fitOnly?2:0;pass<3;pass++){
      if(!fitOnly)for(let k=0;k<pairs.length;k+=4){
        const a=pairs[k],b=pairs[k+1]
        const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
        const d=sqrt(x*x+y*y+z*z)
        if(d<1e-7)continue
        const s=(1-pairs[k+2]/d)*pairs[k+3]
        if(a>=pinned){
          p[a]+=s*x
          p[a+1]+=s*y
          p[a+2]+=s*z
        }
        if(b<end){
          p[b]-=s*x
          p[b+1]-=s*y
          p[b+2]-=s*z
        }
      }
      // Resolve folds on the relaxed cut. Body, prop and travel limits
      // have final say if there is no room between layers.
      if(pass===2)contact?.(p,previous)
      for(let i=pinned;i<end;i+=3){
        const x=p[i]-guide[i],y=p[i+1]-guide[i+1],z=p[i+2]-guide[i+2]
        const d=x*x+y*y+z*z,r=limit[i/3]
        if(d>r*r){
          const s=r/sqrt(d)
          p[i]=guide[i]+x*s
          p[i+1]=guide[i+1]+y*s
          p[i+2]=guide[i+2]+z*s
        }
        for(let j=0;j<obstacles.length;j++){
          const c=obstacles[j]
          let dx=p[i]-c[0],dy=p[i+1]-c[1],dz=p[i+2]-c[2]
          const u=max(0,min(1,(dx*c[3]+dy*c[4]+dz*c[5])*c[7]))
          dx-=u*c[3]
          dy-=u*c[4]
          dz-=u*c[5]
          const distance=dx*dx+dy*dy+dz*dz
          if(distance<c[6]*c[6]){
            if(distance<1e-12){p[i]+=c[6];continue}
            const s=c[6]/sqrt(distance)-1
            p[i]+=s*dx
            p[i+1]+=s*dy
            p[i+2]+=s*dz
          }
        }
        p[i+1]=max(floor,p[i+1])
      }
      if(project){
        project(p,guide)
        pin()
      }
    }
  }

  // Sample moving seams and collision capsules [a.xyz,b.xyz,radius]
  // on the same fixed clock. Never catch up after seeking or hiding.
  function update(t,targets,capsules,reset=false,speed=0){
    if(reset||time===undefined||t<time||t-time>.15||capsules.length!==old.length){
      time=tick=t
      positions.set(targets)
      guide.set(targets)
      last.set(targets)
      old.length=obstacles.length=capsules.length
      for(let j=0;j<capsules.length;j++){
        old[j]??=new Float32Array(7)
        obstacles[j]??=new Float32Array(8)
        old[j].set(capsules[j])
      }
      // A seek can land halfway through a stride. Fit over the current
      // legs even on this first frame, then discard any starting velocity.
      previous.set(targets)
      colliders(capsules,1)
      solve(true)
      previous.set(positions)
      return true
    }
    if(t===time)return false
    let changed=false
    while(tick+dt<=t+1e-9){
      tick+=dt
      const f=min(1,(tick-time)/(t-time))
      for(let i=0;i<guide.length;i++)guide[i]=last[i]+f*(targets[i]-last[i])
      colliders(capsules,f)
      step(speed)
      changed=true
    }
    time=t
    last.set(targets)
    for(let j=0;j<old.length;j++)old[j].set(capsules[j])
    return changed
  }
  return {positions,guide,update}
}
