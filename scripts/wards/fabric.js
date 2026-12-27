import * as T from 'three'
import {scene,tex,Frame,span,option,sides,surface,flush,zone,collect,rand as R,pi} from '@og/model.js'
import {prepare,ring,block,dress,grey,strap,wood,rock} from '@og/masonry.js'
import {start,wall,roof,quoins,course} from '@og/architecture.js'
import {surfaces} from '@og/surfaces.js'
import {towerFace,storeys,lightsFor,profile} from './tower.mjs'
import {dressCourt} from './props.js'
import {arches} from './arches.js'

export const frame=(x,y,a=0)=>new Frame(x,y,a*pi/180)
const world=new Frame(0,0)
const point=(f,[x,y])=>[f.x+x*f.c-y*f.s,f.y+y*f.c+x*f.s]
export function construct(site,inspect){
  // Window trim and chimney pots share their stone with the curtain.
  // Record just the vertex spans made above each timber hall's footing.
  collect((key,name,m,points,tone,b)=>{
    inspect?.(key,name,m,points,tone,b)
    if(name!=='timber'||![0,12,13,19].includes(m.surfaceId))return
    const spans=m.userData.timberSpans??=[],start=b.v.length/3
    if(spans.at(-1)!==start)spans.push(start,start)
    spans[spans.length-1]=start+points.length
  })
  // Preserve the material order used by the scan, slate and timber shaders.
  const stone=surface('old_stone_wall',2.98,site.stone,1)
  const lime=surface('white_plaster_rough_01',1.4,0xfff3d9)
  const tile=surface('roof_slates_03',3.25,0xa2aec0,1,.72)
  const oak=surface('medieval_wood',2.25,0xe0bc99,.72)
  const dark=surface('medieval_wood',1.8,0xa18b74,.6)
  const iron=surface(null,1,0x38312d,0,.45)
  const brass=surface(null,1,0xc5904c,0,.43)
  const plaster=surface('white_plaster_rough_01',1.8,0xf4e3c4)
  const shadow=surface(null,1,0x161412)
  const red=surface('white_plaster_rough_01',1.6,0x963d2a)
  const wool=surface(null,1,0xe7cf8c)
  prepare()
  start({stone,oak,dark,shadow,tile,plaster})
  const gravel=surface('stony_dirt_path',3.8,0xc2ada0,1)
  const palette={stone,lime,tile,wood:oak,rock,gravel,strap}
  const layers=[]
  function solid(poly,z,top,mat='stone',cap=mat){
    const points=poly.map(([x,y])=>new T.Vector2(x,y))
    if(T.ShapeUtils.isClockWise(points))points.reverse()
    const p=(i,h)=>[points[i].x,points[i].y,h]
    let s=0
    for(let j=0;j<points.length;j++){
      const k=(j+1)%points.length,l=points[j].distanceTo(points[k])
      if(l<.0001)continue
      world.face(palette[mat],[p(j,z),p(k,z),p(k,top),p(j,top)],R(.92,1),[[s,z],[s+l,z],[s+l,top],[s,top]])
      s+=l
    }
    for(const idx of T.ShapeUtils.triangulateShape(points,[])){
      const face=idx.map(i=>p(i,top)),uv=face.map(([x,y])=>[x,y])
      world.face(palette[cap],face,1,uv)
      world.face(palette[mat],idx.reverse().map(i=>p(i,z)),.64,uv.reverse())
    }
  }
  function parapet(f,l,z,thick=.56){
    f.box(stone,0,0,z+.31,l+.045,thick,.62)
    const n=Math.max(1,Math.round(l/2)),step=l/n
    for(let i=0;i<n;i++){
      const x=(i+.5)*step-l/2,b=step*.545
      f.box(grey,x,0,z+.63,step-.008,thick+.094,.115,R(.78,1))
      f.box(stone,x,0,z+1.1,b,thick,.86,R(.87,1))
      for(const s of [-1,1])f.box(dress,x+s*(b/2-.08),0,z+1.08,.177,thick+.026,.78,.86)
      f.box(grey,x,0,z+1.55,b+.085,thick+.122,.144,R(.76,1))
      f.box(dress,x,0,z+1.65,b+.04,thick+.047,.076)
    }
  }
  function slot(g,z,r=.1,h=1,through=false){
    if(!through)g.box(shadow,0,-.02,z,2*r,.053,h)
    for(const s of [-1,1]){
      g.box(grey,s*(r+.074),-.031,z,.146,.116,h+.12)
      g.box(dress,0,-.051,z+s*(h/2+.055),r*2+.46,.16,.121)
    }
  }
  // The two sides of each curtain have separate drainage courses and
  // sockets. The walk is inset behind the outer merlons.
  for(const [x,y,u,v,h,d,z=0] of site.walls){
    const [f,l]=span([x,y],[u,v]),top=z+h
    const base=Math.min(-2.4,z-1)
    f.box(stone,0,0,(top+base)/2,l+.12,d,top-base)
    for(const [g] of [sides(f,l,d)[0],sides(f,l,d)[2]]){
      g.box(grey,0,-.055,top-.175,l+.115,.18,.174,.9)
      g.box(stone,0,-.065,z+.28,l+.09,.25,1.08,.76)
      g.box(dress,0,-.062,z+.86,l+.122,.21,.113,.79)
      const n=Math.round(l/3.45)
      for(let i=0;i<n;i++){
        const b=g.sub(l*((i+.5)/n-.5),0)
        b.box(grey,0,-.195,top-.368,.234,.452,.312,.88)
        if(h>4)b.box(shadow,0,-.02,top-1.29,.149,.055,.128)
      }
    }
    parapet(f.sub(0,-d/2+.27),l,top)
    if(d>1.45)f.box(grey,0,d/2-.09,top+.095,l,.23,.21)
  }
  // A lintel below a plain tympanum, within two concentric orders.
  // The mortar remains behind the visible joints between voussoirs.
  function roundOrders(g,[foot,spring,r]){
    const point=(a,r)=>[r*Math.cos(a),spring+r*Math.sin(a)]
    g.prism(lime,Array.from({length:33},(_,i)=>point(pi*i/32,r+.04)),-.24,.012)
    block(g,dress,0,-.38,spring+.12,2*r+.04,.24,.41,.9,.008)
    for(const [ri,ro,d,n] of [[r,r+.26,.42,17],[r+.26,r+.56,.69,21]]){
      for(const s of [-1,1]){
        const x=s*(ri+ro)*.5,h=(spring-foot)/8
        g.box(stone,x,-d*.5,(spring+foot)/2,ro-ri,d-.06,spring-foot)
        for(let j=0;j<8;j++){
          const end=j===0||j===7
          block(g,dress,x,-d-(end?.046:0),foot+(j+.5)*h,ro-ri+(end?.043:0),
            h-.005,d+.065,.89+.08*Math.sin(j*13+s),.009)
        }
      }
      for(let j=0;j<n;j++){
        const a=pi*j/n,b=pi*(j+1)/n
        g.prism(stone,[point(a,ri+.016),point(a,ro-.01),point(b,ro-.01),point(b,ri+.016)],-d+.036,.01)
        ring(g,ri,spring,a+.002,b-.002,0,ro-ri,-d+.004*Math.sin(j*8),d+.02,dress,.88+.09*Math.cos(j*5),.009)
      }
    }
  }
  for(const [shape,x,y,w,d,h,a=0,z=0,cap='flat',portal] of site.towers){
    const f=frame(x,y,a),top=z+h,base=Math.min(z-1,-3)
    const p=profile(shape,w,d)
    const poly=(k=1)=>p.map(([u,v])=>point(f,[u*k,v*k]))
    const outline=poly(),plinth=1+Math.min(.18,.64/w)
    const {ratio,levels}=storeys(w,d,z,top),inside=poly(ratio)
    const toe=Math.min(z+1.32,top-.33)
    solid(poly(plinth),base,toe-.26)
    solid(poly((1+plinth)/2),toe-.26,toe)
    solid(poly(1+.25/w),top-.31,top-.154,'rock')
    solid(outline,top-.154,top)
    for(const level of levels){
      const floor=level-1.61
      if(floor>toe+.21)solid(inside,floor-.177,floor,'wood')
    }
    let run=0
    for(let i=0;i<p.length;i++){
      const [g,l]=span(outline[i],outline[(i+1)%p.length])
      if(cap==='cap'){
        const [u,v]=p[i],[j,k]=p[(i+1)%p.length]
        f.face(tile,[[u*1.08,v*1.08,top],[j*1.08,k*1.08,top],[0,0,top+Math.min(w,d)*.56]],.95,
          [[run,0],[run+l,0],[run+l/2,Math.min(w,d)*.79]])
      }else if(l>=1.85)parapet(g.sub(0,.22),l,top,.48)
      else{
        g.box(stone,0,.217,top+.31,l+.093,.51,.62)
        const up=(i%2===0)
        if(up)g.box(stone,0,.217,top+1.09,l*.94,.51,.93)
        g.box(dress,0,.217,top+(up?1.56:.63),l+.049,.596,.147,R(.78,1))
      }
      const next=(i+1)%p.length,lights=lightsFor(i,l,w,top,levels)
      if(site.arrowTowers)for(const light of lights){
        light.home=false
        light.r=Math.min(.08,light.r)
        light.h=.95
      }
      const door=portal?.face===i?portal.opening:null
      towerFace(outline[i],outline[next],inside[i],inside[next],toe,top-.31,
        lights,(points,tone,uv)=>world.face(stone,points,tone,uv),door)
      if(door)roundOrders(g,door)
      for(const {n,z:high,r:half,h:height,home} of lights){
        for(let j=0;j<n;j++){
          const loc=g.sub(l*((j+.5)/n-.5),0)
          slot(loc,high,half,height,true)
          if(home){
            loc.box(wood,0,.104,high,.042,.06,1.23)
            loc.box(wood,0,.104,high+.24,.52,.06,.064)
          }
        }
      }
      if(shape==='square')quoins(g,l,z+1.3,top-.3,i)
      run+=l
    }
  }
  for(const [x,y,w,d,h,a=0,z=0,kind='hall'] of site.halls){
    const f=frame(x,y,a),top=z+h,timber=kind==='timber',chapel=kind==='chapel'
    const rise=Math.min(w*.74,d*(chapel?.72:.51))
    f.box(stone,0,0,z-2,w,d,4)
    if(timber)zone('timber')
    f.box(dark,0,0,z+.018,w-.06,d-.06,.055)
    roof(f,w,d,top,rise)
    for(const [i,[g,l]] of sides(f,w,d).entries()){
      const rows=Math.max(1,Math.floor(h/3.3))
      for(let k=0;k<rows;k++){
        const lo=z+k*h/rows,hi=lo+h/rows,bays=[]
        if(i===0&&k===0&&l>2&&h>=2.6)bays.push([0,.645,z,1.82,'door'])
        const n=Math.floor((l-.4)/(chapel?2.4:3.2))
        for(let j=0;j<n;j++){
          const x=l*((j+.5)/n-.5)
          if(bays.some(([u])=>Math.abs(x-u)<1.56))continue
          const tall=chapel||kind==='hall'&&k===rows-1
          const height=Math.min(tall?2.45:1.22,hi-lo-1.57)
          if(height>.55)bays.push([x,tall?.406:.321,lo+.91,height,chapel?'window':'shutters',R()])
        }
        wall(g,l,lo,hi,timber?plaster:stone,Math.min(.52,d*.2,w*.2),bays.sort((a,b)=>a[0]-b[0]))
        g.box(timber?dark:grey,0,-.065,hi-.115,l+.095,.153,.17)
        if(timber){
          const count=Math.max(1,Math.ceil(l/2.3))
          for(let n=0;n<=count;n++){
            const q=l*(n/count-.5)
            if(!bays.some(([x])=>Math.abs(x-q)<.79)){
              g.box(dark,q,-.079,(lo+hi)/2,.143,.16,hi-lo)
              for(const s of [-1,1])if(Math.abs(q+s*.72)<l/2)g.beam([q,-.087,hi-.87],[q+s*.72,-.087,hi-.14],.139,oak)
            }
          }
        }
      }
      if(!timber)quoins(g,l,z,top-.12,i)
    }
    if(!chapel&&w>5){
      const u=w*.32,H=top+rise
      f.box(stone,u,0,H+.29,.88,.8,1.91)
      for(const k of [1,1.25])f.box(dress,u,0,H+k,1,.92,.122)
      f.box(shadow,u,0,H+1.32,.61,.54,.035)
    }
    if(timber)zone('')
  }
  for(const [x,y,w,d,h,a=0,z=0,width=3] of site.gates){
    const f=frame(x,y,a),top=z+h,r=width/2,spring=z+Math.min(2.9,h-r-.7)
    const base=Math.min(z-1,-4)
    for(let s of [-1,1]){
      f.box(stone,s*(w/2+r)/2,0,(base+top)/2,w/2-r,d,top-base)
      const g=f.sub(0,s*d/2,s>0?pi:0)
      for(let j=0;j<17;j++){
        const p=j*pi/17,q=(j+1)*pi/17
        ring(g,r,spring,p+.005,q-.005,0,.29+(j===8?.095:0),-.163,.28,dress,R(.76,1),.012)
        ring(g,r,spring,p+.005,q-.005,.3,.37,-.089,.136,grey,R(.8,1),.007)
      }
      for(const side of [-1,1]){
        const n=Math.ceil((spring-z)/.33),step=(spring-z)/n
        for(let j=0;j<n;j++){
          const b=j%2?.315:.39
          block(g,dress,side*(r+b/2),-.152,z+(j+.5)*step,b,step-.008,.32,R(.74,1))
        }
      }
      if(h>6.6)for(const k of [-1,1])slot(g.sub(k*w*.29,0),top-1.82,.116)
      course(g,w,top-.17,.186,.13)
      parapet(g.sub(0,.23),w,top,.48)
    }
    for(let j=0;j<24;j++){
      const pt=i=>[r*Math.cos(i*pi/24),spring+r*Math.sin(i*pi/24)]
      const p=pt(j+1),q=pt(j)
      f.prism(stone,[p,q,[q[0],top],[p[0],top]],-d/2,d/2,.96)
    }
    f.box(gravel,0,0,z-.079,width,d,.19)
    for(let j=0;j<=Math.floor(d/2);j++){
      const Y=-d/2+.2+(d-.4)*j/Math.max(1,Math.floor(d/2))
      for(const s of [-1,1])f.box(grey,s*(r-.03),Y,(z+spring)/2,.09,.183,spring-z,.72)
      for(let i=0;i<11;i++)ring(f,r,spring,i*pi/11+.005,(i+1)*pi/11-.005,-.083,.02,Y-.09,.18,grey,.83,.006)
    }
    const layer='grille'+layers.length
    option(layer)
    const level=f.sub(0,-d*.29),lift=spring-z+r+.08
    const n=Math.max(4,Math.floor(width/.244))
    for(let i=0;i<=n;i++){
      const u=width*(i/n-.5)
      level.box(dark,u,0,z+lift/2+.155,.096,.139,lift)
      level.prism(iron,[[u-.056,z+.31],[u,z+.018],[u+.056,z+.31]],-.082,.082)
    }
    for(let v=.43;v<lift;v+=.317){
      level.box(oak,0,.062,z+v,width+.17,.107,.092)
      for(let j=1;j<n;j+=2)level.box(strap,width*(j/n-.5),-.082,z+v,.044,.042,.047)
    }
    layers.push({layer,lift,top:top-.15})
    option()
  }
  for(const [x,y,w,d,eaves,rise,a=0] of site.roofs||[])roof(frame(x,y,a),w,d,eaves,rise)
  for(const [poly,h] of site.courts||[])solid(poly,Math.min(-2,h-1),h,'stone','gravel')
  for(const spec of site.solids||[])solid(spec[0],spec[1],spec[2],spec[3]??'stone')
  const hinges=dressCourt(site,{stone,tile,oak,dark,red,brass,iron,wool,gravel,shadow})
  collect(null)
  const smooth=arches(site,{stone,lime,oak,iron,plaster})
  flush()
  smooth()
  surfaces(scene,tex)
  // Ogmore's groundwater weathering shader uses a local datum eight
  // metres below the ward. Rebase only the material, never the geometry.
  const finishStone=stone.onBeforeCompile
  stone.onBeforeCompile=(shader,renderer)=>{
    finishStone(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('vec3 P=masonryPoint;', 'vec3 P=masonryPoint+vec3(0.,8.5,0.);')
  }
  const sliders=[],leaves=[]
  scene.traverse(o=>{
    const hinge=hinges.find(h=>o.userData.option===h.id)
    if(hinge){
      const {a,b,H,dx,dy}=hinge
      const pivot=new T.Vector3(a,H,-b),axis=new T.Vector3(dy,0,dx)
      leaves.push(fraction=>{
        o.quaternion.setFromAxisAngle(axis,(1-fraction)*1.46)
        o.position.copy(pivot).applyQuaternion(o.quaternion).negate().add(pivot)
      })
    }
    const item=layers.find(l=>o.userData.option===l.layer)
    if(item){
      const attr=o.geometry.attributes.position
      sliders.push({attr,initial:attr.array.slice(),...item})
      o.frustumCulled=false
    }
  })
  // Retract the grille into its housing. Short posterns should never
  // have bars poking through the wall walk, even with a low headroom.
  let previous
  return fraction=>{
    if(fraction===previous)return
    previous=fraction
    for(const move of leaves)move(fraction*fraction*(3-2*fraction))
    for(const {attr,initial,lift,top} of sliders){
      for(let i=1;i<initial.length;i+=3)attr.array[i]=Math.min(top,initial[i]+lift*fraction)
      attr.needsUpdate=true
    }
  }
}
