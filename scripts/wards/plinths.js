import * as T from 'three'
import {profile} from './tower.mjs'

// A tower's base has two wider steps. Sampling the surviving height only
// at the outer edge can remove the entire support under a standing wall.
// Match the actual solid() faces, including the narrow horizontal returns.
// Never move the stones, change the height field or edit a baked attribute.
function supports(site,geometry){
  const {position:p}=geometry.attributes,index=geometry.index.array
  const points=new Map()
  for(const [kind,x,y,w,d,h,degrees=0,z=0] of site.towers){
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const toe=Math.min(z+1.32,z+h-.33),extra=Math.min(.18,.64/w)
    const loop=profile(kind,w,d)
    for(const [k,low,high] of [[1+extra,Math.min(z-1,-3),toe-.26],[1+extra/2,toe-.26,toe]]){
      const step={x,y,k,toe,base:Math.fround(low),top:Math.fround(high)}
      for(const [u,v] of loop){
        const px=Math.fround(x+c*(u*k)-s*(v*k)),py=Math.fround(y+s*(u*k)+c*(v*k))
        if(!points.has(px))points.set(px,[])
        points.get(px).push({py,step})
      }
    }
  }
  if(!points.size)return
  // Some flanking towers project into a gateway. Leave each face that
  // might touch its passage alone, including on rotated approaches.
  const clear=site.gates.map(([x,y,,d,,angle=0,,width=3])=>{
    const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    return (first,last)=>{
      let left=true,right=true,front=true,back=true
      for(let i=first;i<=last;i++){
        const dx=p.getX(i)-x,dy=-p.getZ(i)-y,u=c*dx+s*dy,v=c*dy-s*dx
        left&&=u< -width/2-.01;right&&=u>width/2+.01
        front&&=v< -d/2-.01;back&&=v>d/2+.01
      }
      return left||right||front||back
    }
  })
  let offsets
  for(let i=0;i<index.length;){
    const first=index[i]
    do{i+=3}while(i<index.length&&index[i]===first)
    const last=index[i-1]
    const step=points.get(p.getX(first))?.find(q=>q.py===-p.getZ(first)&&
      (q.step.base===p.getY(first)||q.step.top===p.getY(first)))?.step
    if(!step)continue
    let valid=true
    for(let j=first+1;j<=last;j++){
      const h=p.getY(j)
      if((h!==step.base&&h!==step.top)||!points.get(p.getX(j))?.some(q=>q.step===step&&q.py===-p.getZ(j)))valid=false
    }
    if(!valid||!clear.every(test=>test(first,last)))continue
    // One signed short triplet per vertex. Keep the radial offset to
    // 1/4096 m for the edge samples and the toe height to 1/256 m.
    offsets??=new Int16Array(3*p.count)
    const shrink=(1-1/step.k)*4096
    for(let j=first;j<=last;j++){
      offsets[3*j]=Math.round((step.x-p.getX(j))*shrink)
      offsets[3*j+1]=Math.round((step.y+p.getZ(j))*shrink)
      offsets[3*j+2]=Math.round(step.toe*256)
    }
  }
  if(offsets)return new T.BufferAttribute(offsets,3)
}

// Apply the same rule in both reveal passes. The normal sample always
// wins unless the corresponding shaft reaches the top of the plinth.
// Other users of either material (e.g. the crowns) get a zero offset.
function repair(material){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.defaultAttributeValues={...material.defaultAttributeValues,shaft:[0,0,0]}
  material.customProgramCacheKey=()=>key+'-plinth'
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.vertexShader='attribute vec3 shaft; varying vec3 footing;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfooting=shaft*vec3(1./4096.,1./4096.,1./256.);')
    shader.fragmentShader='varying vec3 footing;\n'+shader.fragmentShader
      .replace('vec2 course=',`
        if(any(notEqual(footing.xy,vec2(0.)))){
          vec2 wall=p+footing.xy;
          float support=texture2D(skyline,.5+.5*wall/ruinExtent).r*42.5-10.;
          if(support>=footing.z&&support>crest){ p=wall; crest=support; }
        }
        vec2 course=`)
  }
}

export function plinths(site,model){
  const rock=model.find(m=>!m.userData.option&&m.material.surfaceId===0)
  if(!rock)return
  const shaft=supports(site,rock.geometry)
  if(!shaft)return
  rock.geometry.setAttribute('shaft',shaft)
  repair(rock.material)
  repair(rock.customDepthMaterial)
}
