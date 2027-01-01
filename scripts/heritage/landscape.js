// Use the existing grass scan at the scale of individual leaves, small
// patches and broad sweeps of pasture. Use the same world-space projection
// where grass returns through an authored path, including at a turn.
export const pasture = /* glsl */ `
  vec2 swath = mat2(.84,-.54,.54,.84)*patchPos;
  // Warp the larger repeats along the existing swathes of heath.
  // Fade their fine stems before distant slopes reveal a diagonal grid.
  swath += vec2(13.*heath,8.*mottling);
  float mip = log2(max(.05,pixelSize)*98.);
  float longGrass = textureLod(turf,swath*vec2(.013,.008),max(4.,mip-3.)).r;
  float stem = textureLod(turf,patchPos*.089+swath*.019,max(3.,mip)).g;
  float growth = smoothstep(.19,.48,longGrass+.31*(stem-.23)+.068*(tuft-.5));
  vec3 coverTint = mix(vec3(.46,.74,.8),vec3(1.16,1.09,.98),growth);
  coverTint *= mix(.81,1.15,smoothstep(.13,.32,stem));
  coverTint = mix(coverTint,vec3(.83,.93,.89),smoothstep(.21,1.22,pixelSize));
  vec2 grassUv = patchPos/3.;
  vec3 green = texture2D(turf,grassUv).rgb;
  vec3 blades = texture2D(turf,grassUv.yx*vec2(-1.,1.)*1.61+.29).rgb;
  green = mix(green,blades,.76*smoothstep(.1,.86,sweep))*fieldTint*coverTint*vec3(.71,.72,.75);
  // Low light catches the dry ends of the sward. Break the smooth wash
  // at the scale of hand-sized clumps, fading to the hill colour in the
  // distance. Use the same variation at the frayed edges of paths.
  float stubble = .44*fine+.27*tuft+.29*grainNoise(patchPos*8.7);
  float closeCover = 1.-smoothstep(.12,.61,pixelSize);
  green *= mix(vec3(1.),mix(vec3(.48,.57,.64),vec3(1.46,1.27,.93),
    smoothstep(.24,.78,stubble)),closeCover);
  // Keep the turf in the shadow of a wall grounded where the direct
  // light just clears it. The same sky field follows the era slider.
  #ifdef CASTLE_SKY
    green *= 1.-.24*smoothstep(.28,.88,shade)*(.73+.54*tuft);
  #endif
`

// Bend the beds around the slope in world space. One geological motif
// would be misleading across 21 sites, so the palette, scale and coverage
// follow the actual slope, the rock scan and the site's own turf.
export const strata = /* glsl */ `
  // Avoid pulling lawn textures up an escarpment. Preserve the direction
  // of each face across the projection blend. Never use grass normals to
  // decide whether this is rock.
  vec3 bankNormal = normalize(vNormal) * mat3(viewMatrix);
  vec3 slope = abs(bankNormal);
  float breakup = .39*(sweep-.5)+.26*(tuft-.5)+.13*(fine-.5);
  float rockCover = smoothstep(.072,.395,1.-slope.y + breakup*min(1.,9.*(1.-slope.y)));
  float reach = grainNoise(worldPos.xz*.042+vec2(4.15,-2.98));
  float crest = worldPos.y+.063*worldPos.x-.148*worldPos.z
    +1.92*reach+.46*sweep+.125*tuft;
  vec2 yz = vec2(worldPos.z,crest), xy = vec2(worldPos.x,crest);
  float projection = smoothstep(.18,.86,slope.x);
  vec3 face = mix(texture2D(scarp,xy*.21).rgb,texture2D(scarp,yz*.21).rgb,projection);
  float grit = dot(face,vec3(.24,.62,.14));
  float tilt = .29*grit + .068*fine;
  // Interrupt long bands on steep cuts, including the triangular sides
  // of made banks. Work across the face even when its plan area is zero.
  vec2 section = vec2(.73*worldPos.x-.61*worldPos.z,worldPos.y);
  float seam = grainNoise(section*vec2(.74,.32)+tilt);
  float broad = crest*.62 + tilt + .73*grainNoise(vec2(.27*worldPos.y,.09*worldPos.z+.14*worldPos.x))
    +.39*smoothstep(.32,.55,seam);
  float band = fract(broad);
  float joint = smoothstep(.66,.96,band)*(1.-smoothstep(.975,1.,band));
  float lip = 1.-smoothstep(.02,.24,band);
  float ridge = grainNoise(vec2(crest*2.45+tilt+1.04*sweep, .29*worldPos.x+.23*worldPos.z));
  float end = grainNoise(vec2(.63*(worldPos.x-worldPos.z)+.31*tuft,.28*crest));
  float depth = 1.-smoothstep(.03,.66,fwidth(broad));
  float fracture = smoothstep(.35,.74,end+.34*(grit-.32));
  float split = (1.-smoothstep(.006,.055,abs(end-.41)))*smoothstep(.28,.67,sweep);
  float exposed = smoothstep(.29,.73,.38*end+.29*sweep+.18*reach+.23*seam);
  fracture *= exposed;
  float shelf = depth * ((.39*joint-.26*lip)*fracture+.44*split+.53*(ridge-.5)*exposed+.32*(seam-.5));
  vec3 ledge = mix(vec3(grit),face,.17)*mix(vec3(.27,.34,.39),vec3(.69,.67,.61),reach);
  ledge *= (.25+.57*sweep+.35*tuft+.14*mottling) * (1.-shelf);
  // A broken shoulder of soil, flecked with the same chips as the rock.
  // Moss prefers fine, sheltered pockets and stops at the sheer faces.
  float pocket = .41*ridge+.28*tuft+.25*(1.-sweep)+.16*split+.18*joint*fracture;
  float moss = smoothstep(.17,.79,bankNormal.y)*smoothstep(.42,.68,pocket-.26*(grit-.3));
  float crumble = .39*(ridge-.5)+.23*(fine-.5)+.62*(grit-.3);
  float shoulder = 4.*rockCover*(1.-rockCover)*depth;
  rockCover = clamp(rockCover+shoulder*crumble,0.,1.);
  vec3 soil = vec3(.136,.088,.05)*(.37+1.43*grit+.49*tuft);
  ledge = mix(ledge,soil,.57*shoulder);
  vec3 carpet = vec3(.061,.081,.025)*(.41+1.29*grit+.64*fine);
  ledge = mix(ledge,carpet,.73*moss);
  float gritHeight = .066*ridge*exposed-.027*joint*fracture+.018*moss+.064*seam;
  layer.rgb = mix(layer.rgb,ledge/max(diffuseColor.rgb,vec3(.01)),rockCover);
`

// The faces of separate rock pieces can be nearly vertical. Use their
// scanned detail for relief and connect adjacent pieces across UV seams
// with a broken, world-space grain. Keep flat slabs and paving unchanged.
export const cutBank = /* glsl */ `
  vec3 axis = abs(normalize(vNormal)*mat3(viewMatrix));
  float rockCover = 1.-smoothstep(.43,.87,axis.y);
  float depth = 1.-smoothstep(.11,.58,length(fwidth(worldPos)));
  float grit = dot(layer.rgb,vec3(.24,.62,.14));
  vec2 section = vec2(worldPos.x-.81*worldPos.z,worldPos.y+.17*worldPos.z);
  float seam = grainNoise(section*vec2(1.18,.56)+.24*grit);
  float split = 1.-smoothstep(.012,.085,abs(seam-.49));
  float ledge = grainNoise(vec2(section.x*.56,section.y*3.13+seam+.35*grit));
  float gritHeight = .057*ledge-.045*split*ledge+.091*seam;
  layer.rgb *= 1.+rockCover*depth*(.53*(ledge-.5)+.36*(seam-.5)-.49*split*ledge);
`

// Derive the relief of the slope from the same height variations as the
// diffuse surface. Clamp the deflection along the skyline at grazing angles.
export const outcropNormal = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 along = -dFdx(vViewPosition), rise = -dFdy(vViewPosition);
  vec3 uFace = cross(rise,nonPerturbedNormal), vFace = cross(nonPerturbedNormal,along);
  float footprint = dot(along,uFace);
  // Fade the fine gradient after differentiation. The footprint already
  // contains fwidth and must stay outside the height derivatives.
  vec2 heights = vec2(grit,gritHeight), weights = vec2(.073,depth);
  vec3 relief = (dot(dFdx(heights),weights)*uFace+dot(dFdy(heights),weights)*vFace)
                *sign(footprint)/max(abs(footprint),1.e-7);
  vec3 weathered = normalize(nonPerturbedNormal - clamp(relief,vec3(-.43),vec3(.43)));
  normal = normalize(mix(normal,weathered,rockCover));
`
