import {groundAt} from './relief.mjs'
import {habitat} from './habitat.js'
import * as T from 'three'
import {scene,V,tex,pi} from '@og/model.js'
const {smoothstep,lerp,clamp}=T.MathUtils
const {sin,cos,abs,hypot,min,max}=Math
function distance(x,y,[a,b,c,d,w]){
  const dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1)
  return [hypot(x-a-t*dx,y-b-t*dy)-w*.5,t]
}
export function landscape(site,modest,survey){
  const [rx,ry]=site.radius
  const [u,v,degrees,level,width=9999]=site.water||[0,0,0,-120]
  const a=degrees*pi/180
  // Multi-scale value noise shared by the coast, ridge and heath.
  const hash=(x,y)=>{
    let h=Math.imul(x,365851)+Math.imul(y,539343)
    h=Math.imul(h^(h>>>13),1274126177)
    return ((h^(h>>>16))>>>0)/2147483648-1
  }
  function noise(x,y,k){
    const a=Math.floor(x/k),b=Math.floor(y/k),u=smoothstep(x/k-a,0,1),v=smoothstep(y/k-b,0,1)
    return lerp(lerp(hash(a,b),hash(a+1,b),u),lerp(hash(a,b+1),hash(a+1,b+1),u),v)
  }
  const limit=max(80,rx*1.5,ry*1.5,...site.paths.map(([x,y])=>hypot(x,y)+10))
  const dunes=site.terrain==='dunes',coast=site.terrain==='coast'
  const drop=({coast:25,ridge:29,hill:18,plain:2,valley:7,dunes:4})[site.terrain]
  const roads=site.paths.filter(p=>!p[7]||['road','steps'].includes(p[7]))
  // Extend the landings precisely under gatehouses without filling the
  // entire ditch. Walkways and the free spans of bridges remain independent.
  const pads=site.gates.map(([x,y,w,d,h,a=0,z=0])=>{
    const dx=sin(a*pi/180)*d*.39,dy=-cos(a*pi/180)*d*.39
    return [x-dx,y-dy,x+dx,y+dy,w,z,z,'pad']
  })
  const routes=roads.concat(pads)
  // A freestanding stair carries its own masonry under the treads.
  // Keep the road grading from rising through the lower court.
  const flights=site.paths.filter(p=>p[7]==='staircase')
  const bridges=site.paths.filter(p=>p[7]==='bridge').map(p=>[p,Math.hypot(p[2]-p[0],p[3]-p[1])])
  const grade=(x,y)=>{
    const r=hypot(x/rx,y/ry),edge=(r-1)*min(rx,ry)
    const swell=noise(x,y,18)+.37*noise(x,y,6)+.094*noise(x,y,1.4)
    const rim=edge-3.5-3.1*swell
    const cliff=coast||site.terrain==='ridge'
    let h=-.026-drop*smoothstep(rim,0,coast?21:39)
    h+=smoothstep(rim,-.16,cliff?10:19)*(swell*(cliff?4.45:2.3)+noise(x,y,34)*3.2)
    h+=smoothstep(edge,24,290)*(16+noise(x,y,112)*22+noise(x,y,55)*12+3*swell)
    if(edge<0)h+=.018*noise(x,y,3.4)
    let shore=Infinity
    if(site.water){
      const along=(x-u)*cos(a)+(y-v)*sin(a)
      const bend=smoothstep(abs(along),max(rx,ry),245)*
        (17*sin(along*.015)+9*sin(along*.022)+8*noise(along,0,63))
      const dist=(x-u)*sin(a)-(y-v)*cos(a)-bend
      shore=max(-dist,dist-width)+(width>50?3.9:.26)*swell
      const bank=level+.43*shore+min(6,max(0,shore*.56))
      h=lerp(h,min(h,bank),1-smoothstep(shore,1,coast?22:12))
      if(shore<0)h=min(h,level+.36*shore-.14)
      if(shore>=0)h=max(h,min(-.065,level+min(4,.34*shore)+swell*.19))
    }
    // The scheduled monument coordinate is a locator. Do not treat it as
    // a surveyed registration of the masonry or transfer modern roads
    // and embankments into the reconstructed ward. Use the DTM beyond it.
    if(survey&&edge>4){
      const sample=survey(x,y)
      const bay=site.id==='tenby'
      let context=sample
      if(sample===null&&bay)context=-21
      if(context!==null){
        const weight=smoothstep(edge,4,coast?39:61)
        if(site.water){
          const flat=level+min(2.1,.35*shore)
          const natural=shore<0?min(context,flat):max(context,flat)
          const band=smoothstep(abs(shore),2,12)
          context=lerp(h,natural,band)
        }
        // Surviving tree and building returns in the DTM get softer
        // silhouettes as the mesh spacing grows away from the castle.
        h=lerp(h,context,weight)
      }
    }
    for(const ditch of site.ditches||[]){
      const [d]=distance(x,y,ditch)
      h-=ditch[5]*(1-smoothstep(d,-ditch[4]*.39,.16))
    }
    let worn=0,near=Infinity,target
    for(const path of routes){
      const [d,t]=distance(x,y,path)
      if(path[7]!=='pad')worn=max(worn,1-smoothstep(d,-.59,.58))
      // The road to a basement can pass directly under a bridge.
      // Never fill a surveyed lower approach with an expanded gate pad.
      if(path[7]==='pad'&&near<.38)continue
      if(d<near){near=d;target=lerp(path[5]??0,path[6]??0,t)-(path[7]==='steps'?.17:0)}
    }
    if(near<5)h=lerp(target,h,smoothstep(near,.17,5))
    // Keep the broad landing blend from resurfacing through the deck.
    // Retain any deeper rock cut, with just a short ramp at each abutment.
    for(const [path,length] of bridges){
      const [d,t]=distance(x,y,path)
      if(d>.85||!t||t===1)continue
      const end=Math.min(t,1-t)*length
      const bed=lerp(path[5]??0,path[6]??0,t)-.29-min(2.35,end*1.63)
      h=lerp(h,min(h,bed),smoothstep(end,0,.35)*(1-smoothstep(d,0,.85)))
    }
    for(const path of flights){
      const [d]=distance(x,y,path),level=min(path[5],path[6])-.08
      if(d<7)h=min(h,lerp(level,h,smoothstep(d,4.5,7)))
    }
    return [h,worn,shore]
  }
  const mat=new T.MeshStandardMaterial({map:tex['leafy_grass-Diffuse'],normalMap:tex['leafy_grass-nor_gl'],roughness:.97})
  mat.normalScale.setScalar(.67)
  mat.onBeforeCompile=s=>{
    s.uniforms.bedrock={value:tex['old_stone_wall-Diffuse']}
    s.uniforms.dirt={value:tex['stony_dirt_path-Diffuse']}
    s.uniforms.crag={value:tex['rock_pitted_mossy-Diffuse']}
    s.vertexShader='attribute vec2 wear; varying vec2 trace; varying vec3 landPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrace=wear;landPos=position;')
    s.fragmentShader='uniform sampler2D dirt,crag,bedrock; varying vec2 trace; varying vec3 landPos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=landPos.xz;
      vec3 facing=abs(normalize(vNormal)*mat3(viewMatrix));
      float slope=1.-facing.y;
      vec2 p=uv+vec2(landPos.y*.71,-landPos.y*.61);
      vec3 gravel=texture2D(dirt,p*.36).rgb;
      vec3 grain=texture2D(crag,p*.49).rgb;
      float patchiness=texture2D(map,uv*.036).r;
      float coarse=texture2D(crag,uv*.0073).g;
      float humus=texture2D(dirt,uv*.016).g;
      // Project the crag texture across steep faces. A horizontal map
      // alone stretches into stripes on near-vertical ditch sides.
      vec2 rockUV=vec2(landPos.z,landPos.y)*vec2(.23,.31);
      vec3 outcrop=mix(texture2D(crag,rockUV).rgb,
        texture2D(crag,landPos.xy*vec2(.23,.31)).rgb,
        smoothstep(-.38,.38,facing.z-facing.x));
      vec3 detail=texture2D(bedrock,p*vec2(.16,.29)).rgb;
      vec3 pasture=texture2D(map,uv*.25).rgb;
      vec3 field=texture2D(map,mat2(.61,-.79,.79,.61)*uv*.129).rgb;
      // Two scales of tussocks keep the field colour readable from
      // the air while retaining the leaf detail at eye level.
      float meadow=texture2D(map,uv*.011).g;
      float tuft=texture2D(map,uv*.076).r;
      vec3 grass=mix(pasture,field,.27)*vec3(.85,1.01,.57)*(.65+meadow*1.49);
      grass*=mix(vec3(.58,.74,.59),vec3(1.36,1.22,.95),smoothstep(.085,.42,tuft+.17*patchiness));
      grass*=mix(vec3(.85,.89,.96),vec3(1.2,1.09,.9),smoothstep(.15,.44,humus+coarse*.37));
      float ruts=smoothstep(.26,.81,trace.x+gravel.r*.56+grain.g*.2);
      vec3 path=gravel*vec3(.98,.81,.63)*(.82+.77*grain.g);
      path=mix(path,vec3(.135,.094,.067)*(.74+.84*tuft+.41*meadow),
        smoothstep(17.,73.,length(vViewPosition))*.7*(1.-trace.y));
      vec3 turf=mix(grass,path,max(ruts,trace.y));
      float band=.5+.5*sin(landPos.y*4.+landPos.x*.43+3.1*coarse+6.*patchiness);
      vec3 rocks=mix(detail,mix(grain,outcrop,.84),.74)*vec3(.77,.82,.85)*(.63+coarse+.21*band);
      rocks*=.72+.87*texture2D(crag,p*.082).r;
      diffuseColor.rgb*=mix(turf,rocks,smoothstep(.092,.35,slope+.12*grain.r+.06*coarse));
    `)
  }
  // Dense near the castle, logarithmic falloff into the distant hills.
  const n=modest?100:154,axis=[]
  for(let i=-n-40;i<=n+40;i++)axis.push(Math.sign(i)*(limit*min(abs(i)/n,1)+.53*max(abs(i)-n,0)**2))
  const g=new T.BufferGeometry(),pos=[],uv=[],wear=[],index=[]
  for(const y of axis)for(const x of axis){
    const [h,w,shore]=grade(x,y),i=pos.length/3,l=axis.length
    pos.push(x,h,-y);uv.push(x/4,y/4)
    wear.push(w,max(dunes?.61:0,1-smoothstep(shore,1.2,5)))
    if(i%l&&i>=l)index.push(i-l-1,i-l,i,i-l-1,i,i-1)
  }
  for(const [key,data,k] of [['position',pos,3],['uv',uv,2],['wear',wear,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,k))
  g.setIndex(index);g.computeVertexNormals()
  const land=new T.Mesh(g,mat)
  land.receiveShadow=true
  scene.add(land)
  let sea
  if(site.water){
    const depth=min(4000,width)+92
    const material=new T.MeshStandardMaterial({color:coast?0x54828a:0x647b72,roughness:.31,metalness:.14,
      normalMap:tex['stony_dirt_path-nor_gl'].clone()})
    material.normalMap.repeat.set(90,depth*.11)
    material.normalScale.set(.26,.13)
    const clock={value:0}
    material.userData.clock=clock
    material.onBeforeCompile=s=>{
      s.uniforms.waterTime=clock
      s.vertexShader='varying vec3 wavePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwavePos=(modelMatrix*vec4(position,1.)).xyz;')
      s.fragmentShader='varying vec3 wavePos;uniform float waterTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 xz=wavePos.xz;
        float t=waterTime*.48;
        float p=.11*xz.x+.17*xz.y+sin(xz.y*.39)+t;
        float ridge=sin(.61*xz.y+.17*xz.x+.55*cos(xz.x*.84)-t)*.46;
        float wave=sin(p)+ridge+.4*cos(.092*xz.y+.83*sin(p*.31));
        float silk=pow(.5+.5*cos(xz.y*3.+.41*xz.x+wave*5.+t*1.31),8.);
        float fresnel=pow(1.-max(dot(vec3(0.,1.,0.),normalize(cameraPosition-wavePos)),0.),3.);
        diffuseColor.rgb*=.63+.092*wave+.23*silk;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.48,.58),.13+.68*fresnel);
      `)
    }
    sea=new T.Mesh(new T.PlaneGeometry(5200,depth),material)
    sea.rotation.order='YXZ';sea.rotation.x=-pi/2;sea.rotation.y=a
    sea.position.copy(V(u+(depth*.5-46)*sin(a),v-(depth*.5-46)*cos(a),level))
    sea.receiveShadow=true;scene.add(sea)
  }
  let pool
  if(site.pool){
    const [corners,z]=site.pool
    const shape=new T.Shape(corners.map(([x,y])=>new T.Vector2(x,y)))
    const g=new T.ShapeGeometry(shape)
    const water=new T.MeshStandardMaterial({color:0x516f62,roughness:.29,metalness:.16,side:T.DoubleSide,
      normalMap:tex['stony_dirt_path-nor_gl'].clone()})
    water.normalMap.repeat.set(.12,.23)
    water.normalScale.set(.12,.075)
    pool=new T.Mesh(g,water)
    pool.rotation.x=-pi/2;pool.position.y=z
    pool.receiveShadow=true
    scene.add(pool)
  }
  const contact=groundAt(axis,g.attributes.position.array,g.attributes.wear.array,grade)
  const breeze=habitat(site,contact,modest)
  return {land,height:(x,y)=>contact(x,y)[0],tick:t=>{breeze(t);if(pool)pool.material.normalMap.offset.set(t*.02,0);if(sea){sea.material.normalMap.offset.set(.026*t,.013*t);sea.material.userData.clock.value=t}}}
}
