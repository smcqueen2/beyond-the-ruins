// Use the same skyline sample as the depth pass. The tops of broken
// walls hold more moisture than exposed faces. Pale patches also cling
// to the raised grain on dry stone. All of this fades during restoration.
export function lichen(source){
  return source.replace('if(restored<1.){','float belowLip=0.; if(restored<1.){')
    .replace('if(ruinPoint.y>mix','belowLip=crest-ruinPoint.y; if(ruinPoint.y>mix')
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      float mossCover=0.;
      if(restored<1.){
        float age=1.-smoothstep(.02,.61,restored);
        vec3 facing=N*mat3(viewMatrix);
        // Two oblique cuts through the same grain as the wall. Avoid
        // seams at the corners and carry the patches onto the cap.
        vec2 a=vec2(.89*P.x-.56*P.z,P.y+.43*P.x+.41*P.z);
        vec2 b=vec2(.49*P.x+.81*P.z,P.y-.47*P.x+.36*P.z);
        vec3 speck=texture2D(grainMap,.73*b+vec2(rough,stain)*.133).rgb;
        vec3 patchy=texture2D(grainMap,.145*a+.079*speck.rg).rgb;
        float coarse=3.1*(patchy.r-.56)+2.5*(stain-.34)+1.1*(run-.34);
        float flecks=2.4*(speck.g-.34)+2.6*(rough-.34)+.38*(flake-.5);
        float upper=1.-smoothstep(.05,1.27,belowLip+.39*coarse+.23*flecks);
        float dampRock=max(upper,.67*base);
        float exposure=.52*max(0.,facing.y)-.17*facing.z;
        float width=.19+.39*min(1.,fwidth(flecks));
        float colonies=.71*coarse-.27*flecks+.26*seam+exposure+.91*dampRock;
        mossCover=age*smoothstep(.79-width,1.17+width,colonies);
        float cushion=clamp(.78+.51*flecks+.46*(speck.r-.49),.28,1.38);
        vec3 moss=mix(vec3(.057,.079,.026),vec3(.145,.158,.046),smoothstep(.25,.51,stain));
        vec3 stone=diffuseColor.rgb*mix(vec3(1.),vec3(.64,.72,.56),age*dampRock);
        float margin=.68*flecks-.51*coarse+.24*(salt-.56)+.33*flake;
        float pale=smoothstep(.59-width*.69,.78+width*.48,margin);
        vec3 ochre=mix(vec3(.35,.361,.23),vec3(.286,.227,.112),smoothstep(.16,.26,speck.b));
        stone=mix(stone,ochre,.49*age*pale*(1.-.68*seam));
        diffuseColor.rgb=mix(stone,moss*cushion,.72*mossCover);
      }
    `)
    .replace('#include <metalnessmap_fragment>',`
      roughnessFactor=mix(roughnessFactor,.97,mossCover);
      #include <metalnessmap_fragment>
    `)
    .replace('#include <clearcoat_normal_fragment_begin>',`
      // A soft cushion fills the small pits without changing the cut or
      // the authored corners. Follow the same phase as the colour mask.
      normal=normalize(mix(normal,nonPerturbedNormal,.39*mossCover));
      #include <clearcoat_normal_fragment_begin>
    `)
}
