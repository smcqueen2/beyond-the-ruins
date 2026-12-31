import {BufferGeometry,Float32BufferAttribute} from 'three'

function flatTriangles(points,coords) {
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(points,3))
  g.setAttribute('uv',new Float32BufferAttribute(coords || new Float32Array(points.length*2/3),2))
  g.computeVertexNormals()
  return g
}

// Ease just the long edges of substantial beams. Keep the shoulder at
// each end square, including the cut across an inclined member. The stock
// dimensions are used again when mapping the grain and the sawn ends.
export function hew(g,seed) {
  const {width,height,depth}=g.parameters
  const size=[width,height,depth]
  const l=size.indexOf(Math.max(...size)), u=(l+1)%3, v=(l+2)%3
  const a=size[u]/2, b=size[v]/2, length=size[l]/2
  if (length<.41 || Math.max(a,b)>.21 || Math.min(a,b)<.032) return g
  const m=Math.min(.013,.18*Math.min(a,b))*(.72+.28*seed)
  const outline=[[-a+m,-b],[a-m,-b],[a,-b+m],[a,b-m],[a-m,b],[-a+m,b],[-a,b-m],[-a,-b+m]]
  const end=sign=>outline.map(([x,y])=>{
    const p=[]
    p[l]=sign*length
    p[u]=x
    p[v]=y
    return p
  })
  const front=end(1), back=end(-1), points=[]
  for (let i=0;i<8;i++) {
    const j=(i+1)%8
    points.push(...back[i],...back[j],...front[j],...front[j],...front[i],...back[i])
    if (i>0 && j>0) points.push(...front[0],...front[i],...front[j],...back[0],...back[j],...back[i])
  }
  const beam=flatTriangles(points)
  beam.userData.stock=g.parameters
  return beam
}

// On steep slate cones, taper each successive course towards the apex.
// A negative tile count means a closed course, with no gable and no verge.
// The lap retreats inside the previous cone. Keep low sheet roofs intact.
export function slateCone({size:[w,d,h],sides=32},seed) {
  const radius=(w+d)*.25
  if (radius<.45 || h<radius*.4) return
  const rows=Math.min(22,Math.max(2,Math.round(Math.hypot(h,radius)/.26)))
  const points=[], coords=[], detail=[]
  function triangle(kind,tiles,a,b,c) {
    for (const [x,y,z,u,v] of [a,b,c]) {
      points.push(x,y,z)
      coords.push(u,v)
      detail.push(kind,-tiles,rows,seed)
    }
  }
  for (let i=0;i<sides;i++) {
    const point=(k,t,cut,u,v)=>{
      const angle=k*Math.PI*2/sides
      return [w*.5*Math.cos(angle)*(1-t-cut),h*t,-d*.5*Math.sin(angle)*(1-t-cut),u,v]
    }
    triangle(0,0,[0,0,0,0,0],point(i+1,0,0,0,1),point(i,0,0,1,0))
    for (let j=0;j<rows;j++) {
      const top=(j+1)/rows
      const tiles=Math.max(3,Math.round(2*Math.PI*radius*(1-(j+.5)/rows)/.38))
      const u=i*tiles/sides, v=(i+1)*tiles/sides
      const a=point(i,j/rows,0,u,j+.001), b=point(i+1,j/rows,0,v,j+.001)
      if (j===rows-1) {
        triangle(1,tiles,a,b,[0,h,0,(u+v)/2,j+.999])
        continue
      }
      const inset=Math.min(.026/radius,.16/rows)
      const c=point(i,top,inset,u,j+.94), e=point(i+1,top,inset,v,j+.94)
      const f=point(i,top,0,u,j+.999), k=point(i+1,top,0,v,j+.999)
      triangle(1,tiles,a,b,e)
      triangle(1,tiles,a,e,c)
      triangle(2,tiles,c,e,k)
      triangle(2,tiles,c,k,f)
    }
  }
  const g=flatTriangles(points,coords)
  g.setAttribute('joinery',new Float32BufferAttribute(detail,4))
  return g
}
