import * as T from 'three'

// The gable uprights are the only 126 by 132 mm boxes in the endgrain
// batch, one metre apart in each row. A box has 24 vertices in six quads.
// Read the pitch from their neighbours. Bevel the top into the underside
// of the slates, keeping the ridge post beneath both pitches.
function timber({attributes:{position:p,normal},index}){
  const tops=new Set(),a=new T.Vector3(),b=a.clone(),axis=a.clone()
  const length=(i,j)=>a.fromBufferAttribute(p,i).distanceTo(b.fromBufferAttribute(p,j))
  for(let i=0;i<index.count;){
    const j=index.array[i]
    do{i+=3}while(i<index.count&&index.array[i]===j)
    if(j>=20&&index.array[i-1]===j+3&&normal.getY(j)>.99&&
      Math.abs(length(j,j+1)-.126)<.0001&&Math.abs(length(j,j+3)-.132)<.0001)tops.add(j)
  }
  if(!tops.size)return
  const fit=new Int16Array(p.count)
  for(const i of tops){
    const delta=n=>{
      const j=i+n*24
      if(!tops.has(j)||Math.abs(length(i-20,j-20)-1)>.0001)return
      return p.getY(j)-p.getY(i)
    }
    const prev=delta(-1),next=delta(1)
    if(prev==null&&next==null)continue
    // At the two ends continue the pitch of the adjacent post.
    const left=prev??(-next),right=next??(-prev)
    axis.fromBufferAttribute(p,i+1).sub(b.fromBufferAttribute(p,i))
    for(let j=i-20;j<i+4;j++){
      if(p.getY(j)!==p.getY(i))continue
      const end=a.fromBufferAttribute(p,j).sub(b.fromBufferAttribute(p,i))
      fit[j]=Math.round((.063*(end.dot(axis)>axis.lengthSq()/2?right:left)-.004)*32768)
    }
  }
  return new T.BufferAttribute(fit,1)
}

// architecture.roof uses 142 by 150 mm bargeboards. The 28 mm slating
// lip protrudes through their upper face on the shallower pitches.
function boards({attributes:{position:p,normal},index}){
  const a=new T.Vector3(),b=a.clone(),up=a.clone()
  const length=(i,j)=>a.fromBufferAttribute(p,i).distanceTo(b.fromBufferAttribute(p,j))
  let fit
  for(let k=0;k<index.count;){
    const i=index.array[k]
    do{k+=3}while(k<index.count&&index.array[k]===i)
    if(i+23>=p.count||normal.getY(i)<.4||p.getY(i+1)-p.getY(i)<.5||
      Math.abs(length(i,i+3)-.142)>.0001||Math.abs(length(i+4,i+7)-.15)>.0001)continue
    // The beam centre is 67 mm below the pitch, measured vertically.
    // Keep the upper surface 32 mm above it, measured along the normal.
    const lift=.067-(.075-.032)/normal.getY(i)
    if(lift<=0)continue
    fit??=new Int16Array(p.count)
    // Include the duplicated corners of both sides and caps of beam().
    up.fromBufferAttribute(normal,i)
    a.fromBufferAttribute(p,i)
    for(let j=i;j<i+24;j++){
      if(Math.abs(up.dot(b.fromBufferAttribute(p,j).sub(a)))<.0001)fit[j]=Math.round(lift*32768)
    }
  }
  if(fit)return new T.BufferAttribute(fit,1)
}

// Dolwyddelan's two chambers use courses up to 125 mm high at both ends.
// Follow the existing pitch between their vertices. Keep the full depth
// of each course, the eaves and the height of the apex.
function stone(site,{attributes:{position:p,normal}}){
  const fit=new Int16Array(3*p.count)
  for(const [x,y,w,d,z,h,degrees=0] of site.roofs){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),D=d/2+.32
    const n=Math.ceil(h/.125),step=h/n
    const u=i=>Math.abs((p.getX(i)-x)*c-(p.getZ(i)+y)*s)-w/2
    const v=i=>-(p.getX(i)-x)*s-(p.getZ(i)+y)*c
    for(let i=0;i<=p.count-28;i++){
      const j=Math.round((p.getY(i)-z)/step)
      if(j<0||j>=n||Math.abs(p.getY(i)-z-j*step)>.0001)continue
      // chamber() centres each step at .47 of the course. The 650 mm
      // thick wall extends 470 mm past the frame and 180 mm inboard.
      const r=Math.min(d/2,D*(1-(j+.47)/n))
      // Require all 28 corners of solid()'s four sides and four triangles.
      let k=i
      for(;k<i+28;k++){
        if(Math.min(Math.abs(u(k)-.47),Math.abs(u(k)+.18))>.0001||
           Math.abs(Math.abs(v(k))-r)>.0001||
           Math.abs(Math.abs(p.getY(k)-z-(j+.5)*step)-step/2)>.0001)break
      }
      if(k!==i+28)continue
      const edge=level=>Math.min(d/2,Math.max(.007,D*(1-level/n)-.008))
      const lo=edge(j),hi=edge(j+1)
      for(let t=i;t<k;t++){
        const width=p.getY(t)<z+(j+.5)*step?lo:hi
        const delta=Math.sign(v(t))*(width-r)*32768
        fit[t*3]=Math.round(-delta*s)
        fit[t*3+2]=Math.round(-delta*c)
        // The narrow vertical faces against the roof now follow its pitch.
        if(Math.abs(normal.getX(t)*s+normal.getZ(t)*c)>.99)
          fit[t*3+1]=Math.round((lo-hi)/step*16384)
      }
      i=k-1
    }
  }
  return new T.BufferAttribute(fit,3)
}

// Keep the original mesh, light charts and section planes. The colour
// and depth passes use the same offsets, including during reconstruction.
// Other meshes sharing the depth material receive a zero attribute.
function apply(mesh,offset,done,rock=false){
  if(!offset)return
  mesh.geometry.setAttribute('gableFit',offset)
  for(const m of [mesh.material,mesh.customDepthMaterial]){
    if(!m||done.has(m))continue
    done.add(m)
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.defaultAttributeValues={...m.defaultAttributeValues,gableFit:rock?[0,0,0]:[0]}
    m.customProgramCacheKey=()=>key+'-gable-'+rock
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      if(!rock){
        shader.vertexShader='attribute float gableFit;\n'+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=gableFit/32768.;')
        return
      }
      // The present-day silhouette uses the original surviving masonry.
      shader.uniforms.gablePhase=shader.uniforms.restored||{value:1}
      shader.vertexShader='attribute vec3 gableFit; uniform float gablePhase;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz+=gableFit.xz*smoothstep(0.,.42,gablePhase)/32768.;')
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.y+=gableFit.y*smoothstep(0.,.42,gablePhase)/16384.;')
        .replace('masonryPoint=position;', 'masonryPoint=transformed;')
    }
  }
}

export function gables(site,model,fascia){
  const done=new Set()
  if(fascia)apply(fascia,timber(fascia.geometry),done)
  const trim=model.find(m=>m.material.surfaceId===4&&!m.userData.option)
  if(trim)apply(trim,boards(trim.geometry),done)
  if(site.id==='dolwyddelan'){
    const rock=model.find(m=>m.material.surfaceId===0&&!m.userData.option)
    if(rock)apply(rock,stone(site,rock.geometry),done,true)
  }
}
