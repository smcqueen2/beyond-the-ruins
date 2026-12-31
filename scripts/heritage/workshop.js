import * as T from 'three'
import {furnish} from './objects.js'
import {local} from './placement.mjs'

// Keep the working surface level while seating the four legs individually.
// Staves and wrought bands share an object-space frame. The loaves each
// have their own local origin for the score marks and paler split crust.
export function workshop(pair,p,ground) {
  function fit(g,kind,p,u,h,v) {
    const xyz = g.attributes.position
    const grain = new T.BufferAttribute(new Float32Array(xyz.count*4),4)
    for (let i=0;i<xyz.count;i++) {
      const x = xyz.getX(i), y = xyz.getY(i), z = xyz.getZ(i)
      if (kind===4) grain.setXYZW(i,x-u,y-h,z-v,kind)
      else grain.setXYZW(i,x,y,z,kind)
      if (y>=.16) continue
      const [a,b,level] = local(p,x,p.offset+.38-z)
      xyz.setY(i,y+(ground(a,b)-level)*(1-T.MathUtils.smoothstep(y,.015,.16)))
    }
    g.setAttribute('craft',grain)
  }
  const mesh = furnish(pair,[p],fit).children[0]
  mesh.name = 'Household · '+p.goods
  mesh.material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec4 craft; varying vec4 stock;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstock = craft;')
    shader.fragmentShader = 'varying vec4 stock;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        // Subtle flecks and rubbed edges. Attenuate below a pixel.
        vec3 q = stock.xyz;
        vec3 cell = floor(q*470.);
        vec3 hash = fract(cell*vec3(.1083,.1099,.1473));
        hash += dot(hash,hash.yzx+19.42);
        float detail = 1.-smoothstep(.003,.012,length(fwidth(q)));
        float fleck = (fract((hash.x+hash.y)*hash.z)-.5)*detail;
        float wear = 1.;
        if (stock.w<1.5) {
          float along = stock.w<.5 ? q.x : q.y;
          float across = (stock.w<.5 ? q.y : q.x) + q.z;
          float curl = .003*sin(11.*along+54.*across)+.002*cos(7.*along-78.*across);
          float grain = across+curl;
          float lines = cos(137.*grain+.83*sin(69.*grain));
          float dark = 1.-smoothstep(.0,.26,abs(lines));
          wear = .94-.31*dark+.16*sin(64.*grain)+.11*detail*sin(grain*714.)+.43*fleck;
        } else if (stock.w<2.5) {
          wear = 1.15+fleck*.95;
          roughnessFactor = .45+fleck*.22;
        } else if (stock.w<3.5) {
          float turning = .71+.29*smoothstep(-.5,.76,sin(q.y*190.));
          wear = turning+.44*fleck;
          roughnessFactor = .58-.13*turning;
        } else if (stock.w<4.5) {
          float split = abs(abs(q.x+.42*q.z)-.036);
          float crust = smoothstep(.036,.058,q.y);
          float score = crust*(1.-smoothstep(.002,.01,split));
          wear = .79+.44*fleck-.25*crust+.8*score;
          diffuseColor.rgb += score*vec3(.15,.125,.07);
        }
        diffuseColor.rgb *= wear;
      `)
  }
}
