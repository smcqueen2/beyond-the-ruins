import * as T from "three";
import plan from "./Layout.json";
import { surfaceHeight } from "./ground.js";

// Each slate has four vertices on the broad face, then four on the thin
// exposed tail. Measure the pitch from the foot of that tail to the head
// of the tile. The upper vertices keep a zero marker. This display-only
// byte leaves the original normals available for close inspection.
export function slatePitch(geometry) {
  const p=geometry.attributes.position;
  const slope=new Uint8Array(p.count), a=new T.Vector3(), b=new T.Vector3();
  for (let i=0;i<p.count;i+=8) {
    a.fromBufferAttribute(p,i+2).add(b.fromBufferAttribute(p,i+3))
      .sub(b.fromBufferAttribute(p,i+4)).sub(b.fromBufferAttribute(p,i+5));
    const cosine=Math.hypot(a.x,a.z)/a.length();
    slope.fill(Math.round(255*cosine),i+4,i+8);
  }
  geometry.setAttribute("slatePitch",new T.BufferAttribute(slope,1,true));
}

// The ramp changes pitch near the end of the first span. Find the
// midpoint between the two boards in world space, at the same distance
// across the bridge. Leave the open ends and uneven widths untouched.
function treadLip(source,geometry) {
  const plank=source.parent, spans=plank.parent.children;
  const i=spans.indexOf(plank), box=source.geometry;
  const {uv,position}=geometry.attributes;
  const point=new T.Vector3(), other=new T.Vector3(), edge=new T.Vector3();
  for (let j=0;j<position.count;j++) {
    const k=box.index.getX(j);
    point.fromBufferAttribute(box.attributes.position,k);
    if (point.y<0) continue;
    const side=Math.sign(point.z), next=spans[i+side]?.children[0];
    if (next?.geometry?.parameters?.depth===box.parameters.depth &&
        Math.abs(side*(next.parent.position.z-plank.position.z)-box.parameters.depth-.007)<.0001) {
      const x=point.x+source.position.x-next.position.x;
      other.set(x,point.y,-point.z).applyMatrix4(next.matrixWorld);
      other.lerp(edge.fromBufferAttribute(position,j),.5);
      position.setXYZ(j,other.x,other.y,other.z);
      point.z+=side*.0035;
    }
    // Mark the top face above the range of ordinary UVs. Pack the
    // board index with the signed distance from its centre in metres.
    if (box.attributes.normal.getY(k)>.99) uv.setXY(j,128.5+i+point.z,point.x);
  }
}

// The crossing rails and stringers run along their local Z axis. Sample
// one of the ten boards in the timber scan along the length of each beam.
// Only adjust the display copy after the crossing charts have been bound.
export function crossingGrain(source, geometry, repeat) {
  const box=source.geometry;
  if (box.type!=="BoxGeometry") return;
  if (box.parameters.height===.12 && box.parameters.width>2) return treadLip(source,geometry);
  if (box.parameters.depth<=1.45) return;
  const {position,normal}=box.attributes, {uv}=geometry.attributes;
  const phase=geometry.attributes.position.getX(0)*.63+geometry.attributes.position.getZ(0)*.24;
  const centre=(Math.floor(10*(phase-Math.floor(phase)))+.5)/10;
  for(let i=0;i<uv.count;i++) {
    const j=box.index.getX(i);
    if (normal.getZ(j)) continue;
    const across=normal.getX(j) ? position.getY(j) : position.getX(j);
    uv.setXY(i,(centre+.28*across)/repeat.x,(phase+.28*position.getZ(j))/repeat.y);
  }
}

// Only on the display copy. The sandstone is projected in world space,
// so reuse the UVs for distances to each stone's beds and ends. Two
// 11-bit values per float give 2 mm steps across a 4 m block. Bit 22
// distinguishes them from ordinary UVs on curved or unworked surfaces.
function edgePair(a,b) {
  return 4194304+Math.min(2047,Math.max(0,Math.round(a*500)))+
    2048*Math.min(2047,Math.max(0,Math.round(b*500)));
}

// Before walls are turned or bent around a tower, courses() unfolds
// each individual face and its bevels at .69 UV units per metre.
function beds(uv, first, count, compact) {
  let left=Infinity, right=-Infinity, low=Infinity, high=-Infinity;
  for (let i=first; i<first+count; i++) {
    const u=uv.getX(i), v=uv.getY(i);
    left=Math.min(left,u); right=Math.max(right,u);
    low=Math.min(low,v); high=Math.max(high,v);
  }
  const end=first+count*(compact ? 1 : 5);
  for (let i=first; i<end; i++) {
    const u=uv.getX(i), v=uv.getY(i);
    uv.setXY(i,edgePair((u-left)/.69,(right-u)/.69),edgePair((v-low)/.69,(high-v)/.69));
  }
}

// The display copy already has its gate chart. Close the 9 mm and
// 11 mm slots between the flagstones at the lip only, keeping the
// underside, passage width and both sills fixed. Otherwise single
// samples see the recessed dark base as dashes under a distant arch.
function pavingLip(source,position) {
  const box=source.geometry, p=new T.Vector3();
  const left=source.userData.bakeSurface.id.startsWith("paving/left-");
  for (let i=0;i<position.count;i++) {
    p.fromBufferAttribute(box.attributes.position,box.index.getX(i));
    if (p.y<0) continue;
    if (left === (p.x>0)) p.x=Math.sign(p.x)*(box.parameters.width+.009)/2;
    p.z=Math.sign(p.z)*(box.parameters.depth+.011)/2;
    p.applyMatrix4(source.matrixWorld);
    position.setXYZ(i,p.x,p.y,p.z);
  }
}

// The lining tiles and cut blocks each have two triangles per face.
// Recover the perimeter in either triangulation, ignoring the diagonal.
// Leave multi-panel vault stones alone to avoid drawing false joints.
export function cutEdges(source,geometry) {
  const {position:p, uv}=geometry.attributes;
  const type=source.geometry.type;
  if (type!=="BoxGeometry" && !(type==="ExtrudeGeometry" && p.count===36) &&
      !source.userData.bakeSurface?.id.startsWith("passage/lining-")) return;
  if (/^paving\/(left|right)-/.test(source.userData.bakeSurface?.id)) pavingLip(source,p);
  const points=Array.from({length:6},()=>new T.Vector3());
  const delta=new T.Vector3(),axis=new T.Vector3();
  for (let i=0;i<p.count;i+=6) {
    points.forEach((v,j)=>v.fromBufferAttribute(p,i+j));
    const a=points.findIndex(v=>!v.equals(points[3])&&!v.equals(points[4])&&!v.equals(points[5]));
    const c=points.findIndex(v=>!v.equals(points[0])&&!v.equals(points[1])&&!v.equals(points[2]));
    if (a<0 || c<0) continue;
    const ring=[points[a],points[(a+1)%3],points[c],points[(a+2)%3]];
    const distance=(v,k)=>delta.subVectors(v,ring[k])
      .cross(axis.subVectors(ring[(k+1)%4],ring[k]).normalize()).length();
    points.forEach((v,j)=>uv.setXY(i+j,
      edgePair(distance(v,0),distance(v,2)),edgePair(distance(v,1),distance(v,3))));
  }
}

// Coursing gives each face a fan and a matching strip of bevel quads.
// Draw lime closer to the lips of the rubble, keeping the joints, outer
// boundaries, openings and surveyed wall cores intact. The compact mesh
// omits those quads, so simply ease the inset on its existing vertices.
export function jointWidth(g, compact) {
  const { position:p } = g.attributes;
  const indices = g.index.array;
  for (let i = 0; i < indices.length;) {
    const first = indices[i];
    do i += 3; while (i < indices.length && indices[i] === first);
    const count = indices[i-1] - first + 1;
    beds(g.attributes.uv,first,count,compact);
    if (compact) {
      let x = 0, y = 0, z = 0;
      for (let j=first; j<first+count; j++) {
        x += p.getX(j); y += p.getY(j); z += p.getZ(j);
      }
      for (let j=first; j<first+count; j++) {
        const dx=p.getX(j)-x/count, dy=p.getY(j)-y/count, dz=p.getZ(j)-z/count;
        const f=.010/Math.max(.11, Math.sqrt(dx*dx+dy*dy+dz*dz));
        p.setXYZ(j,p.getX(j)+f*dx,p.getY(j)+f*dy,p.getZ(j)+f*dz);
      }
      continue;
    }
    const edges = first+count;
    for (let k=0; k<count; k++) {
      const a = first+k, root = edges+4*k;
      const x = T.MathUtils.lerp(p.getX(a),p.getX(root),.42);
      const y = T.MathUtils.lerp(p.getY(a),p.getY(root),.42);
      const z = T.MathUtils.lerp(p.getZ(a),p.getZ(root),.42);
      p.setXYZ(a,x,y,z);
      p.setXYZ(root+3,x,y,z);
      p.setXYZ(edges+4*((k+count-1)%count)+2,x,y,z);
    }
    i += count*6;
  }
  if (!compact) g.computeVertexNormals();
}

// A small, filtered plan of the site keeps staining tied to the actual
// ground. The second channel attenuates ambient sky under the passages
// and in the vaulted keep, where distant exterior probes can leak light.
function shelterMap() {
  const w=320, h=192, data = new Uint8Array(w*h*2);
  const gates = Object.values(plan.gates);
  const keep = plan.buildings.keep;
  const a = T.MathUtils.degToRad(keep.angle), c = Math.cos(a), s = Math.sin(a);
  const fade = T.MathUtils.smoothstep;
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const x = (i+.5)*.5-70, n = (j+.5)*.5-50;
    const dx=x-keep.center[0], dn=n-keep.center[1];
    const room = Math.min(keep.size[0]/2-Math.abs(c*dx+s*dn),keep.size[1]/2-Math.abs(c*dn-s*dx));
    let shade = .86*fade(room,.22,1.63);
    for (const {center:[e,y],outward:[u,v],depth,opening} of gates) {
      const along = Math.abs((x-e)*u+(n-y)*v);
      const across = Math.abs((x-e)*v-(n-y)*u);
      const roof = fade(depth*.5-along,-.12,Math.min(depth*.4,1.85));
      shade = Math.max(shade,.83*roof*(1-fade(across,opening*.5+.18,opening*.5+1.36)));
    }
    const k=2*(i+j*w);
    data[k]=T.MathUtils.clamp((surfaceHeight(x,n)+8)*16,0,255);
    data[k+1]=shade*255;
  }
  const texture = new T.DataTexture(data,w,h,T.RGFormat);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The mineral scan is greyscale. Terrain, lichen and stone take the
// untouched red channel. Use G and B for signed slope on two scales so
// the same chips catch light as the camera moves, including in the vault.
function mineralRelief(texture) {
  if (texture.userData.coityRelief) return;
  const {width:w,height:h}=texture.image;
  const canvas=document.createElement("canvas");
  canvas.width=w;
  canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if (!ctx) return;
  let image;
  try {
    ctx.drawImage(texture.image,0,0);
    image=ctx.getImageData(0,0,w,h);
  } catch {
    // Browsers that block canvas readback can use the original scan.
    return;
  }
  const pixels=image.data;
  // Keep a neutral gradient at half intensity in the sRGB texture. Mips
  // then average opposing slopes in linear light. Wrap both axes at seams.
  const code=new Uint8ClampedArray(1021);
  for(let i=0;i<code.length;i++){
    const v=T.MathUtils.clamp(.5+(i-510)*.004,.15,.85);
    code[i]=255*(1.055*Math.pow(v,1/2.4)-.055);
  }
  const neighbours=new Uint16Array(4*w);
  for(let x=0;x<w;x++)for(const [k,d] of [-1,1,-5,5].entries())neighbours[4*x+k]=4*((x+w+d)%w);
  for(let y=0;y<h;y++){
    const up=4*w*((y+h-1)%h), down=4*w*((y+1)%h);
    const high=4*w*((y+h-5)%h), low=4*w*((y+5)%h);
    const row=4*w*y;
    for(let x=0;x<w;x++){
      // Canvas Y points down. WebGL flips the texture at upload.
      const x4=4*x;
      const du=pixels[row+neighbours[x4]]-pixels[row+neighbours[x4+1]]
        +pixels[row+neighbours[x4+2]]-pixels[row+neighbours[x4+3]];
      const dv=pixels[down+x4]-pixels[up+x4]+pixels[low+x4]-pixels[high+x4];
      pixels[row+x4+1]=code[510+du];
      pixels[row+x4+2]=code[510+dv];
    }
  }
  ctx.putImageData(image,0,0);
  texture.image=canvas;
  texture.needsUpdate=true;
  texture.userData.coityRelief=true;
}

// Tie the mineral scale to metres even on irregular soffits, quoins and
// flagstones. The two oblique projections are independent of block UVs.
function sandstone(material, maps, relief, strength, compact, rubble, shelter, jointed=false) {
  const packed = !!maps.mineral.userData.coityRelief;
  material.customProgramCacheKey = () => "coity-sandstone-"+strength+"-"+compact+"-"+rubble+"-"+packed+"-"+jointed;
  material.onBeforeCompile = shader => {
    shader.uniforms.pits = { value:maps.mineral };
    shader.uniforms.siteRelief = { value:relief };
    shader.uniforms.erosion = { value:strength };
    shader.uniforms.enclosed = shelter;
    shader.vertexShader = "varying vec3 atStone;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n atStone = (modelMatrix * vec4(position,1.)).xyz;");
    if (jointed) {
      const varying = "varying vec4 bedDistances;\n";
      shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>",
        `#include <begin_vertex>
         vec2 packedBeds = uv-4194304.;
         bedDistances = packedBeds.x<0. ? vec4(.2) :
           vec4(mod(packedBeds,2048.),floor(packedBeds/2048.))*.002;`);
      shader.fragmentShader = varying + shader.fragmentShader;
    }
    shader.fragmentShader = `
      varying vec3 atStone;
      uniform sampler2D pits, siteRelief;
      uniform float erosion, enclosed;
    ` + shader.fragmentShader.replace("#include <map_fragment>", `
      vec3 P = atStone;
      vec2 level = texture2D(siteRelief,(vec2(P.x,-P.z)+vec2(70.,50.))/vec2(160.,96.)).rg;
      // Roofless ruins admit sky where the gate and vaulted keep would
      // otherwise be in deep shade. Restore the occlusion with their roofs.
      level.g *= mix(.24,1.,smoothstep(.12,.77,enclosed));
      float above = P.y - (level.r * 15.9375 - 8.);
      vec2 bed = vec2(dot(P.xz,vec2(.806,.592)),P.y+dot(P.xz,vec2(.074,-.101)));
      vec2 crossBed = vec2(dot(P.xz,vec2(-.592,.806)),P.y);
      vec3 outward = normalize(vNormal*mat3(viewMatrix));
      vec3 plane = abs(outward);
      vec2 chips = plane.y > .75 ? P.xz : plane.x > plane.z ? P.zy : P.xy;
      vec3 rind = texture2D(pits,chips*1.09).rgb;
      float crust = rind.r;
      vec3 bedding = texture2D(pits,bed*vec2(.093,.24)).rgb;
      float bands = bedding.r;
      float vein = texture2D(pits,crossBed*vec2(.34,1.43)+.21*crust).r;
      // Vertical washes follow the wall across adjacent faces. Change
      // the sampling axis on returns rather than stretching the stain.
      float exposed = (1.-level.g)*(1.-smoothstep(.55,.87,plane.y));
      float runoff = texture2D(pits,chips*vec2(.46,.051)+.036*bands).r;
      runoff = mix(.38,runoff,exposed);
      vec3 fine = ${compact ? "rind" : "texture2D(pits,chips*3.45+vein*.041).rgb"};
      float sand = fine.r;
      float pixel = max(length(dFdx(P)),length(dFdy(P)));
      float fade = 1.-smoothstep(.014,.064,pixel);
      float mineral = smoothstep(.245,.585,.74*bands+.33*vein+.11*runoff);
      float rain = smoothstep(.19,.45,.72*runoff+.28*crust);
      float fleck = clamp(1.+1.15*(crust-.38)+.64*(vein-.38)+.39*(sand-.38),.43,1.62);
      // Follow the terrain, but let whole groups of blocks dry together.
      // Take a coarse patch from the same mineral scan in plan, continuous
      // around the corners of the gate and across individual bevels.
      vec2 baseUV = mat2(.8,.6,-.6,.8)*P.xz*.013+.34;
      float baseRock = textureLod(pits,baseUV,3.).r;
      float seep = smoothstep(.29,.47,baseRock+.24*(.38-runoff));
      float rise = mix(.42,1.69,seep)+.34*(1.-enclosed);
      float roughBase = above+1.5*(vein-.38)+1.76*(bands-.38)+.79*(runoff-.38);
      float damp = (1.-smoothstep(-.10,rise,roughBase))*exposed;
      vec3 tint = mix(vec3(.68,.79,.95),vec3(1.14,1.038,.90),mineral);
      tint *= mix(mix(.65,.80,enclosed),1.075,rain)*fleck;
      // The same channels run cool down the face. Clip the effect at
      // the soffit and leave the sheltered lining and paving alone.
      float wash = smoothstep(.16,.78,.58*seep+.51*(1.-rain)+.31*(vein-.38));
      tint *= mix(vec3(1.),mix(vec3(1.16,1.13,1.09),vec3(.73,.77,.81),wash),exposed*(1.-damp));
      tint *= mix(vec3(1.),vec3(.62,.67,.6),damp);
      diffuseColor.rgb *= mix(vec3(.91),tint,erosion);
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      ${rubble ? `
        // Lime settles over the softest faces and catches around bevels.
        float chalk = smoothstep(.31,.58,.54*crust+.41*bands+.18*runoff);
        vec3 lime = vec3(.34,.312,.265)*(.61+.84*vein)*(1.-.53*damp);
        // Carry the colour of each coursed stone through its bevels.
        // Some faces retain more pale lime than others.
        float bedTone = dot(vColor.rgb,vec3(.26,.65,.09));
        float dark = 1.-smoothstep(.44,.73,bedTone);
        diffuseColor.rgb *= mix(vec3(1.04),vec3(.66,.72,.79),dark);
        diffuseColor.rgb = mix(diffuseColor.rgb,lime,.29*chalk);
      ` : ""}
      // Only the open ruin has cushions on the tops of broken walls.
      // Leave floors, sheltered linings and the underside of vaults clear.
      float crown = smoothstep(.47,.94,outward.y)*smoothstep(.64,1.54,above)
        *(1.-level.g)*(1.-enclosed);
      float colony = smoothstep(.23,.55,.64*crust+.33*sand+.24*vein+.14*seep-.19*rain);
      float moss = max(crown*colony,damp*exposed*colony*mix(1.,.41,enclosed));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.084,.113,.041)*fleck,.71*moss);
      ${jointed ? `
        // Old lime clings at bed edges, particularly at chopped corners.
        // Stay inside the real block, even where a slit trims the course.
        vec2 sides = min(bedDistances.xy,bedDistances.zw);
        float edge = min(sides.x,sides.y)-max(.0,.027-.36*(sides.x+sides.y));
        float grain = .58*crust+.23*vein+.19*sand;
        float lip = edge*${rubble ? "1." : "1.65"}+.061*(grain-.38)+.021*(bands-.38);
        float chip = (1.-smoothstep(-.004,.022,lip))*fade;
        ${rubble ? `
          vec3 fill = mix(lime,vec3(.068,.087,.044),moss)*(.70+.50*grain);
          diffuseColor.rgb = mix(diffuseColor.rgb,fill,.48*chip);
        ` : `
          // A flagstone's far bed may subtend less than a pixel while
          // its end joint is clearly visible. Filter them independently.
          vec2 span = max(fwidth(bedDistances.xy),vec2(.002));
          if (outward.y>.99 && above<1.25) {
            vec2 slot = 1.-smoothstep(vec2(.0015),vec2(.007)+.69*span,sides);
            slot *= min(vec2(1.),.014/span);
            diffuseColor.rgb *= 1.-.51*max(slot.x,slot.y);
          }
        `}
        diffuseColor.rgb *= 1.-${rubble ? ".35" : ".21"}*chip;
      ` : ""}
    `).replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      float film=max(damp,exposed*wash*(1.-rain));
      roughnessFactor=clamp(roughnessFactor-.28*film+.22*(crust-.36),.49,.99);
      roughnessFactor=mix(roughnessFactor,.96,moss);
    `).replace("#include <normal_fragment_maps>", packed ? `
      // Use the same world projection as the pits. A second, broader
      // layer follows the tilted mineral beds across adjoining faces.
      vec2 ripple = rind.gb-vec2(.5);
      ${compact ? "" : `
        // Keep the fine grains registered with their own slopes. The
        // dressed surfaces carry less broad relief than broken rubble.
        float grit = 1.-smoothstep(.003,.016,pixel);
        ripple += (fine.gb-vec2(.5))*grit*${rubble ? ".53" : ".72"};
      `}
      vec3 relief = plane.y > .75 ? vec3(ripple.x,0.,ripple.y) :
        plane.x > plane.z ? vec3(0.,ripple.y,ripple.x) : vec3(ripple,0.);
      vec2 tilt = bedding.gb-vec2(.5);
      relief += .39*vec3(.312*tilt.x+.074*tilt.y,tilt.y,.229*tilt.x-.101*tilt.y);
      relief -= outward*dot(outward,relief);
      vec3 bump = mat3(viewMatrix)*relief;
      normal = normalize(normal + bump*(1.15-.31*level.g)*erosion*(1.-.38*moss));
      ${jointed ? `
        // Roll a few millimetres off a split lip. Use the unfiltered
        // profile for derivatives and fade the result once unresolved.
        float lipHeight = -${rubble ? ".0065" : ".0032"}*(1.-smoothstep(-.004,.023,lip));
        vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
        vec3 slope = dx*(dFdx(lipHeight)/max(.000001,dot(dx,dx)))+
                     dy*(dFdy(lipHeight)/max(.000001,dot(dy,dy)));
        normal = normalize(normal+clamp(slope,vec3(-.33),vec3(.33))*fade);
      ` : ""}
    `: "").replace("#include <lights_fragment_end>", `
      float enclosure = level.g*(1.-smoothstep(6.9,8.7,above));
      irradiance *= mix(vec3(.67,.73,.88),vec3(.055,.075,.101),enclosure);
      irradiance *= 1.-.47*(1.-smoothstep(.01,.78,above));
      #include <lights_fragment_end>
      ${packed ? `
        // The site probes cannot resolve the sky cut off beneath a
        // split lip. Compare against the unworked face so broad slopes
        // keep their own lighting. Fade out under a roof and at distance.
        float lipSky = dot(normal-nonPerturbedNormal,viewMatrix[1].xyz);
        float split = fade*(1.-.56*level.g)*(1.-.53*moss);
        reflectedLight.indirectDiffuse *= 1.+split*clamp(1.22*lipSky,-.35,.25);
      ` : ""}
    `);
  };
}

export function finishes(m, maps, compact, shelter) {
  mineralRelief(maps.mineral);
  const relief=shelterMap();
  m.facing.color.setHex(0x9e9688);
  m.gate.rubble.color.setHex(0xa49a89);
  m.gate.rubble.userData.flush=true;
  m.gate.mortar.color.setHex(0x777064);
  for (const timber of [m.wood,...m.gate.timber]) {
    timber.color.multiplyScalar(1.8);
    timber.customProgramCacheKey = () => "coity-timber";
    timber.onBeforeCompile = shader => {
      const board="varying vec4 tread;\n";
      shader.vertexShader = board+shader.vertexShader.replace("#include <uv_vertex>", `
        #include <uv_vertex>
        tread=vec4(0.);
        if (uv.x>=128.) {
          float salt=fract((floor(uv.x)-128.)*.618+.17);
          float z=fract(uv.x)-.5;
          tread=vec4(z,abs(z),uv.y,salt);
          // Each tread samples one of the ten boards in medieval_wood.
          float fibre=(floor(10.*salt)+.5)*.1+.261*z;
          vMapUv=vec2(fibre,uv.y*.80+salt*7.);
          #ifdef USE_BUMPMAP
            vBumpMapUv=vec2(fibre,.711+uv.y*.075);
          #endif
        } else if (uv.x < -512.) {
          // The recessed arched heads span three broad planks in the
          // source scan. Keep the threshold leaf's stud repair below.
          tread=vec4(0.,-1.,uv.y,.69);
          vMapUv=vec2(-uv.x-528.,uv.y);
        } else if (uv.x < -128.) {
          float stock=-uv.x-128.;
          float salt=(floor(stock)+.5)/256.;
          float x=fract(stock)-.5;
          tread=vec4(x,-abs(x),uv.y,salt);
          // The scan has five broad planks. Drift about their centres,
          // staying clear of the black joins at fifths of the image.
          float fibre=(floor(5.*salt)+.5)*.2+.39*x+.052*(fract(5.*salt)-.5);
          vMapUv=vec2(fibre,uv.y*.46+salt*7.);
          #ifdef USE_BUMPMAP
            vBumpMapUv=vec2(fibre,.712+uv.y*.041);
          #endif
        }
      `);
      shader.fragmentShader = board+shader.fragmentShader.replace("#include <map_fragment>", `
        vec2 planks = vMapUv;
        planks.y = .46+.3*abs(fract(planks.y)*2.-1.);
        vec2 second=planks*vec2(2.48,.49)+.25;
        float repair=0.;
        if (tread.y>0.) {
          planks.y=.615+.193*abs(fract(vMapUv.y)*2.-1.);
          second=vec2(planks.x+.30,.615+.193*abs(fract(vMapUv.y*.68+.213)*2.-1.));
        } else if (tread.y<0.) {
          // Replace the three rows of studs in medieval_wood with
          // clear fibre from the same board. Keep the modelled ironwork.
          planks=vMapUv;
          float y=fract(1.-vMapUv.y);
          vec3 rows=abs(y-vec3(.110,.466,.803))-vec3(.042,.042,.084);
          repair=1.-smoothstep(.016,.030,min(min(rows.x,rows.y),rows.z));
          second=vMapUv+vec2(0.,y<.625 ? .491 : .516);
        }
        vec3 timber = texture2D(map,planks).rgb;
        vec3 spare = texture2D(map,second).rgb;
        timber=mix(timber,spare,repair);
        if (tread.y<0.) timber=mix(vec3(.19,.164,.14),timber,.74);
        float grain = tread.y<0. ? .23 : spare.g;
        vec3 grey = vec3(dot(timber,vec3(.31,.60,.09)))*vec3(1.19,1.13,1.02);
        diffuseColor.rgb *= mix(timber,grey,smoothstep(.04,.45,grain)*.76)*(.82+.81*grain);
        float width=max(.0001,fwidth(tread.x));
        float rimWet=0.;
        if (tread.y>0.) {
          // Integrate the 7 mm seam over a pixel, as on the ward decks.
          float rim=tread.y-abs(tread.x);
          float joint=max(0.,min(.0035,rim+.5*width)-max(-.0035,rim-.5*width))/width;
          joint=mix(.0035/tread.y,joint,smoothstep(.5,1.65,tread.y/width));
          float fibre=clamp((timber.g-grain)*4.,-1.,1.);
          float traffic=1.-smoothstep(.30,.94,abs(tread.z)+.08*fibre+.12*(tread.w-.5));
          rimWet=(1.-traffic)*.69+.31*(1.-smoothstep(.002,.05,rim));
          diffuseColor.rgb*=mix(vec3(.91,.93,.97),vec3(1.41,1.49,1.58),traffic)
            *(1.+.15*fibre+.18*(tread.w-.5))*(1.-.81*joint);
        } else if (tread.y<0.) {
          float edge=1.-smoothstep(.001,.01+width,-tread.y-abs(tread.x));
          diffuseColor.rgb*=mix(vec3(.85,.89,.96),vec3(1.26,1.30,1.31),tread.w)
            *(1.+.21*edge*min(1.,.012/width));
        }
      `).replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.17*rimWet-.10*smoothstep(.1,.4,timber.g),.49,.97);
      `);
    };
  }
  m.slateFace.customProgramCacheKey = () => "coity-slate";
  m.slateFace.onBeforeCompile = shader => {
    shader.uniforms.pits = {value:maps.mineral};
    const tail = "varying float tailPitch;\n";
    shader.vertexShader = tail+"attribute float slatePitch;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n tailPitch=slatePitch;");
    shader.fragmentShader = tail+"uniform sampler2D pits;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", `
        #include <color_fragment>
        vec3 roof = cameraPosition-vViewPosition*mat3(viewMatrix);
        float damp = texture2D(pits,roof.xz*.094).r;
        float flake = texture2D(pits,roof.xz*.66).r;
        float lichen = smoothstep(.49,.71,flake+.69*damp-.11);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.062,.073,.088),.45);
        diffuseColor.rgb *= vec3(.84,.92,1.)*(.34+1.22*damp+.53*flake);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.175,.17,.079),lichen*.37);
      `).replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // Broaden the glint when several centimetres of slate fit in a
        // pixel, especially through the paired north-east gate windows.
        float footprint=max(length(dFdx(roof)),length(dFdy(roof)));
        roughnessFactor=max(.46+.49*damp+.12*lichen,.89*smoothstep(.018,.067,footprint));
      `).replace("#include <normal_fragment_begin>", `
        #include <normal_fragment_begin>
        // Once a pixel spans the lip, shade it more like the whole
        // slate. Otherwise small changes of angle alternate between
        // the bright face and a narrow, almost vertical shadow.
        float coarse=smoothstep(.018,.067,footprint);
        vec3 n=normal*mat3(viewMatrix);
        if (tailPitch>0.) {
          n.xz=normalize(n.xz)*sqrt(max(0.,1.-tailPitch*tailPitch));
          n.y=tailPitch;
          normal=normalize(mix(normal,mat3(viewMatrix)*n,.97*coarse));
          diffuseColor.rgb*=1.+.19*coarse;
        }
        // Retain the dark fraction of a distant course at grazing angles.
        // Project the roughly 40 mm tail and 250 mm face towards the eye.
        vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
        float lip=max(0.,dot(n.xz,eye.xz))/max(.001,length(n.xz));
        float face=max(.025,dot(n,eye));
        diffuseColor.rgb*=1.-.35*coarse*lip/(6.25*face+lip);
      `);
  };
  sandstone(m.facing,maps,relief,1,compact,true,shelter);
  sandstone(m.gate.rubble,maps,relief,1,compact,true,shelter,true);
  for (const base of [m.vault,m.dressed,...m.ribs]) {
    sandstone(base,maps,relief,.81,compact,false,shelter);
  }
  for (const base of [...m.gate.lining,...m.gate.ashlar]) {
    sandstone(base,maps,relief,.81,compact,false,shelter,true);
  }
  sandstone(m.gate.mortar,maps,relief,.92,compact,false,shelter);
}
