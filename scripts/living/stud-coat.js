// The two horse meshes sample the same hair colour in the bind pose.
// The map repeats every metre or so. A single tile serves the whole yard,
// including the compact cast, regardless of the number of animals.
const fields=new WeakMap()
const {PI,sin,cos,floor,round,min,max,sqrt}=Math
const tau=2*PI
const byte=x=>min(255,max(0,round(x)))

function hairs(T){
  if(fields.has(T))return fields.get(T)
  const n=256,grain=new Float32Array(n*n)
  const index=(x,y)=>(x&255)+(y&255)*n
  let state=77121
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  // Short strokes follow the hair down and back. Adjacent groups diverge
  // gently. Render them into the map once, ahead of mip generation.
  for(let i=0;i<26400;i++){
    const x=random()*n,y=random()*n,u=tau*x/n,v=tau*y/n
    const length=2+random()*5
    const slope=-.33+.24*cos(3*v+sin(3*u))+.26*sin(4*u+2*v)+.31*(random()-.5)
    const dye=2*random()-1
    for(let j=0;j<length;j++){
      const a=x+slope*j,s=a-floor(a),b=floor(y+j),w=dye*sin(PI*j/length)
      grain[index(floor(a),b)]+=w*(1-s)
      grain[index(floor(a)+1,b)]+=w*s
    }
  }
  // Soft pale centres and broken darker rims across the hindquarters.
  // Offset each centre in its cell and vary the size and strength.
  const cells=Array.from({length:144},()=>[.14+.72*random(),.14+.72*random(),
    .68+.68*random(),.42+.58*random()])
  const data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=index(x,y),u=x*tau/n,v=y*tau/n
    const a=sin(4*u+3*v+.74*cos(8*v))+cos(5*v-3*u+.6*sin(9*u))
    const b=sin(10*v+13*u+.7*sin(7*u))+cos(18*v-9*u+sin(23*v))
    const fibre=grain[p]
    const X=x*12/n+.12*a+.048*b+.029*fibre
    const Y=y*12/n+.16*cos(5*u+3*v)+.094*sin(10*v+u)+.029*fibre
    const ix=floor(X),iy=floor(Y)
    let dapples=0
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const [cx,cy,width,amount]=cells[(i+12)%12+(j+12)%12*12]
      const dx=X-i-cx,dy=Y-j-cy,d=(dx*dx+dy*dy)*width*width
      if(d<.49){
        const centre=1-min(1,d*6.9)
        const rim=max(0,1-Math.abs(sqrt(d)-.41)*4)
        dapples+=amount*(1.12*centre*centre-.47*rim*rim)
      }
    }
    data[p*4]=byte(129+124*dapples+13*b)
    data[p*4+1]=byte(128+103*fibre)
    data[p*4+2]=byte(128+41*a+23*b+16*fibre)
    data[p*4+3]=byte(128+84*(grain[index(x+1,y)]-fibre))
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=map.needsUpdate=true
  fields.set(T,map)
  return map
}

export function coatField(T,coat,seed){
  // Keep the pigmented dapples strongest on the greys. A roan has
  // more individual pale hairs, including on the front of the neck.
  const depth=coat==='grey'?1:coat==='roan'?.64:coat==='black'?.17:.28
  const speckle=coat==='roan'?.52:coat==='grey'?.38:.24
  return {horseHair:{value:hairs(T)},horseDye:{value:new T.Vector4(
    (seed&255)/256,((seed>>>8)&255)/256,depth*(.74+.26*((seed>>>16)&255)/255),speckle)}}
}

// Interpolate undisturbed model coordinates even while a rider turns
// or the horse dips its head. No screen-space grain or sliding freckles.
export const hideVertex=`
  varying vec4 coatPoint;
  varying float coatSide;
  varying float nap;
`
export const hideFragment=hideVertex+`
  uniform sampler2D horseHair;
  uniform vec4 horseDye;
`
export const undercoat=`
  float cheekNap=0.;
  {
    vec3 p=coatPoint.xyz;
    float layer=coatPoint.w;
    float shoulder=smoothstep(.21,.96,p.z);
    // Down the sides and across the front. Use the rest normals to
    // cross-fade at the shoulders so the breast never gets long stripes.
    vec2 side=vec2(p.z+.13*p.x+.18*p.y-.08*shoulder,p.y-.13*p.z);
    // The hair below the eye lies along the muzzle. Redirect the same
    // mip-filtered strokes there, leaving the wet lips and tack alone.
    float cheek=smoothstep(.87,1.12,p.z)*smoothstep(1.44,1.64,p.y);
    side+=cheek*vec2(.61*(p.y-1.68),.31*(p.z-1.11));
    vec2 chest=vec2(p.x-.07*p.y,.87*p.y+.68*p.z);
    vec4 coat=mix(texture2D(horseHair,chest+horseDye.yx),
                  texture2D(horseHair,side+horseDye.xy),coatSide)-.5;
    float dapple=horseDye.z*(1.-.81*shoulder)*smoothstep(.58,1.05,p.y);
    float fibreDetail=coat.g*horseDye.w;
    float colour=coat.r*dapple*1.24+coat.b*.31+fibreDetail;
    diffuseColor.rgb*=1.+layer*max(-.65,colour);
    cheekNap=layer*cheek*(coat.g+.52*coat.a);
    roughnessFactor+=layer*(coat.b*.13+coat.a*.09)+.19*cheekNap;
  }
`

// A broad reflection on the skyward planes makes a dark neck legible
// in shade. The reflected energy follows the existing indirect light.
export const gloss=`
  {
    float high=clamp(.47+.53*dot(normal,viewMatrix[1].xyz),0.,1.);
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float returnLight=(.008+.026*rim*rim)*high*high;
    // Keep some reflected sky on the black horse at the cloth cart.
    // Let the broad highlight follow the curve of the breast. It fades
    // at the heels and under the jaw, leaving the collar untouched.
    float dark=1.-smoothstep(.025,.089,diffuseColor.r);
    float shoulder=smoothstep(.14,1.04,coatPoint.y);
    returnLight+=dark*shoulder*(.016+.024*rim+.125*high*high);
    returnLight*=1.+.86*cheekNap;
    vec3 incident=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.009));
    outgoingLight+=incident*vec3(.77,.86,1.)*(returnLight*coatPoint.w);
  }
  #include <opaque_fragment>`
