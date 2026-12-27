import * as T from 'three'
import {Batch,thinLeaves} from '@og/habitat.js'
import {breeze} from '@og/breeze.js'
import {wetMargins} from './margins.mjs'

// A few perennial clumps survive just beyond the trampled strip. Use a
// local stream so a new leaf cannot move a tree, bird or blade of grass.
export function verge(site,grade,modest){
  if(!site.entrance||site.id==='swansea'||site.terrain==='dunes')return
  let seed=3721
  for(const ch of site.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  const r=(a=0,b=1)=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return a+(b-a)*(seed/4294967296)
  }
  const wet=wetMargins(site),batch=new Batch()
  const tau=Math.PI*2,leaf=new T.Color(),cap=new T.Color()
  const limit=modest?132:355
  let plants=0
  // Each plant shares one phase and height function from stalk to head.
  // Even adjacent petals travel with the same centre in a gust.
  function plant(x,y,size,kind){
    if(plants>=limit)return
    const [z,w,shore]=grade(x,y)
    if(w>.046||shore<.58||wet(x,y,z,.20))return
    for(const [u,v] of [[.12,0],[0,.12],[-.12,0],[0,-.12]]){
      const [h,wear,edge]=grade(x+u,y+v)
      if(Math.abs(h-z)>.07||wear>.055||edge<.52||wet(x+u,y+v,h,.17))return
    }
    const phase=.041*x-.23*y+r(-.69,.69)
    const h=size*r(.31,.59),stalk=h*r(.09,.33)
    const face=r(0,tau),c=Math.cos(face),s=Math.sin(face)
    const stem=t=>[x+c*stalk*t*t,y+s*stalk*t*t,z-.04+t*h]
    const pt=([u,v,k],col,light=1)=>batch.pt(u,v,k,[col.r*light,col.g*light,col.b*light],phase,k-z+.04)
    leaf.setHSL(r(.186,.259),r(.42,.77),r(.137,.209))
    // Folded leaves spring from the same buried crown. Taper the base
    // and tip to a point and lift a midrib to catch low sunlight.
    for(let j=0;j<6;j++){
      const a=face+j*2.4,b=Math.cos(a),d=Math.sin(a)
      const length=size*r(.112,.229),width=length*r(.142,.229),rise=size*r(.108,.25)
      const vertex=(l,w,t,k)=>pt([x+b*l*length-d*w*width,y+d*l*length+b*w*width,z-.035+rise*t],leaf,k)
      const p=vertex(0,0,0,.31),q=vertex(.49,-1,.75,.62)
      const root=vertex(.48,0,.88,.88),tip=vertex(1,0,r(.48,1.23),1.23),beyond=vertex(.57,1,.81,.94)
      batch.indices.push(p,q,root,q,tip,root,root,tip,beyond,root,beyond,p)
    }
    plants++
    if(!kind)return
    for(const a of [face,face+Math.PI/2]){
      const u=.0048*size*Math.cos(a),v=.0048*size*Math.sin(a)
      const edge=(t,k)=>{
        const [x,y,z]=stem(t)
        return pt([x+u*k,y+v*k,z],leaf,.65+.58*t)
      }
      const l=edge(.5,-1),m=edge(.5,1)
      batch.quad(edge(0,-1),edge(0,1),m,l)
      batch.quad(l,m,edge(1,1),edge(1,-1))
    }
    const [X,Y,Z]=stem(1)
    if(kind===1){
      // Alternate husks on a thin oat-like seed head.
      cap.setHSL(r(.095,.137),r(.38,.63),r(.32,.52))
      for(let i=0;i<6;i++){
        const a=face+i*2.74,b=Math.cos(a),d=Math.sin(a),len=size*r(.015,.027)
        const [u,v,k]=stem(.795+i*.04),w=.0065*size
        const p=pt([u,v,k],cap,.53)
        const q=pt([u+b*len*.54-d*w,v+d*len*.54+b*w,k+.012*size],cap,.91)
        const t=pt([u+b*len,v+d*len,k+.033*size],cap,1.45)
        const e=pt([u+b*len*.54+d*w,v+d*len*.54-b*w,k+.011*size],cap,.84)
        batch.quad(p,q,t,e)
      }
    }else{
      // Five cupped lobes. An uneven warm centre keeps the tiny flower
      // visible without an emissive material or a facing billboard.
      const gold=kind===2
      cap.setHSL(gold?r(.105,.133):r(.118,.16),gold ? .89:.18,gold ? .46:.68)
      const centre=pt([X,Y,Z],cap,.58)
      let old
      for(let j=0;j<=10;j++){
        const a=face+j*tau/10,u=Math.cos(a),v=Math.sin(a),cusp=j%2
        const m=size*(cusp ? .035:.026)
        const i=pt([X+u*m,Y+v*m,Z+size*(.006+.007*cusp)+m*(c*u+s*v)*.49],cap,cusp?1.35:1.07)
        if(j)batch.indices.push(centre,old,i)
        old=i
      }
    }
  }
  const [x,y,z]=site.entrance.eye,[tx,ty]=site.entrance.look
  const length=Math.hypot(tx-x,ty-y),dx=(tx-x)/length,dy=(ty-y)/length
  const chance=site.terrain==='ridge' ? .47:.59
  for(let i=0;i<145&&plants<limit;i++){
    const along=r(3.1,i<72?11.5:Math.min(21,length*.88))
    const side=(i%2?-1:1)*r(1.36,Math.min(8.9,along*.75))
    const a=x+along*dx-side*dy,b=y+along*dy+side*dx
    const height=grade(a,b)[0]
    if(Math.abs(height+1.6-z)>1.66)continue
    const spread=r(.22,.72),count=r(6,13)
    const size=r(.85,1.34),kind=r()<chance?(r()<.6?2:3):1
    for(let j=0;j<count;j++){
      const radius=spread*Math.sqrt(r()),angle=r(0,tau)
      plant(a+radius*Math.cos(angle),b+radius*Math.sin(angle),size*r(.8,1.14),r()<.64?kind:0)
    }
  }
  if(!plants)return
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const mesh=batch.draw('Wayside plants',m,false)
  mesh.geometry.boundingSphere.radius+=.23
  m.onBeforeCompile=function(shader){
    thinLeaves(shader)
    Object.assign(shader.uniforms,breeze)
    shader.vertexShader='uniform float clock,strength; uniform vec2 heading;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float wave=1.42*clock+uv.x;
        float gust=strength*(.68+.25*sin(wave)+.12*sin(2.14*wave+.45*uv.x));
        float rise=uv.y;
        float tilt=(.12+.19*rise)*gust;
        transformed.xz+=vec2(heading.x,-heading.y)*rise*tilt;
        transformed.y-=.5*tilt*tilt*rise;
      `)
  }
}
