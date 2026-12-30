import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {gzipSync}=await import(pathToFileURL(require.resolve('three/addons/libs/fflate.module.js')))

// The static wall mesh travels in one batch. Store unsigned distances
// in 1/512 metre steps. Use a fixed timestamp so local and hosted builds
// can compare the compressed bytes directly.
export function edgeMap(model){
  const wall=model.find(m=>m.material.surfaceId===0&&!m.userData.option)
  if(!wall)return
  const g=wall.geometry,values=arrises(g)
  const data=gzipSync(new Uint8Array(values.buffer),{level:9,mtime:0})
  return {count:g.attributes.position.count,data:Buffer.from(data).toString('base64')}
}

// Find convex stone corners on the final faces, including individual
// merlons and window returns. Leave open edges, internal joints, and
// neighbours on the same surface alone. All lengths are in metres.
export function arrises(g){
  const {position:p,normal:n}=g.attributes,index=g.index.array
  const pos=p.array,norm=n.array
  const count=p.count,sideIndex=new Uint8Array(count),next=new Uint32Array(count)
  const distances=new Uint16Array(4*count).fill(65535)
  const keys=new Uint32Array(count)
  for(let i=0;i<count;i++){
    keys[i]=Math.imul(Math.round(pos[3*i]*1000),73856093)^
      Math.imul(Math.round(pos[3*i+1]*1000),19349663)^Math.imul(Math.round(pos[3*i+2]*1000),83492791)
  }
  const mask=(2<<Math.ceil(Math.log2(Math.max(count,1))))-1
  const slot=new Int32Array(mask+1),pair=new Int32Array(count).fill(-1)
  for(let j=0;j<index.length;){
    const start=index[j]
    do{j+=3}while(j<index.length&&index[j]===start)
    const end=index[j-1]
    if(end-start<2||end-start>3)continue
    for(let i=start;i<=end;i++){
      const k=i===end?start:i+1
      sideIndex[i]=i-start
      next[i]=k
      const a=keys[i],b=keys[k]
      let h=Math.imul(a+b,0x9e3779b1)>>>0
      h=(h^h>>>16)&mask
      while(slot[h]){
        const other=slot[h]-1,u=keys[other],v=keys[next[other]]
        if((a===u&&b===v)||(a===v&&b===u))break
        h=(h+1)&mask
      }
      if(!slot[h])slot[h]=i+1
      else{
        const other=slot[h]-1
        pair[other]=pair[other]===-1?i:-2
      }
    }
  }
  const behind=(i,k)=>
    (pos[3*k]-pos[3*i])*norm[3*i]+(pos[3*k+1]-pos[3*i+1])*norm[3*i+1]+(pos[3*k+2]-pos[3*i+2])*norm[3*i+2]<-.009
  const match=(i,k)=>Math.abs(pos[3*k]-pos[3*i])<.001&&
    Math.abs(pos[3*k+1]-pos[3*i+1])<.001&&Math.abs(pos[3*k+2]-pos[3*i+2])<.001
  function record(i){
    const k=next[i],x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2],side=sideIndex[i]
    const u=pos[3*k]-x,v=pos[3*k+1]-y,w=pos[3*k+2]-z
    const length=Math.sqrt(u*u+v*v+w*w)
    if(length<.018)return
    const inv=512/length
    distances[4*i+side]=distances[4*k+side]=0
    for(let j=next[k];j!==i;j=next[j]){
      const a=pos[3*j]-x,b=pos[3*j+1]-y,c=pos[3*j+2]-z
      const d=Math.sqrt((b*w-c*v)**2+(a*w-c*u)**2+(a*v-b*u)**2)
      distances[4*j+side]=Math.min(65535,Math.round(inv*d))
    }
  }
  // A storey may be one solid below the windows and several narrower
  // ones beside them. Its top edge then pairs with its own lid but
  // has no exact endpoint match on the wall above. Collect those
  // horizontal rims by height and check the overlap in plan. The
  // chart has one distance per side, so leave a shared
  // rim flat instead of drawing a bevel through the adjoining masonry.
  const rows=new Map(),columns=new Map()
  // Keep short details such as individual blocks and window trim. A
  // shared span must be longer than two of the widest lighting bevels.
  const minSpan=.15
  function rim(face,cap){
    const a=3*face,b=3*next[face]
    if(norm[a+1]!==0||Math.abs(norm[3*cap+1])!==1||pos[a+1]!==pos[b+1])return false
    const x=pos[a],z=pos[a+2],u=pos[b],v=pos[b+2],height=pos[a+1]
    if((x-u)**2+(z-v)**2<minSpan**2)return false
    if(!rows.has(height))rows.set(height,[])
    rows.get(height).push({face,cap,left:Math.min(x,u),right:Math.max(x,u),
      near:Math.min(z,v),far:Math.max(z,v),joined:false})
    return true
  }
  // The jamb of a hall window is one continuous pier. Short pieces
  // close the wall below the sill and above the arch. At this kind of
  // junction only the wall face is flush. Keep the exposed return's
  // bevel inside the opening.
  function upright(i,k,rise){
    const a=3*i,b=3*next[i]
    if(rise<minSpan||norm[a+1]!==0||norm[3*k+1]!==0||
        pos[a]!==pos[b]||pos[a+2]!==pos[b+2])return false
    const key=pos[a]+','+pos[a+2]
    if(!columns.has(key))columns.set(key,[])
    columns.get(key).push({i,k,lo:Math.min(pos[a+1],pos[b+1]),hi:Math.max(pos[a+1],pos[b+1])})
    return true
  }
  for(let i=0;i<count;i++){
    const k=pair[i]
    if(k<0||!match(i,next[k])||!match(next[i],k))continue
    // The parapet base is a series of independent intersecting boxes.
    // Its short vertical ends are joints within a continuous raised band.
    const rise=Math.abs(pos[3*next[i]+1]-pos[3*i+1])
    if(Math.abs(rise-.62)<.0001||Math.abs(rise-1.08)<.0001)continue
    const dot=norm[3*i]*norm[3*k]+norm[3*i+1]*norm[3*k+1]+norm[3*i+2]*norm[3*k+2]
    if(Math.abs(dot)>.68||!behind(i,next[next[k]])||!behind(k,next[next[i]]))continue
    if(!rise&&(rim(i,k)||rim(k,i)))continue
    if(upright(i,k,rise))continue
    record(i)
    record(k)
  }
  for(const list of rows.values()){
    list.sort((a,b)=>a.left-b.left)
    for(let i=0;i<list.length;i++){
      const a=list[i],u=3*a.face
      for(let j=i+1;j<list.length;j++){
        const b=list[j],v=3*b.face
        if(b.left>a.right+.001)break
        if(norm[3*a.cap+1]===norm[3*b.cap+1])continue
        const x=Math.min(a.right,b.right)-b.left,z=Math.min(a.far,b.far)-Math.max(a.near,b.near)
        if(Math.min(x,z)<-.001||x*x+z*z<minSpan**2)continue
        if(norm[u]*norm[v]+norm[u+2]*norm[v+2]<.99999)continue
        const offset=t=>(pos[t]-pos[u])*norm[u]+(pos[t+2]-pos[u+2])*norm[u+2]
        if(Math.abs(offset(v))<.001&&Math.abs(offset(3*next[b.face]))<.001)a.joined=b.joined=true
      }
      if(!a.joined){record(a.face);record(a.cap)}
    }
  }
  const dot=(i,j)=>norm[3*i]*norm[3*j]+norm[3*i+2]*norm[3*j+2]
  for(const list of columns.values())for(const a of list){
    let front=true,side=true
    for(const b of list){
      if(a===b||Math.min(a.hi,b.hi)-Math.max(a.lo,b.lo)<minSpan)continue
      if(dot(a.i,b.i)>.99999&&dot(a.k,b.k)<-.99999||
         dot(a.i,b.k)>.99999&&dot(a.k,b.i)<-.99999)front=false
      if(dot(a.k,b.k)>.99999&&dot(a.i,b.i)<-.99999||
         dot(a.k,b.i)>.99999&&dot(a.i,b.k)<-.99999)side=false
    }
    if(front)record(a.i)
    if(side)record(a.k)
  }
  return distances
}
