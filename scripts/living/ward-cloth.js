import {workshop,sides,tau} from './trade-workshop.js'

// The existing courtyard roofs and side boards in wards/props.js remain
// the light-map receivers. Fit a fabric skin around them after bindBounce.
// These dyes, stitched patterns and timber joints are artistic choices.
const {sin,cos,PI}=Math
const flax=0xe2d4b7,hemp=0xb59261,iron=0x453b2e
const cloth={
  montgomery:[[0xd9c8a4,0x405767,0xb18143]],
  flint:[[0xccc6b0,0x764232,0xba9156],[0xd5bda2,0x3e5f60,0xc6a579]],
  kidwelly:[[0xdcc9ac,0x763849,0xbd9153]],
  llanblethian:[[0xd6c4a8,0x714652,0xbaa172],[0xc3af96,0x435658,0xc6a574]],
  'white-castle':[[0xe1d8bf,0x88422f,0xbd8c49],[0xc9c2ae,0x454e66,0xc2a36a]],
  kenfig:[[0xe2d7bc,0x924633,0xc7964b],[0xd6c9ac,0x3b6763,0xc4985b]]
}

// Retain the workshop's fine thread pattern as relief. At this larger
// scale the colour also needs broken fibres and broad streaks of dirt.
// One small repeating swatch serves every roof and wall in the court.
function weather(T,material){
  const size=256,data=new Uint8ClampedArray(4*size*size)
  let seed=9832
  const noise=new Float32Array(size*size)
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    noise[i]=seed/4294967296-.5
  }
  const sample=(x,y)=>noise[(x%size)+size*(y%size)]
  function stain(x,y,w,h){
    const u=x%w,v=y%h,a=x-u,b=y-v
    return ((sample(a,b)*(w-u)+sample(a+w,b)*u)*(h-v)+
      (sample(a,b+h)*(w-u)+sample(a+w,b+h)*u)*v)/(w*h)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x
    const over=(x+y)%2,warp=sample(x,0),weft=sample(0,y)
    const tone=221+58*noise[i]+(over?24*warp:26*weft-14)
    const dirt=Math.max(0,stain(x,y,32,64)+.51*stain(x,y,8,16)+.47*stain(x,y,2,8))*67
    data[4*i]=tone-dirt
    data[4*i+1]=tone-1.09*dirt
    data[4*i+2]=tone-1.29*dirt
    data[4*i+3]=255
  }
  const clothMap=new T.DataTexture(new Uint8Array(data.buffer),size,size)
  clothMap.wrapS=clothMap.wrapT=T.RepeatWrapping
  clothMap.generateMipmaps=true
  clothMap.magFilter=T.LinearFilter
  clothMap.minFilter=T.LinearMipmapLinearFilter
  clothMap.needsUpdate=true
  material.bumpMap=material.map
  material.bumpScale=.0011
  material.map=clothMap
}

// A tensioned strip is a little higher at the seams. Keep the low
// point above the old flat roof, including along the overhanging ends.
const half=1.76
const roofline=z=>2.83-.77*z/1.29
function roof({linen,lite,phase},market,slot,[cloth,trim,thread]){
  const panels=10
  for(const s of sides)for(let i=0;i<panels;i++){
    const x=u=>half*(2*(i+u)/panels-1)
    const seam=i===0||i===panels-1
    const tint=(market?i%2===slot:seam)?trim:cloth
    const shade=.927+.067*sin(i*41+phase)
    const panel=(u,v)=>{
      const a=x(u),z=v*1.305
      const pull=sin(u*PI),bow=sin(v*PI)
      const wrinkle=sin(36*a+v*1.57)+.47*cos(a*19-6*v)
      const lift=.048-.018*pull-.013*bow+.005*wrinkle*bow
      return [a,roofline(z)+lift,s*z]
    }
    linen.grid(lite?3:6,lite?3:7,(u,v)=>{
      const p=panel(u,v)
      const edge=.08*cos(u*tau)-.143*(1-v)**6
      const rain=.037*cos(p[0]*42+5*v)-.06*sin(5*p[0]-v)**2
      linen.vertex(p,tint,shade+edge+rain,p[0]*1.29,s*v*1.94)
    })
    // Under the lining the beams stop at either end of the ridge.
    linen.grid(1,1,(u,v)=>{
      const z=v*1.305
      linen.vertex([x(u),roofline(z)-.018,s*z],tint,.608+.05*cos(i*11),x(u),z*1.16)
    })
    if(!lite&&i){
      // Narrow turned seams run from the ridge to the free edge.
      linen.grid(2,6,(u,v)=>{
        const p=panel((u-.5)*.052,v)
        p[1]+=.003+.005*sin(PI*u)
        linen.vertex(p,tint,.83+.32*u,p[0],v*1.5)
      })
    }
    // A different cut at the ends of a canopy changes its silhouette.
    function scallop(u,v){
      const p=panel(u,1),fold=sin(PI*u)
      const drop=market?.101+.116*fold:slot?.128+.086*(1-Math.abs(2*u-1)):
        .137+.048*fold+.019*seam
      p[1]-=drop*v
      p[2]+=s*.011*v*fold
      return p
    }
    linen.grid(lite?4:6,6,(u,v,j,k)=>{
      const p=scallop(u,v)
      const dye=k===5?thread:k===1&&market?flax:market?tint:trim
      linen.vertex(p,dye,.88+.079*cos(tau*u)+.092*sin(p[0]*9),p[0]*1.29,p[1])
    })
    if(!market&&!lite){
      const mark=(u,v)=>{
        const p=scallop(u,v)
        p[2]+=s*.0025
        return p
      }
      linen.face(mark(.38,.42),mark(.5,.16),mark(.62,.42),mark(.5,.69),thread)
    }
  }
  // Bind both layers around the gable. The binding covers even the
  // narrow sliver of the old ochre edge visible at an oblique angle.
  for(const side of sides)for(const s of sides){
    linen.grid(2,6,(u,v)=>{
      const z=v*1.306,x=side*(half+.004*sin(PI*u))
      linen.vertex([x,roofline(z)-.027+.079*u,s*z],trim,.77+.21*u,z*.97,u*.1)
    })
  }
}

// A ridge pole, paired rafters and transverse ties carry the covering.
// The tension lines and ground pins stay just inside the old eaves.
function supports({beam,rod,cord,lite},market,ground){
  beam([-1.743,2.721,0],[1.743,2.721,0],.104,.12,.82)
  for(const s of sides){
    const x=s*1.56,z=s*1.04
    beam([x,2.014,-1.085],[x,2.014,1.085],.092,.087,.84)
    beam([-1.726,2.082,z],[1.726,2.082,z],.102,.089,.76)
    beam([x,2.008,0],[x,2.751,0],.082,.084)
    for(const side of sides){
      const v=side*1.04
      beam([x,2.733,0],[x,2.015,side*1.211],.069,.078)
      beam([x,1.721,v],[x,2.01,.683*v],.056,.058)
      const bottom=Math.min(-.066,ground(x,v)-.052)
      beam([x,bottom,v],[x,2.134,v],.099,.095)
      if(!market)beam([x,1.684,v],[x*.751,2.067,v],.059)
      if(!lite){
        rod([x-.072,2.012,v],[x+.072,2.012,v],.014,iron)
        cord(18,t=>[x+.077*cos(3*tau*t),1.958+.087*t,v+.077*sin(3*tau*t)],.012,hemp)
      }
      const peg=side*1.228,foot=ground(s*1.692,peg)
      beam([s*1.65,foot-.13,peg],[s*1.699,foot+.235,peg],.05,.052,.8)
      const eye=[s*1.381,2.039,side*1.222],knot=[s*1.684,foot+.13,peg]
      beam([s*1.381,2.062,v],[s*1.381,2.039,side*1.276],.053)
      rod(eye,knot,.013,hemp,.012,lite?4:6)
      if(!lite){
        cord(12,t=>[knot[0]+.04*cos(2*tau*t),knot[1]+t*.045,peg+.04*sin(2*tau*t)],.011,hemp)
        rod(knot,[s*1.632,foot+.069,peg-.013],.009,hemp)
      }
    }
  }
}

function sidewall({linen,rod,rand,lite,phase},s,[cloth,trim,thread],ground){
  const n=6,count=lite?4:9,rows=lite?5:10
  for(let i=0;i<n;i++){
    const left=3.22*(i/n-.5),width=3.22/n
    const low=Math.min(-.076,ground(left+width*.5,s*1.082)-.038)
    const shade=rand(.87,1.015)
    const point=(u,v,outset=0)=>{
      const x=left+width*u,y=low+(2.136-low)*v
      const crease=sin(37*x+v*3+phase)+.44*cos(26*x-v*5)
      const drag=sin(45*x+v*6+phase)*Math.exp(-3*v)
      const bulge=sin(PI*u)*(.013+.019*sin(v*PI)+.008*crease+.009*drag)
      return [x,y,s*(1.083+bulge+outset)]
    }
    linen.grid(count,rows,(u,v)=>{
      const p=point(u,v),x=p[0]
      const soil=(1-v)**4*(.56+.21*sin(x*21)+.09*cos(x*9-phase))
      const shadeUnderRoof=.34*v**5+.07*cos(x*3)+.084*cos(x*35-v*6)
      linen.vertex(p,cloth,Math.max(.23,shade-soil-shadeUnderRoof),x*1.31,v*2.74)
    })
    linen.grid(2,3,(u,v)=>{
      const p=point(u,v)
      p[2]=s*(1.011-.008*sin(PI*u))
      linen.vertex(p,cloth,.54+.089*v,p[0],v*2.25)
    })
    // Flat-felled seams, a dark weather strip at the foot and a very
    // narrow line of contrasting thread above it.
    if(i)linen.grid(2,lite?2:4,(u,v)=>{
      const p=point((u-.5)*.057,v,.005)
      p[2]+=s*.004*sin(PI*u)
      linen.vertex(p,cloth,(.56+.32*u)*(.73+.27*v),p[0],v*2.2)
    })
    linen.grid(count,5,(u,v,j,k)=>{
      const p=point(u,v*.142,.011)
      linen.vertex(p,k===4?thread:trim,.41+.43*v+.099*sin(44*p[0]),p[0],v*.3)
    })
    if(!lite&&i){
      for(const v of [.181,.79,.874]){
        const p=point(0,v,.014)
        rod(point(-.025,v-.008),p,.004,hemp,.004,4)
        rod(p,point(.025,v+.008),.004,hemp,.004,4)
      }
    }
  }
  for(const d of sides){
    const x=d*1.56,a=d*1.625,b=d*1.51,z=s*.999
    linen.grid(lite?3:6,4,(u,v)=>{
      const p=[x+(u-.5)*.13,2.19*v-.079,s*(1.122-.004*cos(tau*u))]
      linen.vertex(p,trim,.84+.084*cos(tau*u),u*.13,v*2.19)
    })
    linen.face([a,-.079,z],[b,-.079,z],[b,2.11,z],[a,2.11,z],trim,.73)
    linen.face([a,-.079,z],[a,-.079,s*1.118],[a,2.11,s*1.118],[a,2.11,z],trim,.79)
    if(!lite)for(let i=0;i<9;i++){
      const y=.36+i*.16
      for(const a of sides){
        const p=[x,y+.042,s*(1.136+.005*a)]
        rod([x-d*.044,y+.042*(1-a),s*1.12],p,.006,hemp,.006,4)
        rod(p,[x+d*.044,y+.042*(1+a),s*1.12],.006,hemp,.006,4)
      }
    }
  }
}

// Keep the ends open. The door flaps roll around a light pole and
// hang from loops of undyed webbing above the clear passage.
function rolledFlaps({linen,rod,lite},[cloth,trim]){
  for(const side of sides){
    const x=side*1.636,y=2.094
    const point=(u,v,extra=0)=>{
      const r=.064+extra+.004*sin(v*31)+.002*sin(u*tau+v*42)
      return [x+r*cos(tau*u),y+r*sin(tau*u)-.014*sin(PI*v),1.888*(v-.5)]
    }
    rod([x,y,-.949],[x,y,.949],.056,cloth,.056,lite?6:11,linen)
    linen.grid(lite?6:10,lite?5:20,(u,v)=>{
      linen.vertex(point(u,v),cloth,.81+.086*sin(v*31),u*.4,v*1.88)
    },true)
    for(const a of [.116,.5,.884]){
      linen.grid(lite?6:10,1,(u,v)=>{
        linen.vertex(point(u,a+.026*(v-.5),.004),trim,.79,u*.53,v*.047)
      },true)
    }
  }
}

function counter({linen,lite,beam,rod,phase},[cloth,trim,thread]){
  // The seven coopered measures remain exactly as built. Pin their
  // cloth under the front of the existing counter, clear of the rims.
  linen.grid(lite?24:54,10,(u,v,j,k)=>{
    const x=(u-.5)*2.78,fold=sin(17*x+phase)+.42*cos(32*x+v)
    const drop=.485+.105*sin(PI*u)-.026*fold
    const tint=k===9||k===7?thread:k===1?trim:cloth
    linen.vertex([x,.874-v*drop,.927+.036*v*fold],tint,.82+.141*fold,x*1.29,v*.66)
  })
  beam([-1.418,.849,.921],[1.418,.849,.921],.041,.053)
  for(let i=-4;i<=4;i++)rod([i*.33,.85,.926],[i*.33,.85,.951],.011,iron)
}

export function wardCloth(T,site,scene,fixed,height,tex,modest){
  const covers=(site.details||[]).filter(([kind])=>kind==='tent'||kind==='market')
  if(!covers.length)return []
  const w=workshop(T,'shelter',site.id,modest,tex)
  const batches=[w.oak,w.linen,w.stock],dyes=cloth[site.id]||cloth.montgomery
  for(const [i,[kind,east,north,angle=0,level=0]] of covers.entries()){
    const starts=batches.map(b=>b.positions.length)
    const market=kind==='market',palette=dyes[i%dyes.length]
    const turn=angle*PI/180,c=cos(turn),s=sin(turn)
    const ground=(x,z)=>height(east+c*x+s*z,north+s*x-c*z)-level
    supports(w,market,ground)
    roof(w,market,i%2,palette)
    if(market)counter(w,palette)
    else{
      for(const side of sides)sidewall(w,side,palette,ground)
      rolledFlaps(w,palette)
    }
    // Frame.pt rotates east/north. Here +Z faces the counter, towards
    // local south. Batch the covers in world coordinates before normals.
    for(const [j,{positions:p}] of batches.entries()){
      for(let k=starts[j];k<p.length;k+=3){
        const x=p[k],z=p[k+2]
        p[k]=east+c*x+s*z
        p[k+1]+=level
        p[k+2]=-north-s*x+c*z
      }
    }
  }
  const meshes=w.finish().children.slice()
  if(!modest)weather(T,w.linen.mesh.material)
  for(const mesh of meshes){
    mesh.name='Court canvas · '+mesh.name
    mesh.geometry.computeBoundingBox()
    mesh.material.clippingPlanes=fixed[0].material.clippingPlanes
    mesh.material.clipShadows=true
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  return meshes
}
