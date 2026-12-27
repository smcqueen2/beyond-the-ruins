import * as T from 'three'
import {profile,storeys,lightsFor} from './tower.mjs'

const distance=([x,y],[u,v])=>Math.hypot(u-x,v-y)
const turn=(x,y,degrees)=>{
  const c=Math.cos(degrees*Math.PI/180),s=Math.sin(degrees*Math.PI/180)
  return ([u,v])=>[x+c*u-s*v,y+s*u+c*v]
}
const rectangle=(w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]]
function strip(x,y,u,v,d){
  const length=Math.hypot(u-x,v-y),dx=(v-y)*d/(2*length),dy=(x-u)*d/(2*length)
  return [[x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy]]
}

// Curtain centre lines often finish *inside* a tower. Reject a triangle
// unless a separating edge puts all three points clear of the chamber.
function opening(loop,bottom=-Infinity,top=Infinity){
  const xs=loop.map(p=>p[0]),ys=loop.map(p=>p[1])
  const edges=loop.map(([x,y],i)=>{
    const [u,v]=loop[(i+1)%loop.length],dx=u-x,dy=v-y
    return p=>(p[1]-y)*dx-(p[0]-x)*dy<.00001
  })
  return {left:Math.min(...xs),right:Math.max(...xs),low:Math.min(...ys),high:Math.max(...ys),
    clear:(p,q,r,lo,hi)=>lo>=top||hi<=bottom||edges.some(side=>side(p)&&side(q)&&side(r))}
}

// Use the same bilinear footprint and vertical datum as restoration.js.
// The skin sits slightly inside the cut. The original masonry shader still
// makes the exact per-pixel cut, including the individual broken stones.
function sampler({skyline,ruinExtent}){
  const {data,width:n}=skyline.value.image
  const scale=n/(2*ruinExtent.value)
  const axis=x=>Math.max(0,Math.min(n-1.00001,x*scale+(n-1)*.5))
  return (x,y,max=Infinity)=>{
    const u=axis(x),v=axis(y),i=Math.floor(u),j=Math.floor(v),k=i+j*n
    const lo=data[k]+(u-i)*(data[k+1]-data[k])
    const hi=data[k+n]+(u-i)*(data[k+n+1]-data[k+n])
    const crest=Math.min(max,(lo+(v-j)*(hi-lo))/6-10)
    const wave=1.17*Math.sin(x*1.32+y*.96)+.83*Math.sin(y*1.8-x*.62)
    // Reduce the chipped edge at ground-level footings. A full-size cut
    // through a 13 cm remnant can remove its entire upper face.
    return crest+.105*T.MathUtils.smoothstep(Math.abs(crest),0,.64)*(wave-2.23)
  }
}

// A cut through the solid panels of Grosmont's hall can leave a small
// island of rubble entirely inside the wall. Keep a connected bed only
// if it reaches one of that panel's four standing faces.
function attached(indices,start,base,points){
  const parent=new Map()
  function root(p){
    if(!parent.has(p))return p
    const r=root(parent.get(p));parent.set(p,r);return r
  }
  const join=(a,b)=>{
    a=root(a);b=root(b)
    if(a!==b)parent.set(b,a)
  }
  const point=i=>points[indices[i]-base]
  for(let i=start;i<indices.length;i+=3){
    join(point(i),point(i+1));join(point(i),point(i+2))
  }
  const edge=root(0)
  let end=start
  for(let i=start;i<indices.length;i+=3){
    if(root(point(i))===edge)for(let j=0;j<3;j++)indices[end++]=indices[i+j]
  }
  indices.length=end
}

export function brokenCrowns(site,scene,model,uniforms,modest,limit){
  // Reuse the wall scan material including its exact reveal, shade and
  // section plane. There are no extra maps or changes to baked receivers.
  const rock=model.find(m=>!m.userData.option&&m.material.surfaceId===0)
  if(!rock)return ()=>{}
  const height=sampler(uniforms),spacing=modest ? .5 : .36
  const positions=[],colours=[],uv=[],weather=[],indices=[],voids=[]
  const towers=site.towers.map(([shape,x,y,w,d,h,angle=0,z=0],towerIndex)=>{
    const {ratio,levels}=storeys(w,d,z,z+h),toPlan=turn(x,y,angle)
    const loop=profile(shape,w,d),outer=loop.map(toPlan)
    const inner=loop.map(([u,v])=>toPlan([u*ratio,v*ratio]))
    const chamber=opening(inner)
    voids.push(chamber)
    // Preserve the actual reveals, even when another wall meets a tower.
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length,front=distance(outer[i],outer[j]),back=distance(inner[i],inner[j])
      const at=(edge,t)=>edge[i].map((a,k)=>T.MathUtils.lerp(a,edge[j][k],t))
      const portal=site.towers[towerIndex][9]
      if(portal?.face===i){
        const [low,high,r,backR]=portal.opening
        voids.push(opening([at(outer,.5-r/front),at(outer,.5+r/front),
          at(inner,.5+backR/back),at(inner,.5-backR/back)],low,high))
      }
      for(const light of lightsFor(i,front,w,z+h,levels)){
        const {n,z:mid}=light,r=site.arrowTowers?Math.min(.08,light.r):light.r
        const half=r/front,wide=Math.min((r+.37)/back,.455/n),rise=(site.arrowTowers ? .95 : light.h)/2
        for(let k=0;k<n;k++){
          const t=(k+.5)/n
          voids.push(opening([at(outer,t-half),at(outer,t+half),at(inner,t+wide),at(inner,t-wide)],mid-rise,mid+rise))
        }
      }
    }
    return {outer,inner,chamber,z,top:z+h,open:limit?.open.includes(site.towers[towerIndex])}
  })
  let closeGate
  for(const gate of site.gates){
    const [x,y,w,d,h,a=0,z=0,width=3]=gate
    const frame=turn(x,y,a),owner=opening(rectangle(width/2,d/2).map(frame))
    voids.push(owner)
    // Cilgerran's cut passes lengthways through the gate. Close just
    // those exposed ends, following the actual 24 soffit segments.
    if(site.id==='cilgerran'&&gate===site.gates[0])closeGate=()=>{
      const r=width/2,spring=z+Math.min(2.9,h-r-.7)
      const span=(u,v)=>[[u,-d/2],[v,-d/2],[v,d/2],[u,d/2]].map(frame)
      panel(span(-w/2,-r),z,z+h,{owner,gate:true})
      panel(span(r,w/2),z,z+h,{owner,gate:true})
      panel(span(-r,r),spring+r+.01,z+h,{owner,gate:true,arch:r})
    }
  }
  for(const [x,y,w,d,,a=0] of site.halls)voids.push(opening(rectangle(w/2,d/2).map(turn(x,y,a))))
  for(const [x,y,u,v,w,,,kind] of site.paths??[]){
    if(kind==='steps'||kind==='staircase')voids.push(opening(strip(x,y,u,v,w+.065)))
  }
  // All source panels are convex in plan. Keep the original ends, the
  // individual vertical ranges and any gaps between separate fragments.
  const marks=[]
  function panel(loop,base,top,{owner,lowWall,solid,open,gate,arch}={}){
    const start=indices.length,first=positions.length/3
    const points=solid&&site.id==='grosmont'?[]:null
    const [a,b,c,d]=loop,xs=loop.map(p=>p[0]),ys=loop.map(p=>p[1])
    const left=Math.min(...xs),right=Math.max(...xs),low=Math.min(...ys),high=Math.max(...ys)
    const nearby=voids.filter(v=>v!==owner&&v.left<right&&v.right>left&&v.low<high&&v.high>low)
    const cols=arch?24:Math.ceil(Math.max(distance(a,b),distance(d,c))/spacing)
    const rows=Math.ceil(Math.max(distance(a,d),distance(b,c))/spacing)
    const mix=T.MathUtils.lerp
    const at=(u,v,k)=>mix(mix(a[k],b[k],u),mix(d[k],c[k],u),v)
    function node(i,j){
      const u=arch?(1-Math.cos(i*Math.PI/cols))*.5:i/cols,v=j/rows,x=at(u,v,0),y=at(u,v,1)
      const noise=Math.sin(x*174.31+y*257.79)*5137.07
      const grain=noise-Math.floor(noise)
      const z=height(x,y,lowWall?.crest)
      // Close a roofless drum just below the shaft lip. Only its stone
      // fragments may project into the former deck thickness above.
      const p=[x,y,(open?Math.min(z,top-.03):z)+.055*(grain-.5),grain,-1]
      if(points)p[5]=i&&j&&i<cols&&j<rows?i+j*(cols+1):0
      if(arch)p[6]=base-arch*(1-Math.sin(i*Math.PI/cols))
      return p
    }
    function index(p){
      if(p[4]>=0)return p[4]
      const [x,y,z,grain]=p
      p[4]=positions.length/3
      if(points)points.push(p[5]??-positions.length)
      positions.push(x,z,-y)
      uv.push(x*.4-y*.14,x*.14+y*.4)
      weather.push(1.4,Math.max(1.3,z-base))
      const tone=.64+.36*grain
      colours.push(Math.round(239*tone),Math.round(245*tone),Math.round(255*tone))
      return p[4]
    }
    function clear(p,q,r,bottom,summit){
      for(const room of nearby)if(!room.clear(p,q,r,bottom,summit))return false
      return true
    }
    function triangle(p,q,r){
      const bottom=Math.min(p[2],q[2],r[2]),summit=Math.max(p[2],q[2],r[2])
      if(bottom<base||summit>top||summit-bottom>.65||!clear(p,q,r,bottom,summit))return false
      indices.push(index(p),index(q),index(r))
      return true
    }
    // Leave the recessed bed in place under each dressed fragment.
    // Its shoulders taper inside the cell, never beyond the wall line.
    function rubble(p,q,r,s,edge){
      if(p[3]>(modest ? .12 : edge ? .49 : .21))return
      const bottom=Math.min(p[2],q[2],r[2],s[2]),summit=Math.max(p[2],q[2],r[2],s[2])
      if(summit-bottom>.21||(!open&&top<summit+.14))return
      if(!clear(p,q,s,bottom,summit+.14)||!clear(s,q,r,bottom,summit+.14))return
      const rise=.044+.055*r[3]
      function chip(a,b,c){
        const u=.06+.28*b[3],v=.07+.25*a[3]
        const at=k=>a[k]+u*(b[k]-a[k])+v*(c[k]-a[k])
        return index([at(0),at(1),at(2)+rise+.04*c[3],.5+.5*s[3],-1])
      }
      const j=chip(p,q,s),k=chip(q,r,p),l=chip(r,s,q),m=chip(s,p,r)
      indices.push(j,k,m,m,k,l)
      function bevel(a,b,j,k){indices.push(index(a),index(b),j,j,index(b),k)}
      bevel(p,q,j,k);bevel(q,r,k,l);bevel(r,s,l,m);bevel(s,p,m,j)
    }
    // Close only the cut ends within this panel. A missing neighbouring
    // cell can represent a breach or a light. Leave its footprint empty.
    function end(p,q){
      const lo=Math.min(p[2],q[2]),hi=Math.max(p[2],q[2])
      const bottom=Math.min(p[6]??base,q[6]??base)
      let depth=gate?lo-bottom:Math.min(.83,lo-base)
      while(depth>.08&&!clear(p,q,p,lo-depth,hi))depth*=.5
      if(depth<=.08)return
      const length=distance(p,q)
      function side(a,d,u){
        const k=index([a[0],a[1],a[2]-d,.82*a[3],-1,a[5]])
        uv[2*k]=(p[0]+u)/2.98
        uv[2*k+1]=(a[2]-d)/2.98
        return k
      }
      const reach=p=>gate&&depth===lo-bottom?p[2]-(p[6]??base):depth
      const a=side(p,reach(p),0),b=side(q,reach(q),length),c=side(q,0,length),d=side(p,0,0)
      indices.push(a,b,c,a,c,d)
    }
    let last
    const below=new Uint8Array(cols)
    for(let j=0;j<=rows;j++){
      const row=Array.from({length:cols+1},(_,i)=>node(i,j))
      let previous=false
      if(last)for(let i=0;i<cols;i++){
        const p=last[i],q=last[i+1],r=row[i+1],s=row[i]
        const left=triangle(p,q,s),right=triangle(s,q,r)
        if(left&&right)rubble(p,q,r,s,j===1||j===rows)
        if(j>1&&left!==!!below[i])left?end(p,q):end(q,p)
        if(i>0&&left!==previous)left?end(s,p):end(p,s)
        if(left!==right)left?end(q,s):end(s,q)
        previous=right
        below[i]=+right
      }
      last=row
    }
    if(points)attached(indices,start,first,points)
    if(lowWall)marks.push([first,positions.length/3,lowWall.code])
  }
  for(const wall of site.walls){
    const [x,y,u,v,h,d,z=0]=wall
    panel(strip(x,y,u,v,d),z,z+h,{lowWall:limit?.walls.get(wall)})
  }
  for(const {outer,inner,chamber,z,top,open} of towers){
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length
      panel([outer[i],outer[j],inner[j],inner[i]],z,top-.31,{owner:chamber,open})
    }
  }
  // Some sites use individual prisms for a perforated wall instead of
  // standard towers. Leave the thin stair treads, floors and trim alone.
  for(const [loop,base,top,kind='stone'] of site.solids??[]){
    if(kind!=='stone'||loop.length!==4||top-base<.92)continue
    const lengths=loop.map((p,i)=>distance(p,loop[(i+1)%4]))
    if(Math.min(...lengths)<.55||Math.min(...lengths)>4.1)continue
    const turns=loop.map(([x,y],i)=>{
      const [u,v]=loop[(i+1)%4],[a,b]=loop[(i+2)%4]
      return (u-x)*(b-y)-(v-y)*(a-x)
    })
    if(turns.every(t=>t>.001))panel(loop,base,top,{solid:true})
    else if(turns.every(t=>t<-.001))panel([...loop].reverse(),base,top,{solid:true})
  }
  const gateStart=indices.length
  closeGate?.()
  if(!indices.length)return ()=>{}
  const geometry=new T.BufferGeometry()
  if(marks.length){
    const codes=new Uint8Array(positions.length/3)
    for(const [first,end,code] of marks)codes.fill(code,first,end)
    geometry.setAttribute('edgeCode',new T.BufferAttribute(codes,1))
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('exposureM',new T.Float32BufferAttribute(weather,2))
  geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(colours),3,true))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const crown=new T.Mesh(geometry,rock.material)
  crown.name='Exposed rubble on the present-day walls'
  crown.visible=false
  crown.receiveShadow=true
  scene.add(crown)
  // Only the gate closure adds substantial vertical faces. Reuse the
  // buffers and the original stone depth pass for this small range.
  let gate
  if(indices.length>gateStart){
    const cut=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(geometry.attributes))cut.setAttribute(key,attr)
    cut.setIndex(geometry.index)
    cut.setDrawRange(gateStart,indices.length-gateStart)
    geometry.setDrawRange(0,gateStart)
    gate=new T.Mesh(cut,rock.material)
    gate.name='Exposed cut of the gate arch'
    gate.castShadow=gate.receiveShadow=true
    gate.customDepthMaterial=rock.customDepthMaterial
    gate.visible=false
    scene.add(gate)
  }
  // Leave the top inside the wall as the masonry rises around it. Never
  // translate the cut through a lower window or down into a chamber.
  return t=>{
    crown.visible=t<.38
    if(gate)gate.visible=crown.visible
  }
}
