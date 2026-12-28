import {workshop} from './trade-workshop.js'
import {strawSurface} from './yard-bed.js'
import {garden} from './trade-garden.js'
import {fishContacts} from './trade-fish.js'
import {market} from './trade-market.js'
import {smith,smoke,stable} from './trade-yard.js'

// The original timber-hall windows are built to be seen from outside.
// Dress the inside faces of their dark backing boxes with oak shutters.
// These dimensions follow Dinefwr's long hall and its ten openings in
// wards/fabric.js. Leave the centre doorway on the long face untouched.
export function stableRoom(T,{tex,lite=false}={}){
  const {beam,rod,finish}=workshop(T,'Dinefwr · stable shutters',783,lite,tex)
  function shutter(x,z,side,end=false){
    const point=(u,h,d=0)=>end?[x+side*d,h,z+u]:[x+u,h,z+side*d]
    const count=lite?6:9,step=1.388/count
    for(let j=0;j<count;j++){
      const u=step*(j+.5)-.694
      const width=step-.005
      beam(point(u,.778),point(u,2.532),end?.027:width,end?width:.027,.73)
    }
    for(const h of [.823,2.478])beam(point(-.806,h,-.034),point(.806,h,-.034),.059,.105,.54)
    for(const s of [-1,1]){
      beam(point(s*.733,.73,-.034),point(s*.733,2.554,-.034),.148,.148,.63)
      for(let j=0;j<7;j++){
        const y=.863+.246*j
        beam(point(s*.818,y,.012),point(s*.818,y,1.014),.041,.243,.59)
      }
      if(!lite)for(const h of [.82,2.47]){
        rod(point(s*.724,h,-.117),point(s*.724,h,-.09),.016,0x392d25)
      }
    }
    beam(point(-.674,.912,-.032),point(.674,2.401,-.032),.043,.082,.86)
    if(!lite){
      for(const h of [1.066,2.239]){
        beam(point(-.683,h,-.071),point(-.227,h,-.071),.013,.045,1,0x40362b)
        for(const u of [-.626,-.471,-.286])rod(point(u,h,-.087),point(u,h,-.072),.012,0x99825f)
      }
    }
  }
  for(const side of [-1,1]){
    for(const x of [-6.075,-2.025,2.025,6.075])shutter(x,side*1.341,side)
    shutter(side*6.591,0,side,true)
  }
  const root=finish()
  const wood=root.getObjectByName('Jointed oak').material
  wood.color.setHex(0xb3ab9f)
  wood.emissive.setHex(0x352612)
  wood.emissiveMap=wood.map
  return root
}

// Small soft contacts under the trestles, stall furniture and counter
// stock share one draw. Ground samples are in the host's rotated frame.
function contacts(T,root,kind,ground,lite,indoors,site){
  const points=[],tint=[],indices=[]
  function stamp(x,z,rx,rz,density,y){
    const n=lite?4:y===undefined?6:8,base=points.length/3
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=2*i/n-1,v=2*j/n-1
      const a=x+rx*u,b=z+rz*v
      const h=typeof y==='function'?y(b):y??ground(a,b)
      const weight=Math.max(0,1-u*u-v*v)
      points.push(a,h+(y===undefined?.009:.002),b)
      tint.push(.011,.006,.002,density*weight*weight)
      if(i&&j){
        const k=base+j*(n+1)+i
        indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
      }
    }
  }
  if(kind==='smith'){
    stamp(-.752,.049,.625,.66,.81)
    stamp(0,.32,.396,.445,.78)
    stamp(.786,.361,.417,.438,.8)
    stamp(.86,-.374,.39,.449,.36)
  }else if(kind==='stable'){
    stamp(.79,.931,.42,.419,.86)
    for(const s of [-1,1]){
      stamp(1.16*s,0,.259,1.83,.36)
      for(const z of [indoors?-.863:-1.594,0,indoors?1.39:1.536])stamp(1.16*s,z,.193,.218,.63)
    }
    stamp(0,-1.596,1.33,.305,.53)
  }else if(kind==='garden'||kind==='glasshouse'){
    for(const s of [-1,1]){
      stamp(0,s*.718,1.475,.286,.58)
      stamp(1.165*s,0,.271,.923,.53)
    }
  }else{
    stamp(0,.286,1.56,.854,.39)
    for(const x of [-1.123,1.123]){
      for(const z of [-.77,.71])stamp(x,z,.211,.228,.67)
      stamp(x,.231,.31,.725,.42)
    }
    if(kind==='fish')fishContacts(site,stamp)
    if(kind==='produce')for(const x of [-.74,0,.74])stamp(x,.31,.412,.292,.66,.83)
    if(kind==='pottery')for(let i=-3;i<=3;i++){
      for(const z of [.177,.475])stamp(i*.303,z,.154,.149,.71,.83)
    }
    if(kind==='bread')for(let i=0;i<6;i++){
      for(const z of [.18,.48])stamp((i-2.5)*.324,z,.21,.19,.72,.832)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,4))
  g.setIndex(indices)
  const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1})
  const contact=new T.Mesh(g,m)
  contact.name='Furniture contacts'
  root.add(contact)
}

// Local metres, Y up. Customers approach along +Z. Use the same absolute
// scene clock as the smith, including pauses, scrubbing and reduced motion.
export function trade(T,{site,key,kind='produce',seed=1,lite=false,tex,colour,ground=()=>0,indoors=false,tall=false}={}){
  const w=workshop(T,kind,seed,lite,tex)
  w.site=site
  w.key=key
  w.ground=ground
  w.indoors=indoors
  w.tall=tall
  if(kind==='stable')strawSurface(T,w)
  const build={stable,smith,garden,glasshouse:garden}[kind]||market
  const motion=build(w,colour)
  const root=w.finish()
  contacts(T,root,kind,ground,lite,indoors,site)
  const action=motion?.()
  const plume=kind==='smith'&&!lite?smoke(T,root,w):null
  function update(seconds){
    action?.(seconds)
    if(plume)plume.value=seconds
  }
  update(0)
  return {root,update}
}
