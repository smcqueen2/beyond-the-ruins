import {lichen} from './lichen.js'
import * as T from 'three'
import {brokenCrowns} from './broken-crowns.js'
import {plinths} from './plinths.js'
import {supportedEdges} from './supported-edges.js'
import {approach} from './approach.js'
import {skyline} from './skyline.js'
import {standing} from './stone-contact.js'
import {wellFrames} from './wells.js'

// Use the original geometry, including openings and moving parts. Only
// masonry survives. Timber, fittings and roofs rise separately from below.
function reveal(material,stone,uniforms){
  const prior=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-entrance-'+stone
  material.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    // On a nearly edge-on arch, a covered MSAA sample can fall in a
    // pixel whose centre lies several metres outside the prism in plan.
    // Read the cut at a covered point in the same face in both passes.
    shader.vertexShader='centroid varying vec3 ruinPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      ruinPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader=`
      uniform float restored,ruinExtent,upperLimit,lowerLimit;
      uniform highp sampler2D skyline;
      centroid varying vec3 ruinPoint;
    `+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(restored<1.){
        float crest=lowerLimit;
        ${stone?`
          vec2 p=vec2(ruinPoint.x,-ruinPoint.z);
          crest=texture2D(skyline,.5+.5*p/ruinExtent).r*42.5-10.;
          vec2 course=floor(p*2.05);
          float chip=fract(sin(dot(mod(course,97.),vec2(21.27,37.19)))*1371.);
          float scale=.105*smoothstep(.0,.64,abs(crest));
          crest+=floor(3.*chip+1.17*sin(p.x*1.32+p.y*.96)+.83*sin(p.y*1.8-p.x*.62)-1.)*scale;
        `:''}
        if(ruinPoint.y>mix(crest,upperLimit,restored))discard;
      }
    `)
    // The broken crown stays damp and catches lichen. Use the same cut
    // as the shadow pass so the crownDamp follows the actual exposed stones.
    if(stone&&material.isMeshStandardMaterial&&material.surfaceId===0&&shader.uniforms.grainMap){
      shader.fragmentShader=lichen(shader.fragmentShader)
    }else if(stone&&material.isMeshStandardMaterial)shader.fragmentShader=shader.fragmentShader
      .replace('if(restored<1.){','float crownDamp=0.; if(restored<1.){')
      .replace('if(ruinPoint.y>mix',`
        float fleck=fract(sin(dot(floor(ruinPoint*18.),vec3(1.56,3.47,4.02)))*583.14);
        crownDamp=(1.-smoothstep(.03,.83,crest-ruinPoint.y+.29*fleck))*(1.-restored)*(.62+.38*fleck);
        if(ruinPoint.y>mix`)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.62,.27),crownDamp);
      `)
  }
}

export function restoration(site,scene,model,request,reduced,modest){
  const {entrance}=site,extent=Math.max(...site.radius)+20
  const bounds=new T.Box3()
  for(const mesh of model)bounds.union(mesh.geometry.boundingBox)
  const phase={value:1},uniforms={
    restored:phase,ruinExtent:{value:extent},skyline:{value:skyline(entrance,extent)},
    lowerLimit:{value:Math.min(-1,bounds.min.y-.1)},upperLimit:{value:bounds.max.y+.2}
  }
  const depth=[false,true].map(stone=>{
    const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    reveal(m,stone,uniforms)
    return m
  })
  const assigned=new Set(),fittings=[],walls=[]
  for(const mesh of model.concat(wellFrames(site,scene,model))){
    const m=mesh.material
    // Surface numbers are assigned in construct() and masonry.prepare().
    // At Tenby every rock face belongs to the hill or sea stacks. Clipping
    // the hill to the ruin height removes the ground under the lookout.
    if(site.id==='tenby'&&m.surfaceId===20)continue
    const stone=[0,1,11,12,13,14,19,20,21].includes(m.surfaceId)
    if(stone&&!mesh.userData.option)walls.push(mesh)
    if(!stone&&mesh.visible)fittings.push(mesh)
    if(!assigned.has(m)){reveal(m,stone,uniforms);assigned.add(m)}
    mesh.customDepthMaterial=depth[+stone]
  }
  plinths(site,model)
  const edges=supportedEdges(site,model)
  const modern=approach(site,scene,modest)
  const crowns=brokenCrowns(site,scene,model,uniforms,modest,edges)
  const timeline=document.getElementById('timeline'),year=document.getElementById('year')
  const now=new Date().getFullYear()
  let job=0
  function paint(t,era){
    // At exactly zero, the reveal clips every non-masonry fragment
    // below the model. Skip those draws in all passes. Restore them
    // before the first rising course, including a reversed comparison.
    if((phase.value===0)!==(t===0))for(const mesh of fittings)mesh.visible=t!==0
    phase.value=t
    modern(t)
    crowns(t)
    document.body.dataset.era=era
    timeline.style.setProperty('--turn',-4*t+'turn')
    year.textContent=t===1?'c. '+entrance.year:era==='ruin'?'Present day':Math.round(now+(entrance.year-now)*t)
    request()
  }
  function reset(ruin=false){
    cancelAnimationFrame(job)
    job=0
    paint(ruin?0:1,ruin?'ruin':'castle')
  }
  function restore(done){
    if(job||phase.value!==0)return
    if(reduced){reset();done();return}
    const start=performance.now()
    function tick(at){
      const t=Math.max(0,(at-start)/4200)
      if(t>=1){reset();done();return}
      paint(t*t*(3-2*t),'building')
      job=requestAnimationFrame(tick)
    }
    tick(start)
  }
  function compare(t,settled){
    paint(t,settled?(t?'castle':'ruin'):'building')
  }
  const survival={map:uniforms.skyline.value,extent,limit:edges?.crest,phase}
  const crest=standing(survival)
  // The shader clips the same triangles in both eras. Use its underlying
  // skyline and supported-edge limits, omitting the decorative chips.
  function standingWall(mesh,p,vertex){
    if(mesh.material.clippingPlanes?.[0]?.distanceToPoint(p)<0)return false
    if(phase.value===1)return true
    const code=mesh.geometry.attributes.edgeCode?.getX(vertex)
    let h=crest(code===2?p.x-edges.bay:p.x,-p.z)
    if(code===1)h=Math.min(h,edges.crest)
    if(code===3)h=uniforms.lowerLimit.value
    if(code>=4)h=Math.min(h,(code-4)/6)
    return p.y<=T.MathUtils.lerp(h,uniforms.upperLimit.value,phase.value)
  }
  return {reset,restore,compare,survival,walls,standingWall,get whole(){return phase.value===1},
    // Bring the enclosed-room lighting in gradually as the roofs return.
    get shade(){return T.MathUtils.smoothstep(phase.value,.56,1)}}
}
