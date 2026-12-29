import * as T from 'three'
import {Batch,thinLeaves} from '@og/habitat.js'
import {breeze} from '@og/breeze.js'
import {groundAt} from './relief.mjs'
import {wetMargins} from './margins.mjs'

// Four small fans of grass. Draw each blade from a narrow group of
// roots, curving away from the centre as it gets taller. The compact
// viewer keeps its precoloured fans. On desktop devote the same bytes
// to a finer silhouette by storing coverage in a single channel.
function blades(modest){
  const scale=modest?1:2,n=128*scale,w=n*2,channels=modest?4:1
  const data=new Uint8Array(w*w*channels)
  let seed=3941
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let sample=0;sample<4;sample++){
    const u=(sample%2)*n,v=(sample>>1)*n
    for(let group=0;group<4;group++){
      // Keep five of the blades close together on the way up so each
      // clump still forks after filtering down to a few pixels.
      const x=n*(.395+.052*group+.04*rand()),size=.694+.26*rand()
      const slope=((group-1.5)*20.6+rand()*11-5.5)*scale
      for(let j=0;j<8;j++){
        const root=x+(8*rand()-4)*scale,len=n*size*(j<5?.85+.14*rand():.34+.44*rand())
        const crook=((group-1.5)*2.3+(rand()-.5)*(j<5?10:27))*scale
        const half=(.48+rand()*.77)*scale,brightness=.60+.31*rand()
        const straw=rand()<.28
        for(let y=0;y<len;y++){
          const t=y/len,centre=root+t*(slope+crook*t),radius=Math.max(.29,half*(1-t*t*t*t))
          const l=brightness*(.68+.21*t)
          const fade=T.MathUtils.smoothstep(y/scale,0,6)*T.MathUtils.smoothstep((len-y)/scale,0,2.7)
          for(let i=Math.floor(centre-radius);i<=centre+radius+1;i++){
            if(i<3*scale||i>n-3*scale-1)continue
            // Integrate the width inside this texel. Taper down to the
            // last continuous stroke, then fade the end along the blade
            // so the alpha test doesn't break a curved tip into dots.
            const coverage=Math.min(1,2*radius,Math.max(0,.5+radius-Math.abs(i-centre)))*fade
            if(!coverage)continue
            const k=channels*(u+i+w*(v+y)),under=1-coverage
            if(!modest){
              data[k]=Math.round(data[k]*under+coverage*255)
              continue
            }
            // Weight the colour by coverage so distant mips retain it.
            const grain=(1-.22*(i-centre)/half)*l*coverage
            data[k]=Math.min(255,Math.round(data[k]*under+grain*(straw?255:184)))
            data[k+1]=Math.min(255,Math.round(data[k+1]*under+grain*(straw?189:216)))
            data[k+2]=Math.min(255,Math.round(data[k+2]*under+grain*135))
            data[k+3]=Math.round(data[k+3]*under+coverage*255)
          }
        }
      }
    }
  }
  const map=new T.DataTexture(data,w,w,modest?T.RGBAFormat:T.RedFormat)
  map.anisotropy=2
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

// Shelter the space beneath gates, decks and masonry in both eras. A
// conservative box is enough for built features, but long slanting
// tracks and walls need the distance to the actual line in plan.
export function clearGround(site,clearance=.32){
  const columns=new Map(),lines=[]
  function box(x,y,w,d){
    const b={x,y,w:w*.5+clearance,d:d*.5+clearance}
    for(let i=Math.floor((x-b.w)/4);i<=Math.floor((x+b.w)/4);i++){
      if(!columns.has(i))columns.set(i,[])
      columns.get(i).push(b)
    }
  }
  for(const [,x,y,w,d] of site.towers){
    const diameter=Math.hypot(w,d)
    box(x,y,diameter,diameter)
  }
  for(const [x,y,w,d,,a=0] of [...site.halls,...site.gates]){
    const c=Math.abs(Math.cos(a*Math.PI/180)),s=Math.abs(Math.sin(a*Math.PI/180))
    box(x,y,w*c+d*s,w*s+d*c)
  }
  for(const [ring,low] of [...(site.solids||[]),...(site.courts||[])]){
    if(low>1.5)continue
    const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1])
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,d=Math.max(...ys)-y
    box(x+w/2,y+d/2,w,d)
  }
  for(const [x,y,u,v,w] of [...site.paths,...site.walls.map(([x,y,u,v,,w])=>[x,y,u,v,w])]){
    const dx=u-x,dy=v-y
    lines.push({x,y,dx,dy,scale:1/(dx*dx+dy*dy||1),gap:(w*.5+clearance)**2})
  }
  return (x,y)=>{
    const obstacles=columns.get(Math.floor(x/4))
    if(obstacles)for(const b of obstacles)if(Math.abs(x-b.x)<b.w&&Math.abs(y-b.y)<b.d)return false
    for(const p of lines){
      const u=x-p.x,v=y-p.y
      const t=Math.max(0,Math.min(1,(p.dx*u+p.dy*v)*p.scale))
      if((u-t*p.dx)**2+(v-t*p.dy)**2<p.gap)return false
    }
    return true
  }
}

// Fill in the sparse spaces between the existing long four-bladed tufts.
// They supply the local species colour, height and contact shading. Keep
// this layer out of the lighter viewer and off streets, sand and water.
export function meadow(site,scene,land,modest){
  if(site.terrain==='dunes'||site.id==='swansea')return
  const grass=scene.getObjectByName('Seed grass')
  if(!grass)return
  const {position:p,color,blade}=grass.geometry.attributes
  const {position,wear}=land.geometry.attributes
  const axis=Array.from({length:Math.sqrt(position.count)},(_,i)=>position.getX(i))
  const at=groundAt(axis,position.array,wear.array,()=>[])
  const wet=wetMargins(site),clear=clearGround(site),batch=new Batch(),limit=modest?1800:5600
  const [east,north]=site.entrance.eye
  let seed=1833,count=0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const colour=new T.Color()
  // Reserve part of the same desktop budget for shorter fans on the
  // last, grazed clumps. Check the road clearance across their whole
  // width. The tall growth still stands well back from the path.
  const roots=grass.userData.roadside||0,first=p.count-20*roots
  const edge=roots&&!modest?clearGround(site,.02):null
  const pasture=limit-(edge?2*roots:0)
  const tall=(x,y,z,w)=>w<.11&&!wet(x,y,z,.25)
  const low=(x,y,z,w)=>w<.48&&edge(x,y)&&!wet(x,y,z,.25)
  let shoulder=0
  for(let j=0;j<p.count&&count<limit;j+=20){
    const short=j>=first,valid=short?low:tall
    if(short&&!edge)break
    if(!short&&count>=pasture)continue
    const baseX=(p.getX(j)+p.getX(j+1))*.5,baseY=-(p.getZ(j)+p.getZ(j+1))*.5
    const near=(baseX-east)**2+(baseY-north)**2<26**2
    if(!near&&rand()>(modest?.21:.41))continue
    const a=rand()*6.283
    const patches=short?3:near&&rand()<.56?2:1
    for(let i=0;i<patches&&count<(short?limit:pasture);i++){
      const scale=short?.113:.48
      const x=baseX+i*(rand()-.5)*scale,y=baseY+i*(rand()-.5)*scale
      const [z,w]=at(x,y)
      if(!valid(x,y,z,w)||(!short&&!clear(x,y)))continue
      const angle=a+i*1.87,size=short?.053+rand()*.043:.11+rand()*.113
      const c=Math.cos(angle)*size,s=Math.sin(angle)*size
      const [l,wl]=at(x-c,y-s),[r,wr]=at(x+c,y+s)
      // The foot of the spray runs along one triangle or a gentle
      // crease. Bury it below the surface right across the width.
      if(!valid(x-c,y-s,l,wl)||!valid(x+c,y+s,r,wr)||
         Math.abs(l-r)>size*.84||Math.abs(l+r-2*z)>.027)continue
      const [a1,w1]=at(x-c*.5,y-s*.5),[a2,w2]=at(x+c*.5,y+s*.5)
      if(!valid(x-c*.5,y-s*.5,a1,w1)||!valid(x+c*.5,y+s*.5,a2,w2)||
         Math.abs(a1-.75*l-.25*r)>.017||Math.abs(a2-.25*l-.75*r)>.017)continue
      const h=short?Math.min(.162,.034+blade.getX(j+4)*(.54+.45*rand())):
        Math.min(.36,.095+blade.getX(j+4)*(.44+.68*rand()))
      const tile=Math.floor(4*rand()),u=(tile%2)*.5,v=(tile>>1)*.5
      const flip=rand()<.5,gain=.83+rand()*.43
      colour.fromBufferAttribute(color,j+2)
      const point=(side,top)=>{
        const offset=side+top*(rand()-.5)*.49
        const m=gain*(top?2.54:.91)
        return batch.pt(x+offset*c,y+offset*s,(side<0?l:r)-.024+top*h,
          [colour.r*m,colour.g*m,colour.b*m],u+((side<0)===flip?.48:.02),v+.012+top*.474)
      }
      batch.quad(point(-1,0),point(1,0),point(1,1),point(-1,1))
      if(short)shoulder++
      count++
    }
  }
  if(!count)return
  const material=new T.MeshLambertMaterial({map:blades(modest),vertexColors:true,side:T.DoubleSide,alphaTest:.32,alphaToCoverage:!modest})
  material.customProgramCacheKey=()=>modest?'meadow-rgba':'meadow-mask'
  const mesh=batch.draw('Meadow grass',material,false)
  mesh.userData.roadside=shoulder
  mesh.geometry.boundingSphere.radius+=.11
  material.onBeforeCompile=(s,renderer)=>{
    thinLeaves(s)
    Object.assign(s.uniforms,breeze)
    s.vertexShader='uniform float clock,strength;uniform vec2 heading;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // The same broad gust as the long grass. Both bottom vertices
        // stay fixed even when the winds change direction.
        if(gl_VertexID%4>=2){
          // Tilt each fan away from its upright plane so that a visitor
          // looking down sees the spread of the upper leaves too.
          float lean=fract(float(gl_VertexID/4)*.754878)-.5;
          transformed.xz+=normal.xz*(.092*lean);
          float wave=1.42*clock+.041*position.x+.23*position.z;
          float gust=.67+.25*sin(wave)+.11*sin(2.14*wave+.32*position.x);
          transformed.xz+=vec2(heading.x,-heading.y)*.038*strength*gust;
        }
      `)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec4 spray=texture2D(map,vMapUv);
      ${modest?'diffuseColor.rgb*=spray.rgb/max(spray.a,.16);':`
      // Vary the colour within a fan in its own coordinates, so dry
      // streaks stay with the same blades as the camera and wind turn.
      vec2 fan=fract(2.*vMapUv);
      float straw=smoothstep(.59,.89,.43+.35*sin(20.*fan.x-2.*fan.y)+.17*sin(47.*fan.x+fan.y));
      vec3 leafTone=mix(vec3(.72,.847,.529),vec3(1.,.741,.529),straw);
      diffuseColor.rgb*=leafTone*(.51+.18*fan.y);
      spray.a=spray.r;`}
      // Taller tips occupy much less of a mip texel than the foot.
      // Resist the loss of their silhouette without brightening them.
      float tip=smoothstep(.11,.58,fract(2.*vMapUv.y));
      // finish.js reserves values above one for reflective puddles.
      diffuseColor.a*=min(1.,spray.a*mix(.76,1.48,tip));
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(.43*normal+viewMatrix[1].xyz);
    `)
    // In the multisampled desktop pass the standard one-sided ramp
    // erodes thin tips as the view turns. Centre it on the actual blade
    // edge, keeping empty texels out of both colour and depth.
    if(!modest){
      s.uniforms.grassSamples={get value(){return renderer.getRenderTarget()?.samples>1}}
      s.fragmentShader='uniform bool grassSamples;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
        if(grassSamples){
          float spread=clamp(.56*fwidth(diffuseColor.a),.048,.295);
          diffuseColor.a=smoothstep(alphaTest-spread,alphaTest+spread,diffuseColor.a);
          if(diffuseColor.a<.06)discard;
        }else if(diffuseColor.a<alphaTest)discard;
      `)
    }
  }
}
