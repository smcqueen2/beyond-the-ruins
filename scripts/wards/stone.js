import * as T from 'three'
import {coursing} from './coursing.mjs'
import {archCourses} from './arch-courses.mjs'

// Reuse Ogmore's scan and its parallax correction. Weather each wall from
// its own coping and foot, then carry one blend through relief, colour and
// tangent normals so a recessed joint never cuts across a different stone.
function masonry(m){
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-courses'
  m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.vertexShader='attribute vec2 exposureM; varying vec2 masonryHeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nmasonryHeight=exposureM;')
    shader.fragmentShader='varying vec2 masonryHeight;\n'+shader.fragmentShader
      .replace('float edge=min(abs(P.y-17.48),abs(P.y-13.37));',`
        float edge=masonryHeight.x;
        float grainMip=textureSize(grainMap,0).x>1024?6.:5.;
        float spreading=textureLod(grainMap,vec2(.041*P.x-.054*P.z+.42,p.y*.048),grainMip).g;
        float runnel=texture2D(grainMap,vec2(p.x*.29+stain*.082,q.y*.037)).g;
        base=1.-smoothstep(-.67,1.84,masonryHeight.y+2.37*(stain-.31)+.61*(rough-.31)-.96*(run-.34));
      `)
      // Use a 32-texel level of the existing grain scan. Shift entire runs
      // gently with the course height, even where it turns over a vault.
      // At the last tower facet both U coordinates still differ from the
      // first by exactly the original integer number of repeats.
      .replace('float areaMix=smoothstep(.199,.292,salt*.79+.22*rough);',`
        float courseHeight=2.98*vMapUv.y;
        vec2 sweep=vec2(.058*P.x+.026*P.z-.021*courseHeight,.054*P.z-.022*P.x+.071*courseHeight);
        vec2 grain=textureLod(grainMap,sweep,grainMip).rg;`)
      .replace('vec2 stoneUV=vMapUv,patched=stoneUV*vec2(1.071,.954)+vec2(.406,.173);',`
        vec2 runShift=(grain-vec2(.56,.342))*vec2(.20,.12);
        vec2 stoneUV=vMapUv+runShift;
        vec2 patched=vMapUv+vec2(.406+.046*p.x,.173+.072*vMapUv.y)-runShift;`)
      // Let protruding stones win at the transition. The two broad grain
      // fields have the same mean. Centre finer grain on its linear mean
      // too, so it stops biasing the blend as the camera pulls away.
      .replace('vec3 relief=mix(texture2D(reliefMap,stoneUV).rgb,texture2D(reliefMap,patched).rgb,areaMix);',`
        vec3 leftBed=texture2D(reliefMap,stoneUV).rgb;
        vec3 rightBed=texture2D(reliefMap,patched).rgb;
        float areaMix=smoothstep(-.023,.023,spreading-grain.g+.125*(rightBed.r-leftBed.r)+.17*(salt-.56)+.05*(rough-.342));
        vec3 relief=mix(leftBed,rightBed,areaMix);`)
      .replace('washStrength*.39','washStrength*.30')
      .replace('#include <color_fragment>',`
        // Mineral colour varies over several courses. Dissolved lime runs
        // across the faces, with a cooler wet layer beneath overhangs.
        float dry=smoothstep(.27,.66,spreading+.21*stain+.1*salt);
        float cut=smoothstep(.33,.59,.67*runnel+.47*run+.14*salt);
        float bleed=(1.-smoothstep(.09,3.8,edge))*(.14+.86*cut);
        float damp=max(bleed,.28*base);
        vec3 mineral=mix(vec3(.74,.82,.90),vec3(1.12,1.065,1.02),dry);
        diffuseColor.rgb*=mineral*mix(vec3(1.),vec3(.63,.69,.71),damp);
        float crust=smoothstep(.41,.62,.67*spreading+.25*salt+.41*stain);
        diffuseColor.rgb*=1.+vec3(.093,.106,.13)*crust*(1.-.53*seam);
        diffuseColor.rgb*=mix(.88,1.09,smoothstep(.08,.31,laid.g));
        diffuseColor.rgb*=mix(vec3(.83,.99,1.18),vec3(1.),.42+.57*flake);
        float nearStone=1.-smoothstep(13.,42.,length(vViewPosition));
        float cavities=.88*(ledge.g-.86)+.18*(flake-.5);
        diffuseColor.rgb*=1.+clamp(cavities,-.25,.17)*nearStone*(1.-wash);
        #include <color_fragment>
      `)
      .replace('#include <metalnessmap_fragment>',`
        roughnessFactor=max(.54,roughnessFactor-.093*damp);
        #include <metalnessmap_fragment>
      `)
  }
}

// This slot represents gravel in the shared wards, but pottery at Ogmore.
// Use the same aggregate and earth colours as the approaches. A plan-space
// projection keeps the pebbles aligned over adjoining floor triangles.
function gravel(m,tex){
  m.bumpMap=null
  m.roughness=.93
  m.color.setHex(0xcfdcd5)
  m.customProgramCacheKey=()=> 'passage-gravel'
  m.onBeforeCompile=s=>{
    s.uniforms.rockGrit={value:tex['rock_pitted_mossy-Diffuse']}
    s.fragmentShader='uniform sampler2D rockGrit;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 place=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec2 gritUV=place.xz+vec2(.71,-.61)*place.y;
        vec3 dust=texture2D(map,gritUV*.36).rgb;
        vec3 scatter=texture2D(map,gritUV*.132).rgb;
        vec3 chip=texture2D(rockGrit,gritUV*.81).rgb;
        vec3 worn=mix(dust,scatter,.19)*vec3(.92,1.15,1.13);
        worn=mix(worn,chip*vec3(.39,.47,.56),.27);
        diffuseColor.rgb*=worn*(.78+.58*smoothstep(.055,.37,scatter.g+.31*chip.r));
      `)
      .replace('#include <normal_fragment_maps>',
        T.ShaderChunk.normal_fragment_maps.replaceAll('vNormalMapUv','(gritUV*.36)'))
  }
}

export function stonework(site,model,tex){
  const done=new Set()
  for(const {geometry:g,material:m} of model){
    if(m.surfaceId===0){
      const {weather}=coursing(site,g,m.scaleM)
      archCourses(site,g,m.scaleM,weather)
      g.setAttribute('exposureM',new T.BufferAttribute(weather,2))
      if(!done.has(m))masonry(m)
    }
    if(m.surfaceId===21&&!done.has(m))gravel(m,tex)
    done.add(m)
  }
}
