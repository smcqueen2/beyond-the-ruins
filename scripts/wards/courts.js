import * as T from 'three'
import {tex} from '@og/model.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'

export function courtLight(model,map,contact){
  if(!map)return
  const floor=model.find(m=>m.material.surfaceId===21)
  if(!floor)return
  const p=floor.geometry.attributes.position
  const {width,height,step,pixels}=map
  const levels=new Map(map.levels.map(([y,left,back,top])=>[y,{left,back,top}]))
  const packed=atob(pixels),bytes=new Uint8Array(packed.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=packed.charCodeAt(i)
  const data=gunzipSync(bytes)
  if(data.length!==width*height)throw Error('Invalid courtyard map')
  for(let i=0;i<data.length;i++)data[i]=(data[i]*255+31)/63
  const coords=new T.BufferAttribute(new Float32Array(2*p.count),2)
  for(let i=0;i<p.count;i++){
    const r=levels.get(p.getY(i))
    if(!r)continue
    coords.setXY(i,((p.getX(i)-r.left)/step+1.5)/width,
      ((p.getZ(i)-r.back)/step+1.5+r.top)/height)
  }
  floor.geometry.setAttribute('yard',coords)
  const shade=new T.DataTexture(data,width,height,T.RedFormat)
  shade.minFilter=shade.magFilter=T.LinearFilter
  shade.needsUpdate=true
  const m=floor.material,before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-yard'
  m.onBeforeCompile=function(s,renderer){
    before.call(this,s,renderer)
    Object.assign(s.uniforms,{courtSky:{value:shade},courtGain:contact,courtMoss:{value:tex['leafy_grass-Diffuse']}})
    s.vertexShader='attribute vec2 yard; varying vec2 courtUV;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncourtUV=yard;')
    s.fragmentShader='uniform sampler2D courtSky,courtMoss; uniform float courtGain; varying vec2 courtUV;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float shelter=0.;
        if(courtUV.x>0.){
          shelter=texture2D(courtSky,courtUV).r;
          vec2 rotated=mat2(.84,.54,-.54,.84)*gritUV;
          vec3 tuft=texture2D(courtMoss,rotated*.217).rgb;
          float patchy=texture2D(rockGrit,gritUV*.061).g;
          float fleck=smoothstep(.035,.34,.48*chip.g+.48*dust.g+.52*tuft.g);
          float bracken=smoothstep(.16,.39,.52*patchy+.38*tuft.g+.12*fleck);
          float growth=smoothstep(.07,1.,.89*shelter+bracken*.22-.33*scatter.r);
          diffuseColor.rgb*=mix(vec3(.83,.85,.86),vec3(1.26,1.19,1.09),fleck);
          diffuseColor.rgb=mix(diffuseColor.rgb,tuft*vec3(.255,.31,.19),min(.57,growth*(.1+.57*bracken)));
          float margin=smoothstep(.0,.91,shelter*(.65+.76*chip.r+.21*dust.g+.24*fleck));
          diffuseColor.rgb*=1.-margin*vec3(.404,.333,.261);
        }
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse*=1.-.52*shelter*courtGain;
        reflectedLight.indirectSpecular*=1.-.29*shelter*courtGain;
      `)
  }
  return shade
}
