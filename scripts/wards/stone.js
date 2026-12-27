import * as T from 'three'
import {coursing} from './coursing.mjs'
import {archCourses} from './arch-courses.mjs'

// Keep Ogmore's scanned stone, relief, normal and wash layers together,
// but put the rain marks under the coping on each of these buildings.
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
        float spreading=texture2D(grainMap,vec2(.041*P.x-.054*P.z+.42,p.y*.048)).g;
        float runnel=texture2D(grainMap,vec2(p.x*.29+stain*.082,q.y*.037)).g;
        base=1.-smoothstep(-.67,1.84,masonryHeight.y+2.37*(stain-.31)+.61*(rough-.31)-.96*(run-.34));
      `)
      .replace('smoothstep(.199,.292,salt*.79+.22*rough)',`
        smoothstep(.336,.407,salt*.32+.1*rough+.29*stain+.18*spreading)`)
      .replace('vec2 stoneUV=vMapUv,patched=stoneUV*vec2(1.071,.954)+vec2(.406,.173);',`
        // Shift a run of masonry gently. Single-grain displacements can
        // double back on themselves, especially along a narrow reveal.
        vec2 distort=textureLod(grainMap,p*.054+q*.037,4.).rg-vec2(.55,.35);
        vec2 stoneUV=vMapUv+distort*vec2(.078,.051);
        // Keep the horizontal repeat integral at the last tower facet.
        // A world-space offset varies the second scan across a long wall.
        vec2 patched=stoneUV+vec2(.406+.046*p.x,.173+.072*stoneUV.y);`)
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
