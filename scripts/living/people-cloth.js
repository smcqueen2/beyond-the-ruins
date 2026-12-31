import {createSheet} from './cloth.js'

// A coarse cloth follows the posed lining. Transfer only the change from
// that fit back to the dense, pleated cut. The apron, woven bands and trim
// use the same continuous coordinates, including across the skirt seam.
function panel(T,geometry,bones,look,{kind,first,from,width,height,uv}){
  const {position,normal,cutPattern,skinWeight}=geometry.attributes
  const closed=kind==='skirt',cape=kind==='cape'
  const cols=closed?16:cape?13:9,rows=cape?9:8
  const rest=new Float32Array(3*rows*cols),weight=new Float32Array(rows)
  // The rider's split coat is cut top down, other hems bottom up.
  for(let y=0;y<rows;y++){
    const row=Math.round((height-1)*(uv[1]===0?y:rows-1-y)/(rows-1))
    weight[y]=skinWeight.getY(first+row*width)
    for(let x=0;x<cols;x++){
      const column=Math.round(x*(closed?width:width-1)/(closed?cols:cols-1))
      const i=3*(first+row*width+column)
      rest.set(cutPattern.array.subarray(i,i+3),3*(y*cols+x))
    }
  }
  const travel=closed?.096:cape?(look.mounted?.087:.154):.045
  const sheet=createSheet(cols,rows,closed,rest,{travel,phase:look.phase})
  const targets=rest.slice(),delta=rest.slice()
  const count=uv.length/2,grid=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const u=uv[2*i],v=uv[2*i+1]
    const x=closed?(u-Math.floor(u))*cols:u*(cols-1),y=v*(rows-1)
    const l=Math.floor(x),r=closed?(l+1)%cols:Math.min(l+1,cols-1)
    const top=Math.min(Math.floor(y),rows-2)
    grid.set([3*(cols*top+l),3*(cols*top+r),x-l,y-top],4*i)
  }
  // Restrict normal reconstruction and GPU uploads to these adjacent
  // strips. A costume can also contain many thousands of rigid vertices.
  const index=geometry.index.array
  let end=from
  while(end<index.length&&index[end]<first+count)end+=3
  const triangles=index.subarray(from,end),begin=3*first,length=3*count
  const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),inverse=new T.Matrix3()
  const matrix=new T.Matrix4()
  function pose(){
    for(let row=0;row<rows;row++){
      const w=weight[row]
      for(let j=0;j<cols;j++){
        const i=3*(row*cols+j)
        a.fromArray(rest,i)
        b.copy(a).applyMatrix4(bones[9].matrix)
        if(cape)a.y-=1
        a.applyMatrix4(bones[cape?1:0].matrix).lerp(b,w).toArray(targets,i)
      }
    }
  }
  function displace(){
    for(let row=0;row<rows;row++){
      // Invert the same two-bone blend used by the vertex shader. The
      // mantle's top seam follows the turning shoulders under the collar.
      const w=weight[row]
      for(let j=0;j<16;j++)matrix.elements[j]=(1-w)*bones[0].matrix.elements[j]+w*bones[9].matrix.elements[j]
      inverse.setFromMatrix4(matrix).invert()
      for(let j=0;j<cols;j++){
        const i=3*(row*cols+j)
        p.fromArray(sheet.positions,i).sub(a.fromArray(sheet.guide,i))
        if(cape)p.add(a.fromArray(targets,i)).sub(b.fromArray(rest,i).applyMatrix4(matrix))
        p.applyMatrix3(inverse).toArray(delta,i)
      }
    }
    const line=3*cols,xyz=position.array,cut=cutPattern.array
    for(let i=0,k=begin;i<grid.length;i+=4){
      const left=grid[i],right=grid[i+1],x=grid[i+2],y=grid[i+3]
      for(let j=0;j<3;j++,k++){
        const top=delta[left+j]*(1-x)+delta[right+j]*x
        const bottom=delta[line+left+j]*(1-x)+delta[line+right+j]*x
        xyz[k]=cut[k]+top*(1-y)+bottom*y
      }
    }
    const n=normal.array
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
  return (time,legs,back,reset,speed)=>{
    pose()
    if(!sheet.update(time,targets,cape?back:legs,reset,speed))return false
    displace()
    return true
  }
}

export function movingCloth(T,geometry,bones,look,cuts){
  if(!cuts.length)return
  const {position,normal}=geometry.attributes
  geometry.setAttribute('cutPattern',position.clone())
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  const panels=cuts.map(cut=>panel(T,geometry,bones,look,cut))
  const legs=Array.from({length:4},()=>new Float32Array(7))
  const back=[new Float32Array(7),new Float32Array(7)]
  const v=new T.Vector3()
  function contact(){
    for(let s=-1;s<=1;s+=2){
      const thigh=legs[s+1],calf=legs[s+2]
      if(look.mounted){
        v.set(.159*s,.8,.047).toArray(thigh)
        v.set(.355*s,.554,.223).toArray(thigh,3)
        v.set(.367*s,.528,.221).toArray(calf)
        v.set(.367*s,.528,.271).toArray(calf,3)
        thigh[6]=.103
        calf[6]=.08
      }else{
        const index=(s<0?10:13)+(look.stance?1:0)
        const moving=look.walking||look.garden||look.artisan||look.stance
        const upper=bones[moving?index:0],lower=bones[moving?index+1:0]
        const step=moving?0:look.step*s
        v.set(s*(moving?.103:.093),.84,0).applyQuaternion(upper.quaternion).add(upper.position).toArray(thigh)
        v.set(s*(moving?.103:.119),.44,.019+step).applyQuaternion(lower.quaternion).add(lower.position).toArray(thigh,3)
        v.toArray(calf)
        v.set(s*(moving?.103:.131),.08,step).applyQuaternion(lower.quaternion).add(lower.position).toArray(calf,3)
        // Include room for the hose and the pleat troughs falling
        // between particles, especially over the advancing thigh.
        thigh[6]=look.walking?.104:.097
        calf[6]=.078
      }
    }
    // Torso and the volume of the skirt underneath a hanging mantle.
    const chest=bones[1].matrix
    v.set(0,.012,0).applyMatrix4(chest).toArray(back[0])
    v.set(0,.334,0).applyMatrix4(chest).toArray(back[0],3)
    back[0][6]=.138
    v.set(0,.92,0).applyMatrix4(bones[0].matrix).toArray(back[1])
    v.set(0,look.mounted?.84:.34,0).applyMatrix4(bones[9].matrix).toArray(back[1],3)
    back[1][6]=look.mounted?.152:.214
  }
  return (time,reset,speed)=>{
    bones[0].updateMatrix()
    bones[9].updateMatrix()
    contact()
    position.clearUpdateRanges()
    normal.clearUpdateRanges()
    let changed=false
    for(const run of panels)if(run(time,legs,back,reset,speed))changed=true
    if(changed)position.needsUpdate=normal.needsUpdate=true
  }
}
