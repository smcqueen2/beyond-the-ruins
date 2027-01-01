// The three individual sites share the leafy grass scan. Follow each
// site's own wear mask and keep the wettest wheel runs open. The soil
// atlas supplies both the clods and the hollows under the grass roots.
export function turfMargin(lite){
 return {key:lite?'-turf-lite':'-turf',shader:`
     float sodFootprint=max(dot(earthDx,earthDx),dot(earthDy,earthDy));
     float sodFocus=1.-smoothstep(.0016,.04,sodFootprint);
     ${lite?`
     // The small viewer can reuse the existing fields without a lookup.
     float sodBlade=clamp(2.1*(tintB.g-.37)+.63*(rise-.5),-.52,.56);
     float sodPatch=clamp(.5+1.9*wash-.97*basin,0.,1.);`:`
     // A second scale puts individual tips over the root bed as the
     // view lowers. Keep both texture footprints tied to world metres.
     vec2 sodUV=turn*e+.24*sway;
     vec2 sodRay=.023*nearBed*eye.xz/max(.38,dot(eye,earthBase));
     float sodField=textureGrad(map,sodUV*.092,turn*earthDx*.092,turn*earthDy*.092).g;
     vec2 sodTile=(sodUV+turn*sodRay)*vec2(.63,-.48);
     float sodLeaf=textureGrad(map,sodTile,turn*earthDx*vec2(.63,-.48),turn*earthDy*vec2(.63,-.48)).g;
     float sodBlade=clamp(4.1*(sodLeaf-.226),-.52,.56);
     float sodPatch=clamp(.5+3.6*(sodField-.226)+.91*wash-.87*basin,0.,1.);`}
     // Break up a soft blend only where the two surfaces meet. Leave
     // continuous turf, fully worn soil and the centre of a rut intact.
     float sodEdge=4.*tread*(1.-tread)*(1.-earthRut);
     float sodBreak=.37*(.5-sodPatch)+sodFocus*(.71*(rise-.5)-.48*sodBlade);
     tread=mix(tread,smoothstep(.13,.87,tread+sodBreak),sodEdge);
     float sodLip=4.*tread*(1.-tread)*sodEdge;
     vec3 sodColour=mix(vec3(.61,.81,.76),vec3(1.24,1.12,.93),sodPatch);
     sodColour*=1.+.59*sodBlade*sodFocus;
     vec3 sodLight=mix(vec3(1.),sodColour,1.-tread)*(1.-.39*sodLip);
     // The raised edge faces into the path. Convert screen differences
     // to a bounded world slope, then to the soil atlas's flipped V.
     vec2 sodFall=sodStep.x*earthDy-sodStep.y*earthDx;
     float sodArea=earthDx.x*earthDy.y-earthDx.y*earthDy.x;
     float sodScale=inversesqrt(dot(sodFall,sodFall)+64.*sodArea*sodArea+1e-16);
     tilt+=.17*sodLip*sodFocus*sign(sodArea)*sodFall.yx*sodScale;
 `}
}
