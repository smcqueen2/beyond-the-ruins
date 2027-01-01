// Only the continuous face strips belonging to this cut need new normals
// or GPU uploads. A rigid prop can share a draw with several moving panels.
export function panelNormals(T,geometry,{first,from,uv}){
  const {position,normal}=geometry.attributes
  const index=geometry.index.array,count=uv.length/2
  let end=from
  while(end<index.length&&index[end]<first+count)end+=3
  const triangles=index.subarray(from,end),begin=3*first,length=3*count
  const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3()
  return ()=>{
    const xyz=position.array,n=normal.array
    n.fill(0,begin,begin+length)
    for(let i=0;i<triangles.length;i+=3){
      const x=3*triangles[i],y=3*triangles[i+1],z=3*triangles[i+2]
      a.fromArray(xyz,x)
      b.fromArray(xyz,y).sub(a).cross(p.fromArray(xyz,z).sub(a))
      for(let j=i;j<i+3;j++){
        const k=3*triangles[j]
        n[k]+=b.x
        n[k+1]+=b.y
        n[k+2]+=b.z
      }
    }
    for(let i=begin;i<begin+length;i+=3)a.fromArray(n,i).normalize().toArray(n,i)
    position.addUpdateRange(begin,length)
    normal.addUpdateRange(begin,length)
  }
}
