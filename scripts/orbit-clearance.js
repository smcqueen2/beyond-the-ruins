import {Box3,Ray,Spherical,Triangle,Vector2,Vector3} from 'three'

// Both castle viewers batch static masonry in world coordinates. Nearby faces
// tend to be consecutive. One box per 32 triangles skips whole stretches of
// wall without a copy of the mesh, a second scene or a render-time raycast.
const stride=32*3
const radius=.24
function batches(mesh){
  const {index,attributes:{position}}=mesh.geometry
  const indices=index?.array, count=indices?.length??position.count
  const bounds=new Float32Array(6*Math.ceil(count/stride))
  const p=position.array
  for(let i=0,k=0;i<count;i+=stride,k+=6){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let j=i,end=Math.min(i+stride,count);j<end;j++){
      const a=3*(indices?indices[j]:j),x=p[a],y=p[a+1],z=p[a+2]
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z)
      x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
    }
    bounds[k]=x0;bounds[k+1]=y0;bounds[k+2]=z0
    bounds[k+3]=x1;bounds[k+4]=y1;bounds[k+5]=z1
  }
  return {mesh,position,indices,count,bounds}
}

// Sweep only the eye's travel. The centre of an orbit can quite legitimately
// be inside a tower, beyond a gateway or on the far side of a courtyard.
export function sweepWalls(meshes,visible){
  const path=new Box3(),box=new Box3(),face=new Triangle()
  const {a,b,c}=face
  const eye=new Vector3(),foot=new Vector3(),axis=new Vector3(),normal=new Vector3()
  const start=new Vector3(),step=new Vector3()
  const crossing=new Ray()
  let groups
  function triangle({indices,position},j){
    const vertex=indices?indices[j]:j
    a.fromBufferAttribute(position,vertex)
    b.fromBufferAttribute(position,indices?indices[j+1]:j+1)
    c.fromBufferAttribute(position,indices?indices[j+2]:j+2)
    return vertex
  }

  // Only for a change of era or a rebuilt section. A wall can rise
  // around the visitor. Look for outward-facing exits on *both* sides,
  // so that a wall between two legitimate viewpoints never moves the eye.
  function exit(origin,direction,limit){
    crossing.set(origin,direction)
    let outward=false
    for(const group of groups){
      const {mesh,count,bounds}=group
      if(!mesh.visible)continue
      for(let i=0,k=0;i<count;i+=stride,k+=6){
        box.min.fromArray(bounds,k)
        box.max.fromArray(bounds,k+3)
        if(!crossing.intersectsBox(box))continue
        for(let j=i,end=Math.min(i+stride,count);j<end;j+=3){
          const vertex=triangle(group,j)
          if(!crossing.intersectTriangle(a,b,c,false,foot))continue
          const distance=origin.distanceToSquared(foot)
          if(distance>=limit||visible&&!visible(mesh,foot,vertex))continue
          limit=distance
          outward=face.getNormal(normal).dot(direction)>0
        }
      }
    }
    return outward
  }

  function contact(mesh,vertex){
    if(!visible||visible(mesh,foot,vertex))return true
    // Descending past a cut, the sphere may first touch the hidden part
    // of a triangle while the eye itself would cross the surviving part.
    crossing.origin.copy(start)
    crossing.direction.copy(step).normalize()
    return crossing.intersectTriangle(a,b,c,false,foot)&&foot.distanceToSquared(start)<=step.lengthSq()&&
      visible(mesh,foot,vertex)
  }

  function first(){
    path.makeEmpty().expandByPoint(start).expandByPoint(eye.copy(start).add(step)).expandByScalar(radius)
    let best=1
    for(const group of groups){
      const {mesh,count,bounds}=group
      if(!mesh.visible)continue
      for(let i=0,k=0;i<count;i+=stride,k+=6){
        box.min.fromArray(bounds,k)
        box.max.fromArray(bounds,k+3)
        if(!box.intersectsBox(path))continue
        for(let j=i,end=Math.min(i+stride,count);j<end;j+=3){
          const vertex=triangle(group,j)
          box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
          if(!box.intersectsBox(path))continue
          // Advance to the triangle's nearest supporting plane, then
          // retest. The nearest point can move onto an edge or a corner.
          // Stop conservatively on the last iteration of a grazing pass.
          let t=0
          for(let pass=0;t<best;pass++){
            eye.copy(start).addScaledVector(step,t)
            face.closestPointToPoint(eye,foot)
            const distance=axis.subVectors(eye,foot).length()
            if(!(distance>1e-9))break
            axis.divideScalar(distance)
            const closing=-axis.dot(step)
            if(closing<1e-7)break
            if(distance<=radius+1e-6||pass===11){
              if(contact(mesh,vertex)){
                normal.copy(axis)
                best=t
              }
              break
            }
            t+=(distance-radius)/closing
          }
        }
      }
    }
    return best
  }

  function move(from,goal,slide=true){
    start.copy(from)
    step.subVectors(goal,from)
    if(step.lengthSq()<1e-14)return false
    groups??=meshes.map(batches)
    for(let i=0;i<4;i++){
      const t=first()
      if(t===1){
        if(!i)return false
        start.add(step)
        break
      }
      start.addScaledVector(step,t)
      if(!slide)break
      step.multiplyScalar(1-t).projectOnPlane(normal)
      if(step.lengthSq()<1e-12)break
    }
    goal.copy(start)
    return true
  }
  move.enclosed=(point,home)=>{
    if(!groups||point.distanceToSquared(home)<1e-12)return false
    axis.subVectors(home,point).normalize()
    return exit(point,axis,point.distanceToSquared(home))&&exit(point,axis.negate(),Infinity)
  }
  return move
}

// A slide changes both orbit angle and radius. If the visitor retraces a
// drag in a narrow passage, unwind that difference with the drag. Otherwise
// returning the pointer to its start can put the eye against the far wall.
function retrace(){
  const start=new Spherical(),before=new Spherical(),next=new Spherical()
  const drag=new Vector2(),delta=new Vector2(),offset=new Vector3()
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  return function adjust(from,to,target,hit){
    before.setFromVector3(offset.subVectors(from,target))
    next.setFromVector3(offset.subVectors(to,target))
    if(!hit){
      start.copy(before)
      drag.set(0,0)
    }
    delta.set(wrap(next.theta-before.theta),next.phi-before.phi)
    const undo=drag.lengthSq()>1e-10?Math.min(1,-drag.dot(delta)/drag.lengthSq()):0
    if(undo>0){
      next.theta+=undo*wrap(start.theta+drag.x-before.theta)
      next.phi+=undo*(start.phi+drag.y-before.phi)
      next.radius+=undo*(start.radius-before.radius)
      to.setFromSpherical(next.makeSafe()).add(target)
    }
    drag.add(delta)
    return undo>0
  }
}

// OrbitControls can emit start, change and end within a single wheel event.
// Resolve each change synchronously, never from the animation loop. Calling
// update() here would apply the same input twice.
export function watchOrbit(control,meshes,enabled,visible,floor){
  const camera=control.object,eye=camera.position,target=control.target
  const previous=new Vector3(),focus=new Vector3(),requested=new Vector3()
  const move=sweepWalls(meshes,visible)
  const adjust=retrace()
  const home=eye.clone(),aim=target.clone()
  let active=false,contact=false,moved=false
  function remember(){previous.copy(eye);focus.copy(target)}
  function begin(){active=true;contact=false;remember()}
  control.addEventListener('start',begin)
  control.addEventListener('end',()=>{active=false})
  control.addEventListener('change',()=>{
    if(!active)return
    if(control.enabled&&(!enabled||enabled())){
      moved=true
      requested.copy(eye)
      // A dolly stops at contact. A pan can slide, carrying the target
      // with it, while rotation keeps its original point of interest.
      // OrbitControls normalises the target even on a pure rotation.
      const pan=target.distanceToSquared(focus)>1e-12
      const zoom=Math.abs(eye.distanceTo(target)-previous.distanceTo(focus))>1e-6
      if(pan||zoom)contact=false
      const undo=!pan&&!zoom&&adjust(previous,eye,target,contact)
      const hit=move(previous,eye,!zoom)
      if(hit||undo){
        if(hit&&!pan&&!zoom)contact=true
        if(pan)target.add(eye).sub(requested)
        if(eye.distanceTo(target)<control.minDistance||floor&&eye.y<floor(eye)){
          eye.copy(previous)
          target.copy(focus)
        }
        camera.lookAt(target)
      }
    }
    remember()
  })
  // A keyboard change of stop can arrive while the pointer is still
  // down. Accept the new shot, then guard the rest of the same drag.
  function syncCamera(){
    const held=active
    active=false
    control.update()
    home.copy(eye)
    aim.copy(target)
    moved=false
    if(held)begin()
  }
  function recover(){
    if(!moved||!control.enabled||enabled&&!enabled()||!move.enclosed(eye,home))return
    if(!move(home,eye,false)||eye.distanceTo(target)<control.minDistance||floor&&eye.y<floor(eye)){
      eye.copy(home)
      target.copy(aim)
    }
    camera.lookAt(target)
    if(active)begin()
  }
  return {syncCamera,recover}
}
