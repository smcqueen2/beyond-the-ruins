import * as T from 'three'

// The upper tabard was exported around a chest pivot at 1.04 m. The
// belt has its own pose. Hold the lower seam in belt space and let
// the shoulders pull the two bias directions of the wool separately.
export function mantleFit(mesh,belt){
 const g=mesh.geometry=mesh.geometry.clone()
 const {position,normal,_surface,color}=g.attributes
 const pattern=position.clone()
 g.setAttribute('cutPattern',pattern)
 position.setUsage(T.DynamicDrawUsage)
 normal.setUsage(T.DynamicDrawUsage)
 const {smoothstep:s}=T.MathUtils
 const {abs,cos,sin}=Math
 const wool=[],mail=[]
 const arm=[0,1].map(()=>({axis:new T.Vector3(),shoulder:new T.Vector3()}))
 // The first two of the 52-link rows in drapery.py form the turned
 // edge. Keep the dark return distinct from the brass-coloured row.
 let link=0
 for(let i=0;i<pattern.count;i++){
  const x=pattern.getX(i),y=pattern.getY(i),z=pattern.getZ(i)
  const a=Math.atan2(x,z),side=arm[x<0?0:1]
  const lateral=sin(a),front=cos(a)
  if(_surface.getX(i)===5){
   if(link<104){
    const tint=link<52?[.32,.25,.21]:[1.88,1.17,.50]
    color.setXYZ(i,color.getX(i)*tint[0],color.getY(i)*tint[1],color.getZ(i)*tint[2])
   }
   link++
   // Leave the inner collar intact. Draw the scallop in close around
   // the ribs, with a point on the breast and one between the blades.
   const hem=1-s(y,.321,.438)
   const wing=s(abs(x),.125,.276)*hem
   if(y<.436)mail.push({i,side,wing,
    out:new T.Vector3(x-Math.sign(x)*.177,y-.328,z).normalize(),
    x:x-.024*lateral*wing,y:y-hem*(.007+.011*front**4+.009*sin(3*a)),
    z:z+.004*hem*front})
   continue
  }
  const seam=s(y,-.003,.285)
  const field=s(y,-.014,.063)*(1-s(y,.168,.315))
  const underarm=s(abs(x),.08,.217)*s(y,.08,.306)
  const rib=s(y,.066,.226)*(1-s(y,.29,.39))
  const waist=1-s(y,.04,.186)
  // The fabric narrows below the ribs and spreads over the chest.
  const taper=1-.014*waist+.012*rib
  const chest=1-.012*waist+.032*rib-.041*rib*front
  const bias=63*y+17*abs(x)+1.2*sin(5*a)
  wool.push({i,side,seam,underarm,field,lateral,front,
   x:x*taper,y,z:z*chest,fold:sin(bias),slope:cos(bias),
   tuck:sin(95*y+1.47*sin(5*a)),pull:sin(53*y-34*x+.7*sin(3*a)),
   cross:sin(53*y+34*x-.7*sin(3*a))})
 }
 const waist=new T.Matrix4(),inverse=new T.Matrix4()
 const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3()
 function solve(){
  belt.updateMatrix()
  mesh.updateMatrix()
  inverse.copy(mesh.matrix).invert()
  waist.multiplyMatrices(inverse,belt.matrix)
  for(const side of arm){
   const u=side.axis.transformDirection(inverse)
   side.shoulder.applyMatrix4(inverse)
   side.rise=1+u.y
   side.pull=.55*side.rise+.55*abs(u.z)
  }
  const twist=mesh.rotation.y,roll=mesh.rotation.z,bend=mesh.rotation.x
  const left=arm[0].pull,right=arm[1].pull
  for(const v of wool){
   const {side,x,y,z,lateral,front}=v
   const load=roll*lateral-bend*front
   const pinch=Math.max(0,-load)
   // Under tension the long diagonal opens while the compressed side
   // stacks shorter folds. The back responds opposite to the breast.
   const ripple=v.field*(
    (.003+.012*pinch)*v.tuck+
    (.002+.003*side.pull)*v.fold+.008*load*v.slope+
    (.008*right+.007*twist*front)*v.pull+
    (.008*left-.007*twist*front)*v.cross)
   p.set(x+lateral*ripple,y+v.underarm*.033*side.rise,z+front*ripple+.022*v.underarm*side.axis.z)
   if(v.seam<1){
    q.set(x,y+1.04,z).applyMatrix4(waist)
    p.lerp(q,1-v.seam)
    const volume=.51*twist*twist*v.seam*(1-v.seam)
    p.x+=volume*x
    p.z+=volume*z
   }
   position.setXYZ(v.i,p.x,p.y,p.z)
  }
  for(const v of mail){
   const {x,y,z,side,wing,out}=v
   const {axis:u,shoulder}=side
   p.set(x+wing*.034*u.x,y+wing*.088*side.rise,z+wing*.056*u.z)
   // The shoulder cap supports the overlying mail. Project along the
   // outer curve of the deltoid, tapering to the free edge.
   const t=T.MathUtils.clamp(r.subVectors(p,shoulder).dot(u),0,.148)
   q.copy(shoulder).addScaledVector(u,t)
   r.subVectors(p,q)
   const radius=.104-.05*t
   // Push on the outward side of the *rest* surface. Projecting to
   // the nearest point flips the cloth when the arm sweeps through it.
   const along=r.dot(out)
   const lift=radius-along-(r.lengthSq()-along*along)/(2*radius)
   if(lift>0)p.addScaledVector(out,lift)
   const shell=1.08-.34*s(p.y,.306,.43)
   const length=Math.sqrt((p.x/.23)**2+(p.z/.163)**2)
   if(length<shell){
    p.x*=shell/length
    p.z*=shell/length
   }
   position.setXYZ(v.i,p.x,p.y,p.z)
  }
  position.needsUpdate=true
  updateNormals(position.array,normal.array,g.index.array)
  normal.needsUpdate=true
 }
 return (sign,shoulder,upper)=>{
  const side=arm[sign<0?0:1]
  side.shoulder.copy(shoulder)
  side.axis.copy(upper)
  if(sign>0)solve()
 }
}

// The animated chest is densely indexed. Accumulate each face's area
// vector directly into the three adjacent normals, avoiding attribute
// access and allocation on every corner of both tunics each frame.
function updateNormals(p,n,index){
 n.fill(0)
 for(let i=0;i<index.length;i+=3){
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
  const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  for(let j=i;j<i+3;j++){
   const k=3*index[j]
   n[k]+=x
   n[k+1]+=y
   n[k+2]+=z
  }
 }
 for(let k=0;k<n.length;k+=3){
  const l=Math.sqrt(n[k]**2+n[k+1]**2+n[k+2]**2)||1
  n[k]/=l
  n[k+1]/=l
  n[k+2]/=l
 }
}
