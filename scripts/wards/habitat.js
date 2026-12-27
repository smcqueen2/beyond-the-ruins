import * as T from 'three'
import {verge} from './verge.js'
import {wetMargins} from './margins.mjs'
import {brush,Batch,thinLeaves} from '@og/habitat.js'
import {breeze} from '@og/breeze.js'
import {meadowWind,woodWind} from './wind.js'
import {scene,tex,rand as R,stream,pi,V} from '@og/model.js'

export function habitat(site,grade,modest){
  const [rx,ry]=site.radius
  const dunes=site.terrain==='dunes'
  const [,,,level=-100]=site.water||[]
  const wet=wetMargins(site)
  stream('vegetation')
  const twigs=new Batch(),leaf=new Batch(),tufts=new Batch()
  const wind=[],flex=[]
  const q=new T.Object3D(),shade=new T.Color()
  const logs=new T.InstancedMesh(new T.CylinderGeometry(.12,.36,4.36,7),
    new T.MeshStandardMaterial({color:0x857356,map:tex['medieval_wood-Diffuse']}),720)
  logs.name='Tree trunks'
  let trees=0
  const leafColor=new T.Color()
  // Keep branch and canopy phase identical after byte conversion.
  const angleByte=a=>Math.round((((a/pi+1)%2+2)%2-1)*127)
  function spray(batch,p,a,r,tilt,colour,swing,phase,shrub,root,size){
    wind.push(phase,swing,angleByte(a+.59*p.y),Math.min(127,Math.round(r*(shrub?-63:31))))
    const s=Math.sin(a)*r,c=Math.cos(a)*r
    const points=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      // One low spray fans from the foot of each shrub to the existing
      // shoot tip. Its lower corners stay fixed under the wind shader.
      if(root&&v<0){
        points.push(batch.pt(root.x+u*c*.36,-root.z+u*s*.36,root.y-size*.46,
          [colour.r*.31,colour.g*.26,colour.b*.24],(u+1)*.5,0))
        continue
      }
      const h=v>0?1.18:.53
      points.push(batch.pt(p.x+u*c-v*s*tilt,-p.z+u*s+v*c*tilt,p.y+v*r*(1-.41*tilt),
        [colour.r*h,colour.g*h,colour.b*h],(u+1)*.5,(v+1)*.5))
    }
    batch.quad(...points)
  }
  function tree(x,y,size,shrub){
    const [h,w,shore]=grade(x,y)
    if(w>.02||shore<1.1||h<level-.1||trees>=720||wet(x,y,h))return
    if(!shrub){
      q.position.copy(V(x,y,h+1.54*size))
      q.scale.setScalar(size);q.rotation.set(0,R(0,pi),R(-.06,.06));q.updateMatrix()
      logs.setMatrixAt(trees++,q.matrix)
    }
    const count=shrub?5:modest?7:11
    const phase=R(0,pi),hue=R(.178,.284),green=R(.097,.201)
    const centre=V(x,y,h+(shrub?.06:2.36)*size)
    for(let j=0;j<count;j++){
      const angle=phase+j*2.39996
      const dist=(shrub?R(.32,.93):R(.28,2.13))*size
      const z=shrub?R(.45,.91)*size:R(4.1,6.8)*size-.48*dist
      const tip=V(x+Math.cos(angle)*dist,y+Math.sin(angle)*dist,z+h)
      const gust=angleByte(.041*tip.x+.23*tip.z),swing=shrub?0:Math.round(34*size)
      if(!shrub){
        const v=V(-Math.sin(angle)*.061,Math.cos(angle)*.061,0).multiplyScalar(size)
        const b=(p,k)=>twigs.pt(p.x+v.x*k,-p.z-v.z*k,p.y,[.089,.067,.045],gust*pi/127,p===tip?swing*.08/127:0)
        twigs.quad(b(centre,1.5),b(centre,-1.5),b(tip,-.49),b(tip,.49))
      }
      leafColor.setHSL(hue,R(.38,.63),green*R(.69,1.23))
      for(let k=0;k<(shrub?3:5);k++){
        const r=(shrub?R(.38,.99):R(1.16,2.22))*size
        spray(leaf,tip,k*1.34+angle,r,R(.14,1.46),leafColor,swing,gust,shrub,shrub&&k===1?centre:null,size)
      }
    }
  }
  // Plant in uneven groups beyond the inhabited ground. Keep sightlines
  // open across gates, cliff stairways and the approach lanes.
  const clusters=modest?46:75
  for(let i=0;i<clusters;i++){
    const a=R(0,pi*2),r=R(1.31,3.36)
    const x=Math.cos(a)*rx*r,y=Math.sin(a)*ry*r
    for(let j=0;j<7;j++){
      const u=x+R(-9,9),v=y+R(-9,9)
      if(Math.hypot(u/rx,v/ry)<1.25)continue
      tree(u,v,R(.54,1.38)*(dunes?.76:1),j>4)
    }
  }
  for(let i=0;i<(modest?140:280);i++){
    const a=R(0,pi*2),r=R(1.08,1.72)
    tree(Math.cos(a)*rx*r,Math.sin(a)*ry*r,R(.28,1.37),true)
  }
  // Leave open areas between woods and follow the actual slope. Keep
  // distant vegetation outside the view corridors around the curtain.
  for(let i=0;i<(modest?19:35);i++){
    const a=R(0,pi*2),r=R(Math.max(rx,ry)*2.3,Math.max(440,Math.max(rx,ry)*3))
    const x=r*Math.cos(a),y=r*Math.sin(a)
    for(let j=0;j<10;j++){
      const u=x+R(-22,22),v=y+R(-15,15)
      tree(u,v,R(.82,1.79)*(dunes?.55:1),false)
    }
  }
  // Low scrub follows the outer banks. Avoid routes and the castle
  // platform, and leave the bridge landings and watercourses clear.
  for(let i=0;i<(modest?25:46);i++){
    const a=R(0,pi*2),r=R(1.05,1.24)
    const x=Math.cos(a)*rx*r,y=Math.sin(a)*ry*r
    for(let j=0;j<4;j++){
      const u=x+R(-2.3,2.3),v=y+R(-2.3,2.3)
      if(Math.hypot(u/rx,v/ry)<1.05)continue
      const [h,w,shore]=grade(u,v)
      if(w>.005||shore<.8||h<level+.1||Math.abs(grade(u+.8,v)[0]-h)>.49||Math.abs(grade(u,v+.8)[0]-h)>.49)continue
      tree(u,v,R(.22,.84)*(dunes?.65:1),true)
    }
  }
  // Low, discontinuous thickets, kept off the route to the entrance.
  // Tree canopies at the camera would obscure the towers from above.
  const mouth=site.entrance?.eye
  if(mouth&&site.id!=='swansea'){
    const [x,y,z]=mouth,[tx,ty]=site.entrance.look
    const d=Math.hypot(tx-x,ty-y),c=(tx-x)/d,s=(ty-y)/d
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const reach=R(3,Math.max(4,d*.54)),gap=side*R(3.7,8.7)
        const u=x+reach*c-gap*s,v=y+reach*s+gap*c
        const [h,w,shore]=grade(u,v)
        if(w>.015||shore<1.5||Math.abs(z-1.6-h)>1.6||Math.abs(grade(u+1,v)[0]-h)>.37||Math.abs(grade(u,v+1)[0]-h)>.37)continue
        tree(u,v,R(.29,.82)*(dunes?.56:1),true)
      }
    }
  }
  logs.count=trees;logs.castShadow=true;scene.add(logs)
  const branches=twigs.draw('Branches',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false)
  const leaves=leaf.draw('Woodland',new T.MeshLambertMaterial({map:brush({fineLeaves:true}),alphaTest:.42,
    side:T.DoubleSide,vertexColors:true,alphaToCoverage:true}),true)
  if(leaves){
    leaves.material.onBeforeCompile=thinLeaves
    woodWind(branches,leaves,wind)
  }
  // Keep the worn ground clear and favour the foot of curtains. Each
  // clump has individual bend weights, a dark base and sunlit seed tips.
  function tuft(x,y,clump=1){
    const [z,w,shore]=grade(x,y)
    if(w>.14||shore<.31||z<level+.14||wet(x,y,z,.14))return
    const len=clump*R(.08,.24)*(shore<1.67?2.45:1)
    shade.setHSL(dunes?R(.091,.161):R(.14,.245),R(.32,.64),R(.116,.246)+(clump>1?.036:0))
    const angle=R(0,2*pi)
    // Keep twelve triangles per plant. Give each blade a tapering tip,
    // a curve and a different wind response from the rooted lower half.
    for(let i=0;i<4;i++){
      const a=i*2.4+angle,s=Math.sin(a),c=Math.cos(a)
      const width=R(.007,.017),lean=R(.06,.16)
      const h=len*R(.61,1.22)
      const v=(d,l,u,k)=>{
        flex.push(l===0?0:l===1?h:-h)
        return tufts.pt(x+s*d+c*u,y-c*d+s*u,z-.037+l*h,[shade.r*k,shade.g*k,shade.b*k],c*lean,s*lean)
      }
      const m=.014+.27*lean
      const left=v(-width,0,.009,.29),right=v(width,0,.009,.29)
      const p=v(width*.61,.62,m,.75),q=v(-width*.61,.62,m,.84)
      tufts.quad(left,right,p,q)
      tufts.indices.push(q,p,v(0,1,lean,1.35))
    }
  }
  for(const [x,y,u,v,,d] of site.walls){
    const length=Math.hypot(u-x,v-y)
    for(let i=0;i<length*(modest?2:5);i++){
      const t=R(),gap=(d/2+R(.1,.68))*(i%2?1:-1)
      tuft(x+(u-x)*t-(v-y)*gap/length,y+(v-y)*t+(u-x)*gap/length)
    }
  }
  for(let i=0;i<(modest?1300:3800);i++){
    const a=R(0,pi*2),r=R(.94,1.52)
    tuft(rx*r*Math.cos(a),ry*r*Math.sin(a))
  }
  for(const [x,y,u,v,w,,,kind] of site.paths){
    if(kind&&kind!=='road')continue
    const length=Math.hypot(u-x,v-y)
    for(let i=0;i<length*(modest?1.6:4);i++){
      const t=R(),gap=(w*.5+R(.28,.87))*(i%2?1:-1)
      tuft(x+(u-x)*t-(v-y)*gap/length,y+(v-y)*t+(u-x)*gap/length)
    }
  }
  // Strips of long grass and seed heads break up the foot of a bank.
  // Leave the road, open water and the planked spans clear.
  stream('verge-'+site.id)
  for(const [a,b,c,d,w,,,kind] of site.paths){
    if(kind&&kind!=='road')continue
    const l=Math.hypot(c-a,d-b)
    if(l<1)continue
    for(let i=0;i<l*(modest?.51:1.04);i++){
      const t=R(),offset=(w*.5+R(.19,1.84))*(i%2?1:-1)
      const x=a+t*(c-a)-(d-b)*offset/l,y=b+t*(d-b)+(c-a)*offset/l
      const size=R(1.05,2.07)
      for(let j=0;j<8;j++)tuft(x+R(-.42,.42),y+R(-.42,.42),size)
    }
  }
  for(const [a,b,c,d,w] of site.ditches||[]){
    const l=Math.hypot(c-a,d-b)
    if(l<1)continue
    for(let i=0;i<l*(modest?.24:.64);i++){
      const t=R(),offset=(w*.5+R(-.74,.31))*(i%2?1:-1)
      const x=a+t*(c-a)-(d-b)*offset/l,y=b+t*(d-b)+(c-a)*offset/l
      for(let j=0;j<7;j++)tuft(x+R(-.37,.37),y+R(-.37,.37),1.68)
    }
  }
  // Close foreground. Sample the actual triangles, including on steep
  // ground where the analytical grade can be quite different.
  if(mouth&&site.id!=='swansea'){
    const [x,y,z]=mouth,[tx,ty]=site.entrance.look
    const d=Math.hypot(tx-x,ty-y),c=(tx-x)/d,s=(ty-y)/d
    const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
      new T.MeshStandardMaterial({roughness:1}),modest?470:1060)
    gravel.name='Road gravel'
    dressGravel(gravel)
    let chips=0
    for(let j=0;j<(modest?640:1460);j++){
      const forward=R(.74,Math.min(26,d)),gap=R(-1,1)*Math.min(10,forward*.84)
      const u=x+c*forward-gap*s,v=y+s*forward+gap*c
      const [h,worn,shore]=grade(u,v)
      if(shore<.9||Math.abs(h-(z-1.6))>1.48||wet(u,v,h,.11))continue
      if(worn<.44&&Math.abs(gap)>1.14){
        const size=R(.84,1.61)
        for(let i=0;i<4;i++)tuft(u+R(-.27,.27),v+R(-.27,.27),size)
      }
      if(worn<.12||chips>=gravel.instanceMatrix.count)continue
      const size=R(.008,.055)*(worn>.79?.6:1.19)
      q.position.copy(V(u,v,h-.076*size))
      q.scale.set(size,.41*size,size*R(.48,1.05))
      q.rotation.set(R(-.27,.27),R(0,pi),R(-.21,.21));q.updateMatrix()
      gravel.setMatrixAt(chips,q.matrix)
      gravel.setColorAt(chips++,shade.setHSL(R(.065,.106),R(.13,.32),R(.045,.18)))
    }
    gravel.count=chips;gravel.receiveShadow=true
    scene.add(gravel)
  }
  const grass=tufts.draw('Seed grass',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false)
  if(grass){
    grass.material.onBeforeCompile=thinLeaves
    meadowWind(grass,flex)
  }
  verge(site,grade,modest)
  return t=>{breeze.clock.value=t}
}

// The live shadow map covers the castle. Beyond it, soften the ground
// beneath each canopy using the actual trunk positions and crown sizes.
export function treeShade(land){
  const trees=scene.getObjectByName('Tree trunks')
  const p=land.geometry.attributes.position,n=Math.sqrt(p.count)
  const color=new Uint8Array(p.count*3).fill(255)
  land.geometry.setAttribute('color',new T.BufferAttribute(color,3,true))
  land.material.vertexColors=true
  if(!trees?.count)return
  const axis=Array.from({length:n},(_,i)=>p.getX(i))
  const shadow=new Float32Array(p.count)
  const matrix=new T.Matrix4(),root=new T.Vector3()
  const start=x=>{
    let lo=0,hi=n
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(axis[mid]<x)lo=mid+1
      else hi=mid
    }
    return lo
  }
  for(let i=0;i<trees.count;i++){
    trees.getMatrixAt(i,matrix)
    root.setFromMatrixPosition(matrix)
    const r=matrix.getMaxScaleOnAxis()*4.8
    const x=root.x,y=-root.z
    const l=start(x-r),h=start(x+r),b=start(y+r)
    for(let j=start(y-r);j<b;j++)for(let k=l;k<h;k++){
      const u=(axis[k]-x)/r,v=(axis[j]-y)/r
      const cover=Math.max(0,1-u*u-v*v)
      const idx=j*n+k
      shadow[idx]=Math.max(shadow[idx],cover*cover)
    }
  }
  for(let i=0;i<p.count;i++){
    const a=shadow[i]
    color[i*3]=255-117*a
    color[i*3+1]=255-102*a
    color[i*3+2]=255-85*a
  }
}

// The stones are only a few centimetres across. Keep some of each
// facet's flat normal while turning the light around the worn corners.
// Colour their buried halves more deeply. No extra draw or shadow pass.
function dressGravel(mesh){
  const {position,normal}=mesh.geometry.attributes
  const face=new T.Vector3(),radial=new T.Vector3(),tint=[]
  for(let j=0;j<position.count;j++){
    radial.fromBufferAttribute(position,j)
    face.fromBufferAttribute(normal,j).lerp(radial,.67).normalize()
    normal.setXYZ(j,face.x,face.y,face.z)
    const h=T.MathUtils.smoothstep(radial.y,-.23,.72)
    tint.push(.29+h*1.15,.32+h*1.32,.34+h*1.69)
  }
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mesh.material.vertexColors=true
  mesh.material.onBeforeCompile=s=>{
    s.uniforms.aggregate={value:tex['rock_pitted_mossy-Diffuse']}
    s.vertexShader='varying vec2 gritUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 fragment=mat3(instanceMatrix)*position;
      gritUV=.41*instanceMatrix[3].xz+2.13*fragment.xz+fragment.y*vec2(.58,-.91);
    `)
    s.fragmentShader='uniform sampler2D aggregate;varying vec2 gritUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 mineral=texture2D(aggregate,gritUV).rgb;
        diffuseColor.rgb*=vec3(.34,.32,.32)+vec3(1.21,1.89,3.11)*mineral;
      `)
  }
}
