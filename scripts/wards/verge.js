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
  const lobes=[]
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
    const pt=([u,v,k],col,light=1,a=0,b=0,type=0)=>{
      lobes.push(Math.round(a*127),Math.round(b*127),type*127)
      return batch.pt(u,v,k,[col.r*light,col.g*light,col.b*light],phase,k-z+.04)
    }
    leaf.setHSL(r(.203,.286),r(.36,.68),r(.121,.198))
    // Arch out of the buried crown and relax towards the tip. Two
    // narrow cross sections give the stalk and blade different pitches
    // without increasing the four triangles available for each leaf.
    for(let j=0;j<6;j++){
      const a=face+j*2.4,b=Math.cos(a),d=Math.sin(a)
      const length=size*r(.112,.229),width=length*r(.166,.282),rise=size*r(.108,.25)
      const end=r(.48,1.23),twist=.23*Math.sin(3*a+phase)
      const vertex=(l,w,k)=>{
        const t=l*end+4*l*(1-l)*(.82-.5*end),tilt=w*twist*(2*l-1)
        const side=width*(w+twist*l*l)
        return pt([x+b*l*length-d*side,y+d*l*length+b*side,z-.035+rise*t+width*tilt],leaf,k,w,l,1)
      }
      const root=vertex(0,0,.28),p=vertex(.32,-1,.62),q=vertex(.32,1,.76)
      const u=vertex(.68,-1,.89),v=vertex(.68,1,1.01),tip=vertex(1,0,1.14)
      batch.indices.push(root,p,q,p,u,q,q,u,v,u,tip,v)
    }
    plants++
    if(!kind)return
    // A tapering stalk shares its ring vertices so the lit side rounds
    // into the shade, including in the close view below a bloom.
    let previous
    for(const t of [0,.5,1]){
      const [x,y,z]=stem(t),radius=(.0051-.0024*t)*size,ring=[]
      for(let i=0;i<3;i++){
        const a=face+i*tau/3
        ring.push(pt([x+radius*Math.cos(a),y+radius*Math.sin(a),z],leaf,.53+.62*t))
      }
      if(previous)for(let i=0;i<3;i++){
        const j=(i+1)%3
        batch.quad(previous[i],previous[j],ring[j],ring[i])
      }
      previous=ring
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
      const centre=pt([X,Y,Z],cap,.58,0,0,-1)
      let old
      for(let j=0;j<=10;j++){
        const a=face+j*tau/10,u=Math.cos(a),v=Math.sin(a),cusp=j%2
        const m=size*(cusp ? .041:.033)*(1+.087*Math.sin(3*a+phase))
        const i=pt([X+u*m,Y+v*m,Z+size*(.005+.012*cusp)+m*(c*u+s*v)*.49],cap,cusp?1.31:.94,cusp,1-cusp,-1)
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
  // Two local coordinates and a signed tag. The wind still uses its
  // original phase and height. No new material or sampled image.
  mesh.geometry.setAttribute('lobe',new T.Int8BufferAttribute(lobes,3,true))
  mesh.geometry.boundingSphere.radius+=.23
  m.onBeforeCompile=function(shader){
    thinLeaves(shader)
    Object.assign(shader.uniforms,breeze)
    shader.vertexShader='attribute vec3 lobe; centroid varying vec3 vLobe; uniform float clock,strength; uniform vec2 heading;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vLobe=lobe;
        float wave=1.42*clock+uv.x;
        float gust=strength*(.68+.25*sin(wave)+.12*sin(2.14*wave+.45*uv.x));
        float rise=uv.y;
        float tilt=(.12+.19*rise)*gust;
        transformed.xz+=vec2(heading.x,-heading.y)*rise*tilt;
        transformed.y-=.5*tilt*tilt*rise;
      `)
    shader.fragmentShader='centroid varying vec3 vLobe;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 part=vLobe.xy;
        vec2 width=fwidth(part);
        // The vector across a leaf, in view space. Evaluate derivatives
        // before the edge test so uncovered samples remain available.
        vec3 across=dFdx(vViewPosition)*dFdy(part.y)-dFdy(vViewPosition)*dFdx(part.y);
        float fold=0.;
        if(vLobe.z>.5){
          float u=abs(part.x),t=clamp(part.y,0.,1.);
          float teeth=1.-smoothstep(.018,.078,width.y);
          float edge=(2.11+.78*t)*t*(1.-t)+.029*teeth*sin(83.*t);
          if(u>edge+.011)discard;
          float fine=1.-smoothstep(.086,.43,width.x);
          float spine=(1.-smoothstep(.003,.055,u))*fine;
          float line=abs(fract(7.*t-u*(1.28-.56*u))-.5);
          float rib=(1.-smoothstep(.001,.126,line))*teeth;
          float rim=(1.-smoothstep(0.,.09,edge-u))*fine;
          float vein=smoothstep(.03,.51,u);
          fold=sign(part.x)*fine*(.35+.19*vein-.42*spine-.11*rib);
          diffuseColor.rgb*=.93+vec3(.48,.42,.24)*spine+.23*rib+.25*rim;
        }else if(vLobe.z<-.5){
          // Each pair of wedges is a cupped petal with a rounded lip.
          float x=part.x,y=part.y;
          float ring=x*x+2.65*y*y+.84*x*y;
          if(ring>.885)discard;
          float radial=length(vec2(x+.65*y,.48*y));
          float closeUp=1.-smoothstep(.10,.34,width.x+width.y);
          float heart=(1.-smoothstep(.17,.29,radial))*closeUp;
          float throat=(1.-smoothstep(.28,.51,radial))*closeUp;
          float furrow=smoothstep(.021,.24,y)*(1.-smoothstep(.17,.59,y))*closeUp;
          diffuseColor.rgb*=1.+vec3(.27,-.09,-.48)*throat+.14*ring-.19*furrow;
          // A ring of pollen-bearing tips shares the ten mirrored
          // petal wedges. Lose the tiny glints before they alias.
          float fine=1.-smoothstep(.014,.059,width.x+width.y);
          float pollen=1.-smoothstep(.011,.051,length(vec2(x-.084,y*.72-.075)));
          float seeds=.72+radial+fine*(.62*pollen-.29*smoothstep(.05,.16,radial));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.27,.019)*seeds,heart);
        }
      `).replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(fold!=0.){
          vec3 side=across*inversesqrt(max(1e-17,dot(across,across)));
          normal=normalize(normal-side*fold);
        }
      `)
  }
}
