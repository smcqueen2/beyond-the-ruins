import {createSheet} from './cloth.js'
import {panelNormals} from './cloth-normals.js'

// A short tube sewn down at both ends. The animated arm is the lining.
// Solve in posed metres, so the inside of a bent elbow gathers against
// the forearm and the outside stretches over the point of the joint.
export function fittedSleeve(T,cols,rows,rest,phase){
  const sleeve=createSheet(cols,rows,true,rest,{
    pinEnd:true,travel:.014,phase,thickness:.004,floor:-Infinity
  })
  const delta=new Float32Array(rest.length)
  const bicep=new Float32Array(7),forearm=new Float32Array(7)
  bicep[6]=.045
  forearm[6]=.036
  const arm=[bicep,forearm]
  return (time,targets,shoulder,elbow,wrist,reset=false,speed=0)=>{
    shoulder.toArray(bicep)
    elbow.toArray(bicep,3)
    elbow.toArray(forearm)
    wrist.toArray(forearm,3)
    if(!sleeve.update(time,targets,arm,reset,speed))return null
    for(let i=3*cols;i<delta.length-3*cols;i++)delta[i]=sleeve.positions[i]-sleeve.guide[i]
    return delta
  }
}

// One control per pair of adjacent vertices around the arm. Keep the
// original longitudinal spacing, with the most rings at the elbow.
export function sleevePanel(T,g,bones,look,cut){
  const {first,width,height,start,stop,upper}=cut
  const {position,cutPattern,skinWeight}=g.attributes
  const high=bones[upper],low=bones[upper+1]
  const rows=stop-start+1,cols=width/2
  const rest=new Float32Array(3*rows*cols),targets=rest.slice()
  const weights=new Float32Array(height),turns=new Float32Array(height),centres=new Float32Array(height)
  const bind=cutPattern.array,p=position.array
  const begin=first+start*width
  // Linear blends shrink an elbow to a line as the arm doubles back
  // (the smith lifting his hammer). Rotate each ring about the elbow
  // instead. Return this entire strip, including the fixed cuff, to the
  // upper arm's frame so all its normals are computed in the same basis.
  for(let row=0;row<height;row++){
    const base=first+row*width
    weights[row]=skinWeight.getY(base)
    for(let x=0;x<width;x++)centres[row]+=cutPattern.getY(base+x)/width
    turns[row]=T.MathUtils.clamp((row-start-3)/(stop-start-3),0,1)
    for(let x=0;x<width;x++)skinWeight.setXY(base+x,1,0)
    if(row<start||row>stop)continue
    for(let x=0;x<cols;x++){
      const i=3*(base+x*2)
      rest.set(bind.subarray(i,i+3),3*((row-start)*cols+x))
    }
  }
  const solve=fittedSleeve(T,cols,rows,rest,look.phase+upper),refresh=panelNormals(T,g,cut)
  const centre=new T.Vector3(),v=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3()
  const inverse=new T.Quaternion(),bend=new T.Quaternion(),q=new T.Quaternion()
  let delta,last
  return (time,legs,back,reset,speed)=>{
    if(time===last&&!reset)return false
    last=time
    high.updateMatrix()
    low.updateMatrix()
    elbow.set(0,-.303,0).applyMatrix4(high.matrix)
    wrist.set(0,-.562,0).applyMatrix4(low.matrix)
    inverse.copy(high.quaternion).invert()
    bend.multiplyQuaternions(inverse,low.quaternion)
    for(let row=start;row<height;row++){
      const base=3*(first+row*width)
      q.identity().slerp(bend,turns[row])
      const y=centres[row]+.303
      centre.set(0,y,0).applyQuaternion(bend).multiplyScalar(weights[row])
      centre.y+=y*(1-weights[row])-.303
      for(let x=0;x<width;x++){
        const i=base+3*x
        v.fromArray(bind,i)
        if(turns[row]){
          v.y-=centres[row]
          v.applyQuaternion(q).add(centre)
        }
        v.toArray(p,i)
        if(row<=stop&&x%2===0)
          v.applyMatrix4(high.matrix).toArray(targets,3*((row-start)*cols+x/2))
      }
    }
    const step=solve(time,targets,high.position,elbow,wrist,reset,speed)
    if(step){
      delta=step
      for(let i=3*cols;i<delta.length-3*cols;i+=3)
        v.fromArray(delta,i).applyQuaternion(inverse).clampLength(0,.016).toArray(delta,i)
    }
    for(let row=1;row<rows-1;row++){
      const base=3*row*cols
      for(let x=0;x<cols;x++){
        const i=base+x*3,next=base+((x+1)%cols)*3
        const k=3*(begin+row*width+2*x)
        for(let j=0;j<3;j++){
          p[k+j]+=delta[i+j]
          p[k+3+j]+=.5*(delta[i+j]+delta[next+j])
        }
        // The cases alongside a passenger can catch the hanging elbow
        // as the hand rises. Check the interpolated pleats too, easing
        // out over the edge of the case in the coach's local frame.
        if(look.seat)for(let j=k;j<=k+3;j+=3){
          v.fromArray(p,j).applyMatrix4(high.matrix)
          const side=.337+Math.max(0,v.y-.24,Math.abs(v.z)-.197)
          if(Math.abs(v.x)>side){
            v.x=Math.sign(v.x)*side
            v.sub(high.position).applyQuaternion(inverse).toArray(p,j)
          }
        }
      }
    }
    refresh()
    return true
  }
}
