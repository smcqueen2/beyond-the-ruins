import * as T from 'three'

// A long river or an ocean can pass the renderer's sphere test even when
// the camera faces inland. Clip the actual water triangles, including the
// area beyond the terrain and every pool sharing this reflection.
export function reflectionView(planes,level){
  const fallback=()=>true
  if(!Number.isFinite(level)||!planes?.length)return fallback
  const linked=[]
  for(const mesh of planes){
    if(!Number.isFinite(mesh?.position?.y))return fallback
    if(Math.abs(mesh.position.y-level)<.01)linked.push(mesh)
  }
  if(!linked.length)return fallback
  const matrix=new T.Matrix4(),frustum=new T.Frustum()
  // Each half-space can add at most one vertex to a convex polygon.
  const polygon=()=>Array.from({length:9},()=>new T.Vector3())
  const a=polygon(),b=polygon()
  function intersects(){
    let points=a,output=b,n=3
    for(const plane of frustum.planes){
      // Keep grazing slivers despite GPU matrix rounding on the far shore.
      let last=points[n-1],d=plane.distanceToPoint(last)+.05,count=0
      for(let j=0;j<n;j++){
        const p=points[j],e=plane.distanceToPoint(p)+.05
        if(!Number.isFinite(e)||count===output.length)return true
        if((d<0)!==(e<0))output[count++].lerpVectors(last,p,d/(d-e))
        if(e>=0){
          if(count===output.length)return true
          output[count++].copy(p)
        }
        last=p
        d=e
      }
      if(!count)return false
      n=count
      const previous=points
      points=output
      output=previous
    }
    return true
  }
  // Called during onBeforeRender, after world and off-axis projection
  // matrices have been updated for this frame, including moving shots.
  return camera=>{
    if(!camera?.projectionMatrix?.isMatrix4||!camera.matrixWorldInverse?.isMatrix4||
      camera.coordinateSystem!==T.WebGLCoordinateSystem)return true
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const det=matrix.determinant()
    if(!det||!Number.isFinite(det))return true
    frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
    for(const plane of frustum.planes)if(!Number.isFinite(plane.constant+plane.normal.lengthSq()))return true
    for(const mesh of linked){
      const p=mesh.geometry?.attributes?.position,index=mesh.geometry?.index
      if(!p?.isBufferAttribute||p.itemSize!==3||!mesh.matrixWorld?.isMatrix4||
        mesh.isInstancedMesh||mesh.isSkinnedMesh||index&&(!index.isBufferAttribute||index.itemSize!==1))return true
      const count=index?index.count:p.count
      const transform=mesh.matrixWorld.determinant()
      if(!count||count%3||!transform||!Number.isFinite(transform))return true
      for(let i=0;i<count;i+=3){
        for(let j=0;j<3;j++){
          const k=index?index.getX(i+j):i+j
          a[j].fromBufferAttribute(p,k).applyMatrix4(mesh.matrixWorld)
          if(!Number.isFinite(a[j].lengthSq()))return true
        }
        if(intersects())return true
      }
    }
    return false
  }
}
