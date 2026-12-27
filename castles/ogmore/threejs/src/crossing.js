// A continuous finish across all the tread and bevel faces. Keep the
// positions, contact bake, shadows and number of material batches intact.
function limestone(m,water){
 m.customProgramCacheKey=()=> 'ewenny-worn'
 m.onBeforeCompile=s=>{
  s.uniforms.riverSurface={value:water.position}
  s.uniforms.riverTime=water.material.uniforms.time
  s.vertexShader='varying vec3 stoneP;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstoneP=position;')
  s.fragmentShader='varying vec3 stoneP; uniform vec3 riverSurface; uniform float riverTime;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    // Blend three views of the pitted rock scan in metres. A bevel
    // transitions from the crown onto either of the two upright axes.
    vec3 P=stoneP;
    vec3 ns=normalize(vNormal*mat3(viewMatrix));
    vec3 w=ns*ns;
    w=w*w/max(.001,dot(w,w));
    vec3 faceX=texture2D(map,vec2(P.z+.16*P.y,P.y-.14*P.z)*1.08).rgb;
    vec3 faceY=texture2D(map,vec2(P.x+.24*P.z,P.z-.24*P.x)*.87).rgb;
    vec3 faceZ=texture2D(map,vec2(P.x-.17*P.y,P.y+.14*P.x)*1.16).rgb;
    vec3 chips=w.x*faceX+w.y*faceY+w.z*faceZ;
    vec2 bank=vec2(.71*P.x+.68*P.z,P.y-.43*P.x+.47*P.z);
    float grains=texture2D(map,bank*3.65).g;
    float stain=texture2D(map,bank*vec2(.74,1.62)+.164).g;
    float pits=chips.g+.26*(grains-.32);
    float hollow=1.-smoothstep(.074,.27,pits);
    // Capillary rise at the foot. Splash reaches the rough edges
    // first and collects on the darker, recessed parts of the crown.
    float reach=.048*sin(5.6*bank.x)+.029*sin(15.4*bank.x+9.*stain);
    float level=P.y-riverSurface.y;
    float damp=level+.19*(pits-.29)+.27*(stain-.31)-reach;
    float runup=.008*sin(19.*bank.x-5.*riverTime+3.*stain);
    float line=1.-smoothstep(.006,.039,level+runup+.024*(grains-.28));
    // The stain stays at the normal waterline as the tide rises.
    float growth=(1.-smoothstep(.018,.137,damp+riverSurface.y-4.39))*smoothstep(.15,.43,stain+.06*hollow);
    float wetEdge=max(line,1.-smoothstep(.066,.172,damp-.026*hollow));
    float tread=smoothstep(.68,.99,ns.y);
    float wash=1.-smoothstep(.17,.34,damp+.18*(stain-.25));
    float film=max(wetEdge,.64*wash*(1.-.61*tread));
    vec3 rock=mix(chips,vec3(dot(chips,vec3(.26,.58,.16))),.66);
    vec3 tint=mix(vec3(.856,.925,1.032),vec3(1.08,.963,.85),smoothstep(.17,.53,stain));
    diffuseColor.rgb*=rock*tint*clamp(.47+.82*grains+.48*stain+.26*pits+.12*tread,.58,1.41);
    diffuseColor.rgb*=mix(1.,.63,hollow);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.398,.421),film);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.69,.25),growth);
    diffuseColor.rgb*=1.-.27*line;
   `).replace('#include <color_fragment>',`
    // The original faces carry different constant multipliers on each
    // tier. Keep their broad value range without a stripe at the bevel.
    diffuseColor.rgb*=mix(vec3(.85),vColor.rgb,.51);
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.86-.188*tread+.08*hollow,.258,max(wetEdge,.81*film));
   `).replace('#include <normal_fragment_maps>',`
    // Relief follows the same fissures even over the split UV charts.
    float ledge=.35*pits-.42*hollow+.12*grains;
    vec2 dr=vec2(dFdx(ledge),dFdy(ledge));
    vec2 px=vec2(length(dFdx(P)),length(dFdy(P)));
    vec2 slope=clamp(.0064*dr/max(px,vec2(.0025)),vec2(-.34),vec2(.34));
    normal=perturbNormalArb(-vViewPosition,normal,slope*(1.-.47*film),faceDirection);
   `).replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    // The open sky leaves a cool sheen along damp shoulders.
    vec3 sight=normalize(vViewPosition);
    float sky=dot(reflect(-sight,normal),viewMatrix[1].xyz);
    float grazing=1.-clamp(dot(normal,sight),0.,1.);
    reflectedLight.indirectSpecular+=vec3(.049,.065,.077)*film*(.21+1.67*grazing*grazing)*smoothstep(-.4,.33,sky);
   `)
 }
}

// A wet toe and a short standing wave where the river squeezes between
// the blocks. Reuse the water shader's five nearby stones, coordinates,
// wave and trail samples. No extra reflection or draw.
export function crossing(water){
 const stones=water.parent.children.find(o=>o.material?.name==='Ewenny stones')
 if(!stones)throw Error('Ewenny crossing missing')
 limestone(stones.material,water)
 const m=water.material,start=m.fragmentShader.indexOf('float front=length(')
 const end=m.fragmentShader.indexOf('float crest=sin(',start)
 if(start<0||end<0)throw Error('Crossing wake stage changed')
 m.fragmentShader=m.fragmentShader.slice(0,start)+`
   // Approximate the rounded, rectangular footprints in the local
   // stepping-stone axes instead of a circle around each centre.
   vec2 corner=vec2(span,dot(r,axis))/stone.zw;
   float wall=(length(corner*corner)-1.)*.185;
   float beat=sin(phase-7.2*d);
   float trim=abs(wall-.008-.017*beat);
   float rim=(1.-smoothstep(.007,.105,trim))*(1.-smoothstep(.01,.47,dx));
   float lip=(1.-smoothstep(.002,.055,trim))*(.72+.28*beat);
   border=max(border,lip*(.32+.68*rim));
   `+m.fragmentShader.slice(end)
 m.fragmentShader=m.fragmentShader.replace('float quiet=0.', 'float border=0.,quiet=0.')
  .replace('vec3 N=normalize(vec3(slope.x',`
   float exposed=nearDetail*(1.-smoothstep(.024,.298,tidalRise));
   float chute=jet*(1.-smoothstep(.28,1.44,abs(span)));
   float roll=clamp(train+chop.y*1.76,-1.,1.);
   slope+=exposed*(downstream*(.145*chute*roll+.108*border)+chop*(.39*chute+.22*border));
   vec3 N=normalize(vec3(slope.x`)
  .replace('outgoingLight=mix(outgoingLight,vec3(.79',`
   float broken=smoothstep(.37,.77,fine.b+.36*chop.y+.25*chop.x+.46*(swell.a-.5));
   float scud=border*(.065+.56*broken)+chute*(.034+.37*broken+.033*roll);
   froth+=exposed*energy*scud;
   outgoingLight=mix(outgoingLight,vec3(.79`)
}
