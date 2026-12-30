import {workshop} from './trade-workshop.js'
import {pressHay,strawSurface} from './yard-bed.js'
import {garden} from './trade-garden.js'
import {fishContacts} from './trade-fish.js'
import {market} from './trade-market.js'
import {smith,smoke,stable} from './trade-yard.js'

// The original timber-hall windows are built to be seen from outside.
// Dress the inside faces of their dark backing boxes with oak shutters.
// These dimensions follow Dinefwr's long hall and its ten openings in
// wards/fabric.js. Leave the centre doorway on the long face untouched.
export function stableRoom(T,{tex,lite=false}={}){
  const {beam,rod,oak,stock,finish}=workshop(T,'Dinefwr · stable shutters',783,lite,tex)
  const timber=tex?.['medieval_wood-Diffuse']?0xe7d7ba:0x886143
  const chinks=[]
  function shutter(x,z,side,end=false){
    const point=(u,h,d=0)=>end?[x+side*d,h,z+u]:[x+u,h,z+side*d]
    const hand=end?side:Math.sign(x)
    const phase=3.7*x+2.3*z
    // The backing closes the rear of each plank. Spend the triangles
    // on the exposed face, with a narrow worn arris and a deep seam.
    const count=lite?6:9,step=1.388/count
    const edge=j=>step*j-.694+(j&&j<count?.013*Math.sin(phase+2.84*j):0)
    for(let j=0;j<count;j++){
      const left=edge(j)+.002,width=edge(j+1)-left-.002
      const seed=phase+2.39*j
      const tone=.72+.102*Math.sin(seed)+.044*Math.cos(4.1*seed)
      const cut=lite?[[0,0,.43],[.011,14,1.16],[width-.013,16,1],[width,0,.47]]:
        [[0,0,.31],[.004,11,.6],[.01,17,1.18],[width*.58,19,1],
          [width-.012,16,.93],[width-.004,13,1.07],[width,0,.38]]
      // Keep the grain within one clear strip on the shared oak map.
      // Stagger its reversals so knots do not line up across a leaf.
      const u=.05+.1*Math.abs(Math.floor(5*seed)%10),v=.63+.013*Math.sin(seed)
      oak.grid(cut.length-1,lite?2:5,(_,t,i,k)=>{
        const [w,depth,light]=cut[i],arc=4*t*(1-t)
        const bow=arc*Math.sin(seed+3*t)
        const y=.778+1.754*t+.083*arc*Math.cos(seed)
        const d=-.001*(depth+1.9*bow+1.1*Math.sin(4*seed))
        const p=point(left+w+.0016*bow,y,d)
        oak.vertex(p,timber,light*tone*(.78+.25*arc+.046*bow),u+.067*(w/width-.5),v+.155*(k%2))
      })
      // A sliver of sky in a few loose joints. Keep the strips behind
      // the arrises, so the braces and hinges interrupt them naturally.
      if(j&&(j+Math.round(phase))%3===0){
        oak.grid(1,4,(s,t)=>{
          const y=.86+1.57*t
          const glow=.55+.39*Math.cos(6*t+seed)
          const u=left-.002+(s-.5)*(.001+.0034*glow)
          chinks.push([oak.positions.length/3,glow])
          oak.vertex(point(u,y,-.011),0xb79f79,.17)
        })
      }
    }
    for(const h of [.823,2.478])beam(point(-.806,h,-.034),point(.806,h,-.034),.059,.105,.54)
    for(const s of [-1,1]){
      beam(point(s*.733,.73,-.034),point(s*.733,2.554,-.034),.148,.148,.63)
      for(let j=0;j<7;j++){
        const y=.863+.246*j,k=Math.sin(phase+1.78*j+s),u=s*(.818+.001*k)
        beam(point(u,y,.012),point(u,y,1.014),.039,.24+.003*k,.6+.079*k)
      }
      if(!lite)for(const h of [.82,2.47]){
        rod(point(s*.724,h,-.101),point(s*.724,h,-.116),.017,0x443728,.009,5)
      }
    }
    // The brace rises away from the bottom hinge, bearing against the
    // two ledges. Mirror the hanging on opposite sides of the doorway.
    beam(point(hand*.597,1.14,-.034),point(-hand*.597,2.165,-.034),.043,.093,.82)
    for(const h of [1.066,2.239]){
      beam(point(-.662,h,-.035),point(.662,h,-.035),.043,.106,.71)
      const at=(u,v,d)=>point(hand*u,h+v,d)
      if(lite){
        // Keep the distant iron silhouette in the original oak draw.
        oak.face(at(.657,-.034,-.06),at(.184,-.013,-.06),
          at(.184,.013,-.06),at(.657,.034,-.06),0x605957)
        continue
      }
      // A tapered iron strap with a hammered end, burnished upper edge,
      // peened rivet heads and a pin seated against the jamb.
      const strap=[[.65,.035],[.56,.032],[.33,.018],[.251,.022],[.218,.031],[.182,.006]]
      stock.grid(4,strap.length-1,(_,t,i,j)=>{
        const [u,r]=strap[j]
        const p=at(u,[-1,-.78,.78,.91,1][i]*r,[-.056,-.069,-.069,-.067,-.056][i])
        stock.vertex(p,0x53493f,[.44,.91,1,1.51,.72][i]*(1+.07*Math.sin(phase+9*t)))
      })
      beam(at(.688,0,-.076),at(.641,0,-.076),.029,.069,.78,0x463d35)
      rod(at(.645,-.069,-.077),at(.645,.071,-.077),.021,0x493e37,.02,7)
      rod(at(.645,.07,-.077),at(.645,.083,-.077),.024,0x796954,.016,7)
      for(const u of [.577,.401,.224])rod(at(u,0,-.066),at(u,0,-.081),.015,0x95805e,.009,5)
    }
  }
  for(const side of [-1,1]){
    for(const x of [-6.075,-2.025,2.025,6.075])shutter(x,side*1.341,side)
    shutter(side*6.591,0,side,true)
  }
  const root=finish()
  const {material:wood,geometry}=root.getObjectByName('Jointed oak')
  const gaps=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count),1)
  for(const [i,v] of chinks)gaps.setX(i,v)
  geometry.setAttribute('chink',gaps)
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
  const press=w.feed&&pressHay(T,w.feed)
  contacts(T,root,kind,ground,lite,indoors,site)
  const action=motion?.()
  const plume=kind==='smith'&&!lite?smoke(T,root,w):null
  function update(seconds){
    action?.(seconds)
    if(plume)plume.value=seconds
  }
  update(0)
  return {root,update,press}
}
