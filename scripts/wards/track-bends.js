import {MathUtils} from 'three'

// The two wheel lines share a slight drift, in metres along each road.
export const driftLimit=.15,wheelReach=.32+driftLimit

export function drift(a,b,along){
  return .094*Math.sin(along*.63+b)+.052*Math.sin(along*1.04+a)
}

export function wheelWear(distance,lane){
  return 1-MathUtils.smoothstep(Math.abs(distance-lane),.044,.32)
}

// Orient both segments away from the join. Keep the original orientation
// for evaluating drift, so each wheel meets the straight rut on either side.
function endpoint(path,sign){
  const [a,b,c,d,w]=path,length=Math.hypot(c-a,d-b)
  return {path,length,sign,x:sign>0?a:c,y:sign>0?b:d,h:path[sign>0?5:6]||0,
    u:sign*(c-a)/length,v:sign*(d-b)/length,lane:Math.min(.73,.24*w)}
}

function offset(p,x,y){
  const along=(p.sign>0?0:p.length)+p.sign*(p.u*x+p.v*y)
  return p.sign*drift(p.path[0],p.path[1],along)
}

// Leave junctions, bridges, gate aprons and short links untouched.
// Two bends on opposite ends of a road must not overlap.
function clearance(site,p,q){
  const {x,y}=p
  let reach=Math.min(3.55,.42*p.length,.42*q.length)
  for(const road of site.paths){
    if(road===p.path||road===q.path)continue
    const [a,b,c,d,w]=road,u=c-a,v=d-b
    const t=MathUtils.clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1)
    reach=Math.min(reach,Math.hypot(a+u*t-x,b+v*t-y)-w*.5-.26)
  }
  for(const [a,b,w,d] of site.gates)reach=Math.min(reach,Math.hypot(a-x,b-y)-Math.hypot(w,d)*.5-.19)
  return reach
}

// Replace the two fading ends in the existing red channel. For an ordinary
// bend the centre follows a quadratic Bézier, tangent to each straight and
// controlled by their shared endpoint. The shoulders and regrowth stay put.
export function bendTracks(site,data,n,west,south,scale){
  if(site.terrain==='dunes'||site.id==='swansea')return
  const ends=new Map()
  for(const path of site.paths){
    if(path[4]<2.2||path[7]&&path[7]!=='road')continue
    for(const sign of [1,-1]){
      const p=endpoint(path,sign),key=p.x+','+p.y
      if(!ends.has(key))ends.set(key,[])
      ends.get(key).push(p)
    }
  }
  for(const pair of ends.values()){
    if(pair.length!==2)continue
    const [p,q]=pair,dot=p.u*q.u+p.v*q.v,turn=p.v*q.u-p.u*q.v
    if(dot>.02||Math.abs(p.h-q.h)>.02)continue
    const reach=clearance(site,p,q)
    if(reach<2.49)continue
    const length=Math.min(2.13,reach-1.04),k=.5/(length*(1-dot))
    const lo=a=>Math.max(0,Math.floor((a-reach)*scale)),hi=a=>Math.min(n,Math.ceil((a+reach)*scale))
    const i0=lo(p.x-west),i1=hi(p.x-west),j0=lo(p.y-south),j1=hi(p.y-south)
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
      const x=(i+.5)/scale+west-p.x,y=(j+.5)/scale+south-p.y
      const r2=x*x+y*y
      if(r2>=reach*reach)continue
      // Project onto the chord to find t. Divide by the length of
      // the interpolated normal to keep the gauge through the turn.
      const t=MathUtils.clamp(.5+k*(x*(p.u-q.u)+y*(p.v-q.v)),0,1)
      const a=x*p.v-y*p.u,b=y*q.u-x*q.v,s=t*(1-t)
      const distance=(t*a+(1-t)*b-length*turn*s)/Math.sqrt(1-2*s*(1+dot))
      const lane=t*p.lane+(1-t)*q.lane,index=2*(i+j*n)
      if(!data[index]&&Math.abs(Math.abs(distance)-lane)>wheelReach)continue
      const across=distance+t*offset(p,x,y)-(1-t)*offset(q,x,y)
      const wear=wheelWear(Math.abs(across),lane)
      const w=1-MathUtils.smoothstep(Math.sqrt(r2),reach-.72,reach)
      data[index]=Math.round((1-w)*data[index]+w*wear*255)
    }
  }
}
