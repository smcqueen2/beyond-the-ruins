import * as T from 'three'

// Take a small, filtered sample of the local CC0 stone scan once. Pale
// pointing is a proxy for recess depth. There is no measured height map.
export function pointing(texture) {
  const canvas = document.createElement('canvas')
  const n=canvas.width=canvas.height=192
  const ctx=canvas.getContext('2d')
  ctx.drawImage(texture.image,0,0,n,n)
  const pixels = ctx.getImageData(0,0,n,n).data
  const green = Float32Array.from({length:n*n},(_,i)=>((pixels[4*i+1]/255+.055)/1.055)**2.4)
  return (u,v) => green[Math.floor(fract(-v)*n)*n+Math.floor(fract(u)*n)]
}

const fract = a=>a-Math.floor(a)
const mix = (a,b,t)=>a+t*(b-a)
const cubic = x=>x*x*(3-2*x)
const smooth = (a,b,t)=>cubic(Math.max(0,Math.min(1,(t-a)/(b-a))))

// Mirror masonry.js on a vertical face, including the relay between the
// two samples. Use the close view at all distances for the actual geometry.
function hash(x,y) {
  const a=fract(x*.1031), b=fract(y*.1031)
  const d=a*(b+33.33)+b*(a+33.33)+a*(a+33.33)
  return fract((a+b+2*d)*(a+d))
}
function noise(x,y) {
  const i=Math.floor(x), j=Math.floor(y), t=cubic(x-i)
  return mix(mix(hash(i,j),hash(i+1,j),t),mix(hash(i,j+1),hash(i+1,j+1),t),cubic(y-j))
}
function recess(sample,x,y,z,u,v) {
  const a=.8*x+.6*z, b=-.6*x+.8*z
  const shelf=noise(.094*a+.026*b,.12*y+.037*b)
  const span=noise(.17*b-.036*a,.22*y-.057*a)
  const du=(shelf-.5)*.145, dv=(span-.5)*.041
  const l=sample(u+du,v+dv), r=sample(u+.43-.81*du,v+.29+dv)
  const blend=smooth(-.06,.06,shelf+.6*span-.8+1.15*(l-r))
  return .003+.026*smooth(.185,.294,mix(l,r,blend))
}

// Replace only the chosen box triangles. Preserve the UVs of the original
// endpoints and fix every perimeter vertex to that plane so joined sections
// cannot part. Merge into the original material and both of its depth passes.
export function rubblePanel({mesh,axis,side,w,d,h,center,nx,nz},sample,remaining,mobile) {
  const spacing=mobile ? .082 : .057
  const segments=Math.ceil(w/spacing), rows=Math.ceil(h/spacing)
  const count=2*segments*rows
  if (count>remaining) return
  const g=mesh.geometry
  const {normal,uv,position}=g.attributes
  const index=g.index.array
  const face=i=>normal.getComponent(i,axis)===side
  const corner=index.find(face)
  const u0=uv.getX(corner)-position.getComponent(corner,2-axis)/3
  const v0=uv.getY(corner)-position.getY(corner)/3
  const geometry=new T.PlaneGeometry(w,h,segments,rows)
  const p=geometry.attributes.position, tex=geometry.attributes.uv
  for (let i=0;i<p.count;i++) {
    const a=p.getX(i), b=p.getY(i)
    const along=a*side*(axis===2?1:-1)
    const u=u0+along/3, v=v0+b/3
    const edge=Math.min(w/2-Math.abs(a),h/2-Math.abs(b))
    const cut=edge<.0001 ? 0 : recess(sample,center.x+a*nz,center.y+b,center.z-a*nx,u,v)
    const offset=side*(d/2-cut)
    p.setXYZ(i,axis===2?along:offset,b,axis===2?offset:along)
    tex.setXY(i,u,v)
  }
  geometry.computeVertexNormals()
  // The fine normal map already carries part of the relief.
  const n=geometry.attributes.normal
  for (let i=0;i<n.count;i++) n.setComponent(i,axis,n.getComponent(i,axis)+.54*side)
  geometry.normalizeNormals()
  g.setIndex(new T.BufferAttribute(index.filter(i=>!face(i)),1))
  const panel=new T.Mesh(geometry,mesh.material)
  panel.position.copy(mesh.position)
  return {panel,count}
}
