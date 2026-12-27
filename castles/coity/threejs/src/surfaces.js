import * as T from "three";
import plan from "./Layout.json";
import { surfaceHeight } from "./ground.js";

// The crossing rails and stringers run along their local Z axis. Sample
// one of the ten boards in the timber scan along the length of each beam.
// Only adjust the display copy after the crossing charts have been bound.
export function crossingGrain(source, geometry, repeat) {
  const box=source.geometry;
  if (!(box.parameters?.depth>1.45) || box.type!=="BoxGeometry") return;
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
function sandstone(material, maps, relief, strength, compact, rubble, shelter) {
  material.customProgramCacheKey = () => "coity-sandstone-"+strength+"-"+compact+"-"+rubble+"-"+!!maps.mineral.userData.coityRelief;
  material.onBeforeCompile = shader => {
    shader.uniforms.pits = { value:maps.mineral };
    shader.uniforms.siteRelief = { value:relief };
    shader.uniforms.erosion = { value:strength };
    shader.uniforms.enclosed = shelter;
    shader.vertexShader = "varying vec3 atStone;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n atStone = (modelMatrix * vec4(position,1.)).xyz;");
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
      float sand = ${compact ? "crust" : "texture2D(pits,chips*3.45+vein*.041).r"};
      float mineral = smoothstep(.245,.585,.74*bands+.33*vein+.11*runoff);
      float rain = smoothstep(.19,.45,.72*runoff+.28*crust);
      float fleck = clamp(1.+1.15*(crust-.38)+.64*(vein-.38)+.39*(sand-.38),.43,1.62);
      float roughBase = above+2.2*(vein-.38)+2.76*(bands-.38)+1.34*(runoff-.38);
      float damp = (1.-smoothstep(-.10,mix(1.49,1.15,enclosed),roughBase))*exposed;
      vec3 tint = mix(vec3(.68,.79,.95),vec3(1.14,1.038,.90),mineral);
      tint *= mix(mix(.65,.80,enclosed),1.075,rain)*fleck;
      tint *= mix(vec3(1.),vec3(.48,.52,.47),damp);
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
      float moss = smoothstep(.14,.84,damp+1.63*(crust-.38)-.34*rain)*exposed;
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.062,.079,.034)*fleck,.58*moss);
    `).replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.16*damp-.12*(1.-rain)+.20*(crust-.36),.52,.99);
    `).replace("#include <normal_fragment_maps>", maps.mineral.userData.coityRelief ? `
      // Use the same world projection as the pits. A second, broader
      // layer follows the tilted mineral beds across adjoining faces.
      vec2 ripple = rind.gb-vec2(.5);
      vec3 relief = plane.y > .75 ? vec3(ripple.x,0.,ripple.y) :
        plane.x > plane.z ? vec3(0.,ripple.y,ripple.x) : vec3(ripple,0.);
      vec2 tilt = bedding.gb-vec2(.5);
      relief += .39*vec3(.312*tilt.x+.074*tilt.y,tilt.y,.229*tilt.x-.101*tilt.y);
      relief -= outward*dot(outward,relief);
      vec3 bump = mat3(viewMatrix)*relief;
      normal = normalize(normal + bump*(1.15-.31*level.g)*erosion);
    `: "").replace("#include <lights_fragment_end>", `
      float enclosure = level.g*(1.-smoothstep(6.9,8.7,above));
      irradiance *= mix(vec3(.67,.73,.88),vec3(.055,.075,.101),enclosure);
      irradiance *= 1.-.47*(1.-smoothstep(.01,.78,above));
      #include <lights_fragment_end>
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
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
        vec2 planks = vMapUv;
        planks.y = .46+.3*abs(fract(planks.y)*2.-1.);
        vec3 timber = texture2D(map,planks).rgb;
        float grain = texture2D(map,planks*vec2(2.48,.49)+.25).g;
        vec3 grey = vec3(dot(timber,vec3(.31,.60,.09)))*vec3(1.19,1.13,1.02);
        diffuseColor.rgb *= mix(timber,grey,smoothstep(.04,.45,grain)*.76)*(.82+.81*grain);
      `);
    };
  }
  m.slateFace.customProgramCacheKey = () => "coity-slate";
  m.slateFace.onBeforeCompile = shader => {
    shader.uniforms.pits = {value:maps.mineral};
    shader.fragmentShader = "uniform sampler2D pits;\n" + shader.fragmentShader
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
        roughnessFactor=max(.46+.49*damp+.12*lichen,.78*smoothstep(.018,.082,footprint));
      `);
  };
  for (const base of [m.facing,m.gate.rubble]) sandstone(base,maps,relief,1,compact,true,shelter);
  for (const base of [m.vault,m.dressed,...m.ribs,...m.gate.lining,...m.gate.ashlar]) {
    sandstone(base,maps,relief,.81,compact,false,shelter);
  }
  sandstone(m.gate.mortar,maps,relief,.92,compact,false,shelter);
}
