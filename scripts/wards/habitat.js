import * as T from 'three'
import {verge} from './verge.js'
import {roundLeaves,sprig} from './sprig.js'
import {clearGround} from './meadow.js'
import {wetMargins} from './margins.mjs'
import {brush,Batch,thinLeaves} from '@og/habitat.js'
import {breeze} from '@og/breeze.js'
import {barkTexture} from '@og/bark.js'
import {meadowWind,woodWind} from './wind.js'
import {scene,tex,rand as R,stream,pi,V} from '@og/model.js'

// Two extra rings carry a slight crook below the fork and a fluted
// root flare. The lower cap is .64 m below grade at unit scale. Keep the
// top centred on the existing branches and a single instance per tree.
function bole(){
  const g=new T.CylinderGeometry(.12,.36,4.36,8,3)
  const {position:p,uv}=g.attributes,tint=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z)
    const ring=Math.round(3*(2.18-p.getY(i))/4.36)
    const h=[2.18,-.17,-1.2,-2.18][ring]
    const v=(h+2.18)/4.36
    const root=.5+.34*Math.cos(4*a)+.16*Math.sin(2*a+.74)
    const radius=[.12,.213,.252+.054*root,.393+.326*root][ring]
    const size=radius/(Math.hypot(x,z)||1)
    p.setXYZ(i,x*size+[0,.071,.018,0][ring],h,z*size)
    if(i<36)uv.setY(i,v)
    tint.push(.48+.61*v,.52+.58*v,.58+.53*v)
  }
  g.computeVertexNormals()
  // The two u seam vertices light as one even on the buried ring.
  const n=g.attributes.normal,side=new T.Vector3(),end=new T.Vector3()
  for(let i=0;i<36;i+=9){
    side.fromBufferAttribute(n,i).add(end.fromBufferAttribute(n,i+8)).normalize()
    for(const j of [i,i+8])n.setXYZ(j,side.x,side.y,side.z)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  return g
}

// Reuse a few distant clumps in the low, damp hollows beside the
// Kenfig crossing. Follow the modelled banks, with gaps between stands.
// A separate stream leaves distant shrubs and later roadside groups alone.
function ditchGrass(site,grade,modest){
  const [x0,y0]=site.gates[0],level=site.water[3],clear=clearGround(site,.23)
  const stands=[],limit=modest?185:430
  let seed=973
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const [x,y,u,v,w] of site.ditches){
    const length=Math.hypot(u-x,v-y),c=(u-x)/length,s=(v-y)/length
    if(Math.hypot((x+u)*.5-x0,(y+v)*.5-y0)>28)continue
    for(let i=0;i<length*.92;i++){
      const t=rand()*length,offset=(.113+.086*rand())*w*(rand()<.5?-1:1)
      const size=.36+.34*rand(),n=9+Math.floor(14*rand())
      for(let j=0;j<n;j++){
        const run=rand()-.5,a=t+run*1.29,b=offset+.56*(rand()-.5)
        const px=x+a*c-b*s,py=y+a*s+b*c
        const [z,wear]=grade(px,py),height=z-level
        if(height<.059||height>.56||wear>.08||!clear(px,py))continue
        const rise=size*(.7+.67*rand())*(1.-.82*height)*(1.-1.94*run*run)
        stands.push([px,py,z,rise])
      }
    }
  }
  // Spread the same budget around both banks even on the coarser grid.
  for(let i=stands.length-1;i>0;i--){
    const j=Math.floor((i+1)*rand()),p=stands[i]
    stands[i]=stands[j];stands[j]=p
  }
  return stands.slice(0,limit)
}

export function habitat(site,grade,modest){
  const [rx,ry]=site.radius
  const dunes=site.terrain==='dunes'
  const [,,,level=-100]=site.water||[]
  const wet=wetMargins(site)
  stream('vegetation')
  const twigs=new Batch(),leaf=new Batch(),tufts=new Batch()
  const wind=[],flex=[],crowns=[]
  const q=new T.Object3D(),shade=new T.Color()
  const logs=new T.InstancedMesh(modest?new T.CylinderGeometry(.12,.36,4.36,7):bole(),
    new T.MeshStandardMaterial(modest?{color:0x857356,map:tex['medieval_wood-Diffuse']}:
      {color:0x8f846e,map:barkTexture(T,1,3.18),vertexColors:true}),720)
  logs.name='Tree trunks'
  let trees=0
  const leafColor=new T.Color()
  // Keep branch and canopy phase identical after byte conversion.
  const angleByte=a=>Math.round((((a/pi+1)%2+2)%2-1)*127)
  function spray(batch,p,a,r,tilt,colour,swing,phase,shrub,root,size){
    wind.push(phase,swing,angleByte(a+.59*p.y),Math.min(127,Math.round(r*(shrub?-63:31))))
    const s=Math.sin(a)*r,c=Math.cos(a)*r
    // Roll each spray in its own plane. Opposite corners still average
    // exactly to the branch tip, so the depth and wind passes agree.
    // Leave the grounded sprays upright with their feet buried.
    const roll=root?0:.53*Math.sin(2.47*a+.81*p.x-.39*p.z)
    const cosine=Math.cos(roll),sine=Math.sin(roll)
    const taper=root?1:1+.16*Math.sin(1.31*a+p.y)
    const points=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      // One low spray fans from the foot of each shrub to the existing
      // shoot tip. Its lower corners stay fixed under the wind shader.
      if(root&&v<0){
        points.push(batch.pt(root.x+u*c*.36,-root.z+u*s*.36,root.y-size*.46,
          [colour.r*.31,colour.g*.26,colour.b*.24],(u+1)*.5,0))
        continue
      }
      const across=(u*cosine-v*sine)*taper,up=(u*sine+v*cosine)/taper
      const h=.86+.31*up
      points.push(batch.pt(p.x+across*c-up*s*tilt,-p.z+across*s+up*c*tilt,p.y+up*r*(1-.41*tilt),
        [colour.r*h,colour.g*h,colour.b*(1.02-.067*up)*h],(u+1)*.5,(v+1)*.5))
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
    const lean=shrub?0:.71*size*Math.sin(.37*x-.13*y)
    const centre=V(x,y,h+(shrub?.06:2.36)*size)
    for(let j=0;j<count;j++){
      const angle=phase+j*2.39996
      const dist=(shrub?R(.32,.93):R(.28,2.13))*size
      const z=shrub?R(.45,.91)*size:R(4.1,6.8)*size-.48*dist
      const offset=lean*Math.max(0,z/size-3.3)*.29
      const tip=V(x+Math.cos(angle)*dist+offset,y+Math.sin(angle)*dist,z+h)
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
    if(!modest)crowns.push(leaf.vertices.length,x,h+(shrub?-.06:3.37)*size,-y)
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
  // A broken ring of low shoots softens the meeting with the turf.
  // Reuse the rooted shrub cards and their depth pass. Use a phase per
  // trunk so it cannot disturb the sequence for road grit or tall grass.
  if(!modest&&!dunes&&site.id!=='swansea'){
    const root=new T.Vector3(),matrix=new T.Matrix4()
    for(let i=0;i<trees;i++){
      logs.getMatrixAt(i,matrix)
      root.setFromMatrixPosition(matrix)
      const size=matrix.getMaxScaleOnAxis(),phase=i*2.39996
      for(let j=0;j<6;j++){
        const a=phase+1.16*j,f=.5+.5*Math.sin(4.73*j+phase)
        const dist=(.35+.22*f)*size
        const x=root.x-Math.sin(a)*dist,y=-root.z+Math.cos(a)*dist
        const [z,w,shore]=grade(x,y)
        if(w>.05||shore<.58||wet(x,y,z,.12))continue
        const r=(.15+.12*f)*size
        leafColor.setHSL(.175+.055*f,.42,.089+.053*f)
        const tip=V(x,y,z+.037*size)
        spray(leaf,tip,a,r,.43,leafColor,0,0,true,V(x,y,z),r)
      }
      crowns.push(leaf.vertices.length,root.x,root.y-1.68*size,root.z)
    }
  }
  const branches=twigs.draw('Branches',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false)
  const leaves=leaf.draw('Woodland',new T.MeshLambertMaterial({map:modest?brush({fineLeaves:true}):sprig(),alphaTest:.42,
    side:T.DoubleSide,vertexColors:true,alphaToCoverage:true}),true)
  if(leaves){
    leaves.material.onBeforeCompile=thinLeaves
    if(!modest)roundLeaves(leaves,crowns)
    woodWind(branches,leaves,wind)
  }
  // Keep the worn ground clear and favour the foot of curtains. Each
  // clump has individual bend weights, a dark base and sunlit seed tips.
  function tuft(x,y,clump=1,transplants){
    const [z,w,shore]=grade(x,y)
    if(w>.14||shore<.31||z<level+.14||wet(x,y,z,.14))return
    let len=clump*R(.08,.24)*(shore<1.67?2.45:1)
    // Lower the taller growth gradually towards the trampled shoulder.
    if(!dunes&&w>0&&shore>1.67)len-=Math.max(0,len-.105)*.94*T.MathUtils.smoothstep(w,.012,.144)
    shade.setHSL(dunes?R(.091,.161):R(.14,.245),R(.32,.64),R(.116,.246)+(clump>1?.036:0))
    const stand=transplants?.pop()
    if(stand){
      shade.r*=.72;shade.g*=.96;shade.b*=.77
      blades(...stand,R(0,2*pi),R,false,true)
    }else blades(x,y,z,len,R(0,2*pi),R)
  }
  // The square tower is built from individual walls. Its cellar, stair
  // and the adjoining hall have no generic tower footprint to filter
  // the dune scatter. Allow for the longest blade leaning over a sill.
  const floored=(x,y)=>site.id==='candleston'&&(
    x>11.45&&x<20.76&&y>-15.6&&y<-8.47||
    x>10.8&&x<18.2&&y>=-8.47&&y<17)
  function blades(x,y,z,len,angle,rand,short=false,reed=false){
    const hidden=floored(x,y)
    // Keep twelve triangles per plant. Give each blade a tapering tip,
    // a curve and a different wind response from the rooted lower half.
    for(let i=0;i<4;i++){
      const a=i*2.4+angle,s=Math.sin(a),c=Math.cos(a)
      const span=reed?rand(.012,.026):rand(.007,.017)
      const lean=short?rand(.025,.053):reed?rand(.054,.214):rand(.06,.16)
      const h=len*rand(short?.85:.61,1.22)
      if(hidden)continue // consume the random draws so the other dunes stay put
      // Narrow short grazed blades more than long seed grass. Turn
      // the shoulders about their midpoint without disturbing the
      // rest lengths, gust phase or four-blade root used by the meadow.
      const width=span*Math.min(1,.27+1.13*h+.29*lean)
      const turn=(lean-.11)*8.7,flat=Math.sqrt(1-turn*turn)
      const v=(d,l,u,k)=>{
        flex.push(l===0?0:l===1?h:-h)
        if(l===.62){u+=d*turn;d*=flat}
        return tufts.pt(x+s*d+c*u,y-c*d+s*u,z-.037+l*h,[shade.r*k,shade.g*k,shade.b*k],c*lean,s*lean)
      }
      const m=.014+.27*lean
      const left=v(-width,0,.009,.37),right=v(width,0,.009,.37)
      const p=v(width*.61,.62,m,.74),q=v(-width*.61,.62,m,.87)
      tufts.quad(left,right,p,q)
      tufts.indices.push(q,p,v(0,1,lean,1.26))
    }
  }
  for(const [x,y,u,v,,d] of site.walls){
    const length=Math.hypot(u-x,v-y)
    for(let i=0;i<length*(modest?2:5);i++){
      const t=R(),gap=(d/2+R(.1,.68))*(i%2?1:-1)
      tuft(x+(u-x)*t-(v-y)*gap/length,y+(v-y)*t+(u-x)*gap/length)
    }
  }
  const stands=site.id==='kenfig'?ditchGrass(site,grade,modest):null
  for(let i=0;i<(modest?1300:3800);i++){
    const a=R(0,pi*2),r=R(.94,1.52)
    tuft(rx*r*Math.cos(a),ry*r*Math.sin(a),1,stands)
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
  // Follow the existing stone deposits so short grazed patches thin out
  // naturally along the verge. Use an independent stream for these last
  // clumps so later generation doesn't depend on how many were planted.
  function shoulder(gravel){
    const clear=clearGround(site,.06),m=gravel.instanceMatrix.array
    let seed=7912,count=0
    const rand=(a,b)=>a+(b-a)*((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const limit=modest?32:96
    for(let i=0;i<16*gravel.count&&count<limit;i+=16){
      const u=m[i+12],v=-m[i+14]
      if(!clear(u,v)||Math.hypot(m[i],m[i+2])<.018)continue
      const angle=rand(0,2*pi)
      for(let j=0;j<3&&count<limit;j++){
        const a=angle+.84*j,r=rand(.073,.17)
        const x=u+r*Math.cos(a),y=v+r*Math.sin(a)
        const [z,w,shore]=grade(x,y)
        if(w<.075||w>.48||shore<.83||!clear(x,y)||wet(x,y,z,.25)||Math.abs(z-m[i+13])>.035)continue
        const length=rand(.123,.185)*(1.-.79*w)
        shade.setHSL(rand(.139,.228),rand(.335,.546),rand(.13,.235))
        blades(x,y,z,length,a,rand,true)
        count++
      }
    }
    return count
  }
  // Close foreground. Sample the actual triangles, including on steep
  // ground where the analytical grade can be quite different.
  let roadside=0
  if(mouth&&site.id!=='swansea'){
    const [x,y,z]=mouth,[tx,ty]=site.entrance.look
    const d=Math.hypot(tx-x,ty-y),c=(tx-x)/d,s=(ty-y)/d
    const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
      new T.MeshStandardMaterial({roughness:.87}),modest?470:1060)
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
      // Vary the exposed crown without changing the footprint, the
      // sample on the path or the random stream for subsequent clumps.
      const rise=(chips*.618034)%1
      q.position.copy(V(u,v,h-(.082+.032*rise)*size))
      q.scale.set(size,(.39+.36*rise)*size,size*R(.48,1.05))
      q.rotation.set(R(-.27,.27),R(0,pi),R(-.21,.21));q.updateMatrix()
      shade.setHSL(R(.065,.106),R(.13,.32),R(.045,.18))
      if(floored(u,v))continue
      gravel.setMatrixAt(chips,q.matrix)
      gravel.setColorAt(chips++,shade)
    }
    gravel.count=chips;gravel.receiveShadow=true
    scene.add(gravel)
    if(!dunes)roadside=shoulder(gravel)
  }
  const grass=tufts.draw('Seed grass',new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),false)
  if(grass){
    grass.userData.roadside=roadside
    grass.material.onBeforeCompile=shader=>{
      thinLeaves(shader)
      // A ribbon represents several rounded grass fibres. Tilt the
      // dark underside slightly into the same skylight as the meadow.
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal=normalize(normal+.31*viewMatrix[1].xyz);
      `)
    }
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
  // Draw in the corners before recalculating the broken faces. Each
  // repeated vertex gets the same offset, leaving the stone closed.
  for(let j=0;j<position.count;j++){
    const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
    const r=.942+.057*Math.sin(8.1*x+2.3*y-5.6*z)-.093*Math.max(0,.6*x+.8*z)
    position.setXYZ(j,x*r,y*r,z*r)
  }
  mesh.geometry.computeVertexNormals()
  for(let j=0;j<position.count;j++){
    radial.fromBufferAttribute(position,j).normalize()
    face.fromBufferAttribute(normal,j).lerp(radial,.62).normalize()
    normal.setXYZ(j,face.x,face.y,face.z)
    const h=T.MathUtils.smoothstep(radial.y,-.23,.72)
    tint.push(.29+h*1.15,.32+h*1.32,.34+h*1.69)
  }
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  mesh.material.vertexColors=true
  mesh.material.onBeforeCompile=s=>{
    s.uniforms.aggregate={value:tex['rock_pitted_mossy-Diffuse']}
    s.vertexShader='varying vec3 gritUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 fragment=mat3(instanceMatrix)*position;
      gritUV.xy=.41*instanceMatrix[3].xz+3.21*fragment.xz+fragment.y*vec2(.85,-1.28);
      gritUV.z=fragment.y/length(instanceMatrix[0].xyz);
    `)
    s.fragmentShader='uniform sampler2D aggregate;varying vec3 gritUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 mineral=texture2D(aggregate,gritUV.xy).rgb;
        diffuseColor.rgb*=vec3(.34,.32,.32)+vec3(1.21,1.89,3.11)*mineral;
        // Soil and occlusion at the embedded base, independent of which
        // way the stone happened to roll before it came to rest.
        float crown=smoothstep(.05,.43,gritUV.z+.24*(mineral.g-.25));
        diffuseColor.rgb=mix(vec3(.023,.016,.009)+.27*diffuseColor.rgb,diffuseColor.rgb,crown);
      `)
  }
}
