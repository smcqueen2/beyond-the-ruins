import {burden} from './burden.js'
import {smallFace} from './face-compact.js'
import {compactCloth,jointMail} from './cloth-compact.js'
import {movingCloth} from './people-cloth.js'
import {linenJoints} from './linen.mjs'
import {roadGoods} from './road-goods.js'
import {shoulders} from './people-collar.js'
import {courtCut,courtMantle,shoulderPanel} from './court-dress.mjs'
import {rolledSleeve,spoon,tiltSpoon} from './people-kitchen.js'
import {headwear} from './headwear.js'
import {seatedHose,lap,fastening,handLuggage} from './people-passenger.js'
import {handTools} from './people-tools.js'
import {packWares,strokingPalm,carryingPalm} from './handler-props.js'
import {workingGlove} from './working-glove.js'
import {newsHand} from './news-hand.js'
import {turnedGrip,writingSet} from './work-grip.js'
import {saddleSeat,riderShoulders,ridingHood,gloveEdge} from './rider-clothes.js'
import {dress} from '../../castles/ogmore/threejs/src/resident-materials.js'
import {residentLook} from '../../castles/ogmore/threejs/src/resident-look.mjs'
import {arrows,bow,greatHelm,sidearm} from '../../castles/ogmore/threejs/src/equipment.js'

// One draw for a costume including held objects. Each piece is cut in its
// joint's rest frame. Blend the sleeve across the hinge, the hem towards
// the waist and the shoulder cape towards the collar. Only detailed heads
// request maps. All compact figures use one small, generated swatch.
const {sin,cos,PI}=Math
const fixed=0,chest=1,skull=2,hem=9
const leather=0x533224,linen=0xe1cbaa,gold=0xc89342,iron=0x989c9d,mail=0x767471
const garmentLook={...residentLook,jointMail,roughness:residentLook.roughness+`
    if(kind<1.5){
      float dust=fibre(uvCloth*46.)+.53*fibre(uvCloth*113.)*grainFade;
      float weather=1.-smoothstep(.05,.26,abs(tailoring.y)+.041*dust);
      // A sleeve's origin is the shoulder joint. Keep the earth
      // staining near the elbow, well below the tunic seam.
      if(kind<0.)weather*=smoothstep(.08,.26,-tailoring.y);
      float bleach=smoothstep(.18,.49,dust+.28*fuzz)*grainFade;
      diffuseColor.rgb*=1.-.15*weather+.23*bleach;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.145,.078,.032),weather*(.11+.32*bleach));
      roughnessFactor+=.063*weather-.082*bleach+.054*dye;
    }
    // Fractional wool tags distinguish the two patterned cuts. Sample
    // the cloth before skinning so the raised thread bends with the hem.
    if(kind>.04&&kind<.46){
      vec2 uv=tailoring.xy;
      float coverage=1.-smoothstep(.003,.016,max(frequency.x,frequency.y));
      float mark=0.;
      if(kind<.24){
        vec2 tile=vec2(uv.x*1.35+tailoring.z*.37,uv.y)*mix(9.,16.,7.*(kind-.08));
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 q=abs(fract(tile)-.5);
        float border=abs(q.x+q.y-.37);
        vec2 petals=vec2(max(q.x,q.y),min(q.x,q.y));
        float leaf=length((petals-vec2(.145,0.))*vec2(1.,2.15));
        float thread=min(border-.023,abs(leaf-.078)-.027);
        float aa=clamp(fwidth(thread),.016,.18);
        mark=(1.-smoothstep(-aa,aa,thread))*.59*coverage;
      }else{
        // An invented stitched badge, with no claim of family arms.
        uv.y-=.173;
        float slope=kind<.33?.54:-.54;
        float stitch=abs(uv.y-slope*uv.x);
        float bands=abs(stitch-.033)-.009;
        float lozenge=abs(abs(uv.x)+abs(uv.y)-.041)-.006;
        float edge=abs(uv.x)<.061?lozenge:bands;
        float aa=clamp(fwidth(edge),.001,.008);
        mark=(1.-smoothstep(-aa,aa,edge))*(.77+.16*coverage);
      }
      vec3 embroidery=vec3(.57,.337,.086)*(.87+.26*dye+.18*fuzz+yarn);
      diffuseColor.rgb=mix(diffuseColor.rgb,embroidery,mark);
      relief+=.00076*mark;
      roughnessFactor-=.14*mark;
    }
    if(kind>3.5 && kind<4.5){
      // Skin shares the portrait palette. Keep the fine mottling
      // anchored to the pattern through an elbow or finger bend.
      float flush=.12*dye+.085*fuzz;
      float flecks=smoothstep(.31,.48,fibre(uvCloth*141.+dye))*grainFade;
      diffuseColor.rgb*=vec3(1.+flush,1.+.69*flush,1.+.53*flush);
      diffuseColor.rgb*=1.-vec3(.086,.14,.155)*flecks;
      roughnessFactor=.59+.068*fuzz;
      relief=.00012*fuzz+.00018*dye;
      if(tailoring.y<-.33){
        // Shade the return of the linen cuff onto the arm. A pair
        // of faint creases rolls underneath the wrist.
        float under=1.-smoothstep(.0,.033,-tailoring.y-.391);
        float bend=abs(tailoring.y+.546+.002*dye+.067*tailoring.x);
        float lines=(1.-smoothstep(.0004,.0022,abs(bend-.0036)))
          *smoothstep(.005,.021,-tailoring.z)*grainFade;
        diffuseColor.rgb*=1.-.22*under-.17*lines;
        relief-=.00032*lines;
      }
    }
    if(kind>6.5){
      float a=atan(tailoring.x,tailoring.z-.008);
      bool hair=kind>7.5;
      vec2 st=hair?vec2(49.*a+tailoring.y*87.+2.*sin(a*3.+tailoring.y*18.),tailoring.y*27.)
                   :vec2(tailoring.x*128.+tailoring.z*161.,tailoring.y*9.);
      float grain=fibre(st)+.5*fibre(st*vec2(3.1,2.6))*grainFade;
      float visibility=1.-smoothstep(.43,1.7,fwidth(st.x));
      relief=.00054*grain*visibility;
      diffuseColor.rgb*=1.+grain*(hair?.89:.64)*visibility;
      roughnessFactor=hair?.56:.75;
    }`}

function tailor(T,close,skin){
  const xyz=[],rgb=[],kinds=[],joints=[],weights=[],index=[],tint=new T.Color()
  const wide=close?48:14,medium=close?20:8,fine=close?10:5
  const cuts=[]
  // Register one continuous cut and its adjacent decorated strips. The
  // first strip supplies the rest shape. Keep no cloth data at distance.
  function sheet(kind,width,height,params){
    const uv=[],first=xyz.length/3
    cuts.push({...params,kind,width,height,first,from:index.length,uv})
    return (u,v)=>{
      if(first+uv.length/2!==xyz.length/3)throw Error('Discontinuous cloth cut')
      uv.push(u,v)
    }
  }
  // Surface ids match Ogmore's dress shader (wool, linen, hide, brass,
  // skin, mail and steel). Wood and hair use directional grain above.
  function strip(bone,dye,kind,n,rows,sample,open=false){
    tint.setHex(dye)
    const first=xyz.length/3
    const hand=kind===4&&dye===skin&&(bone===5||bone===8)
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const u=i/(n-Number(open)),a=2*PI*u
      const [x,y,z,light=1,other=bone,w=0]=sample(a,j,u,i)
      const k=xyz.length/3,l=i===n-1?k+1-n:k+1
      xyz.push(x,y,z)
      if(hand){
        // The inside of either palm is lighter. Carry a little colour
        // over the knuckles and fingertips in the hand's own frame.
        const palm=Math.max(0,Math.min(1,.5+(bone===5?x:-x)*19))
        const warmth=Math.max(0,Math.min(1,(z+.024)*21))
        const pad=palm*warmth
        rgb.push(tint.r*light*(1+.068*warmth+.047*pad),
          tint.g*light*(1-.086*warmth+.154*pad),tint.b*light*(1-.063*warmth+.119*pad))
      }else if(Array.isArray(light))rgb.push(tint.r*light[0],tint.g*light[1],tint.b*light[2])
      else rgb.push(tint.r*light,tint.g*light,tint.b*light)
      kinds.push(kind)
      joints.push(bone,other,0,0)
      weights.push(1-w,w,0,0)
      if(j&&(!open||i<n-1))index.push(k-n,l-n,l,k-n,l,k)
    }
    return first
  }
  function layers(bone,dye,kind,rows,fold=0,n=wide){
    strip(bone,dye,kind,n,rows.length,(a,j)=>{
      const [y,w,d=w,z=0,x=0,tone=1]=rows[j]
      const crease=.56*sin(a*8+j*.23)+.31*sin(a*5-j*.24)+.27*cos(a*13+.45*j)
      const r=fold*crease
      return [x+(w+r)*sin(a),y+r*.36,z+(d+r)*cos(a),tone*(1+14*r)]
    })
  }
  function oval(bone,dye,kind,x,y,z,w,h,d,n=fine){
    const m=close?7:4
    strip(bone,dye,kind,n,m+1,(a,j)=>{
      const b=PI*j/m
      return [x+w*sin(b)*sin(a),y-h*cos(b),z+d*sin(b)*cos(a),.89-.14*cos(b)]
    })
  }
  function rod(bone,dye,kind,start,end,r,tip=r,n=fine){
    const axis=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize()
    const side=new T.Vector3(Math.abs(axis.z)>.91?1:0,0,Math.abs(axis.z)>.91?0:1)
    const s=axis.clone().cross(side).normalize(),c=s.clone().cross(axis)
    strip(bone,dye,kind,n,4,(a,j)=>{
      const p=j<2?start:end,rad=j===0||j===3?0:j===1?r:tip
      return [p[0]+rad*(s.x*sin(a)+c.x*cos(a)),p[1]+rad*(s.y*sin(a)+c.y*cos(a)),
        p[2]+rad*(s.z*sin(a)+c.z*cos(a)),.92+.09*cos(a)]
    })
  }
  // Reuse the ordinary garrison's equipment in the same skinned draw.
  function attach(bone,part,x=0,y=0,z=0,pitch=0,yaw=0,roll=0,scale=1){
    const g=part.geometry,offset=xyz.length/3
    const {position:p,color:c,_surface:k}=g.attributes
    g.scale(scale,scale,scale).rotateX(pitch).rotateY(yaw).rotateZ(roll).translate(x,y,z)
    for(let i=0;i<p.count;i++){
      xyz.push(p.getX(i),p.getY(i),p.getZ(i))
      rgb.push(c.getX(i),c.getY(i),c.getZ(i))
      kinds.push(k.getX(i))
      joints.push(bone,0,0,0)
      weights.push(1,0,0,0)
    }
    for(const i of g.index.array)index.push(offset+i)
    g.dispose()
    part.material.dispose()
  }
  function finish(name,bones,face,look){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setAttribute('_surface',new T.Float32BufferAttribute(kinds,1))
    g.setIndex(index)
    g.computeVertexNormals()
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide})
    const body=new T.SkinnedMesh(g,m)
    body.name=name
    const fabric=movingCloth(T,g,bones,look,cuts)
    if(close){
      dress(body,garmentLook)
      m.customProgramCacheKey=()=>fabric?'living-garment-dynamic-1':'living-garment-6'
    }else compactCloth(T,m,face?.fit)
    body.add(...bones)
    body.bind(new T.Skeleton(bones))
    body.boundingSphere=new T.Sphere(new T.Vector3(0,1.05,0),1.36)
    body.castShadow=body.receiveShadow=true
    return {body,fabric}
  }
  return {strip,layers,oval,rod,attach,finish,wide,medium,fine,close,sheet:close?sheet:null}
}

function legs({layers,strip,oval,medium,close},{mounted,armour,role,step,walking,garden,seat,lady,artisan,rider,stance}){
  const articulated=walking||garden||artisan||stance
  const hose=armour?mail:role==='groom'?0x3f4338:0x685744
  for(const s of [-1,1]){
    const x=s*(seat?lady?.079:.117:mounted?.33:articulated?.103:.131)
    const z=seat?lady?.358+s*.011:.374+s*.038:mounted?.08:articulated?0:step*s
    const h=seat?-.3965:mounted?.087:0
    // A turning carter already has a rigid prop on joint 10.
    const thigh=(s>0?13:10)+(stance?1:0),calf=thigh+1,boot=articulated?thigh+2:fixed
    const toe=mounted?.091:.18
    for(const sole of [true,false]){
      const rows=sole?[[0,.052,.14,.057],[.012,.055,.142,.057],[.018,.052,.14,.057]]:
        [[.013,.052,.14,.057],[.059,.051,.136,.054],[.098,.049,.094,.019],
         [.124,.049,.064,0],[.149,.052,.065,0],[.165,.055,.069,0],[.17,.049,.063,0],[.159,.036,.039,0]]
      if(sole&&mounted&&rider)rows.unshift([0,0,0,.057])
      strip(boot,sole?0x34251e:leather,2,medium,rows.length,(a,j)=>{
        const [y,w,d,o]=rows[j],u=cos(a),lift=Math.max(0,(u-.55)/.45)
        const dx=sin(a)*w*(1+.12*u-.18*lift),dz=d*u+o
        // Work the boot leather at the instep and turn it back over
        // the mail. Keep the last and the tread contact unchanged.
        const light=mounted&&!sole?[.49,.84+.26*lift,.99,.63,.8,1.29,.72,.35][j]:.72+.24*j/rows.length
        return [x+dx+toe*s*dz,h+y+lift*(sole||j===0?.013:j<3?-.019:0)*(w?1:0),
          z+dz-toe*s*dx,light+.08*sin(5*a)]
      })
    }
    if(close)layers(boot,0x352417,2,[[h+.11,.05,.069,z,x],[h+.127,.053,.069,z,x]],0,medium)
    if(seat){
      seatedHose(strip,medium,x,z,hose)
      continue
    }
    if(mounted){
      // The actual saddle, stirrup and rein offsets are in stud.js.
      // Walk back from the fixed sole to the knee, then in over the horse.
      const rows=[
        [.211,.047,.083,.33],[.28,.048,.12,.344],[.34,.058,.14,.353],
        [.42,.068,.174,.368],[.48,.063,.208,.37],[.51,.069,.226,.37],
        [.546,.074,.229,.364],[.593,.082,.209,.336],[.663,.088,.166,.288],
        [.732,.094,.11,.235],[.796,.093,.049,.167],[.844,.076,0,.113],
        [.897,.065,-.019,.092],[.936,.024,-.019,.085]
      ]
      const shade=[.45,.72,.92,1.01,.76,.53,.49,.78,.62,.71,.72,.8,.81,.76]
      strip(fixed,hose,5,medium,rows.length,(a,j)=>{
        const [y,r,v,w]=rows[j],rise=Math.max(0,Math.min(1,(j-5)/5))
        const tone=shade[j]*(.91+.14*s*sin(a)+.08*cos(a*5+j*.4))
        return [s*w+r*sin(a)*(1+.29*rise),y+r*sin(a)*s*rise*.64,v+r*cos(a)*(1+.17*rise),tone]
      })
      // The cup wraps the bent knee. Carry its strap around the back
      // of the mail and turn the upper edge in along the rising thigh.
      const strap=[[.513,.074,.55],[.517,.076,1.2],[.539,.078,.87],[.542,.077,1.28]]
      strip(fixed,leather,2,medium,close?4:2,(a,j)=>{
        const [y,r,tone]=strap[close?j:3*j]
        return [s*(.369-.004*(y-.513)/.029)+r*sin(a),y-.005*cos(a),.228+r*cos(a),tone]
      })
      const cup=close?
        [[.72,.213,.32],[1,.214,.41],[1.015,.22,1.21],[.988,.228,1.03],[.95,.238,.52],
         [.87,.274,.81],[.65,.308,.95],[.35,.325,1.01],[0,.331,.96]]:
        [[1,.211,.31],[.962,.245,.89],[.685,.305,1.06],[0,.331,.92]]
      strip(fixed,iron,6,medium,cup.length,(a,j)=>{
        const [r,depth,tone]=cup[j],v=-r*cos(a),u=r*sin(a)
        return [s*(.369-.033*Math.max(0,v)**2)+.081*u,.528+.082*v,
          depth+.032*v*v,tone*(1+.09*v+.045*cos(4*a)*r)]
      })
      if(close)for(const t of [-1,1]){
        const stud=[[.074,.006],[.079,.006],[.081,.004],[.082,0]]
        strip(fixed,gold,3,8,stud.length,(a,j)=>{
          const [d,r]=stud[j]
          return [s*.369+t*d,.528+r*cos(a),.242+t*r*sin(a),.76+.12*j]
        })
      }
      continue
    }
    const hoseRows=[
      [.12,.039,.046,z,x],[.183,.042,.046,z,x],[.212,.042,.046,z,x],
      [.259,.049,.053,z-.006,x],[.303,.058,.065,z-.011,x*.97],
      [.346,.061,.069,z-.009,x*.95],[.389,.059,.062,z+.002,x*.93],
      [.44,.054,.058,z+.019,x*.91],[.485,.06,.064,z+.022,x*.9],
      [.53,.063,.067,z+.021,x*.89],[.62,.073,.079,z*.6+.012,x*.85],
      [.725,.08,.081,z*.47+.008,x*.79],[.837,.087,.091,0,x*.71]
    ]
    if(articulated){
      strip(thigh,hose,0,medium,hoseRows.length,(a,j)=>{
        const [y,w,d,v]=hoseRows[j]
        const crease=.0016*(sin(7*a+j*.42)+.41*sin(3*a+j*.83))
        const weight=Math.min(1,Math.max(0,(.506-y)/.129))
        return [x+(w+crease)*sin(a),y,v+(d+crease)*cos(a),.91+14*crease,calf,weight]
      })
    }else layers(fixed,hose,armour?5:0,hoseRows,.0013,medium)
    if(armour)oval(fixed,iron,6,x*.91,.464,z+.074,.06,.07,.031,medium)
  }
}

function skirt({strip,layers,oval,wide,close,sheet},{coat,trim,lady,rich,role,armour,mounted,apron,cut,walking,garden,artisan,rider,service}){
  if(mounted){
    // A split surcoat lies on each thigh. Keep the centre clear of
    // the pommel so the saddle and both hands read separately.
    if(rider)saddleSeat(strip,wide,coat)
    else layers(fixed,coat,0,[[.77,.092,.114,-.03],[.789,.136,.16,-.023],
      [.826,.178,.165,-.01],[.898,.188,.167],[.956,.178,.139],[1.006,.158,.125]],.006)
    for(const sign of [-1,1]){
      const bind=sheet?.('flap',wide,8)
      function flap(a,j,u,extra=0){
        const f=j/7,b=.04+u*2.88,k=.008*sin(8*b+2*f)
        bind?.(u,f)
        const x=.17*sin(b)*(1-.34*f)+f*.328+.073*sin(PI*f)
        const z=.14*cos(b)*(1-.061*f)+f*.21
        return [sign*(x+k*sin(b)+extra),.986-.398*f+.068*f*sin(b)+.033*f*cos(b)+.009*sin(5*b)*f,
          z+k*cos(b),.91+12*k]
      }
      strip(fixed,coat,0,wide,8,(a,j,u)=>flap(a,j,u),true)
      strip(fixed,trim,1,wide,2,(a,j,u)=>flap(a,6.76+.24*j,u,.003),true)
    }
  }else{
    const kitchen=role==='cook'
    const bottom=walking?.594+cut*.049:kitchen?(lady?.195+.054*cut:.429):
      lady?.084:role==='scribe'||role==='pilgrim'?.184:rich?.331:armour?.512:.532+cut*.097
    const n=close?15:7
    const bind=sheet?.('skirt',wide,n)
    const pleat=(a,f,extra=0)=>{
      bind?.(a/(2*PI),f)
      // The compact cut has fourteen samples around the skirt. Use
      // broader pleats so its coarser folds stay beneath the apron.
      const bias=close?sin(7*a-.53*f)+.47*cos(12*a+.38*f)+.22*sin(19*a-1.7*f)
        :.76*sin(4*a-.53*f)+.23*cos(5*a+.38*f)
      const ripple=(.005+.011*f)*bias+extra+(garden?.018*Math.min(f*5,1):0)
      const flare=garden&&lady?.054:lady||bottom<.35?.09:.031
      const r=.162+.048*Math.min(f*3,1)+flare*f*f+ripple
      const z=.122+.051*Math.min(f*3,1)+flare*f*f+ripple+(walking?.034*f*f:0)
      // A long skirt bears against the bent knees and falls from there.
      const u=Math.max(0,Math.min(1,(f-.125)/.486))
      const weight=garden&&lady||artisan?u*u*(3-2*u):f*f
      // Draw the front hem back from the coals and hitch it up a little.
      const gather=kitchen?f*f*Math.max(0,cos(a)):0
      return [r*sin(a),1-f*(1-bottom)+f*(.01*sin(4*a)+.01*sin(a+f))+.042*gather,
        z*cos(a)+.023*f-.058*gather,(.89+.137*bias)*(f>.99?.77:1),hem,weight]
    }
    strip(fixed,coat,rich?.08+.14*cut:0,wide,n,(a,j)=>pleat(a,1-j/(n-1)))
    strip(fixed,trim,1,wide,2,(a,j)=>pleat(a,.991-j*.043,.002))
    if(rich&&close){
      for(const f of [.937,.988])strip(fixed,gold,3,wide,2,(a,j)=>pleat(a,f-j*.005,.003))
      // Embroidered chevrons follow the pleats all round the hem.
      strip(fixed,linen,1,wide*4,2,(a,j)=>pleat(a,.962+.014*sin(24*a)-.004*j,.004))
    }
    if(apron){
      const leatherWork=role==='smith'||role==='cooper'
      const length=leatherWork?.85:lady?.89:.97
      const apronPoint=(a,f,u)=>{
        const b=(u-.5)*(1.57-.36*f),[x,y,z,tone,other,w]=pleat(b,f,.008)
        const drape=f*sin(u*PI)
        // Tuck under the belt and let the panel hang clear of the skirt.
        const tuck=.009*Math.max(0,1-9*f)
        return [x-tuck*sin(b),y-.025*drape,z+.006+.008*drape-tuck*cos(b),
          tone*(.84+.1*cos(39*u)),other,w]
      }
      const cloth=artisan?(artisan.fine?0xd5c5a6:cut<.87?0x968775:0xb9a588):
        role==='cook'&&cut<.47?0xc7b595:linen
      strip(fixed,leatherWork?0x653d29:cloth,leatherWork?2:1,wide,n,(a,j,u)=>apronPoint(a,(1-j/(n-1))*length,u),true)
      if(close&&!leatherWork)for(const hem of role==='cook'||service?[.027,.053]:[.027])strip(fixed,trim,1,wide,2,(a,j,u)=>{
        const p=apronPoint(a,length-hem-.009*j,u)
        p[2]+=.002
        return p
      },true)
    }
  }
  layers(fixed,leather,2,[[.971,.16,.133],[.976,.176,.143],[1.014,.176,.143],[1.02,.159,.126]],.0006)
  if(close){
    strip(fixed,gold,3,8,19,(a,j)=>{
      const b=j*PI/9,r=.003*cos(a)
      return [(.029+r)*sin(b),.994+(.022+r)*cos(b),.145+.003*sin(a)]
    })
    oval(fixed,gold,3,.011,.994,.149,.025,.0025,.0025)
    for(let i=1;i<16;i++){
      const a=2*PI*i/16
      oval(fixed,rich?gold:0x271b16,rich?3:2,.176*sin(a),.995,.144*cos(a),.004,.004,.004,6)
    }
  }
}

function ceremonial({strip,oval,rod,wide,medium,close},{role,armour,rich,trim,cut}){
  // The mantle flares across the shoulder heads and dips at the brooch.
  const cape=[[.277,.304,.181],[.296,.301,.18],[.352,.287,.169],
    [.394,.271,.149],[.414,.245,.137],[.448,.162,.109],[.467,.106,.097],[.472,.078,.076]]
  const fall=(a,j,extra=0)=>{
    const [y,w,d]=cape[j],drop=(7-j)/7,s=sin(a),c=cos(a)
    if(armour){
      // Below the shoulders mail hangs almost vertically. Draw it in
      // beneath the arms and let the front and back hang a little lower.
      // The pin and chains sit on the third ring above the binding.
      const loose=Math.max(0,1-j/3),front=Math.max(0,c)
      const draw=cos(4*a+.68*s+.55*cut-.28*j)
      const fold=.72*sin(5*a+cut*PI+.27*j)+.28*cos(9*a-.31*j)
      const relief=drop*(.006*fold-.004*draw)+extra
      const side=s*s,weight=c*c*loose
      return [(w-.024*loose+relief)*s,
        y+.034*side*drop+.019*side*sin(j*.48)-(.036-.012*front)*weight+
          drop*(.008*fold-.007*draw)+.005*side*sin(PI*j/7),
        (d-.014*loose+.05*side+relief)*c-.01*side,
        .84+.155*fold-.127*draw*drop-.22*(1-drop)**3-.116*(j===1)]
    }
    const fold=sin(9*a+j*.26)+.42*cos(13*a-.34*j),r=.012*fold*drop+extra
    const across=s*s,hang=role==='noble'?.078:rich?.014:.025
    const p=[(w+r)*s,y+(hang*across+.011*fold)*drop+.019*across*sin(j*.48),
      (d+r+.05*across)*c-.01*across,.81+.197*fold]
    if(!close){
      // Gather the wool beneath the clasp, clear of both sleeve caps.
      const front=Math.max(0,c)**4
      const pleat=-cos(5*a-.45+.34*drop)
      const weight=Math.max(0,1-j/3)*front
      p[1]+=.008*weight*pleat
      p[2]+=.006*weight*pleat
      p[3]*=.94+.15*pleat*drop-.18*(1-drop)**4-.2*front*(j===3)
    }
    return p
  }
  strip(chest,armour?mail:trim,armour?5:0,wide,cape.length,(a,j)=>fall(a,j))
  strip(chest,rich?gold:leather,rich?3:2,wide,2,(a,j)=>fall(a,j,.002))
  oval(chest,gold,3,.024,.399,.158,.024,.026,.014,medium)
  if(close)oval(chest,rich?0x366b69:0x834d33,3,.024,.399,.171,.011,.013,.007)
  if(close&&(rich||armour)){
    // A speculative double chain, pinned to two discs on the shoulder.
    const end=rich?.161:.119
    for(const sign of [-1,1]){
      const x=end*sign,z=rich?.152:.16
      oval(chest,gold,3,x,.398,z,.013,.013,.012)
      let last=[x,.398,z]
      for(let j=1;j<=14;j++){
        const f=j/14
        const p=[x*(1-f)+f*.022,.398-.058*sin(PI*f),z+(.169-z)*f+.029*sin(PI*f)]
        rod(chest,gold,3,last,p,j%2?.0027:.0018,undefined,5)
        last=p
      }
    }
  }
}

function bodice(kit,look){
  const {strip,oval,layers,rod,attach,wide,medium,close}=kit
  const {coat,trim,role,lady,rich,armour,mounted,skin,broad}=look
  const padded=rich&&!look.seat&&!look.road||armour
  const plain=!padded&&role!=='smith'
  const rows=[
    [-.023,.144,.109],[.022,.16,.126],[.043,.166,.129],[.055,.171,.135],
    [.074,.165,.123],[.101,.156,.116],[.156,.162,.116],[.228,.177,.121],
    [.293,.184,.131],[.342,.195,.126],[.393,.208,.107],[.424,.191,.089],
    [.452,.129,.079],[.462,.084,.071],[.466,.068,.06]
  ]
  const court=courtCut(look)
  kit.clavicles=!!(court||mounted&&look.rider)
  const plainWool=court&&['stud','braid'].includes(court[6])
  const motif=plainWool||look.seat?.kind==='greeting'||mounted&&look.rider?.cut==='strap'?0:
    rich||mounted&&look.rider?.cut==='mantle'?.08+.14*look.cut:armour?(look.cut<.5?.28:.38):0
  function seam(a,j){
    const [y,w,d]=rows[j],t=j/(rows.length-1)
    const gather=Math.exp(-((y-.048)**2)*199)
    const fold=sin(a*9+.77*sin(6*t))+.43*sin(16*a+7*t)
    const puckering=.44*sin(a*22+3*t)*gather
    const diagonal=sin(a*4+49*y+1.3*sin(a*3))*Math.exp(-((y-.21)**2)*53)
    const pressed=plain?Math.max(0,Math.min(1,(y-.336)/.099)):0
    let r=(.0058*fold+.014*puckering+.0041*diagonal)*(1-.8*pressed)
    const front=Math.max(0,cos(a))
    const bust=lady?.028*front*Math.exp(-((y-.29)**2)*148):0
    const shoulder=.009*pressed*sin(a)**4*Math.max(0,1-Math.abs(11-j)*.6)
    let light=(.96+.13*fold+.28*puckering+.071*diagonal-.24*gather)*(1-(padded?.38:.17)*Math.max(0,(t-.55)*2.1))
    if(!close){
      // In the coarse cloth, broad creases pull diagonally from the belt
      // towards the shoulders. Stop below the fitted neckline and binding.
      const slack=Math.max(0,1-Math.abs(y-.19)/.157)
      const pull=sin(4*a+look.cut*PI+12*y+.72*cos(3*a-5*y))
      const shade=front**3*Math.max(0,1-Math.abs(y-.315)/.096)
      r+=.0032*slack*pull
      light*=.97+.19*pull*slack-.21*gather-(padded?.29:.056)*shade
    }
    const p=[(broad*w+r)*sin(a),y+.003*sin(a*7+5*t)*(1-.82*pressed)+shoulder,bust+(d+r)*cos(a),light]
    if(kit.clavicles&&j>6&&j<13)return shoulderPanel(...p,sin(a)**3*Math.min(1,(j-6)/3,(13-j)/2))
    return p
  }
  strip(chest,coat,motif,wide,rows.length,seam)
  // Tuck the upper rings inside the portrait's tapered neck. The first
  // exposed band meets the resident shader's 54% under-chin shade.
  const throat=[[.434,.058,.063,.59],[.502,.052,.051,.54]]
  if(plain)throat.push([.521,.047,.046,.6],[.544,.041,.039,.55],[.565,.032,.031,.43])
  else throat.push([.552,.042,.04,.53])
  strip(chest,look.throat??skin,4,medium,throat.length,(a,j)=>{
    const [y,w,d,tone]=throat[j]
    const c=cos(a),rise=Math.max(0,Math.min(1,(y-.477)/.055))
    const line=1-Math.min(1,Math.abs(c-.72+.56*rise)*3)
    const tendon=.0018*line*line
    return [(w+tendon)*sin(a),y,(d+tendon)*c,tone*(1+.06*line-.037*c)]
  })
  const neck=!plain?
    [[.442,.089,.08],[.46,.093,.081],[.486,.087,.08],
      [.496,.08,.075],[.499,.072,.07],[.506,.067,.065],[.51,.055,.056]]:
    [[.446,.065,.057],[.46,.078,.068],[.478,.086,.078],
      [.484,.078,.071],[.486,.072,.068],[.491,.066,.063],[.494,.054,.056]]
  const shirt=plain&&look.collar<.54?0xb09a7c:linen
  if(armour){
    // The lower return broadens onto the shoulders and the folds rise
    // at the nape. Leave the last two rings inside the turning hood.
    const mailNeck=[[.439,.102,.096,.61],[.455,.118,.108,.88],[.468,.113,.103,1],
      [.477,.105,.096,.89],[.489,.089,.084,.69],[.505,.07,.069,.63],[.51,.055,.056,.57]]
    strip(chest,mail,5,wide,mailNeck.length,(a,j)=>{
      const [y,w,d,tone]=mailNeck[j],s=sin(a),c=cos(a)
      const fold=sin(5*a+.56*j)+.41*cos(9*a-.7*j)
      const r=.0035*fold*sin(PI*j/6)
      return [(w+r)*s,y+r-.006*c,(d+r)*c,tone+.087*fold]
    })
  }else if(look.role==='falconer'){
    // A higher return at the nape, opening below the moving chin.
    strip(chest,shirt,1,wide,neck.length,(a,j)=>{
      const [y,w,d]=neck[j],s=sin(a),c=cos(a),rise=j/(neck.length-1)
      const fold=sin(8*a+1.33*rise)+.41*cos(17*a-2*rise)
      const r=.0017*fold
      const front=Math.max(0,c)**4
      return [(w+r)*s,y+rise*(.021-.012*front+.004*s+r),(d+r)*c,
        .91+.072*fold-.24*rise**4-(close?0:.23*(1-rise)**3+.11*front*rise)]
    })
  }else{
    // Shadow the lower turn of the linen and its return under the jaw.
    if(!close)neck.forEach((row,j)=>row[5]=[.54,.76,.94,1,.82,.66,.49][j])
    layers(chest,armour?mail:shirt,armour?5:1,neck,.0015)
  }
  if(lady&&(look.seat||look.road)){
    // Turn the narrow linen facing up behind the jaw. The collar on
    // the standing mantle would hide too much neck in a seated pose.
    layers(skull,linen,1,[[-.022,.056,.052],[-.012,.065,.062],
      [.01,.064,.063],[.018,.062,.061],[.024,.054,.058]],.0009)
  }else if(armour){
    layers(skull,mail,5,[[-.037,.081,.079,0,0,.58],[-.016,.093,.092,0,0,.73],
      [.005,.088,.09,0,0,.91],[.018,.08,.086],[.023,.074,.075],[.031,.058,.063]],.0024)
  }else if(rich&&lady){
    layers(skull,linen,1,[[-.015,.081,.08],[-.004,.084,.08],
      [.009,.083,.086],[.018,.08,.086],[.023,.074,.075],[.031,.058,.063]],.0019)
  }
  if(mounted&&look.rider)riderShoulders(kit,look,seam)
  else if(padded){
    if(court)courtMantle(kit,look,court)
    else ceremonial(kit,look)
    if(rich||mounted){
      // The weight falls behind both arms, ending above the cantle on horseback.
      const n=close?16:7
      const bind=kit.sheet?.('cape',wide,n)
      const capePoint=(u,f,extra)=>{
        bind?.(u,f)
        const t=(u-.5)*2,w=.178+.129*Math.sqrt(f)
        const fold=sin(35*u+1.7*f)+.42*cos(61*u-.66*f)
        return [w*t,1.404-f*(mounted?.59:1.12)+.042*f*t*t+.013*f*fold,
          -.083-.145*(1-(1-f)**3)-.101*f+.047*t*t-.018*fold-extra,.88+.18*fold,hem,f]
      }
      strip(fixed,trim,0,wide,n,(a,j,u)=>capePoint(u,1-j/(n-1),0),true)
      strip(fixed,rich?gold:coat,rich?3:0,wide,2,(a,j,u)=>capePoint(u,1-j*.024,.002),true)
    }
  }else if(role==='smith'){
    strip(chest,0x653d29,2,medium,6,(a,j,u)=>{
      const f=j/5,x=(u-.5)*(.31-.127*f)
      return [x,.018+.337*f,.153-.34*x*x+.005*sin(17*u+j*.41)]
    },true)
    for(const s of [-1,1]){
      rod(chest,leather,2,[s*.082,.348,.15],[s*.1,.439,.105],.011)
      rod(chest,leather,2,[s*.1,.439,.105],[s*.105,.454,.016],.011)
      oval(chest,gold,3,s*.082,.348,.161,.006,.006,.005)
    }
  }else{
    const buttons=shoulders(kit,look,seam)
    // The old free-standing row was visible above the coat when
    // looking down past the tray. Seat each button on the actual
    // centre seam, including the folds, and stop below the collar.
    if(close&&buttons&&!(rich&&look.seat)){
      const centre=rows.map((_,i)=>seam(0,i))
      for(let j=0;j<buttons;j++){
        const y=.167+.04*j
        const i=centre.findIndex(p=>p[1]>y)
        const [,a,u]=centre[i-1],[,b,v]=centre[i]
        const z=u+(y-a)*(v-u)/(b-a)
        oval(chest,j%2?0xae8147:gold,3,0,y,z+.002,.006,.006,.006)
      }
    }
  }
  if((armour||role==='noble')&&!mounted&&close)attach(fixed,sidearm(),-.211,.931,-.122,.56,.13,-.19)
  if(role==='archer'){
    if(close)attach(fixed,arrows())
    else rod(fixed,leather,2,[.224,.61,-.188],[.234,1.08,-.274],.052,.08,8)
    for(const [x,y] of [[.093,.972],[.15,.98]]){
      rod(fixed,leather,2,[x,y,-.067],[.23,.958,-.237],.014)
    }
    rod(fixed,leather,2,[.113,.893,-.109],[.224,.72,-.208],.012)
  }
  if(look.seat)fastening(kit,look,seam)
  else if(!armour&&!look.apron){
    for(const x of [-.093,-.138])rod(fixed,leather,2,[x,.994,.088],[x,.892,.15],.009)
    layers(fixed,0x74492e,2,[[.81,.035,.016,.157,-.114],[.831,.061,.034,.157,-.114],
      [.886,.069,.043,.157,-.114],[.93,.046,.029,.157,-.114],[.951,.024,.006,.157,-.114]],.002,medium)
    oval(fixed,leather,2,-.114,.906,.183,.064,.036,.024)
    oval(fixed,gold,3,-.114,.882,.204,.008,.008,.005)
  }
}

// The linen cap follows the temples and closes under the jaw. All
// edging shares the same panel coordinates as the cheek flaps.
function coif({strip,oval,close},look){
  const dye=look.frill>.51?0xe4d6b7:0xc8b997
  const seam=0x90745a,thread=0xf3e5c4
  const rows=[[.043,.071,.082,1.21],[.062,.076,.088,1.17],
    [.092,.088,.1,1.21],[.135,.091,.106,1.21],[.159,.092,.107,1.13],
    [.172,.091,.109,.92],[.18,.09,.11,.6],[.185,.089,.11,.35],
    [.189,.089,.11,.16],[.191,.088,.11,0],
    [.202,.087,.108,0],[.223,.079,.101,0],[.24,.065,.084,0],
    [.253,.049,.067,0],[.26,.026,.039,0],[.264,0,0,0]]
  if(!close)rows.splice(10,1)
  // Round the opening over the moving brow. The compact head and the
  // shepherd have fuller foreheads than the two other portrait meshes.
  const inset=!close||look.source==='shepherd'?.0135:look.source==='walker'?.021:.0175
  const closure=rows.findIndex(row=>row[3]===0)
  const spans=close?44:14
  const bias=.73+look.cut*1.87,slant=2*look.fringe-1
  const squash=x=>Math.max(0,Math.min(1,x))
  const ridge=x=>Math.exp(-x*x)
  function cut(u,j,extra=0){
    const [y,w,d,gap]=rows[j],a=gap+u*(2*PI-2*gap)
    const s=sin(a),c=cos(a),front=Math.max(0,c)
    const tuck=inset*front**3*squash((.25-y)/.035)
    // Draw the cloth towards the jaw tapes, gathering more deeply on
    // one side. Keep the fitted opening undisturbed over the brow.
    const side=1-front**2,crown=squash((y-.195)/.06)
    const line=y-.089+.049*c-.009*sin(a*3+bias)
    const pull=side*(ridge((line-.018)/.018)-1.17*ridge(line/.013))
    const gather=side*sin(7*a+1.8*crown+bias)
    const ripple=sin(13*a+j*.39)+.4*cos(21*a-j*.17)
    const fade=squash(w/.048)
    const fold=fade*(.0044*pull+(.0016+.002*crown)*gather+.0015*ripple*(1-.74*front))
    const nape=squash((.128-y)/.085)
    // The occipital ridge on the walker and the watchman's temples
    // need the full cut. Take up the cloth lower down at the nape.
    const back=Math.max(0,-c)
    const support=squash(4*back)*squash((y-.065)/.042)*squash((.228-y)/.036)
    const r=fold+support*Math.max(0,.0015-fold)+extra
    return [(w+r)*s+.005*crown*slant,
      y+fold*.41+.006*nape*(1-c)+.004*nape*sin(3*a+bias),
      (d+r)*c+.012-tuck+(.003+.009*nape)*back**2*fade,
      .88+fade*(.158*pull+.071*gather+.038*ripple)-.088*nape
        +(close?0:squash(7*Math.min(u,1-u))*(fade*(.076*pull+.061*cos(4*a+1.5*crown+bias))-.064*nape))]
  }
  strip(skull,dye,1,spans+1,rows.length,(a,j,u)=>cut(u,j),true)
  // The binding follows the actual facets even on the compact head.
  const along=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  for(const sign of [-1,1]){
    const edge=sign===1?0:1
    const hem=(j,f,h)=>along(cut(edge,j,h),cut(edge+sign/spans,j,h),f*spans)
    strip(skull,seam,1,2,closure+1,(a,j,u)=>hem(j,u*.012,.001),true)
    if(close){
      strip(skull,thread,1,2,closure+1,(a,j,u)=>hem(j,.003+.006*u,.0015),true)
      // Short running stitches inside the folded edge.
      for(let j=0;j<closure;j++){
        const n=Math.ceil((rows[j+1][0]-rows[j][0])/.009)
        for(let k=0;k<n;k++)strip(skull,thread,1,2,2,(a,i,u)=>{
          const f=.016+.003*u
          return along(hem(j,f,.001),hem(j+1,f,.001),(k+.1+.58*i)/n)
        },true)
      }
    }
    // Flat tapes hug the cheeks and twist as they pass under the chin.
    const tape=[cut(edge,0),[sign*.065,.04,.058],[sign*.053,.031,.071],
      [sign*.031,.026,.079],[sign*.005,.023,.085]]
    if(!close)tape.splice(1,1)
    strip(skull,dye,1,close?6:3,tape.length,(a,j)=>{
      const [x,y,z]=tape[j],t=j/(tape.length-1)
      const w=.0068*sin(a),d=.0027*cos(a),b=1.14*t
      return [x+sign*d*cos(b),y+w-.002*sign*sin(PI*t),z+d*sin(b),.84+.15*cos(a)]
    })
    const end=sign>0?.005:.011
    strip(skull,dye,1,2,close?4:3,(a,j,u)=>{
      const t=j/(close?3:2)
      return [sign*(.004+t*(.016+.004*sign)+.009*(u-.5)),
        .024+t*(end-.024)+.003*(u-.5),.085+.009*sin(t*2.1)+.004*(u-.5)*t,.78+.19*u]
    },true)
  }
  if(close)oval(skull,dye,1,.001,.023,.085,.012,.008,.008,10)
  else strip(skull,dye,1,5,4,(a,j)=>{
    const r=j===0||j===3?0:1
    return [.011*sin(a)*r,.015+.005*j,.085+.007*cos(a)*r]
  })
  strip(skull,seam,1,spans+1,2,(a,j,u)=>along(cut(u,0,.001),cut(u,1,.001),j*.2),true)
  if(close)strip(skull,thread,1,spans+1,2,(a,j,u)=>along(cut(u,0,.0015),cut(u,1,.0015),.056+j*.081),true)
  // The sewn centre ridge rises from nape to crown.
  if(close)strip(skull,seam,1,3,rows.length,(a,j,u)=>{
    const p=cut(.5,j,.0014)
    p[0]+=(.5-u)*.004
    p[1]+=.0012*u
    p[3]=u===.5?1.21:.78
    return p
  },true)
}

// Taper the crown and lean it to one side. Keep the opening above
// the moving brows even on the compact head.
function softCap({strip,oval,close,wide,medium},{hat,felt,trim,rich,frill,road}){
  const band=hat==='band',turned=hat==='turned'
  const crown=band?[[.185,.094,.117],[.188,.096,.119],[.206,.095,.116],[.21,.091,.111]]:
    turned?[[.182,.089,.111],[.187,.097,.12],[.21,.096,.118],
      [.224,.092,.113],[.229,.086,.107],[.24,.081,.107],[.26,.067,.093],
      [.274,.045,.066],[.278,.023,.037],[.276,0,0]]:
    [[.184,.089,.11],[.191,.095,.117],[.2,.095,.115],[.221,.088,.109],
      [.244,.081,.102],[.265,.066,.086],[.288,.05,.062],
      [.301,.036,.043],[.31,.021,.026],[.312,0,0]]
  const lean=frill>.5?1:-1
  function cut(a,j,extra=0){
    const [y,w,d]=crown[j],f=j/(crown.length-1)
    const s=sin(a),c=cos(a),tilt=lean*s
    const crimp=sin(6*a+f*3)+.52*cos(a*11-f*4)
    const r=(band?.0009:.0026)*crimp*(1-f)+extra
    const tip=band?0:f*f
    const drop=turned?.01*(1-c)+.009*tilt:band?.004*(1-c):.005*(1-c)+.005*tilt
    const fold=close?0:(j===0?-.26:j===1?.1:j===2?-.06:0)+.086*crimp
    return [(w+r)*s+lean*tip*(turned?.018:.04),
      y-drop*(1-tip)+.67*r,(d+r)*c+.01-.028*tip,
      .89+.061*crimp+(turned&&j===4?-.21:0)+fold]
  }
  strip(skull,felt,0,wide,crown.length,(a,j)=>cut(a,j))
  const line=band||rich?gold:trim
  if(!close&&!road&&(rich||band)){
    // A single woven stripe follows the rolled edge in the fallback.
    strip(skull,line,3,wide,2,(a,j)=>{
      const p=cut(a,turned?3:1,.0017)
      p[1]+=.003*j
      p[3]*=.71+.39*j
      return p
    })
  }
  if(close){
    for(const row of band?[1,2]:turned?[3]:[1]){
      strip(skull,line,band||rich?3:0,wide,2,(a,j)=>{
        const p=cut(a,row,.0017)
        p[1]+=.003*j
        return p
      })
    }
    if(band||rich){
      oval(skull,gold,3,0,.198,.129,.012,.012,.004,medium)
      oval(skull,0x364f51,3,0,.198,.132,.007,.008,.003)
    }
    if(band)for(let j=1;j<=14;j++){
      const [x,y,z]=cut(2*PI*j/15,1,.002)
      oval(skull,gold,3,x,y+.01,z,.003,.003,.003)
    }
  }
}

// Two cuts of working wool. The broad cap settles over its contrasting
// facing. On the higher felt hat the turned edge is the same cloth.
function keeperCap({strip,wide,close},{hat,felt,coat,frill}){
  const broad=hat==='cap',lean=broad||frill>.5?1:-1
  // Height, width, depth, forward offset, lay and tone from rim to crown.
  const crown=broad?[
    [190,91,110,10,0,.68],[198,102,123,13,0,.68],[206,106,125,12,4,.81],
    [218,115,128,9,10,1.02],[236,111,121,4,17,.96],
    [254,81,93,-4,24,.93],[263,0,0,-16,35,.86]
  ]:[
    [184,89,110,10,0,.74],[193,96,117,10,0,.82],[205,94,116,9,2,.72],
    [222,91,111,7,5,1.01],[246,81,103,2,11,.93],
    [271,61,79,-6,20,.98],[291,38,46,-12,29,.91],[302,0,0,-18,39,.89]
  ]
  const facing=broad?[[188,94,117,10,.72],[193,102,122,11,1.06],[202,104,122,11,.81]]:
    [[182,89,110,10,.62],[187,97,121,10,1.04],[200,96,119,10,.88]]
  if(close&&!broad)facing.push([202,93,117,10,.54])
  function brim(a){
    return -5*(1-cos(a))-(broad?3:5)*lean*sin(a)+1.7*sin(3*a-.9)
  }
  strip(skull,broad?coat:felt,0,wide,facing.length,(a,j)=>{
    const [y,w,d,z,t]=facing[j],wear=.67*sin(7*a)+.45*cos(4*a-.5)
    const roll=close?0:(j===1?.23:-.19)+.07*cos(4*a)
    return [(w+wear)*sin(a)*.001,(y+brim(a))*.001,(z+(d+wear)*cos(a))*.001,t+.08*wear+roll]
  })
  strip(skull,felt,0,wide,crown.length,(a,j)=>{
    const [y,w,d,z,x,t]=crown[j],f=j/(crown.length-1)
    const side=sin(a)*lean,front=cos(a),press=4*f*(1-f)
    // A long diagonal tuck on the falling side, with shorter pinches
    // where the wool gathers above the brow. Ease out at both ends.
    const b=lean*a+.53*f
    const tuck=Math.max(0,cos(b-1.28))**11
    const pinch=Math.max(0,cos(b+.42))**26+.73*Math.max(0,cos(b+1.66))**15
    const roll=sin(4*b-.72)+.57*cos(7*a-2.6*f)
    const r=press*(3.4*roll-5*tuck-6*pinch)
    const fall=press*((broad?10:6)*side+5*tuck+4*pinch-1.8*roll)
    return [(lean*x+(w+r)*sin(a))*.001,(y+brim(a)*(1-f)-fall)*.001,
      (z+(d+r)*front)*.001,t+press*(.086*roll-.23*tuck-.24*pinch)*(close?1:1.51)]
  })
}

function millinery(kit,look){
  const {strip,layers,oval,rod,attach,wide,medium,close}=kit
  const {role,hair,hat,trim,skin,armour,lady,rich,coat}=look
  if(look.visor){
    if(close)attach(skull,greatHelm(),0,.004,0,0,0,0,.837)
    else{
      layers(skull,mail,5,[[-.024,.102,.111],[.056,.106,.126]])
      // Match Ogmore's greatHelm at .837 scale. The sight stops at
      // the temples. A central ridge carries the cross over the slit.
      const rim=[
        [.028,.109,.132,.41],[.036,.112,.135,1.09],
        [.138,.118,.147,.82],[.161,.118,.147,.81],
        [.182,.118,.146,.43],[.191,.121,.149,1.13],
        [.283,.103,.124,.78],[.288,.107,.128,1.19],
        [.298,.1,.119,.69],[.304,0,0,.88]
      ]
      const step=PI/8
      // k counts facets from the nose. Interpolate along the flat
      // plates so the breaths and fasteners never float off the shell.
      function plate(k,j,offset=0){
        const [y,w,d,tone]=rim[j],n=Math.floor(k),u=k-n
        const a=n*step,b=a+step
        const x=(1-u)*sin(a)+u*sin(b),z=(1-u)*cos(a)+u*cos(b)
        const ridge=j===9?0:.009*Math.max(0,1-Math.abs(k))
        const wear=.061*cos(7*k*step+.17*j)+.034*sin(3*k*step+j+look.cut*9)
        return [(w+offset)*x,y,(d+offset)*z+ridge,tone+wear]
      }
      strip(skull,iron,6,16,rim.length,(a,j,u,i)=>plate(i>8?i-16:i,j))
      strip(skull,0x171616,2,5,2,(a,j,u,i)=>plate(i-2,j+2,.0015),true)
      const nasal=[[.032,.013,.144],[.134,.009,.159],[.14,.027,.16],
        [.155,.027,.16],[.162,.009,.16],[.218,.011,.158],[.232,.014,.153]]
      strip(skull,0xb4894f,3,3,nasal.length,(a,j,u,i)=>{
        const [y,w,z]=nasal[j]
        return [(i-1)*w,y,z-Math.abs(i-1)*w*.36,i===1?1.17:.61]
      },true)
      function stamp(k,j,t,r,vent=false){
        const offset=j===1&&!vent?.004:.002
        const p=plate(k,j,offset),q=plate(k,j+1,offset)
        const x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,z=p[2]+(q[2]-p[2])*t
        strip(skull,vent?0x181717:gold,vent?2:3,2,2,(a,h,u,i)=>{
          const side=r*(i+h-1)
          return [x+side*cos(k*step),y+r*(h-i),z-side*sin(k*step),.85+.51*(h-i)]
        },true)
      }
      for(const sign of [-1,1]){
        for(let j=0;j<4;j++)for(let i=0;i<5-j%2;i++){
          stamp(sign*(.59+.39*i+.195*(j%2)),1,.23+.19*j,.0062,true)
        }
        // The turned edge of each cheek plate laps the rear piece.
        strip(skull,iron,6,3,5,(a,j,u,i)=>{
          const p=plate(sign*2.43+.111*(i-1),j,i===1?.003:.0012)
          p[3]=i===1?1.23:i===1+sign?.33:.69
          return p
        },true)
        for(const t of [.14,.8])stamp(sign*2.43,1,t,.006)
      }
      for(let i=0;i<16;i++)stamp(i-7.5,4,.61,.0058)
    }
    return
  }
  if(look.mounted&&look.rider)return ridingHood(kit,look)
  if(lady)return headwear(kit,look)
  if(hat==='coif')return coif(kit,look)
  // Hair and linen follow the cropped Rocketbox heads. Leave room for
  // the cheeks, eyebrows and upper eyelids at their full expression.
  const rows=[[.01,.061,.071,1.49],[.046,.074,.096,1.43],[.091,.086,.099,1.51],
    [.116,.09,.105,1.39],[.143,.092,.11,1.17],[.17,.092,.108,1.03],
    [.184,.09,.102,.73],[.198,.088,.104,0],[.219,.082,.098,0],
    [.24,.067,.086,0],[.254,.042,.062,0],[.263,0,0,0]]
  const loose=hat==='bare'||hat==='hood'
  if(armour){
    strip(skull,mail,5,wide+1,rows.length,(a,j,u)=>{
      const [y,w,d,gap]=rows[j],b=gap+(2*PI-2*gap)*u
      const wave=sin(b*15+.76*j)*.55+sin(23*b-.49*j)*.3+.15*cos(9*b)
      const r=.004*wave,lower=(1-j/11)**4
      return [(w+r)*sin(b),y+.006*wave+.013*wave*lower,
        (d+r)*cos(b)+.011-.012*lower,.87+.32*wave-.29*lower]
    },true)
  }else{
    const short=look.crop===0,curly=look.crop===2
    const part=look.frill>.5?-1:1,phase=2*PI*look.fringe
    const covered=!loose&&hat!=='band'
    // Keep the same parting and the cut behind the ears at both levels.
    // The last ring converges at one point to close the crown.
    const gaps=close?[1.91,1.83,1.69,1.36,1.17,1.02,loose?0:.73]:
      [1.91,1.83,1.73,1.64,1.23,.95,loose?0:.73]
    if(!close){
      // The cropped portrait includes its own ears. Roll a narrow helix
      // into a shaded bowl on the substitute, rooted under the temple.
      const ear=[[.065,1.04,.54],[.086,1,.91],[.089,.72,1.12],[.08,0,.39]]
      for(const sign of [-1,1])strip(skull,skin,4,8,ear.length,(a,j)=>{
        const [x,r,tone]=ear[j],u=sign*r*sin(a),v=r*cos(a)
        return [sign*(x+.004*v-.003*u),.119+.029*v,
          .018+.014*u*(1+.24*v)-.005*v,tone+.081*u-.074*v]
      })
    }
    function scalp(j,b,depth=0,shade=1){
      const i=Math.min(10,Math.floor(j)),q=j-i
      const mix=k=>rows[i][k]*(1-q)+rows[i+1][k]*q
      const y=mix(0),w=mix(1),d=mix(2)
      const lower=(1-j/11)**4,tip=Math.min(1,11-j)
      const tuck=covered?Math.max(0,y-.16)*.32:0
      const side=sin(b),front=cos(b)
      const wave=.65*sin(6*b+.65*j+phase)+.35*cos(11*b-.59*j)
      const cut=lower*((short?.039:rich?.006:.013+.012*look.fringe)
        +.022*side*side+.004*wave)
      const sweep=loose&&front>0?.003*front*part*side:0
      const r=depth+tip*((curly?.0042:.0026)*wave+.004*lower)
      return [(w+r-tip*tuck*.49)*side,
        y+cut-tuck+tip*(.0035*wave+sweep),
        (d+r-tip*tuck*.47)*front+.011-.012*lower,
        shade*(.86+.14*wave-.21*lower)]
    }
    strip(skull,hair,8,wide+1,rows.length,(a,j,u)=>{
      const gap=gaps[j]??0,b=gap+(2*PI-2*gap)*u
      if(close)return scalp(j,b)
      // Use the existing rings for the swept locks and the short
      // return in front of each ear. Darken the roots under the band.
      const ridge=cos(5*b+phase+.46*j)+.53*sin(8*b-.21*j)
      const root=covered&&j>=5?.29:0
      const relief=cos(b)>.5?Math.max(0,ridge):ridge
      const p=scalp(j,b,.0027*relief*Math.min(1,11-j),1+.21*ridge-root)
      if(j===4&&(u===0||u===1)){
        p[1]-=short?.008:.016
        p[2]+=.005
      }
      return p
    },true)
    if(close){
      // Lay shallow overlapping locks back into the scalp at either
      // end. Rounded edges leave a soft, uneven line over the nape.
      function lock(bearing,start,end,width,seed,temple=false,fringe=false){
        const steps=curly?10:8
        const twist=sin(seed*2.37+phase)
        strip(skull,hair,8,7,steps+1,(a,j,u)=>{
          const t=j/steps,cross=2*u-1,edge=cross*cross
          const arc=sin(PI*t)
          const rise=(.22+.13*twist)*edge*(1-t)
          const row=start+(end-start)*t+rise
          const bend=curly?.085*sin(8*t+seed):.052*twist
          const sweep=fringe?part*(.31+.12*twist)*(1-t):part*.13*arc
          const b=bearing+sweep+arc*bend+cross*width*(.65+.35*arc)
          const ridge=.84+.16*sin(3*PI*u+seed+t)
          const r=(fringe?.012:curly?.011:.008)*ridge*arc*(1-edge)
          const sink=temple?.013*(1-t)**2:fringe?.008*(1-t)**4:0
          return scalp(row,b,r-.0028*edge-.002*(1-arc)-sink,
            1+.09*twist+.09*ridge-.24*edge)
        },true)
      }
      for(let i=0;i<13;i++){
        const b=1.74+2.81*i/12+.036*sin(i*7+phase)
        const lift=.36+.26*sin(i*2.72+phase)+(i===0||i===12?1.37:0)
        lock(b,lift,covered?5.42:7.34,.17+.029*cos(3*i+phase),i)
      }
      // A short return in front of each ear, clear of the moving jaw.
      for(const s of [-1,1]){
        lock(s*1.36,short?2.65:2.09,5.39,.114,15+s,true)
        lock(s*1.57,2.74,5.74,.141,18+s)
      }
      if(loose)for(let i=0;i<10;i++){
        const b=(i/9-.5)*2.14-part*.18
        const dip=.23*sin(2.47*i+phase)+.15*look.fringe
        lock(b,(short?5.94:5.6)+dip,9.47,.22+.038*sin(i*4.7),23+i,false,true)
      }
    }
  }
  if(armour){
    // A flared, rolled brim, riveted band and deep crown. Continue the
    // mail from behind the jaw to the throat to cover the neck in profile.
    strip(skull,mail,5,wide+1,8,(a,j,u)=>{
      const f=j/7,gap=.06+1.09*Math.sqrt(f),b=gap+(2*PI-2*gap)*u
      const w=.094+.021*(1-f)**3+.005*sin(f*PI)
      return [w*sin(b),-.027+.226*f+.003*cos(11*b),
        (w+.022)*cos(b)+.009,.78+.09*cos(8*b)]
    },true)
    // Pitch the brim up at the brow and down across the nape. Keep a
    // turned edge on the thinner lip and seat the bowl over the mail.
    const crown=[[.196,.095,.111,.006],[.182,.132,.154,.005],
      [.169,.154,.177,.005],[.172,.158,.18,.005],[.176,.155,.177,.005],
      [.196,.121,.144,.006],[.202,.107,.128,.006],[.218,.105,.125,.006],
      [.249,.099,.118,.004],[.274,.082,.099,.002],[.292,.055,.068,0],
      [.299,.026,.033,-.002],[.301,0,0,-.003]]
    function plate(a,j,extra=0){
      const [y,w,d,z]=crown[j],c=cos(a)
      const slope=.013*c*Math.min(1,w/.13)
      return [(w+extra)*sin(a),y+slope,(d+extra)*c+z,j<3?.56:.96+.042*cos(5*a)]
    }
    strip(skull,iron,6,wide,crown.length,(a,j)=>plate(a,j))
    strip(skull,0x575149,6,wide,3,(a,j)=>plate(a,j+2,.001))
    strip(skull,leather,2,wide,2,(a,j)=>plate(a,j+6,.0016))
    if(close)for(let i=0;i<14;i++){
      const a=i*2*PI/14,p=plate(a,6,.0016),q=plate(a,7,.0016)
      oval(skull,gold,3,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.0038,.0038,.0038)
    }
  }else if(hat==='brim'){
    const straw=role==='pilgrim'?0x735537:0xb58b50
    layers(skull,straw,1,[[.194,.094,.116,.01],[.179,.188,.199,.013],
      [.185,.193,.201,.013],[.208,.106,.121,.01],[.261,.089,.107],[.286,.049,.068],[.29,0,0]],.002)
    layers(skull,trim,0,[[.208,.109,.124,.01],[.224,.106,.12,.01]])
  }else if(role==='falconer'&&(hat==='cap'||hat==='felt')){
    keeperCap(kit,look)
  }else if(hat==='cap'){
    if(!close)keeperCap(kit,look)
    else{
      layers(skull,look.felt,0,[[.19,.091,.11,.01],[.195,.102,.123,.014],
        [.208,.113,.127,.013,.006],[.224,.115,.124,.008,.012],
        [.246,.107,.117,.002,.021],[.264,.074,.089,0,.027],[.272,0,0,-.017,.033]],.003)
      layers(skull,coat,0,[[.189,.095,.117,.009],[.197,.103,.12,.01],[.204,.104,.12,.01]],.001)
    }
    if(rich)oval(skull,gold,3,.081,.225,.107,.015,.017,.008,medium)
  }else if(!loose)softCap(kit,look)
}

// Fold a leather glove around the narrow rein. In the rider's hand
// frame +Z runs from cuff to knuckles and +Y is the thumb edge. Cut
// the profiles in millimetres so both grips keep the same attachment.
function ridingGlove(strip,hand,s,rider,compact=false){
  const hide=rider?.hide??0x69412d
  const palm=[[-91,12,16,19],[-77,13,29,34],[-59,13,31,36],
    [-46,14,32,38],[-33,15,31,41],[-19,15,30,43],[-7,18,26,42],
    [4,21,20,39],[12,23,12,32],[16,23,0,0]]
  function band(a,k,r=0){
    const [z,x,w,h]=palm[k]
    const crease=.6*cos(a*4+k*.78)
    return [s*(x+(w+r+crease)*cos(a))*.001,(h+r+crease)*sin(a)*.001,z*.001,
      .84+.08*sin(a)+.08*crease]
  }
  strip(hand,hide,2,compact?7:12,palm.length,(a,j)=>band(a,j))
  if(rider)gloveEdge(strip,hand,band,rider,compact)
  else strip(hand,0x9d6a41,2,12,2,(a,j)=>{
    const p=band(a,2,1.2)
    p[2]+=.002*j
    return p
  })
  // Unequal finger lengths and staggered knuckles. The tips tuck into
  // the palm. Only a small channel remains for the leather between them.
  for(let i=0;i<4;i++){
    const y=[-29,-10,9,28][i],r=[9.3,10.3,10.5,10.3][i]
    const reach=[-5,0,3,1][i],radius=[17,19,20,19][i]
    strip(hand,hide,2,compact?5:9,compact?7:12,(a,j)=>{
      if(compact)j=Math.min(11,j*2)
      const b=-.61+j*.381
      const d=r*(j===11?.12:j===10?.78:1+.11*cos(4*b))
      const x=7+(radius+d*cos(a))*cos(b)
      const z=reach+(23+d*cos(a))*sin(b)
      const shade=.86+.11*cos(a)-.14*(j===3||j===7)
      return [s*x*.001,(y+d*sin(a)-.21*i*j)*.001,z*.001,shade]
    })
  }
  // Oppose the thumb over the index finger, closing the top of the fist.
  const thumb=[[4,14,-61,19],[-3,18,-48,20],[-10,24,-35,19],[-13,29,-23,17],
    [-12,33,-13,15],[-8,37,-4,14],[-3,39,4,13],[3,40,11,13.5],
    [9,39,18,12.4],[13,37,23,11],[15,35,26,8],[16,34,28,.5]]
  strip(hand,hide,2,compact?6:12,compact?7:thumb.length,(a,j)=>{
    if(compact)j=Math.min(thumb.length-1,j*2)
    const [x,y,z,r]=thumb[j]
    const p=thumb[Math.max(0,j-1)],q=thumb[Math.min(thumb.length-1,j+1)]
    const b=Math.atan2(q[0]-p[0],q[2]-p[2])
    return [s*(x+r*cos(a)*cos(b))*.001,(y+r*sin(a))*.001,(z-r*cos(a)*sin(b))*.001,
      .93+.09*sin(a)-(j===5||j===8?.12:0)]
  })
}

// Bare hands at the counter. Start inside the cuff and carry a single
// taper through to the knuckles. A pointing hand keeps the index finger
// clear, a cupped hand takes the sample's weight across all four.
function bareHand(strip,look,hand,s,grip,compact=false,shaft=0){
  const {role,skin,partner}=look
  const pinch=look.service&&s>0
  const tray=!!look.duty
  const coin=partner?.portrait&&role==='noble'&&s>0
  const greet=look.seat?.kind==='greeting'&&s<0||look.road?.id==='kidwelly'&&s>0
  const resting=compact&&look.seat?.kind==='guest'
  const folded=compact&&partner?.portrait&&!grip&&!coin&&(role==='noble'||role==='lady'||role==='archer')
  const stave=shaft>0
  const side=partner?.side,kind=partner?.market?.kind
  const point=kind&&side>0&&!grip&&kind!=='bread'&&(s<0?role==='merchant':role!=='merchant')
  const cup=coin||kind&&side>0&&!grip&&!point||s>0&&look.seat?.kind==='apple'
  const palm=grip?[
    [-94,12,18,22],[-76,13,26,31],[-55,15,25,34],[-36,18,25,37],
    [-24,23,23,38],[-11,30,17,39],[0,33,14,38],[9,32,10,35],[15,32,0,0]
  ]:[
    [-94,12,18,22],[-76,13,25,31],[-56,11,23,33],[-39,8,23,36],
    [-22,6,23,39],[-7,4,21,39],[4,3,17,38],[13,3,12,34],[18,2,0,0]
  ]
  // Thicken the pad behind the fingers against the spoon. Eight facets
  // otherwise leave daylight on the far side of the wrapped shaft.
  if(compact&&look.cook&&grip)palm[6]=[1,31,16,38]
  if(stave&&shaft<1)palm[6]=[1,31,15,38]
  // A bare wrist needs a rounded root where the palm turns across
  // the forearm. The longer taper of a sleeved hand belongs inside a cuff.
  if(look.service||look.cook||look.artisan||look.road?.rolled)
    palm.splice(0,2,[-88,13,1,1],[-79,13,19,21],[-68,13,25,28])
  strip(hand,skin,4,compact?8:14,palm.length,(a,j)=>{
    const [z,x,w,h]=palm[j]
    const d=compact?1:1+.045*cos(4*a)+.031*sin(a*7)
    // Fan the extensor tendons out from the wrist and shade the hollow
    // beside the thumb pad. Leave the load-bearing surface untouched.
    const back=cos(a),up=sin(a),fan=Math.max(0,1-Math.abs(z+21)/49)
    const tendon=cos(up*(6+4*fan)+.35+z*.012)
    const relief=fan*Math.max(0,back)*(.031-.105*tendon)
    const hollow=Math.max(0,-back)*Math.max(0,1-Math.abs(up-.23-z*.006)*2.1)
    const tone=.91+.062*up+relief-.18*fan*hollow-(z>0?.095:0)
    return [s*(x+w*d*cos(a))*.001,h*d*sin(a)*.001,(z+1.6*sin(a))*.001,tone]
  })
  function digit(path,finger=-1,joint=hand){
    // In the compact coach keep the gesture, including the thumb and
    // each fingertip. Sample every other ring with the original tangent.
    const step=compact?2:1,last=path.length-1
    const thumb=finger===-1,turn=thumb?(pinch?PI:grip?2.7:2.25):0
    const open=greet||point&&finger===3
    strip(joint,skin,4,compact?5:9,Math.ceil(last/step)+1,(a,i)=>{
      const j=Math.min(last,i*step)
      const [x,y,z,r]=path[j]
      const p=path[Math.max(0,j-1)],q=path[Math.min(path.length-1,j+1)]
      const b=Math.atan2(q[0]-p[0],q[2]-p[2]),h=r*(1-.052*cos(4*a))
      // Light each phalanx across its own bend. The deep valleys belong
      // between adjacent fingers, never on the two exposed outside edges.
      const back=cos(a-turn),side=sin(a),tip=last-j
      const adjacent=!thumb&&(side>0?finger<3:finger>0)
      const valley=adjacent?side**4*(open?.12:.31)*(1-.57*j/last):0
      const fold=thumb?tip===4:j===4||j===7
      const crown=thumb?tip===5:j===2||j===5||j===8
      const knuckle=fold?-.13+.046*back:crown?.094*Math.max(0,back):0
      // A short matte nail and lighter worn edge on the existing distal
      // rings. On a pinch the thumb nail faces away from the forefinger.
      const plate=Math.max(0,Math.min(1,(back-.59)*3.1))
      const nail=plate*(tip===1?.29:tip===2?.205:tip===3?.057:0)
      const shade=.924+.047*back-valley+knuckle+nail-(j<2?.106:0)
      const pad=thumb&&stave&&role==='pilgrim'?2*sin(PI*j/last):0
      return [s*(x-pad+h*cos(a)*cos(b))*.001,(y+h*sin(a))*.001,(z-h*cos(a)*sin(b))*.001,shade]
    })
  }
  for(let i=0;i<4;i++){
    const y=[-27,-10,8.5,26][i],r=[8.2,9.1,9.6,9.2][i]
    const length=[60,74,80,76][i]
    if(pinch&&i===3){
      // The forefinger stays under the selvedge while the thumb lifts.
      digit([[6,26,-3,11],[7,26,7,10],[5,26,16,9],[1,26,24,9],
        [-5,26,30,9.5],[-12,26,34,9],[-18,26,37,8.4],[-21.5,26,42,8.7],
        [-22,26,47,9.1],[-21,26,50,7.8],[-19,26,52,5.5],[-17,26,54,.8]],i)
      continue
    }
    const arc=stave?[[31,-11],[33,-1],[31,10],[26,17],[20,22],[10,25],[0,25],[-10,22],[-18,17],[-21,12],[-23,5],[-23,1]]:
      grip?[[32,-11],[35,-1],[33,12],[28,21],[21,26],[10,29],[0,29],[-10,25],[-18,20],[-22,14],[-24,7],[-25,3]]:
      pinch?[[6,-3],[7,6],[5,14],[1,20],[-6,25],[-13,27],[-21,26],[-27,22],[-30,17],[-31,12],[-30,8],[-28,5]]:
      point&&i<3?[[6,-3],[7,9],[5,20],[0,29],[-8,35],[-18,38],[-28,37],[-37,32],[-42,24],[-43,18],[-42,13],[-41,10]]:
      [[6,-3],[6,10],[5,19],[4,26],[2,34],[0,42],[-3,52],[-6,60],[-9,67],[-12,73],[-14,78],[-15,80]]
    digit(arc.map(([x,z],j)=>{
      const f=j/11
      const scale=grip?1:length/80
      // Leave the inner fingers room to settle over the apple in
      // Kenfig. Its centre stays fixed through the whole wrist turn.
      const bend=grip||pinch?0:point?(i===3?-4:0):tray?9-1.5*i:cup?22:greet?17-4*i:
        role==='pilgrim'&&look.walking?8:13
      const spread=grip?-i*f*.71:(i-1.5)*(point?1.5:greet?5.37:2.83)*f
      const radius=r*[1.2,1.14,1.06,.98,1.025,.95,.91,.94,.83,.78,.57,.06][j]
      if(stave){
        // Thicker handles open the knuckles further. Bring the long
        // forefinger back to the wood before the thumb folds across.
        const reach=shaft-[0,.01,.01,.03][i]
        return [x*reach,y+spread,z*reach+(i-1)*.6,radius]
      }
      if(resting||folded){
        // Relax the fingers over the belt or lap. The two outer fingers
        // fold first, with a little more tension in the left hand.
        const curl=(s<0?[18,14,8,4]:[13,10,5,2])[i]+(folded?2:0)
        const u=Math.max(0,(f-.27)/.73)
        return [x+3*sin(PI*f)-(9+curl*.46)*u*u,y-(i-1.5)*f,
          z*scale-curl*u,radius*(1+.09*(1-f))]
      }
      return [x-bend*f*f,y+spread,z*scale+(grip?i-1:0),radius]
    }),i)
  }
  // Catch the top of the shallow loop without dipping into the load.
  // The fingers follow the basket side, the thumb lies over the strap.
  if(tray)return digit([[2,16,-57,15],[-4,23,-45,15],[-9,29,-36,14],
    [-12,34,-28,13.5],[-15,38,-22,12.7],[-17,40,-14,12],
    [-18,40,-5,11.6],[-18,39,4,11.1],[-17,37,12,10.5],
    [-16,36,20,9.3],[-15,35,25,6.5],[-14,35,28,.8]])
  if(pinch)return digit([[1,16,-57,15],[-5,24,-44,15],[-12,29,-35,14.2],
    [-18,32,-26,13.4],[-25,37,-16,12],[-32,40,-5,12],[-37,40,6,11.7],
    [-40,38,17,11.3],[-42,33,31,11],[-42,28,42,10.7],[-41,26,47,10.1],
    [-39.5,26,51,8.4],[-38,26,54,5.6],[-37,26,56,.7]],-1,10)
  if(greet){
    // The thumb opens out from the palm for the greeting instead of
    // curling across it as it would when supporting a sample.
    return digit([[1,16,-58,15.5],[-4,23,-48,16.7],[-9,30,-39,18.5],
      [-12,37,-32,19.9],[-14,43,-24,18.3],[-15,49,-17,15.6],
      [-15,55,-9,13.1],[-14,60,-1,11.8],[-12,64,7,10.7],
      [-10,67,14,10.3],[-9,69,20,8.9],[-8,70,24,6],[-8,70,26,.6]])
  }
  const base=[[1,16,-57,15.5],[-5,24,-44,15.3],[-12,29,-35,14.2],[-18,32,-26,13.4]]
  digit(base.concat(grip?[[-24,34,-16,13],[-27,32,-6,12],[-28,29,4,11],[-25,25,14,10],
    [-19,22,21,10],[-13,20,25,8],[-9,19,27,.7]]:
    [[-24,37,-17,12],[-29,40,-10,11],[-34,42,-4,10.6],[-39,42,3,10.3],
      [-43,41,9,9.4],[-46,39,13,8],[-48,38,16,5.7],[-49,37,18,.8]]))
}

// The loose end of the jesses lies in the shorter glove. Against the
// talons the other glove has a second layer across the thumb and wrist.
function hawkingGlove(strip,hand,s,close){
  const perch=s<0,hide=perch?0x78452a:0x67422c,welt=0xae7441
  const sides=close?16:8
  const wrist=[-60,16,44,47.2,.91]
  // The bell follows the forearm up to the wrist, where it joins the
  // hand's own frame. Turn the cut edge back on itself over the sleeve.
  if(perch){
    const cuff=close?[[427,49,.55],[421,57,.71],[422,62,1.14],[428,63,1.03],
      [432,62,.67],[437,61,.88],[454,58,1.04],[484,54,.95],[502,54,1.02],
      [513,49,.66],[521,51,.96],[537,47,.82],[546,46,.8]]:
      [[427,46,.57],[421,63,1.16],[434,61,.83],[484,55,1],[515,49,.72],[546,46,.88]]
    function bell(a,j,rise=0){
      const [d,r,light]=cuff[j]
      const fold=sin(5*a+.046*d)+.63*cos(3*a-.095*d)
      const width=r+rise+1.43*fold
      return [.001*width*sin(a),-.001*(d+5*cos(a+.3)),.001*width*cos(a),light+.085*fold]
    }
    strip(hand-1,hide,2,sides,cuff.length+1,(a,j)=>j<cuff.length?bell(a,j):
      [(wrist[2]*sin(a)-wrist[1])*.001,wrist[3]*cos(a)*.001,wrist[0]*.001,wrist[4],hand,1])
    if(close){
      // Skived binding and a narrow line of stitches just inside it.
      strip(hand-1,welt,2,sides,3,(a,j)=>bell(a,2+j,.85))
      strip(hand-1,0xd2a465,2,sides,2,(a,j)=>{
        const p=bell(a,5,1)
        p[1]-=.002*j
        p[3]=.74+.37*cos(8*a)
        return p
      })
    }
  }
  const palm=perch?[wrist,[-50,16,44,47.7,1],[-38,16,43,48.16,.96],
    [-19,16,42,47.5,1.05],[7,16,42,47.04,.91],[14,16,39,43.68,.75],
    [15,17,34,39,.61],[9,18,25,35,.69],[3,21,0,0,.66]]:
    [[-88,12,21,24,.59],[-74,13,36,38,.86],[-61,13,37,40,1],[-54,13,34,38,.72],
      [-44,14,32,38,.96],[-31,15,31,41,1],[-19,15,30,43,.97],[-7,18,26,42,.81],
      [4,21,20,39,.91],[12,23,12,32,.68],[16,23,0,0,.56]]
  const rows=close?palm:palm.filter((_,i)=>i%2===0)
  function panel(a,j,pad=0){
    const [z,x,w,h,t]=rows[j]
    const fold=cos(4*a+.13*z)+.53*sin(7*a-.09*z)
    const d=pad+(perch?1.4*Math.abs(sin(a)):1)*fold*(j&&w?1:0)
    return [s*(x+(w+d)*sin(a))*.001,(h+d)*cos(a)*.001,z*.001,t+.057*fold+.087*cos(a)]
  }
  strip(hand,hide,2,sides,rows.length,(a,j)=>panel(a,j))
  if(close){
    // Bound edge of the extra facing. Carry it round the side of
    // the fist, below the bird's toes, and show the dark cut beneath.
    strip(hand,welt,2,sides,3,(a,j)=>panel(a,(perch?4:1)+j,1))
  }
  // Curl successive knuckles around the leathers. The little finger
  // tucks back, and the first two slant downwards across the grip.
  const arc=[[21,-18],[25,-8],[27,2],[25,11],[20,18],[14,22],[6,24],
    [-2,23],[-8,19],[-12,12],[-13,5],[-12,-4]]
  for(let i=0;i<4;i++){
    const y=[-29,-10,9,28][i],r=[9.2,10.3,10.6,10.4][i]
    const reach=[-5,.3,3.4,1.3][i],curl=[.9,1,1.04,1][i]
    strip(hand,hide,2,close?8:4,close?12:5,(a,j)=>{
      if(!close)j=[0,3,6,8,11][j]
      const [x,z]=arc[j],p=arc[Math.max(j-1,0)],q=arc[Math.min(j+1,11)]
      const b=Math.atan2(q[0]-p[0],q[1]-p[1])
      const d=r*[1.04,1.1,1.12,.96,.92,1.03,1.08,.94,.91,.98,.79,.09][j]
      const back=cos(a),side=sin(a)
      const ridge=back*(j===2||j===6?.2:.08)
      const shade=.91+ridge-.21*side**4-(j===4||j===8?.22:0)
      return [s*(x*curl+d*back*cos(b))*.001,(y+d*side-(i-.7)*.5*j)*.001,
        (z+reach-d*back*sin(b))*.001,shade]
    })
  }
  const thumb=[[4,14,-61,19],[-3,18,-48,20],[-10,24,-35,19],[-13,29,-23,17],
    [-12,33,-13,15],[-8,37,-4,14],[-3,39,4,13],[3,40,11,13.5],
    [9,39,18,12.4],[13,37,23,11],[15,35,26,8],[16,34,28,.5]]
  // Keep the raised joint under the talons even on a compact glove.
  const joints=perch?[0,2,4,5,7,9,11]:[0,2,5,7,9,11]
  strip(hand,hide,2,close?10:4,close?12:joints.length,(a,j)=>{
    if(!close)j=joints[j]
    const [x,y,z,r]=thumb[j],p=thumb[Math.max(0,j-1)],q=thumb[Math.min(11,j+1)]
    const b=Math.atan2(q[0]-p[0],q[2]-p[2])
    return [s*(x+r*cos(a)*cos(b))*.001,(y+r*sin(a))*.001,(z-r*cos(a)*sin(b))*.001,
      .95+.14*sin(a)-(j===5||j===8?.2:0)]
  })
}

function sleeve({strip,medium,close,sheet},look,s,upper){
  const {armour,rich,coat,trim,skin,grips,lady}=look
  const grip=grips[s>0?1:0],hand=upper+2
  // Straight sleeve in bind pose. The elbow moves on the intersection of
  // two spheres, preserving both lengths when the wrist comes up to work.
  const rows=[
    [-.057,.012],[-.048,.04],[-.032,.063],[0,.074],[.059,.071],[.124,.066],
    [.186,.06],[.234,.062],[.266,.055],[.286,.061],[.303,.063],[.32,.063],
    [.342,.058],[.38,.059],[.44,.05],[.481,.046],[.502,.049],[.522,.041],
    [.555,.039],[.567,.029]
  ]
  const cuff=armour?leather:trim
  const plain=!armour&&(!rich||look.seat||look.road)&&look.role!=='smith'
  if(plain)rows.splice(0,3,[-.058,0],[-.052,.029],[-.039,.052],[-.019,.069])
  function ring(a,j,extra=0){
    const [d,w]=rows[j]
    const fold=.6*sin(6*a-j*.63)+.4*sin(4*a+j*.8)
    const cap=plain?Math.min(1,j*.21):1
    const r=w*(rich?1.03:lady?.924:1)+.0045*fold*cap+extra
    const weight=Math.min(1,Math.max(0,(d-.247)/.111))
    return [r*sin(a),-d+.002*cap*fold,r*cos(a),(.91+.12*fold)*(j<2&&!plain?.77:1),upper+1,weight]
  }
  const cloth=look.seat?.kind==='guest'?.08+.14*look.cut:plain?-.1:0
  const rolled=look.cook||look.artisan||look.road?.rolled||look.service
  const gauntlet=look.role==='falconer'&&s<0
  const count=gauntlet?17:rolled?15:rows.length
  // Keep the head of the sleeve sewn to the shoulder. The last fixed
  // ring tucks into the turn-up or stops before the braid and cuffs.
  const start=plain?4:3,stop=start+(rolled?9:11)
  const bind=!armour&&sheet?.('sleeve',medium,count,{start,stop,upper})
  strip(upper,armour?mail:coat,armour?5:cloth,medium,count,(a,j,u)=>{
    if(bind)bind(u,j/(count-1))
    return ring(a,j)
  })
  if(gauntlet)return hawkingGlove(strip,hand,s,close)
  if(rolled)rolledSleeve({strip,medium,close},look,upper+1)
  else strip(upper,cuff,armour?2:0,medium,armour?6:look.seat?4:3,(a,j)=>ring(a,j+(armour?13:plain?17:16),.004))
  if(close&&!rolled&&(rich||armour))for(const k of [15,17]){
    strip(upper,gold,3,medium,2,(a,j)=>{
      const p=ring(a,k,.005)
      p[1]+=.004*j
      return p
    })
  }
  if(look.role==='falconer')return hawkingGlove(strip,hand,s,close)
  if(look.mounted&&look.rider)return ridingGlove(strip,hand,s,look.rider,!close)
  if(close&&look.mounted)return ridingGlove(strip,hand,s)
  if(look.seat){
    // A close linen wrist inside the hanging outer cuff, turned with
    // the hand so its edge remains rounded even in the greeting.
    strip(hand,linen,1,medium,5,(a,j)=>{
      const r=[.031,.037,.036,.034,.025][j]
      return [s*.013+r*cos(a),r*1.16*sin(a),[-.09,-.071,-.057,-.054,-.055][j],.84+.083*sin(7*a)]
    })
  }
  if(look.cook&&grip){
    function curled(joint,dye,kind,n,rows,sample){
      strip(joint,dye,kind,n,rows,(a,j)=>{
        const p=sample(a,j)
        return tiltSpoon(p,Math.min(1,Math.max(0,(p[2]+.066)/.046)))
      })
    }
    return bareHand(curled,look,hand,s,grip,!close)
  }
  if(look.handler){
    const palm=s>0&&look.role==='groom'?strokingPalm(strip,look.handler.kind==='stable'):
      look.role==='porter'&&!grip?carryingPalm(strip,s):strip
    return bareHand(palm,look,hand,s,grip,!close)
  }
  if(look.road){
    const flat=!grip&&(s<0||look.road.id!=='kidwelly'&&look.road.id!=='laugharne')
    return bareHand(flat?carryingPalm(strip,s):strip,look,hand,s,grip,!close)
  }
  if(look.service||look.artisan||look.seat||look.duty||look.cook||rich&&look.partner?.portrait)
    return bareHand(strip,look,hand,s,grip,!close)
  if(armour||look.role==='smith')return workingGlove(strip,look,hand,s,grip,!close)
  if(!grip){
    const open=newsHand(strip,look,hand,s)
    return bareHand(open,look,hand,s,false,!close)
  }
  const {role}=look
  if(role==='scribe'&&s>0)return bareHand(strip,look,hand,s,true,!close)
  const across=role==='scribe'||role==='groom'
  const broad=role==='pilgrim'||role==='scribe'||role==='gardener'&&!look.garden
  return bareHand(across?turnedGrip(strip,role):strip,look,hand,s,true,!close,broad?1.08:.98)
}

// Small wares in the hand frame. The open right palm faces local -X.
// The baker's two palms remain 128 mm apart underneath the same loaf.
function sample({strip,rod,oval,medium,close},kind,cut,small=false){
  const hand=8
  if(kind==='produce'){
    const r=small?.042:.047+.009*cut
    strip(hand,cut<.31?0xb69237:0xb02c16,4,medium,9,(a,j)=>{
      const b=PI*j/8,w=r*sin(b)*(1+.096*cos(b)+.044*cos(5*a))
      return [-.018-r*(.83-.89*cos(b)-.209*(j===8)),-.012+w*sin(a),.003+w*cos(a),
        .83-.221*cos(b)+.143*sin(3*a+b)+(small?.088*sin(13*a+2*b):0)]
    })
    rod(hand,0x5b3c1f,7,[-.017-1.44*r,-.012,.003],[-.034-1.65*r,-.003,.007],.004,.0025,6)
    if(close)strip(hand,0x637231,4,6,6,(a,j)=>{
      const w=sin(PI*j/5)
      return [-.032-1.65*r-.003*w*cos(a)+.003*w,-.004-.011*j,.008+.012*w*sin(a)+.002*j]
    })
    return
  }
  const bread=kind==='bread',tint=bread?0xc57836:cut>.5?0x54716b:0x9c552d
  // Flat foot then a rolled slip rim. Continue down the inner wall
  // to show the seated hollow when the merchant tips it forward.
  const rings=bread?[[0,0],[0,.073],[.019,.093],[.042,.098],[.069,.091],[.092,.07],
    [.107,.039],[.109,0]]:[[0,0],[0,.031],[.008,.033],[.012,.03],[.025,.044],[.049,.062],
    [.058,.067],[.063,.066],[.063,.061],[.054,.059],[.032,.044],[.012,.022],[.011,0]]
  const y=bread?-.064:-.014
  strip(hand,tint,4,medium,rings.length,(a,j)=>{
    const [h,r]=rings[j],w=r*(bread?1+.028*sin(5*a):1)
    const light=bread?.54+.107*j+.09*cos(6*a):j>=9?.72:j>=5?1.24:.93
    return [-.019-h,y+w*sin(a),-.005+w*cos(a)*(bread?.89:1),light]
  })
  if(!bread){
    strip(hand,0xe1c391,4,medium,2,(a,j)=>[-.07-.008*j,y+(.064+.004*j)*sin(a),-.005+(.064+.004*j)*cos(a)])
    if(close)strip(hand,0xe0ba72,4,48,2,(a,j)=>{
      const h=.037+.004*sin(8*a)+.003*j,r=.045+.75*(h-.025)
      return [-.019-h,y+r*sin(a),-.005+r*cos(a)]
    })
  }else for(const s of [-1,1]){
    const line=t=>[-.127+.023*t*t,y+s*.027+.011*t,-.005+.064*t]
    rod(hand,0xeac386,4,line(-1),line(0),.006,.009,6)
    rod(hand,0xe3ab5a,4,line(0),line(1),.009,.005,6)
    if(close)for(let j=0;j<5;j++){
      const d=j-2
      oval(hand,0xe3c580,4,-.118+d*d*.0019,y+.05*s+.005*d,-.01+.013*d,.002,.004,.002,4)
    }
  }
}

export const tongs={pitch:.42,length:.382}

function tools({strip,layers,rod,oval,close,medium,attach,wide},look){
  const {role}=look
  if(look.road){
    roadGoods({strip,layers,rod,oval,close,medium,wide},look)
    if(role!=='archer')return
  }
  if(look.artisan)return handTools({strip,rod,oval,close,medium},look)
  if(look.seat)return look.seat.kind==='apple'?
    sample({strip,rod,oval,medium,close},'produce',.36,true):
    handLuggage({strip,rod,oval,medium,close},look)
  if(look.cook)return spoon({strip,medium,close},look)
  if(look.duty)return burden({strip,layers,rod,oval,close,medium,wide},look)
  if(look.handler&&look.role==='porter')return packWares({strip,layers,rod,oval,close,medium,wide},look)
  const left=5,right=8,wood=0x895326
  if(role==='archer'){
    if(close)attach(left,bow(),0,0,0,0,PI,0)
    else rod(left,wood,7,[0,-.84,0],[0,.84,0],.016)
    if(look.handler)packWares({strip,layers,rod,oval,close,medium,wide},look)
  }else if(role==='knight'||role==='pilgrim'){
    rod(left,wood,7,[0,-1.13,0],[0,role==='knight'?.957:.556,0],.02,.018)
    if(role==='knight')layers(left,iron,6,[[.918,.024],[.957,.025],[.98,.017],
      [1.018,.043,.011],[1.135,.013,.007],[1.182,0,0]],0,medium)
    else oval(left,wood,7,0,.54,0,.037,.056,.038)
  }else if(role==='smith'){
    // Shaft axis along local Z. At contact the underside of the head is
    // 72 mm below this axis and its centre is 326 mm ahead of the grip.
    rod(right,wood,7,[0,0,-.086],[0,0,.361],.019,.016)
    const head=[[-.072,.001,.001],[-.072,.038,.041],[-.045,.031,.033],
      [-.026,.034,.035],[.038,.031,.032],[.085,.014,.035],[.085,.001,.001]]
    strip(right,0x54504a,6,8,head.length,(a,j)=>{
      const [h,w,d]=head[j]
      return [h,-w*sin(a),.326+d*cos(a)]
    })
    // The bar is laid across a flat anvil. Fork down from above and
    // grip its two exposed sides without passing through the face.
    const {pitch,length}=tongs,c=cos(pitch),s=sin(pitch)
    const jaw=(y,z)=>[c*y+s*z,0,length-s*y+c*z]
    const pin=[0,0,.237]
    for(const sign of [-1,1]){
      rod(left,0x514d47,6,[sign*.021,0,-.11],pin,.008,.01)
      const shoulder=jaw(.056,-.051+.032*sign)
      const bend=jaw(.029,.023*sign)
      rod(left,0x595552,6,pin,shoulder,.01,.009)
      rod(left,0x68645e,6,shoulder,bend,.009,.0075)
      rod(left,0x71695f,6,bend,jaw(0,.0157*sign),.0075,.006,8)
    }
    rod(left,iron,6,[0,-.017,.237],[0,.017,.237],.013)
  }else if(role==='gardener'&&look.garden){
    const {sash,length,hook}=look.garden
    rod(right,wood,7,[0,-length+.098,0],[0,sash?.095:.263,0],.014,.016,medium)
    rod(right,0x4c4741,6,[0,-length+.145,0],[0,-length+.085,0],.017,.014)
    const width=sash?[.008,.029,.031,.024,.015,.002]:[.013,.014,.021,.036,.044,.045]
    strip(right,0x66615b,6,7,6,(a,j,u)=>{
      const x=2*u-1,f=j/5
      return [x*width[j],-length+.108*(1-f),hook*f*f+.008*x*x*sin(f*PI),j===5?1.42:.88+.19*x]
    },true)
    if(close)rod(right,0x82603d,7,[0,.045,0],[0,.052,0],.0165)
  }else if(role==='gardener'){
    rod(right,wood,7,[0,-1.03,0],[0,.25,0],.018,.018,medium)
    rod(right,0x55544a,6,[0,-1.02,0],[0,-1.111,.12],.022,.045)
  }else if(role==='porter'){
    // Dark ticking gathers at both ends. The hands share one lift curve.
    strip(left,0xb5a17b,1,wide,13,(a,j)=>{
      const f=j/12,r=.028+.122*sin(PI*f)**.7+.006*sin(11*a+f)
      return [-.026+.505*f,r*sin(a)+.066,r*cos(a),.92+.079*cos(11*a+f)]
    })
    for(const x of [.077,.36])strip(left,0x745333,2,medium,2,(a,j)=>{
      const f=(x+.014*j+.026)/.505,r=.03+.122*sin(PI*f)**.7+.006*sin(11*a+f)
      return [x+.014*j,r*sin(a)+.066,r*cos(a)]
    })
  }else if(look.partner?.market&&look.partner.side>0&&(role==='merchant'||role==='baker')){
    sample({strip,rod,oval,medium,close},look.partner.market.kind,look.cut)
  }else if(role==='merchant'||role==='noble'){
    if(look.partner?.market)oval(right,gold,3,-.02,.004,-.012,.004,.018,.018,medium)
    else if(role==='noble'&&look.partner?.portrait){
      // Show a thin hammered edge in the open palm. Keep the faces
      // plain, with no implied mint, portrait or inscription.
      const rim=close?[[0,0],[0,.77],[.42,.88],[.46,.96],[.28,1],
        [-.3,1],[-.41,.94],[-.27,.86],[-.27,0]]:[[0,0],[0,1],[-.47,1],[-.47,0]]
      strip(right,gold,3,medium,rim.length,(a,j)=>{
        const [x,r]=rim[j],edge=.017*r*(1+.027*sin(3*a)+.012*sin(7*a))
        return [-.013+.003*x-.16*edge*sin(a),.013+edge*cos(a),.028+edge*sin(a),.87+.16*r]
      })
    }else oval(right,gold,3,-.02,.013,.026,.006,.018,.018,medium)
  }else if(role==='fishmonger'){
    rod(left,wood,7,[0,-.071,0],[0,.082,0],.017,.017,medium)
    rod(left,iron,6,[0,.068,0],[0,.205,0],.025,.002,8)
  }else if(role==='scribe'){
    writingSet({strip,rod,close,medium},linen)
  }else if(role==='groom'){
    for(let i=0;i<(close?5:2);i++)strip(left,i%2?0x927041:0xb9945e,1,close?36:14,7,(a,j)=>{
      const t=j*PI/3,r=.006*cos(t)
      if(!look.handler){
        // Gather the hanging loops into one bound grip. The other
        // end of a live lead still meets the hand at the origin.
        const hold=Math.max(0,Math.min(1,(cos(a)-.62)/.27)),q=i/(close?4:1)
        return [.01*i*(1-hold)+(.117+r)*sin(a),
          -.17+(.18+r)*cos(a)+hold*(.005*cos(2*PI*q)-.006+.18*(1-cos(a))),
          .006*sin(t)+.017*(1-hold)*sin(2*a+i*.3)+.007*hold*sin(2*PI*q)]
      }
      return [.01*i+(.117+r)*sin(a),-.17+(.18+r)*cos(a),.006*sin(t)+.017*sin(2*a+i*.3)]
    })
    if(!look.handler)rod(left,0x78502d,1,[-.042,.004,0],[.042,.004,0],.015,.015,medium)
  }else if(role==='weaver'&&look.partner?.market){
    // Leave a slim turned grip below the wrapped yarn.
    const wool=look.cut<.35?0x8d3042:look.cut<.68?0x304f6b:0x45654a
    rod(left,wood,7,[0,-.097,0],[0,.174,0],.017,.012,medium)
    for(const h of [.044,.142])rod(left,wood,7,[0,h,0],[0,h+.008,0],.037)
    const n=close?29:7
    strip(left,wool,0,medium,n,(a,j)=>{
      const f=j/(n-1),w=.028+.006*sin(f*PI)+.001*(j%2)
      return [w*sin(a),.05+.094*f,w*cos(a),j%2?.75:1.09]
    })
  }else if(role==='weaver'){
    rod(left,wood,7,[0,-.12,0],[0,.12,0],.009)
    for(let j=0;j<(close?13:5);j++){
      const m=close?13:5,dy=.145/m,h=j*dy-.073
      rod(left,look.trim,0,[0,h,0],[0,h+dy,0],.037-.013*Math.abs(h)*10,.038-.013*Math.abs(h)*10)
    }
  }
}

export function costume(T,look,close,traits){
  const kit=tailor(T,close,look.skin)
  legs(kit,look)
  if(look.seat)lap(kit,look)
  else skirt(kit,look)
  bodice(kit,look)
  const face=!close&&!look.visor?smallFace(kit,look,traits):null
  millinery(kit,look)
  sleeve(kit,look,-1,3)
  sleeve(kit,look,1,6)
  tools(kit,look)
  const fruit=look.walking&&look.role==='porter'&&look.duty?.kind==='fruit'&&look.duty.site
  const count=kit.clavicles?12:fruit==='chepstow'?16+linenJoints:look.stance||fruit==='kenfig'?17:
    look.walking||look.garden||look.artisan?16:look.road||look.service?11:10
  const bones=Array.from({length:count},()=>new T.Bone())
  const {body,fabric}=kit.finish(look.role+(close?' · portrait':' · distance'),bones,face,look)
  return {body,bones,fabric,clavicles:kit.clavicles,respond:face?.bind(T,body.geometry)}
}
