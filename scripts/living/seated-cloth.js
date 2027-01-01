import {createSheet} from './cloth.js'
import {panelNormals} from './cloth-normals.js'

// In cushion coordinates the passenger never stands up. Precompute the
// supporting planes of the thigh, round of the knee and shin once. A
// fold cannot then jump to the other side of a leg during projection.
function support(T,rest,width,lady){
  const legs=[],point=new T.Vector3(),axis=new T.Vector3()
  for(const sign of [-1,1]){
    const x=sign*(lady?.079:.117),z=lady?.358+sign*.011:.374+sign*.038
    const knee=.94*x
    const joints=[
      [knee,.088,-.04],[knee,.088,.246],[knee,.08,.333],
      [knee,.05,.362],[knee,-.02,.35],[x,-.11,.61*z+.126],[x,-.264,z],
      [x+.006*sign,-.303,z+.039],[x+.022*sign,-.35,z+.12],[x+.028*sign,-.362,z+.158]
    ]
    const radii=[.086,.079,.075,.073,.072,.069,.077,.076,.072]
    const points=joints.map(a=>new T.Vector3(...a))
    for(let j=0;j<radii.length;j++)
      legs.push({line:new T.Line3(points[j],points[j+1]),radius:radii[j]})
  }
  const bounds=[],onSeat=[],edge=[]
  for(let i=3*width;i<rest.length;i+=3){
    point.fromArray(rest,i)
    for(const {line,radius} of legs){
      line.closestPointToPoint(point,true,axis)
      axis.subVectors(point,axis)
      const gap=axis.length()-radius
      if(gap>.06)continue
      axis.normalize()
      bounds.push(i,axis.x,axis.y,axis.z,point.dot(axis)-gap)
    }
    // The cushion has a flat top and a welt extending to z=.219.
    // Keep the fabric below the front lip away from the bench board.
    if(point.z<.22)onSeat.push(i)
    else if(point.y<.055)edge.push(i)
  }
  const planes=Float32Array.from(bounds)
  return p=>{
    for(let k=0;k<planes.length;k+=5){
      const i=planes[k],nx=planes[k+1],ny=planes[k+2],nz=planes[k+3]
      const d=planes[k+4]-(p[i]*nx+p[i+1]*ny+p[i+2]*nz)
      if(d<=0)continue
      p[i]+=d*nx
      p[i+1]+=d*ny
      p[i+2]+=d*nz
    }
    for(const i of onSeat)p[i+1]=Math.max(.0006,p[i+1])
    for(const i of edge)p[i+2]=Math.max(.224,p[i+2])
  }
}

export function seatedPanel(T,geometry,bones,look,cut){
  const {first,width,height,uv}=cut
  const {position,cutPattern}=geometry.attributes
  const rest=new Float32Array(3*width*height)
  const refresh=panelNormals(T,geometry,cut)
  // The coat is authored from hem to belt. Solve from the belt down
  // with a shared back seam, retaining all the original rows at the
  // tight bend over the knee and along the seat edge.
  const cols=16,stride=width/cols
  const sparse=new Float32Array(3*cols*height)
  for(let y=0;y<height;y++){
    const start=3*(first+(height-y-1)*width)
    rest.set(cutPattern.array.subarray(start,start+3*width),3*y*width)
    for(let x=0;x<cols;x++){
      const i=3*(y*width+x*stride)
      sparse.set(rest.subarray(i,i+3),3*(y*cols+x))
    }
  }
  const project=support(T,sparse,cols,look.lady)
  const finish=support(T,rest,width,look.lady)
  const sheet=createSheet(cols,height,true,sparse,{
    floor:-.395,travel:.032,phase:look.seat.phase,exposure:.42,project
  })
  const fitted=rest.slice(),delta=sparse.slice()
  const samples=new Uint16Array(uv.length/2)
  for(let j=0;j<samples.length;j++){
    const y=Math.round(uv[2*j+1]*(height-1)),x=Math.round(uv[2*j]*width)%width
    samples[j]=3*(y*width+x)
  }
  const hands=[new Float32Array(7),new Float32Array(7)]
  const thumbs=[new T.Vector3(),new T.Vector3()]
  const v=new T.Vector3()
  return (time,legs,back,reset)=>{
    for(let i=0;i<2;i++){
      const hand=bones[i?8:5],capsule=hands[i]
      const sign=i?1:-1
      v.set(.011*sign,0,-.047).applyQuaternion(hand.quaternion).add(hand.position).toArray(capsule)
      v.set(.004*sign,0,.045).applyQuaternion(hand.quaternion).add(hand.position).toArray(capsule,3)
      capsule[6]=.05
      thumbs[i].set(-.041*sign,.041,.006).applyQuaternion(hand.quaternion).add(hand.position)
    }
    if(!sheet.update(time,sparse,hands,reset))return false
    for(let i=0;i<delta.length;i++)delta[i]=sheet.positions[i]-sparse[i]
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const left=Math.floor(x/stride),w=x/stride-left
      const a=3*(y*cols+left),b=3*(y*cols+(left+1)%cols)
      const i=3*(y*width+x)
      for(let k=0;k<3;k++)fitted[i+k]=rest[i+k]+(1-w)*delta[a+k]+w*delta[b+k]
    }
    // The tip of a resting thumb can lie between two control points.
    // Depress a small patch of pleats there. Legs take priority below.
    for(const thumb of thumbs){
      if(thumb.y>.24)continue
      for(let i=3*width;i<fitted.length;i+=3){
        const dx=fitted[i]-thumb.x,dz=fitted[i+2]-thumb.z
        fitted[i+1]=Math.min(fitted[i+1],thumb.y-.017+9*(dx*dx+dz*dz))
      }
    }
    finish(fitted)
    for(let j=0;j<samples.length;j++){
      const i=samples[j],offset=3*(first+j)
      for(let k=0;k<3;k++)position.array[offset+k]=cutPattern.array[offset+k]+(fitted[i+k]-rest[i+k])
    }
    refresh()
    return true
  }
}
