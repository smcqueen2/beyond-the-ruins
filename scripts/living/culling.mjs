// A tall person's sphere often crosses a close camera even when their
// outstretched sleeves are wholly behind it. Enclose each joint's assigned
// vertices in the joint's rest frame once, only on the first such draw.
// Blended vertices stay in the convex hull of their contributing joints.
function jointBounds(T,body){
  const {position,skinWeight,skinIndex}=body.geometry.attributes
  const {bones,boneInverses}=body.skeleton
  const boxes=bones.map(()=>new T.Box3())
  const bind=new T.Vector3(),p=new T.Vector3()
  for(let i=0;i<position.count;i++){
    bind.fromBufferAttribute(position,i).applyMatrix4(body.bindMatrix)
    for(let j=0;j<4;j++){
      const weight=skinWeight.getComponent(i,j)
      if(weight<0)return null
      if(!weight)continue
      const k=skinIndex.getComponent(i,j)
      boxes[k].expandByPoint(p.copy(bind).applyMatrix4(boneInverses[k]))
    }
  }
  return boxes
}

// Apply only to the private, attached costume from people-tailor. It has
// no vertex displacement and its skin weights are normalised. The face
// is separate. Three calls onBeforeShadow for the sun's shadow map, and
// each reflection gets its own camera test. Keep existing host hooks.
export function clipBehind(T,body){
  if(!body.isSkinnedMesh||body.bindMode!=='attached'||body.morphTargetInfluences||
    body.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
    body.onAfterRender!==T.Object3D.prototype.onAfterRender)return
  let boxes,view,count
  body.onBeforeRender=function(renderer,scene,camera,geometry){
    if(!camera.isPerspectiveCamera||boxes===null)return
    const eye=camera.matrixWorldInverse,e=eye.elements,m=this.matrixWorld.elements
    // Keep the usual fast path for a figure on the visible side of the eye.
    if(e[2]*m[12]+e[6]*m[13]+e[10]*m[14]+e[14]<0)return
    if(!boxes){
      boxes=jointBounds(T,this)
      if(!boxes)return
      view=new T.Matrix4()
    }
    for(let i=0;i<boxes.length;i++){
      const box=boxes[i]
      if(box.isEmpty())continue
      const a=view.multiplyMatrices(eye,this.skeleton.bones[i].matrixWorld).elements
      const {min,max}=box
      // Minimum camera-space Z over this box. Looking along negative Z,
      // even one corner within 2 cm of the eye plane keeps the full draw.
      const z=a[14]+a[2]*(a[2]<0?max.x:min.x)+a[6]*(a[6]<0?max.y:min.y)+a[10]*(a[10]<0?max.z:min.z)
      if(z<.02)return
    }
    count=geometry.drawRange.count
    geometry.drawRange.count=0
  }
  body.onAfterRender=function(renderer,scene,camera,geometry){
    if(count===undefined)return
    geometry.drawRange.count=count
    count=undefined
  }
}
