import * as T from 'three'
import {V,tex} from '@og/model.js'
import {square} from './swansea.js'
import {marram} from './dunes.js'
import {bankSurface,bankGrass} from './banks.js'

// Temporary foreground details share a single set of instanced boxes.
// Coordinates and contemporary surroundings are illustrative.
export function approach(site,scene,modest){
  const {entrance,id}=site
  const present=new T.Group()
  scene.add(present)
  const matrix=new T.Matrix4(),q=new T.Quaternion(),up=V(0,0,1),parts=[]
  function box(x,y,z,l,w,h,colour,angle=0,slope=0){
    q.setFromAxisAngle(up,angle)
    if(slope)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),slope))
    parts.push([matrix.compose(V(x,y,z),q,new T.Vector3(l,h,w)).clone(),new T.Color(colour)])
  }
  for(const [x,y,z,u,v,h,width] of entrance.bridge){
    const a=Math.atan2(v-y,u-x),s=Math.sin(a),c=Math.cos(a)
    const length=Math.hypot(u-x,v-y),slope=Math.atan2(h-z,length)
    const line=(f,offset,height,l,w,d,colour,tilt=slope)=>
      box(x+(u-x)*f-s*offset,y+(v-y)*f+c*offset,z+(h-z)*f+height,l,w,d,colour,a,tilt)
    const boards=Math.ceil(length/.204),span=Math.hypot(length,h-z)
    for(let i=0;i<boards;i++)line((i+.5)/boards,0,.011,span/boards-.006,width,.098,i%3?0x99836b:0xa3937e)
    const posts=Math.ceil(length/1.57)
    for(const side of [-1,1]){
      const edge=side*(width*.5-.07)
      line(.5,edge,-.16,span,.16,.26,0x474644)
      line(.5,edge,1.12,span,.105,.084,0x746554)
      for(const level of [.26,.56,.86])line(.5,edge,level,span,.035,.035,0x414542)
      for(let i=0;i<=posts;i++)line(i/posts,edge,.491,.082,.082,1.22,0x56534a,0)
    }
  }
  let city
  if(id==='swansea'){
    // Indicate the change of setting at Castle Square and the lost west
    // entrance. The city blocks do not reproduce individual businesses.
    city=[]
    function part(kind,...args){city.push(kind);box(...args)}
    for(let i=0;i<16;i++)for(let j=0;j<17;j++)
      part(1,-41+i*1.91,4+(j-8)*2.62,.078,1.898,2.61,.16,(i+j)%3?0xb5b1a6:0xaca99f)
    for(const y of [-4,12]){
      for(let x=-38;x<-19;x+=2.5)part(2,x,y,.47,.117,.117,.92,0x49514f)
    }
    // Leave the views from the former riverbank and the hall elevation
    // on the castle side of the glazed and rendered street frontages.
    for(const [x,y,angle,count] of [[54,0,Math.PI/2,8],[0,37,Math.PI,7],[0,-54,0,7]]){
      const c=Math.cos(angle),s=Math.sin(angle)
      const segment=(kind,u,v,z,l,w,h,col)=>part(kind,x+c*u-s*v,y+s*u+c*v,z,l,w,h,col,angle)
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*11.8,floors=[4,6,3,4,7,4,3,5][i]
        const tower=x>0&&i===3
        const top=tower?34:floors*3.3
        segment(3,u,0,top/2-6,11.7,11,top+12,[0xbb9780,0xbbbcb9,0xc8b796,0x8a7c70][i%4])
        segment(4,u,0,top,11.95,11.25,.34,0x68665f)
        segment(5,u,0,top+1,5,4,1.9,0x8b9391)
        if(tower){
          segment(7,u,5.55,17,10.24,.28,34,0x718899)
          for(let j=-5;j<=5;j++)segment(8,u+j,5.73,17,.087,.16,34,0xb6c1c5)
          for(let j=1;j<=13;j++)segment(8,u,5.71,j*2.38,10.24,.19,.11,0x3d4854)
          continue
        }
        for(let level=0;level<floors;level++){
          for(let j=-2;j<=2;j++)segment(6,u+j*2.18,5.52,1.6+3.3*level,1.52,.17,1.93,(j+level)%3?0x4f666c:0x788d95)
          segment(9,u,5.6,.59+3.3*level,11.7,.37,.15,0xd7d1be)
        }
      }
    }
  }
  if(id==='dolwyddelan'){
    // The keep's Victorian crenellations give way to the steep medieval
    // gables. Keep their footprint aligned with the chamber in scene.mjs.
    for(let i=0;i<4;i++){
      const a=(38.5+90*i)*Math.PI/180,l=i%2?9.4:14,d=i%2?6.58:4.28
      const x=13-d*Math.sin(a),y=-9.7+d*Math.cos(a)
      const n=i%2?5:7
      for(let j=0;j<n;j++){
        const u=l*((j+.5)/n-.5)
        box(x+u*Math.cos(a),y+u*Math.sin(a),9.24,l/n,.86,1.31,0xc5ccca,a)
        box(x+u*Math.cos(a),y+u*Math.sin(a),9.9,l/n,.98,.14,0xdad5cb,a)
        const t=(l-1.12)*(j/(n-1)-.5)
        box(x+t*Math.cos(a),y+t*Math.sin(a),10.36,1.1,.88,1.0,0xb5afa6,a)
      }
    }
  }
  let clearGrass,outerBank
  if(parts.length){
    const map=id==='dolwyddelan'?tex['old_stone_wall-Diffuse']:null
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map,roughness:.86}),parts.length)
    parts.forEach(([transform,colour],i)=>{mesh.setMatrixAt(i,transform);mesh.setColorAt(i,colour)})
    mesh.castShadow=mesh.receiveShadow=true
    present.add(mesh)
    if(city)clearGrass=square(scene,mesh,tex,city)
  }
  // At sites where sand or grass now covers the approach, replace the
  // medieval ditch and its crossing with a gently irregular bank.
  if(['kenfig','pennard','skenfrith'].includes(id)){
    const [x,y,r,d,z]=id==='kenfig'?[15,82,47,40,.33]:id==='pennard'?[25,0,8,22,.08]:[-26,30,29,24,.04]
    const g=new T.PlaneGeometry(r*2,d*2,78,70)
    const {position:p,uv}=g.attributes,colours=[]
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),k=Math.hypot(a/r,b/d)
      // Let the cover settle down both arms of the Pennard ditch.
      // The central crossing is unchanged for four metres either side.
      let fall=4*T.MathUtils.smoothstep(k,.8,1.06)
      if(id==='pennard'){
        const s=Math.abs(b)
        const turn=T.MathUtils.smoothstep(s,4,9)
        const drift=.46*Math.sin(.72*a-.22*b)+.29*Math.cos(.26*a+.43*b)
        const along=s+turn*(drift-.49*a)
        fall=Math.max(fall,2.57*T.MathUtils.smoothstep(along,4,16.5))
      }
      const h=z+(id==='kenfig'?.46:.055)*(Math.sin(a*.44+b*.23)+.63*Math.cos(.63*b))-fall
      p.setXYZ(i,x+a,h,-y-b)
      uv.setXY(i,a*.24,b*.24)
      const tufts=.24*Math.sin(.75*a+.34*b)+.24*Math.sin(.59*b-.26*a)+.52
      const tone=new T.Color(0xf4c193).lerp(new T.Color(0x8f9b54),tufts)
      colours.push(tone.r,tone.g,tone.b)
    }
    g.computeVertexNormals()
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    if(id==='skenfrith'){
      const bridge=site.paths.find(p=>p[7]==='bridge')
      if(bridge)outerBank=new T.Vector4(bridge[2],-bridge[3],bridge[4],1)
    }
    const material=bankSurface(scene,g,id,outerBank)??new T.MeshStandardMaterial({map:tex['leafy_grass-Diffuse'],
      vertexColors:id==='kenfig',color:id==='kenfig'?0xfffdca:0x9ab27a})
    const bank=new T.Mesh(g,material)
    bank.receiveShadow=true
    present.add(bank)
    if(site.terrain==='dunes')marram(site,bank,modest)
    if(id==='skenfrith')bankGrass(site,bank,scene.getObjectByName('Meadow grass')?.material,modest)
  }
  return phase=>{
    present.visible=phase<.38
    present.position.y=-T.MathUtils.smoothstep(phase,.12,.38)*(id==='swansea'?37:3.5)
    if(outerBank)outerBank.w=1-T.MathUtils.smoothstep(phase,.12,.2)
    clearGrass?.(present.position.y)
  }
}
