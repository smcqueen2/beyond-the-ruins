import {surfaceHeight} from './land.js'
import * as T from 'three'
import mix from './stone.json'

// Each block has eight front vertices and eight four-vertex bevels.
// Separate pigment, tool marks and edge response from the geometry seed.
export function facingMaterial(object,tex,washStrength){
 const m=object.material,g=object.geometry
 const {position,color,uv}=g.attributes
 const layer=object.userData.option,weights=m.userData.weather[layer]
 if(position.count%40||weights?.length!==position.count/10)throw Error('Unexpected facing topology')
 // Two short vectors replace one float vector at the same GPU byte cost.
 // Joint distances come from the existing unfolded UVs, before any texture
 // repetition. Subtract the slope at each bed so it follows the course.
 const attr=new Int16Array(position.count*4),beds=new Int16Array(attr.length)
 const corners=[0,1,1,2,2,3,3,0]
 for(let start=0;start<position.count;start+=40){
  const seed=Math.sin((start/40+19)*37.177)*3321.61
  const type=seed-Math.floor(seed)
  const level=color.getX(start)
  const x=position.getX(start),z=position.getZ(start),h=position.getY(start)
  const dx=position.getX(start+1)-x,dz=position.getZ(start+1)-z
  // Project the shared weather map along the closest of two wall axes.
  // Negative ground encodes the second projection without another varying.
  const grade=(h<12?surfaceHeight(x,-z):5)
  const ground=Math.abs(.60181*dx+.79864*dz)<Math.abs(.79864*dx-.60181*dz)?-grade:grade
  const left=uv.getX(start+6),right=uv.getX(start+2)
  const lo=uv.getY(start),hi=uv.getY(start+5)
  const slopeLo=(uv.getY(start+1)-lo)/(uv.getX(start+1)-uv.getX(start))
  const slopeHi=(uv.getY(start+4)-hi)/(uv.getX(start+4)-uv.getX(start+5))
  for(let j=0;j<40;j++){
   const i=start+j,k=4*i,u=uv.getX(i),v=uv.getY(i)
   const vertex=j<8?j:(Math.floor((j-8)/4)+(j%4>=2?1:0))%8
   const bevel=j<8?100:j%4===0||j%4===3?92:24
   attr[k]=Math.round(type*10000)
   attr[k+1]=Math.round(level*10000)
   attr[k+2]=bevel*256+Math.round(255*weights[start/10+corners[vertex]])
   attr[k+3]=Math.round(ground*1000)
   beds[k]=Math.round((u-left)*m.scaleM*10000)
   beds[k+1]=Math.round((right-u)*m.scaleM*10000)
   beds[k+2]=Math.round((v-lo-slopeLo*(u-uv.getX(start)))*m.scaleM*10000)
   beds[k+3]=Math.round((hi-v+slopeHi*(u-uv.getX(start+5)))*m.scaleM*10000)
  }
 }
 delete m.userData.weather[layer]
 g.setAttribute('mineral',new T.BufferAttribute(attr,4))
 g.setAttribute('bedEdges',new T.BufferAttribute(beds,4))
 m.bumpMap=m.map;m.bumpScale=mix.bumpMetres
 m.customProgramCacheKey=()=> 'ogmore-split-faced'
 m.onBeforeCompile=s=>{
  s.uniforms.powder={value:tex['white_plaster_rough_01-Diffuse']}
  s.uniforms.striation={value:tex['old_stone_wall-Diffuse']}
  s.uniforms.washStrength=washStrength
  s.uniforms.baseStone={value:new T.Vector3(...mix.dry)}
  s.uniforms.shell={value:new T.Vector3(...mix.shell)}
  s.uniforms.mottling={value:mix.mottling}
  // In a distant view a bevel can cover only a single MSAA sample.
  // Interpolate inside that sample's triangle. Extrapolating the lip
  // weight to the pixel centre otherwise throws white flecks in shade.
  const varying='centroid varying vec4 stoneP,minerals,edgeMetres;\n'
  s.vertexShader='attribute vec4 mineral,bedEdges;\n'+varying+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   stoneP=vec4(position,mod(mineral.z,256.)/255.);
   minerals=vec4(mineral.xy*.0001,floor(mineral.z/256.)*.01,mineral.w*.001);
   edgeMetres=bedEdges*.0001;
  `)
  s.fragmentShader=varying+'uniform sampler2D powder,striation; uniform float washStrength,mottling; uniform vec3 baseStone,shell;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec2 loc=vec2(dot(stoneP.xz,minerals.w>0.?vec2(.60181,.79864):vec2(.79864,-.60181)),stoneP.y);
   float origin=minerals.x;
   float bevel=minerals.z;
   vec3 mineralMap=texture2D(map,vMapUv).rgb;
   float cleft=dot(mineralMap,vec3(.24,.67,.09));
   float flint=texture2D(map,loc*.33+.18).b;
   float pore=texture2D(powder,vMapUv*2.76).r;
   float strata=texture2D(map,loc*vec2(.064,.215)).g;
   float rivulet=texture2D(map,loc*vec2(1.51,.103)+.27).g;
   float beds=smoothstep(.11,.54,strata*.61+flint*.31+.18*rivulet);
   float localSun=smoothstep(.11,.49,cleft+.08*pore);
   vec3 pigment=mix(baseStone,shell,smoothstep(.04,.99,origin));
   pigment*=mix(vec3(.78,.82,.87),vec3(1.09,1.02,.93),beds);
   float vein=texture2D(striation,loc*vec2(.32,.53)+mineralMap.rb*.16).r;
   float hardness=clamp(.81+mottling*(cleft-.27)+.57*(pore-.26)+.08*(minerals.y-.93)+.73*(vein-.25),.39,1.6);
   float slurry=smoothstep(.35,.63,.55*pore+.52*cleft+.36*flint+.12*origin+.12*vein);
   float runOff=stoneP.w*(.22+.78*smoothstep(.26,.53,rivulet+.12*flint));
   float wash=washStrength*slurry*.67*(1.-.63*runOff);
   vec3 chalk=mix(pigment*hardness,vec3(.53,.466,.36)*(.62+.72*pore),wash);
   // Recesses catch lime. Break up the straight bed with worn chips and
   // let the subpixel seam fade as the face recedes.
   float joint=min(min(edgeMetres.x,edgeMetres.y),min(edgeMetres.z,edgeMetres.w));
   float pixel=max(.0009,fwidth(joint));
   float worn=.039*(cleft-.34)+.036*(pore-.17)+.024*(vein-.21);
   float width=.005+.006*flint+.003*origin;
   float lip=1.-smoothstep(width-.003-pixel,width+.002+pixel,joint+worn);
   lip*=1.-smoothstep(.009,.038,pixel);
   float filling=max(lip,.83*(1.-bevel));
   vec3 lime=vec3(.304,.275,.226)*(.54+.84*pore+.21*flint);
   chalk=mix(chalk,lime,.82*filling);
   chalk*=mix(1.,.63+.38*bevel,filling);
   float groundDist=stoneP.y-abs(minerals.w);
   float damp=1.-smoothstep(.035,1.18,groundDist+.60*(vein-.23)+.33*(flint-.26));
   float moss=damp*smoothstep(.31,.62,.68*strata+.57*flint+.31*pore+.16*filling);
   chalk*=mix(vec3(1.),vec3(.54,.57,.55),damp);
   chalk*=mix(vec3(1.),vec3(.61,.93,.41),moss);
   chalk*=mix(vec3(1.),vec3(.56,.59,.54),runOff);
   diffuseColor.rgb*=chalk*mix(.82,1.,bevel)/mix(1.,minerals.y,.75);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.94-.18*localSun+.095*filling-.19*runOff-.17*damp,.53,1.);
   roughnessFactor=mix(roughnessFactor,.96,max(moss,wash));
  `).replace('#include <normal_fragment_maps>',`
   // The same height field shades the chips, shallow lime and rock.
   // Gradients have physical units. Limit the tilt across grazing bevels.
   // Keep the differentiated height independent of the screen-space
   // antialiasing above. Nested derivatives are undefined in GLSL.
   float chip=1.-smoothstep(width-.004,width+.003,joint+worn);
   float height=bumpScale*mix(.16*cleft+.05*vein,.05*pore-.083,chip);
   // Round the face into the existing bevel. Follow the chipped edge,
   // letting hard veins stand proud of the surrounding softer rock.
   // Differentiate the smooth roll analytically. Taking screen differences
   // of the grit here leaves bright pairs of pixels along the bed.
   float acrossBed=clamp((joint+.24*worn-width)/.026,0.,1.);
   float edgeRise=6.*acrossBed*(1.-acrossBed);
   float splitRock=bevel*(1.-.72*wash)*(1.-.68*moss);
   float rounding=bumpScale/.026*edgeRise*splitRock*clamp(.16-.12*vein,.085,.16);
   float visibleEdge=1.-smoothstep(.008,.035,pixel);
   vec2 slope=vec2(dFdx(height),dFdy(height))+visibleEdge*rounding*vec2(dFdx(joint),dFdy(joint));
   vec2 relief=slope/max(vec2(.0015),vec2(length(dFdx(stoneP.xyz)),length(dFdy(stoneP.xyz))));
   normal=perturbNormalArb(-vViewPosition,normal,clamp(relief,-.32,.32)*bevel*(1.-.54*wash-.29*moss),faceDirection);
   // Let the upper lip catch the sky and shade the underside, including
   // in open shade. At distance leave that job to the geometric bevel.
   float bedSky=dot(normal-nonPerturbedNormal,viewMatrix[1].xyz);
   diffuseColor.rgb*=1.+visibleEdge*splitRock*(1.-acrossBed)*(clamp(.56*bedSky,-.18,.16)-.08);
  `)
 }
}
// All triangles of a stone stay in the same spatial cell. The cells share
// vertex buffers, texture and illumination. Only their index lists differ.
export function clusterFacing(scene){
 const stats=scene.userData.masonry={stones:0,cells:0,triangles:0}
 for(const o of [...scene.children]){
  if(o.material?.name!=='Ogmore trial facing')continue
  const g=o.geometry,p=g.attributes.position,I=g.index.array
  if(I.length!==p.count/40*66)throw Error('Invalid masonry indices')
  const parts=new Map(),v=new T.Vector3()
  for(let j=0;j<p.count;j+=40){
   v.fromBufferAttribute(p,j)
   const key=Math.floor((v.x+6)/14)+Math.floor((v.z+4)/14)*64+Math.floor((v.y-3)/12)*4096
   if(!parts.has(key))parts.set(key,{box:new T.Box3(),starts:[]})
   const part=parts.get(key)
   part.starts.push(j/40*66)
   for(let k=0;k<8;k++)part.box.expandByPoint(v.fromBufferAttribute(p,j+k))
  }
  stats.stones+=p.count/40;stats.triangles+=I.length/3
  scene.remove(o)
  for(const {box,starts} of parts.values()){
   const sub=new T.BufferGeometry(),ix=new Uint32Array(starts.length*66)
   for(const [key,buffer] of Object.entries(g.attributes))sub.setAttribute(key,buffer)
   starts.forEach((offset,j)=>ix.set(I.subarray(offset,offset+66),j*66))
   sub.setIndex(new T.BufferAttribute(ix,1))
   sub.boundingBox=box.expandByScalar(.095)
   sub.boundingSphere=box.getBoundingSphere(new T.Sphere())
   const piece=new T.Mesh(sub,o.material)
   piece.name='Facing '+(++stats.cells)
   piece.userData.option=o.userData.option
   piece.castShadow=piece.receiveShadow=true
   scene.add(piece)
  }
 }
}
