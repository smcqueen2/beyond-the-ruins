import * as T from 'three'
import {groundAt} from './relief.mjs'
import {groundScatter} from '@og/ground-scatter.js'

// Tenby's continuous sea is modelled relative to the ward. The terrain
// references a different datum on the summit, submerging the narrow
// saddle between the two beaches. Tie a separate, unbaked surface to the
// existing approach and fade that adjustment into the off-site mainland.
export function headland(site,scene,land,sample){
  if(site.id!=='tenby'||!sample)return
  const paths=site.paths.filter(([x])=>x<-80)
  if(!paths.length)return
  const [x0,y0,,,,z0]=paths.reduce((a,b)=>a[0]<b[0]?a:b)
  const level=site.pool[1],start=sample(x0,y0)
  if(start===null||start>=z0)return
  const {smoothstep,clamp,lerp}=T.MathUtils
  function terrain(x,y){
    const h=sample(x,y)
    if(h===null)return -100
    const step=site.grid.step
    return (4*h+(sample(x-step,y)??h)+(sample(x+step,y)??h)+
      (sample(x,y-step)??h)+(sample(x,y+step)??h))/8
  }
  const offset=z0-terrain(x0,y0)
  const g=land.land.geometry,attrs=g.attributes,n=Math.sqrt(attrs.position.count)
  const p=attrs.position.clone(),wear=attrs.wear
  const axis=Array.from({length:n},(_,i)=>p.getX(i))
  // Reuse groundAt's second channel to interpolate the overlap in 2 cm
  // increments. The water texture reads the upper surface only.
  const lap=new Uint8Array(p.count*2)
  function shelf(x,y,base,d,i){
    const context=terrain(x,y)
    let high=context+(1-smoothstep(context,-14,6))*offset
    // The original road, walk and gate apron retain their exact grade.
    let gap=Infinity,grade
    for(const [a,b,c,e,w,z,Z] of paths){
      const u=c-a,v=e-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1)
      const near=Math.hypot(x-a-t*u,y-b-t*v)-.5*w
      if(near<gap){gap=near;grade=lerp(z,Z,t)}
    }
    if(gap<20){
      const shoulder=grade-.08-.092*gap
      const graded=lerp(shoulder,Math.min(shoulder,high),smoothstep(gap,.2,5))
      // Tuck the skirt beneath the existing road. A signed slope keeps
      // even triangles straddling the verge clear of the travelled strip.
      const rise=(gap-.12)*2.7
      if(rise<0){lap[i*2]=Math.min(Math.ceil(-rise*50),230);return base}
      high=lerp(graded,high,smoothstep(gap,1,20))
      // 2.05 m covers the longest diagonal in the compact approach mesh.
      if(gap<=2.05)high=Math.min(base+rise,high)
    }
    return lerp(high,base,Math.max(smoothstep(x,-88,-76),smoothstep(y,21,54),smoothstep(d,72,218)))
  }
  const lifted=new Uint8Array(p.count),indices=[]
  for(let i=2*n;i<p.count-2*n;i++){
    const x=p.getX(i),y=-p.getZ(i),base=p.getY(i)
    if(x>=-76||y>=54||i%n<2||i%n>=n-2)continue
    const d=Math.hypot(x-x0,y-y0)
    if(d>=218)continue
    const h=shelf(x,y,base,d,i)
    if(h<=base+.02||h<level-2)continue
    lifted[i]=1
    p.setY(i,h)
  }
  // Use the merged surface's display normals on both sides of the seam.
  // The registered terrain receiver, index, positions and UVs stay fixed.
  const normal=new T.Vector3()
  const pos=[],uv=[],tone=[],trace=[],norm=[]
  const refs=new Uint32Array(p.count)
  function vertex(i){
    if(refs[i])return refs[i]-1
    const x=p.getX(i),h=p.getY(i)
    refs[i]=1+pos.length/3
    pos.push(x,h-lap[2*i]*.02,p.getZ(i))
    uv.push(attrs.uv.getX(i),attrs.uv.getY(i))
    trace.push(wear.getX(i),1-smoothstep(h-level,.5,4.6))
    const nx=(p.getY(i-1)-p.getY(i+1))/(p.getX(i+1)-p.getX(i-1))
    const nz=(p.getY(i-n)-p.getY(i+n))/(p.getZ(i+n)-p.getZ(i-n))
    normal.set(nx,1,nz).normalize()
    norm.push(normal.x,normal.y,normal.z)
    if(!lifted[i])attrs.normal.setXYZ(i,normal.x,normal.y,normal.z)
    if(!lifted[i]&&attrs.color)tone.push(attrs.color.getX(i),attrs.color.getY(i),attrs.color.getZ(i))
    else tone.push(.918,.934,.95)
    return refs[i]-1
  }
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
    if(lifted[a]||lifted[b]||lifted[c])indices.push(vertex(a),vertex(b),vertex(c))
  }
  if(!indices.length)return
  attrs.normal.needsUpdate=true
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('wear',new T.Float32BufferAttribute(trace,2))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  geometry.setIndex(indices)
  const m=land.land.material,material=m.clone()
  material.onBeforeCompile=m.onBeforeCompile
  material.customProgramCacheKey=m.customProgramCacheKey
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Headland saddle'
  mesh.receiveShadow=true
  scene.add(mesh)
  const contact=groundAt(axis,p.array,lap,()=>[0,0,0]),height=land.height
  land.height=(x,y)=>{
    if(x>=-66||x<=-400||y>=61||y<=-255)return height(x,y)
    const [h,overlap]=contact(x,y)
    return overlap?Math.max(height(x,y),h-.02*overlap):h
  }
  // Water's depth lookup and free flight use the same exposed surface.
  return {geometry:new T.BufferGeometry().setAttribute('position',p)}
}

// Break up the continuous flat stone under the lookout. A worn band
// connects the end of the stair to the two doors on the sheltered side.
export function summitCover(m,tex){
  // Every piece in this batch is a capped solid, including the stacks.
  // Writing its sun-facing lid to the shadow map also shades that same
  // lid in a grid at low sun. Cast from the opposite face of the rock.
  // Keep both sides visible and keep receiving the watchtower's shadow.
  m.shadowSide=T.BackSide
  m.bumpScale=.021
  m.customProgramCacheKey=()=> 'castle-hill'
  m.onBeforeCompile=shader=>{
    shader.uniforms.summitGrass={value:tex['leafy_grass-Diffuse']}
    shader.uniforms.summitBlade={value:tex['leafy_grass-nor_gl']}
    shader.uniforms.summitDirt={value:tex['stony_dirt_path-Diffuse']}
    shader.fragmentShader='uniform sampler2D summitGrass,summitBlade,summitDirt;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 here=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec2 ground=vec2(here.x,-here.z);
        vec2 q=ground+vec2(.67,-.59)*here.y;
        vec3 rock=texture2D(map,q*.39).rgb;
        vec3 grass=texture2D(summitGrass,here.xz*.25).rgb;
        vec3 dirt=texture2D(summitDirt,q*.36).rgb;
        float lobe=texture2D(summitGrass,ground*.044).r;
        float seam=texture2D(map,q*.129).g;
        float bare=length(vec2(max(0.,here.x-12.),ground.y-1.8));
        float tread=1.-smoothstep(.13,1.45,bare+.53*dirt.g-.81*lobe);
        vec2 summit=(ground-vec2(12.,5.))/vec2(11.,9.);
        float turf=smoothstep(.36,.94,length(summit)+.26*grass.r+.51*lobe-.34*seam+.38*(3.85-here.y));
        turf*=smoothstep(.55,.91,abs((normalize(vNormal)*mat3(viewMatrix)).y))*(1.-tread);
        vec3 lichen=grass*vec3(.39,.68,.51)*(.7+1.4*lobe+.24*seam);
        vec3 path=dirt*vec3(.63,.52,.47)*(.71+.93*rock.g);
        vec3 ledge=mix(rock,texture2D(map,q*.063).rgb,.29)*vec3(.33,.4,.47);
        ledge*=.56+1.01*smoothstep(.16,.54,seam+.28*dirt.r+.13*lobe);
        // Match the scale and orientation of the grass on the tilted
        // strip around the summit. Let exposed patches of the rock
        // interrupt the turf, even on the level top of the hill.
        float crown=smoothstep(2.7,3.8,here.y);
        vec3 pasture=texture2D(summitGrass,mat2(.61,-.79,.79,.61)*here.xz*.129).rgb;
        float curl=texture2D(summitGrass,here.xz*.076).r;
        float green=smoothstep(.13,.41,curl+.22*lobe);
        vec3 meadow=mix(grass,pasture,.27)*mix(vec3(.24,.48,.27),vec3(.69,.98,.65),green);
        float grit=smoothstep(.34,.64,.67*rock.g+.86*seam+.2*lobe-.54*grass.g);
        turf*=1.-.44*grit*crown*(1.-smoothstep(.39,.77,length(summit)));
        lichen=mix(lichen,meadow*(.73+1.14*lobe),crown*.71);
        diffuseColor.rgb=mix(mix(ledge,path,tread*.82),lichen,turf);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 grain=texture2D(summitBlade,here.xz*.25).xy*2.-1.;
        vec3 tilt=mat3(viewMatrix)*vec3(grain.x,0.,grain.y);
        normal=normalize(normal+.57*turf*crown*tilt);
      `)
  }
}

// Stubble and grit only on the existing platform. Reserve the shaft,
// round tower, entrances and top step. Keep the centre of the path bare.
// The small scatter is illustrative and belongs to the full viewer.
function summitEdges(site,scene,modest){
  const rock=scene.children.find(o=>o.material?.surfaceId===20)
  if(!rock)return
  const summit=site.solids.find(([,,z,m])=>m==='rock'&&z===3.85)
  if(!summit)return
  const [outline,,top]=summit
  const cover=(x,y,z)=>{
    if(Math.abs(z-top)>.001||Math.abs(x-7.74)<1.92&&Math.abs(y-4.7)<1.87)return 0
    const wall=Math.hypot(x-12,y-4.7)-3.15
    const distance=Math.hypot(Math.max(0,x-12),y-1.8)
    if(wall<.25||distance<.74||x<4.8&&distance<1.31)return 0
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[j],[c,d]=outline[i]
      const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
      if((x-a-u*t)**2+(y-b-v*t)**2<.23**2)return 0
    }
    if(distance<1.27||wall<.83)return .77
    const patch=.53+.36*Math.sin(1.43*x+.87*y)+.26*Math.cos(.42*x-1.12*y)
    return -Math.max(.12,patch)*T.MathUtils.smoothstep(wall,.52,2.8)
  }
  const start=scene.children.length
  groundScatter(scene,rock.geometry,{bounds:[0,-5,25,15],cover,density:11,
    grain:rock.material.map,lite:modest,seed:7439})
  for(const mesh of scene.children.slice(start))mesh.name='Summit '+mesh.name
}

// Tessellate the sides of the three authored summit ledges and six
// natural stacks. Retain their centre, height and the actual structural
// surfaces under the tower, including the west stair and door clearances.
export function stacks(site,scene,land,modest){
  if(site.id!=='tenby')return
  summitEdges(site,scene,modest)
  const pos=[],uv=[],tone=[],wear=[],index=[]
  const water=site.pool[1]
  const spacing=modest?.82:.49
  let seed=17063
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const {smoothstep,lerp}=T.MathUtils
  for(const [points,base,top,kind] of site.solids){
    if(kind!=='rock')continue
    const stack=top<0,n=points.length,bottom=Math.max(base,water-.7)
    const cx=points.reduce((x,v)=>x+v[0],0)/n,cy=points.reduce((y,v)=>y+v[1],0)/n
    const rim=[]
    for(let i=0;i<n;i++){
      const [x,y]=points[i],[a,b]=points[(i+1)%n]
      const count=Math.ceil(Math.hypot(a-x,b-y)/spacing)
      for(let j=0;j<count;j++){
        const u=lerp(x,a,j/count),v=lerp(y,b,j/count)
        const r=Math.hypot(u-cx,v-cy)
        const step=stack?1:Math.max(smoothstep(Math.abs(v-1.8),1,2.45),smoothstep(u,4.6,5.5))
        rim.push([u,v,(u-cx)/r,(v-cy)/r,step])
      }
    }
    const start=pos.length/3,rows=Math.max(3,Math.ceil((top-bottom)/spacing))
    const count=rim.length
    // The last ring folds back just under the flat stone above. Every
    // preceding row shares its vertices with the next, including the seam.
    for(let j=0;j<=rows+1;j++)for(let i=0;i<count;i++){
      const [x,y,nx,ny,step]=rim[i]
      const t=Math.min(1,j/rows),lip=j>rows
      const angle=i*2*Math.PI/count
      const large=.53+.22*Math.sin(4*angle+.37*top)+.25*Math.sin(7*angle+2*t)
      const split=.22*Math.cos(angle*13+top*.71)+.36*random()
      const lower=stack?1.33:1.76
      const extension=lip?-.125:.21+(1-t)*lower+.92*large+split
      const delta=step*(extension-(stack?.23:.48)*t)-.12*(1-step)
      const u=x+nx*delta,v=y+ny*delta
      const offset=lip?-.085:step*((stack?.81:.32)*(large-.25+split)+.17*(random()-.5))
      const z=lerp(bottom-.14,top,t)+offset
      const dry=smoothstep(z-water,.03,1.7)
      const tint=(.47+.51*dry)*(.61+.23*t+.31*large+.23*random())
      pos.push(u,z,-v);uv.push(u*.25,v*.25)
      tone.push(tint*.97,tint,tint*1.035)
      wear.push(0,1-dry)
      if(j>0){
        const a=start+(j-1)*count+i,b=start+(j-1)*count+(i+1)%count
        index.push(a,b,b+count,a,b+count,a+count)
      }
    }
  }
  if(!index.length)return
  const geometry=new T.BufferGeometry()
  for(const [key,values,dim] of [['position',pos,3],['uv',uv,2],['wear',wear,2],['color',tone,3]]){
    geometry.setAttribute(key,new T.Float32BufferAttribute(values,dim))
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const m=land.land.material,material=m.clone()
  material.onBeforeCompile=m.onBeforeCompile
  material.customProgramCacheKey=m.customProgramCacheKey
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name='Castle Hill ledges and sea stacks'
  scene.add(mesh)
  return mesh
}
