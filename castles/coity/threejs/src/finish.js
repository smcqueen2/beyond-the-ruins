import * as T from "three";
import plan from "./Layout.json";

// Match the facing to the returns of the gate quoins, whose dressed faces
// stand 3.4–3.6 cm proud. Only the outermost skin moves. Leave the original
// structure and passage charts in the Cycles export as the indirect proxy.
export function settleCorners(layers, rubble) {
  const keys = { "C08-west": "west", "C04": "middle", "C05": "northeast", "C08-south": "south" };
  for (const [id, group] of layers) {
    const gate = plan.gates[keys[id.replace(/-rebuilt$/, "")]];
    if (!gate) continue;
    const { center:[e,n], outward:[a,b], flanks:[left,right], depth } = gate;
    const length = Math.hypot(a,b), c = -b/length, s = a/length;
    for (const { material, geometry } of group.children) {
      if (material !== rubble) continue;
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const dx = p.getX(i)-e, dz = p.getZ(i)+n;
        const x = c*dx-s*dz, z = s*dx+c*dz;
        const side = x < 0 ? -1 : 1;
        const u = Math.max(left-x,x-right), v = Math.abs(z)-depth/2;
        if (u < -.68 || v < -.68 || u > .07 || v > .07) continue;
        const inset = (h,t) => Math.max(0,h-.011)*.84*T.MathUtils.smoothstep(t,-.68,-.37);
        const du = side*inset(u,v), dv = Math.sign(z)*inset(v,u);
        p.setXYZ(i, p.getX(i)-c*du-s*dv, p.getY(i), p.getZ(i)+s*du-c*dv);
      }
      geometry.computeVertexNormals();
    }
  }
}

// Brush the mineral variation across whole walls while keeping the existing
// per-block UVs and bevels. The second projection avoids streaks on returns.
export function sandstone(m, grain, strength) {
  const previous = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + "-beds";
  m.onBeforeCompile = (shader, renderer) => {
    previous.call(m, shader, renderer);
    shader.uniforms.lime = {value:grain};
    shader.uniforms.weathering = {value:strength};
    shader.vertexShader = "varying vec3 rock;\n" + shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n rock = position;");
    shader.fragmentShader = "varying vec3 rock; uniform sampler2D lime; uniform float weathering;\n" +
      shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        vec2 wall = vec2(dot(rock.xz,vec2(.79,.61)),rock.y);
        vec2 crossWall = vec2(dot(rock.xz,vec2(-.61,.79)),rock.y);
        float wash = texture2D(lime,wall*vec2(.095,.067)).r-.56;
        float stain = texture2D(lime,crossWall*vec2(.31,.185)+wash*.29).r-.56;
        float grit = texture2D(lime,(wall+crossWall*.3)*vec2(.97,1.66)).r-.56;
        float veins = texture2D(lime,crossWall*vec2(.42,1.64)+grit*.12).r-.56;
        float dapple = clamp(3.7*wash + 4.6*stain + 3.3*grit + 2.9*veins,-.53,.49);
        float foot = 1.-smoothstep(2.05,4.82,rock.y+wash*9.+stain*6.);
        vec3 tone = vec3(.96+dapple) - foot*vec3(.31,.235,.255);
        tone += vec3(1.8,.32,-1.34)*clamp(stain*2.+wash,-.09,.09);
        diffuseColor.rgb *= mix(vec3(1.),max(vec3(.32),tone),weathering);
      `);
  };
  return m;
}

// Depth-based contact shading adapted from Ogmore. Work in linear light,
// then use the same ACES response as the direct renderer. Fall back to
// direct rendering on devices without a floating-point colour attachment.
export function contactPass(renderer, scene, camera) {
  if (!renderer.extensions.has("EXT_color_buffer_float") ||
      new URLSearchParams(location.search).get("finish") === "plain") {
    return () => renderer.render(scene,camera);
  }
  const size = new T.Vector2();
  const rt = new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType, samples:4, depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  const final = new T.Scene(), ortho = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material = new T.ShaderMaterial({
    uniforms:{
      image:{value:rt.texture}, depth:{value:rt.depthTexture}, res:{value:size},
      inverseProjection:{value:camera.projectionMatrixInverse}
    },
    vertexShader:"varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D image,depth;
      uniform vec2 res;
      uniform mat4 inverseProjection;
      vec3 pointAt(vec2 q){
        vec4 h=inverseProjection*vec4(q*2.-1.,texture2D(depth,q).r*2.-1.,1.);
        return h.xyz/h.w;
      }
      float contact(vec3 p){
        vec2 t=1./res;
        vec3 a=pointAt(v+vec2(t.x,0))-p,b=p-pointAt(v-vec2(t.x,0));
        vec3 c=pointAt(v+vec2(0,t.y))-p,d=p-pointAt(v-vec2(0,t.y));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 dir=vec2(cos(seed*6.283),sin(seed*6.283));
        float radius=min(.147*res.y,.92*res.y/(-p.z*inverseProjection[1][1]));
        float sum=0.;
        for(int i=0;i<14;i++){
          float u=(float(i)+seed)/14.;
          dir=mat2(-.737,.676,-.676,-.737)*dir;
          vec3 diff=pointAt(v+dir*(1.4+radius*u*u)*t)-p;
          float r=length(diff);
          sum+=max(0.,dot(n,diff)/max(.0001,r)-.08)*(1.-smoothstep(.045,2.65,r));
        }
        return mix(max(.35,1.-sum*.152),1.,smoothstep(64.,140.,-p.z));
      }
      void main(){
        vec3 p=pointAt(v),rgb=texture2D(image,v).rgb;
        if(p.z> -140.)rgb*=contact(p);
        rgb*=1.044-.46*dot(v-.5,v-.5);
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        vec3 col=gl_FragColor.rgb;
        float y=dot(col,vec3(.22,.69,.09));
        col=mix(vec3(y),col,.938);
        col*=mix(vec3(.94,.99,1.07),vec3(1.035,1.01,.98),smoothstep(.04,.57,y));
        gl_FragColor.rgb=col*(1.+.38*(1.-smoothstep(.01,.14,y)));
        #include <colorspace_fragment>
      }`
  });
  final.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  return () => {
    renderer.getDrawingBufferSize(size);
    rt.setSize(size.x,size.y);
    renderer.setRenderTarget(rt);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(final,ortho);
  };
}
