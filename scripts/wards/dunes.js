import * as T from 'three'
import {breeze} from '@og/breeze.js'
import {meadowWind} from './wind.js'

// The three dune sites share the grass and path scans. Only the raised
// modern fills at Pennard and Kenfig use negative wear, where the paths
// underneath are buried. Work in metres on both sides of a bank seam.
export function duneSurface(site){
  const kenfig=site.id==='kenfig',pennard=site.id==='pennard'
  const [rx,ry]=site.radius
  const [,,,level]=site.water
  const wind=breeze.heading.value
  return `
    vec2 duneWind=vec2(${wind.x.toFixed(5)},${(-wind.y).toFixed(5)});
    vec2 drift=vec2(dot(uv,vec2(.819,-.574)),dot(uv,vec2(.574,.819)));
    vec3 slopeNormal=normalize(vNormal)*mat3(viewMatrix);
    float aspect=-dot(slopeNormal.xz,duneWind);
    float fetch=texture2D(sward,drift*vec2(.00034,.00091)+.004*swale).r;
    float wisp=texture2D(sward,drift*vec2(.0027,.0072)+.006*blade).r;
    float waterline=landPos.y-(${level.toFixed(2)});
    float rise=smoothstep(0.,2.1,waterline);
    float bankFill=smoothstep(.03,.95,-trace.x);
    bankFill*=.75+.25*smoothstep(.18,.69,wisp+.23*blade);
    ${pennard?`
      // The modern ditch cover narrows at either end of the crossing.
      // Fade the sand before the buried bank touches the level track.
      float shoulderDistance=abs(uv.x-25.)+1.31*(wisp-.5)+.83*(blade-.5);
      bankFill*=1.-smoothstep(3.45,6.45,shoulderDistance);
    `:''}
    float openGround=smoothstep(.75,1.26,length(uv/vec2(${rx.toFixed(2)},${ry.toFixed(2)})));
    float cover=${kenfig?'.646-.137*bankFill-.075*openGround':pennard?'.666-.095*bankFill-.091*openGround':'.733-.139*openGround'};
    float gust=texture2D(sward,drift*vec2(.0014,.003)+vec2(.18,.32)+vec2(.003*blade,.002*fetch)).r;
    float scour=.26*fetch+.16*swale+.21*wisp+.16*blade+.21*gust;
    scour+=.15*aspect+.104*(grain.r-.25)+.11*(tuft-.17)-.14*(1.-rise);
    scour+=.034*smoothstep(-.1,1.2,landPos.y)-.22*smoothstep(5.,26.,landPos.y);
    float freeSand=mix(.082+.54*openGround,1.,bankFill);
    float exposedSand=freeSand*smoothstep(cover-.075,cover+.086,scour);
    float ripplePhase=38.*dot(uv,duneWind)+5.3*blade+5.6*wisp+3.1*gust+1.67*sin(drift.y*3.1+drift.x);
    float rippleFade=1.-smoothstep(.48,2.52,fwidth(ripplePhase));
    float ripple=sin(ripplePhase)*rippleFade;
    float pebble=clamp(.72*grain.g+.33*chips+.53*gravel.r,.0,.68);
    vec3 shell=mix(vec3(.259,.193,.113),vec3(.434,.353,.235),smoothstep(.31,.84,fetch+.21*wisp));
    shell*=.72+.84*pebble+.043*ripple;
    shell*=mix(vec3(.52,.62,.69),vec3(1.),rise);
    vec3 heath=mix(lawn*vec3(.85,.91,.77),vec3(.147,.163,.063)*(.66+.82*tuft+.32*blade),.26);
    heath*=mix(vec3(.76,.91,.9),vec3(1.29,1.01,.96),smoothstep(.32,.68,scour));
    heath=mix(heath,earth,.13+.22*blade);
    vec3 verge=mix(heath,shell,exposedSand);
    verge=mix(verge,earth,trodden);
    float rippled=exposedSand*(1.-trodden);
    // Leave steep scarps to the original rock material.
    rippled*=1.-smoothstep(.14,.32,slope);
  `
}

export const duneNormal=`
  vec2 rippleTilt=duneWind*vec2(1.,-1.)*(.085*cos(ripplePhase)*rippleFade);
  bedNormal=mix(bedNormal,vec3(.14*bedNormal.xy-rippleTilt,1.),rippled);
`

// Place grasses on the present-day sand over the buried ditch. Use the
// actual PlaneGeometry diagonal and move the roots with their parent bank.
export function marram(site,bank,modest){
  const {position:p,wear,color}=bank.geometry.attributes
  if(!wear)return
  const {widthSegments:w,heightSegments:d}=bank.geometry.parameters,n=w+1
  const x0=p.getX(0),z0=p.getZ(0),dx=p.getX(1)-x0,dz=p.getZ(n)-z0
  function at(x,y){
    const u=(x-x0)/dx,v=(-y-z0)/dz,i=Math.floor(u),j=Math.floor(v)
    if(i<0||i>=w||j<0||j>=d)return
    const s=u-i,t=v-j,a=i+j*n
    const sample=fn=>s+t<1?fn(a)*(1-s-t)+fn(a+1)*s+fn(a+n)*t:
      fn(a+n+1)*(s+t-1)+fn(a+1)*(1-t)+fn(a+n)*(1-s)
    if(sample(k=>wear.getX(k))>-.12)return
    return sample(k=>p.getY(k))
  }
  const clear=(x,y)=>site.paths.every(([a,b,p,q,width])=>{
    const u=p-a,v=q-b,t=T.MathUtils.clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1)
    return Math.hypot(x-a-u*t,y-b-v*t)>width*.5+.22
  })
  let seed=19381
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const positions=[],colours=[],indices=[],flex=[],directions=[]
  const shade=new Float32Array(p.count)
  function tuft(x,y,height,tone){
    const h=at(x,y)
    if(h===undefined||!clear(x,y))return
    // A faint contact shadow stays on the raised sand, clear of any seam.
    const i=Math.round((x-x0)/dx),j=Math.round((-y-z0)/dz)
    for(let v=Math.max(0,j-2);v<=Math.min(d,j+2);v++)for(let u=Math.max(0,i-2);u<=Math.min(w,i+2);u++){
      const k=v*n+u
      if(wear.getX(k)>=-.23)continue
      const r2=(p.getX(k)-x)**2+(p.getZ(k)+y)**2
      shade[k]=Math.max(shade[k],.27*(1.-r2))
    }
    const size=height*(.71+.58*rand()),phase=rand()*Math.PI*2
    // Match the five vertices and signed blade heights of meadowWind.
    for(let k=0;k<(modest?8:12);k++){
      const a=phase+k*2.39996,u=Math.cos(a),v=Math.sin(a)
      const root=.04*rand(),lean=.095+rand()*.21,rise=size*(.28+.86*rand()),width=.008+rand()*.013
      const green=.64+.39*rand(),colour=(.56+rand()*.73)*tone
      const soil=at(x+(root+.009)*u,y+(root+.009)*v)
      if(soil===undefined)continue
      function vertex(b,t,r,light){
        positions.push(x+(r+root)*u+b*v,soil-.041+rise*t,-y-(r+root)*v+b*u)
        const value=light*colour
        colours.push(value*.33,value*.346*green,value*.108)
        directions.push(u*lean,v*lean)
        flex.push(t===0?0:t===1?rise:-rise)
      }
      const base=flex.length,knee=.014+.27*lean
      vertex(-width,0,.009,.14)
      vertex(width,0,.009,.14)
      vertex(width*.61,.62,knee,.82)
      vertex(-width*.61,.62,knee,.74)
      vertex(0,1,lean,1.58)
      indices.push(base,base+1,base+2,base,base+2,base+3,base+3,base+2,base+4)
    }
  }
  const kenfig=site.id==='kenfig'
  const [x,y]=site.entrance.eye,[tx,ty]=site.entrance.look
  const l=Math.hypot(tx-x,ty-y),c=(tx-x)/l,s=(ty-y)/l
  for(let i=0;i<(kenfig?75:39);i++){
    const advance=(kenfig?3:1.25)+(kenfig?28:14)*rand()
    const offset=(.95+rand()*Math.min(23,advance*.96))*(rand()<.5?-1:1)
    const a=x+c*advance-s*offset,b=y+s*advance+c*offset
    const height=(kenfig?.24:.19)+rand()*.26,tone=.66+rand()*.65
    if(at(a,b)===undefined||!clear(a,b))continue
    for(let j=0;j<(modest?3:4);j++)tuft(a+(rand()-.5)*1.42,b+(rand()-.5)*.91,height,tone)
  }
  if(!indices.length)return
  for(let i=0;i<shade.length;i++){
    const k=1-shade[i]
    if(k<1)color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(directions,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const grass=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  grass.name='Marram'
  grass.receiveShadow=true
  meadowWind(grass,flex)
  bank.add(grass)
}
