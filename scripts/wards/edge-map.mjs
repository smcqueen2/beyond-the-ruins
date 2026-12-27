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
  for(let i=0;i<count;i++){
    const k=pair[i]
    if(k<0||!match(i,next[k])||!match(next[i],k))continue
    // The parapet base is a series of independent intersecting boxes.
    // Its short vertical ends are joints within a continuous raised band.
    const rise=Math.abs(pos[3*next[i]+1]-pos[3*i+1])
    if(Math.abs(rise-.62)<.0001||Math.abs(rise-1.08)<.0001)continue
    const dot=norm[3*i]*norm[3*k]+norm[3*i+1]*norm[3*k+1]+norm[3*i+2]*norm[3*k+2]
    if(Math.abs(dot)>.68||!behind(i,next[next[k]])||!behind(k,next[next[i]]))continue
    record(i)
    record(k)
  }
  return distances
}
