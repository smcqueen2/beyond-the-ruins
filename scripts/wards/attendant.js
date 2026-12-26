import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {hinge} from '../../castles/ogmore/threejs/src/joints.js'

const v=(x,y,z)=>new T.Vector3(x,y,z)
const {sin,cos,PI}=Math
const {smoothstep:ease}=T.MathUtils

// Both standalone viewers already embed the ward walker's Rocketbox head
// and the MIT notices in WATCHMAN-LICENSE.txt. Ask the loader for just that
// surface, one expression and the colour map, without a second dressed rig.
async function portrait(late,compact){
  const loader=new GLTFLoader().register(({json})=>({
    name:'GatePortrait',
    beforeRoot(){
      const i=json.nodes.findIndex(n=>n.name==='Face')
      json.scenes=[{nodes:[i]}]
      json.scene=0
      const model=json.meshes[json.nodes[i].mesh],part=model.primitives[0]
      const blink=model.extras.targetNames.indexOf('Blink')
      part.targets=[part.targets[blink]]
      model.extras.targetNames=['Blink']
      model.weights=[0]
      const m=json.materials[part.material]
      delete m.normalTexture
      delete m.pbrMetallicRoughness.metallicRoughnessTexture
    }
  }))
  const gltf=await loader.loadAsync(window.RESIDENTS.walker)
  const face=gltf.scene.getObjectByName('Face')
  const {geometry,material}=face, image=material.map.image
  const map=document.createElement('canvas')
  map.width=map.height=compact?128:256
  map.getContext('2d').drawImage(image,0,0,map.width,map.height)
  image.close?.()
  material.map.image=map
  material.map.needsUpdate=true
  material.roughness=.81
  // Give the men different jawlines and beard growth. Work in the rest
  // mesh, so the eyebrows, cheeks and shadow under the cap turn together.
  const p=geometry.attributes.position,colour=[]
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    const jaw=1-ease(y,.076,.164),side=ease(x,.024,.070)
    const beard=(1-ease(y,.09+.84*x,.11+.89*x))*ease(z,.013,.086)*
      Math.max(side,1-ease(y,.076,.098))*(late?.46:.9)
    const shade=(1-.29*ease(y,.177,.238))*(.65+.35*ease(y,.03,.09))
    colour.push(shade*(1-beard),shade*(1-1.03*beard),shade*(1-1.06*beard))
    p.setX(i,p.getX(i)*(1+jaw*(late?.08:-.044)))
    p.setZ(i,z+(late?.005:-.004)*jaw)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  material.vertexColors=true
  face.scale.set(late?.84:.81,.84,.84)
  face.castShadow=face.receiveShadow=true
  return face
}

// A single indexed cut for all the wool, leather, hair, hands and staff.
// Sections rise from hem to neck. Their radii and offsets are in metres.
function tailor(compact,wool,trim){
  const xyz=[],rgb=[],ids=[],weights=[],triangles=[],woven=[],tint=new T.Color()
  const wide=compact?28:48
  function strip(bone,dye,n,rows,sample,open=false){
    tint.setHex(dye)
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const u=i/(n-Number(open)),a=2*PI*u
      const [x,y,z,tone=1,other=bone,w=0]=sample(a,j,u,i)
      const k=xyz.length/3,l=i===n-1?k+1-n:k+1
      xyz.push(x,y,z)
      rgb.push(tint.r*tone,tint.g*tone,tint.b*tone)
      ids.push(bone,other,0,0)
      weights.push(1-w,w,0,0)
      woven.push(Number(dye===wool||dye===trim||dye===linen||dye===0x31373a))
      if(j&&(!open||i<n-1))triangles.push(k-n,l-n,l,k-n,l,k)
    }
  }
  function layers(bone,dye,rows,fold=0,n=wide){
    strip(bone,dye,n,rows.length,(a,j)=>{
      const [y,w,d=w,z=0,x=0,tone=1]=rows[j]
      const crease=.57*sin(a*8+j*.23)+.3*sin(a*5-j*.24)+.23*cos(a*13+.45*j)
      const r=fold*crease
      return [x+(w+r)*sin(a),y+r*.36,z+(d+r)*cos(a),tone*(1+10*r)]
    })
  }
  function oval(bone,dye,x,y,z,w,h,d,n=compact?8:12){
    strip(bone,dye,n,7,(a,j)=>{
      const b=PI*j/6
      return [x+w*sin(b)*sin(a),y-h*cos(b),z+d*sin(b)*cos(a),.94-.11*cos(b)]
    })
  }
  function finish(bones){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    g.setAttribute('woven',new T.Uint8BufferAttribute(woven,1))
    g.setIndex(triangles)
    g.computeVertexNormals()
    const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide})
    // Use the cut in the rest pose for both the coarse dye variation and
    // fine nap. Fade the weave before it can alias on a distant figure.
    cloth.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float woven; varying vec4 cut;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncut=vec4(position,woven);')
      shader.fragmentShader='varying vec4 cut;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 warp=vec2(cut.x+.65*cut.z,cut.y+.25*cut.z);
        vec2 yarn=warp*2050.;
        vec2 weave=sin(yarn)*(1.-smoothstep(vec2(.5),vec2(2.),fwidth(yarn)));
        float dye=sin(warp.x*69.+.8*cos(warp.y*41.))*cos(warp.y*82.);
        diffuseColor.rgb*=.94+cut.w*(.04*dye+.058*(weave.x+weave.y));
      `)
    }
    const body=new T.SkinnedMesh(g,cloth)
    body.name='Gate attendant · dress and staff'
    body.castShadow=body.receiveShadow=true
    body.add(...bones)
    body.bind(new T.Skeleton(bones))
    body.boundingSphere=new T.Sphere(v(0,1.06,0),1.23)
    return body
  }
  return {strip,layers,oval,finish,wide}
}

// The ground, waist, neck and four arm segments have independent transforms.
// Both shoes and the hand curled round the upright shaft stay planted.
const fixed=0,chest=1,head=2
const leather=0x513323,brass=0xbd8b48,skin=0xb77c59,linen=0xdecbaa
const waist=v(0,1.005,0),neck=v(0,1.492,0)
const shaftX=-.342,shaftZ=.283
// Illustrative dress only. General comparanda for the earlier belted tunic
// and later wool bonnet, not evidence of either household's clothing:
// https://regia.org/members/handbook/2007%20norman.pdf#page=16
// https://www.londonmuseum.org.uk/collections/v/object-440380/cap/
function clothes({layers,strip,oval,wide},late,wool,trim){
  for(const s of [-1,1]){
    const x=s*.128,z=-s*.042
    // Worn turnshoes with a thin sole, lifted toe and close ankle.
    for(const base of [true,false]){
      const rows=base?[[0,.053,.14,.057],[.012,.055,.142,.057],[.017,.052,.14,.057]]:
        [[.013,.052,.14,.057],[.059,.051,.136,.054],[.098,.049,.094,.019],
        [.122,.048,.064,0],[.154,.052,.065,0],[.162,.055,.069,0],[.168,.048,.06,0],[.16,.035,.039,0]]
      strip(fixed,base?0x39271e:leather,wide,rows.length,(a,j)=>{
        const [y,w,d,o]=rows[j],u=cos(a),toe=ease(u,.59,.98)
        const dx=sin(a)*w*(1+.12*u-.18*toe),dz=d*u+o
        return [x+dx+.21*s*dz,y+toe*(base||j===0?.013:j<3?-.019:0),z+dz-.21*s*dx,.8+.22*j/rows.length+.08*sin(5*a)]
      })
    }
    layers(fixed,late?0x49443e:0x665644,[
      [.12,.039,.046,z,x],[.183,.042,.046,z,x],[.212,.041,.046,z,x],
      [.259,.047,.053,z-.006,x],[.303,.058,.065,z-.011,x*.97],
      [.345,.061,.069,z-.009,x*.95],[.367,.061,.068,z-.005,x*.94],
      [.394,.057,.063,z+.003,x*.92],[.44,.052,.058,z+.019,x*.91],
      [.485,.056,.062,z+.022,x*.9],[.53,.061,.064,z+.021,x*.89],
      [.6,.067,.07,z*.6+.012,x*.83],[.672,.079,.083,z*.47+.008,x*.78],
      [.82,.084,.083,0,x*.77]],.0013,wide/2)
  }
  const hem=late?.657:.474
  const skirt=[[hem,.211,.17],[hem+.019,.21,.17],[hem+.035,.209,.168],
    [.777,.198,.154],[.865,.186,.146],[.949,.161,.121],[.99,.151,.117],[1.014,.152,.115]]
  function pleat(a,j){
    const [y,w,d]=skirt[j],u=(1-y)/(1-hem)
    const fold=.58*sin(10*a+.5*u)+.32*cos(6*a-.57*u)+.28*sin(13*a+u)
    const r=(.008+.013*u)*fold
    return [(w+.012*u+r)*sin(a),y+u*(.012*sin(4*a)+.013*sin(a)),(d+.023*u+r)*cos(a)+.021*u,
      (.84+.19*fold)*(j===0?.61:1)]
  }
  strip(fixed,wool,wide,skirt.length,pleat)
  strip(fixed,trim,wide,2,(a,j)=>{
    const [x,y,z,b]=pleat(a,j)
    return [x*1.016,y+.005,z*1.016,b]
  })
  layers(chest,wool,[[.991,.15,.111],[1.028,.154,.119],[1.048,.171,.133],
    [1.069,.175,.134],[1.10,.161,.119],[1.18,.165,.12],[1.266,.184,.13],
    [1.343,.195,.129],[1.407,.204,.108],[1.447,.186,.087],[1.464,.105,.073],
    [1.471,.073,.065]],.0074)
  layers(chest,0x93614a,[[1.456,.058,.054,-.011],[1.556,.052,.049,-.011],[1.59,.052,.048,-.011]],.0005)
  layers(chest,linen,[[1.452,.082,.079],[1.491,.078,.077],[1.51,.075,.074],[1.512,.054,.051]],.002)
  if(late){
    layers(chest,trim,[[1.452,.152,.104],[1.466,.116,.096],[1.496,.085,.083],[1.5,.071,.072]],.001)
    const opening=[.125,.125,.13,.135,.136,.135,.121,.113,.09]
    strip(chest,0x693128,6,opening.length,(a,j)=>[.018*sin(a),1.1+.044*j,opening[j]+.008*cos(a)])
    for(let j=0;j<8;j++)oval(chest,0x91653f,.008,1.1+.044*j,opening[j]+.007,.007,.007,.006)
  }else{
    // A thrown-back hood lies across the shoulders, fastened at the throat.
    const cape=[[1.242,.328,.173],[1.255,.328,.173],[1.306,.316,.17],[1.399,.287,.146],
      [1.452,.252,.129],[1.481,.166,.119],[1.5,.117,.104],[1.503,.071,.074]]
    strip(chest,trim,wide,cape.length,(a,j)=>{
      const [y,w,d]=cape[j],fold=sin(10*a+j*.29)*.66+.34*cos(7*a-j*.28)
      const r=(.018-.0015*j)*fold,u=sin(a),b=cos(a)
      const edge=Math.max(0,(6-j)/6)
      return [(w+r)*u,y+.068*u*u*edge+.009*fold*edge,
        (d+r+.054*u*u)*b-.019*u*u,.82+.22*fold]
    })
    oval(chest,brass,.04,1.415,.151,.016,.016,.012)
    layers(chest,trim,[[1.198,.016,.012,-.186],[1.251,.056,.035,-.168],
      [1.315,.09,.05,-.16],[1.408,.106,.054,-.131],[1.474,.094,.05,-.105],
      [1.513,.067,.04,-.088],[1.51,.048,.03,-.073]],.01)
  }
  layers(fixed,leather,[[.978,.156,.121],[.981,.164,.128],[1.018,.164,.128],[1.022,.156,.12]],.0007)
  // Buckle, tongue and a folded leather purse suspended by two loops.
  strip(fixed,brass,8,17,(a,j)=>{
    const b=j*PI/8,r=.003*cos(a)
    return [(.029+r)*sin(b),1+(.022+r)*cos(b),.134+.003*sin(a)]
  })
  oval(fixed,brass,.011,1,.138,.024,.0025,.0025)
  for(const x of [-.072,-.118])layers(fixed,leather,[
    [.921,.012,.008,.145,x],[.957,.012,.008,.135,x],[.984,.012,.007,.119,x],
    [1.014,.012,.007,x<-.1?.09:.114,x],[1.021,.012,.006,.074,x]],0,8)
  layers(fixed,0x73452c,[[.832,.041,.014,.144,-.092],[.847,.063,.026,.144,-.092],
    [.898,.069,.035,.144,-.092],[.941,.052,.026,.144,-.092],[.951,.036,.009,.144,-.092]],.002,16)
  oval(fixed,leather,-.092,.919,.156,.066,.039,.026)
  oval(fixed,brass,-.092,.897,.179,.006,.006,.004)
}

function headdress({strip,layers,wide},late){
  const hair=late?0x513326:0x433125
  // Open the hairline over the temples and sweep locks back over the cropped
  // rear of the head mesh. The fringe and crown belong to the same joint.
  const rows=[[.029,.057,.075,1.4],[.047,.073,.095,1.46],[.086,.085,.099,1.51],
    [.116,.089,.105,1.42],[.143,.091,.11,1.14],[.17,.091,.108,1.03],
    [.185,.089,.102,.73],[.198,.086,.096,0],[.219,.079,.096,0],
    [.24,.058,.082,0],[.255,.034,.057,0],[.26,0,0,0]]
  strip(head,hair,wide+1,rows.length,(a,j,u)=>{
    const [y,w,d,gap]=rows[j],b=gap+(2*PI-2*gap)*u
    const lock=sin(b*15+.76*j)*.55+sin(23*b-.49*j)*.3+.15*cos(9*b)
    const fringe=lock*(1-ease(j,7,11))
    const r=.004*fringe,front=Math.max(0,cos(b)),lower=(1-j/11)**4
    return [(w+r)*sin(b),neck.y+y+.006*fringe+(.013*lock+(late?-.009:.033))*lower,
      (d+r)*cos(b)+.009-.016*lower+.003*front*(1-j/11),.87+.32*fringe-.29*lower]
  },true)
  // Tapered locks break up the hairline around the ears and nape.
  const count=wide/2
  for(let i=0;i<count;i++){
    const t=1.25+3.78*i/(count-1),drop=late?.012:.054
    strip(head,i%3?hair:0x493320,6,7,(a,j)=>{
      const u=j/6,b=t+.065*sin(i+u*5),r=.009*sin(PI*u)**.58
      const w=.074+.018*sin(2.4*u)+r*cos(a),d=.091+.016*sin(2.65*u)+r*cos(a)
      return [w*sin(b)+1.5*r*sin(a)*cos(b),neck.y+.178*u+(1-u)*(drop+.013*cos(i*23)+.037*Math.max(0,cos(t))),
        d*cos(b)-1.5*r*sin(a)*sin(b)-.008+.014*u,.76+.25*cos(3*a+i)]
    })
  }
  if(late){
    // Low wool bonnet, turned out brim and a slightly off-centre crown.
    layers(head,0x31373a,[[1.674,.092,.111,.012],[1.695,.096,.113,.012],
      [1.692,.122,.131,.019],[1.699,.13,.139,.018],
      [1.711,.127,.141,.015,.006],[1.72,.116,.125,.011,.012],
      [1.747,.102,.115,.006,.016],[1.76,.071,.094,-.003,.021],
      [1.764,0,0,-.014,.023]],.003)
  }
}

function equipment({layers,oval,strip}){
  const x=shaftX,z=shaftZ
  layers(fixed,0x694025,[[0,.019,.019,z,x],[1.914,.019,.019,z,x]],0,12)
  layers(fixed,0x646762,[[1.895,.022,.022,z,x],[1.912,.023,.023,z,x],
    [1.924,.019,.019,z,x],[1.968,.012,.012,z,x],[1.991,.038,.009,z,x],
    [2.027,.035,.008,z,x],[2.077,.022,.006,z,x],[2.16,0,0,z,x]],0,8)
  layers(fixed,0x514945,[[0,.021,.021,z,x],[.076,.02,.02,z,x]],0,12)
  // Palm, four curled fingers with separate knuckles, and the opposed thumb.
  oval(fixed,skin,x-.014,1.223,z-.045,.036,.049,.058)
  for(let j=0;j<4;j++){
    const y=1.191+j*.021
    strip(fixed,skin,8,8,(a,k)=>{
      const b=-2.14+.51*k,r=.031+.0105*sin(a)
      return [x+r*sin(b),y+.011*cos(a),z+r*cos(b)-.004,.92+.09*cos(a)]
    })
  }
  oval(fixed,skin,x+.021,1.241,z-.016,.013,.019,.036)
  oval(fixed,skin,.115,1.016,.119,.056,.026,.038)
  for(let i=0;i<4;i++)oval(fixed,skin,.062+.017*i,.998,.147-i*.003,.010,.032-i*.001,.013)
  oval(fixed,skin,.084,1.03,.121,.031,.014,.014)
}

// The two cuffs are fixed by the shaft and belt, respectively. Bend each
// elbow on the circle common to the two rigid bones, keeping its seam sewn.
function sleeve({strip,wide},s,wool,trim,late){
  const shoulder=v(s*.184,1.411,0)
  const wrist=s<0?v(shaftX,1.219,.197):v(.158,1.029,.109)
  const solve=p=>hinge(p,wrist,.304,.257,v(s*.61,s<0?-1:-.48,-.57))
  const elbow=solve(shoulder)
  const upper=s<0?3:5,lower=upper+1
  const u=elbow.clone().sub(shoulder).normalize(),l=wrist.clone().sub(elbow).normalize()
  const axis=u.clone().cross(l).normalize()
  // Signed lengths before the shoulder and after the wrist turn the cloth
  // back into the garment. Blend only the seam over the elbow.
  const sections=[[-.17,.001],[-.145,.046],[-.1,.059],[.02,.073],[.19,.074],[.42,.066],
    [.63,.061],[.78,.063],[.9,.056],[.963,.059],[1,.06],[1.05,.06],[1.1,.059],[1.25,.055],
    [1.48,.05],[1.68,.043],[1.78,.048],[1.89,.042],[1.99,.039],[2.01,.029]]
  function ring(a,j,offset=0){
    const [k,r]=sections[j]
    const bend=ease(k,.8,1.2)
    const centre=k<1?shoulder.clone().lerp(elbow,k):elbow.clone().lerp(wrist,k-1)
    const across=axis.clone().cross(u.clone().lerp(l,bend)).normalize()
    const crease=.6*sin(6*a-j*.63)+.4*sin(4*a+j*.8)
    const radius=r*(late?1:.79+.21*ease(k,.25,.66))+.0045*crease+offset
    centre.addScaledVector(axis,radius*sin(a)).addScaledVector(across,radius*cos(a))
    return [...centre.toArray(),.91+.12*crease,lower,bend]
  }
  strip(upper,wool,wide/2,sections.length,(a,j)=>ring(a,j))
  strip(upper,trim,wide/2,3,(a,j)=>ring(a,j+sections.length-3,.004))
  return bones=>{
    const p=shoulder.clone().applyMatrix4(bones[chest].matrix)
    const q=solve(p)
    function rotate(index,from,to,a,b){
      const bone=bones[index]
      bone.quaternion.setFromUnitVectors(from,b.clone().sub(a).normalize())
      bone.position.copy(to).applyQuaternion(bone.quaternion).negate().add(a)
    }
    rotate(upper,u,shoulder,p,q)
    rotate(lower,l,elbow,q,wrist)
  }
}

function contact(){
  const g=new T.PlaneGeometry(1.04,.81).rotateX(-PI/2)
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
    vertexShader:`varying vec2 p;
      void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      float penumbra(vec2 q){return 1.-smoothstep(.12,1.,length(q));}
      void main(){
        float d=.24*penumbra(p/vec2(.5,.4));
        d+=.45*penumbra((p-vec2(.14,.017))/vec2(.13,.25));
        d+=.45*penumbra((p-vec2(-.14,.098))/vec2(.13,.25));
        d+=.38*penumbra((p-vec2(-.342,.283))/.058);
        gl_FragColor=vec4(.026,.02,.017,d);
        #include <colorspace_fragment>
      }`
  })
  const shade=new T.Mesh(g,m)
  shade.position.y=.008
  return shade
}

/** Standing at the origin, facing +Z. The host owns visibility and time. */
export function attendant(site,compact=false,redraw=()=>{}){
  const late=site==='coity'
  const wool=late?0x7b392e:0x455c5c,trim=late?0x51322a:0x844a30
  const group=new T.Group(),kit=tailor(compact,wool,trim)
  group.name='Gate attendant'
  const bones=Array.from({length:7},()=>new T.Bone())
  clothes(kit,late,wool,trim)
  headdress(kit,late)
  equipment(kit)
  const arms=[-1,1].map(s=>sleeve(kit,s,wool,trim,late))
  const body=kit.finish(bones)
  const torso=bones[chest],skull=bones[head]
  let face,lastTime
  function blink(t){
    const p=t%4.63
    face.morphTargetInfluences[0]=ease(p,1.66,1.73)-ease(p,1.73,1.86)
  }
  function update(t){
    if(t===lastTime)return
    lastTime=t
    const p=t%17
    const glance=.43*(ease(p,1.6,2.55)-ease(p,4.32,5.28))-.36*(ease(p,9.65,10.47)-ease(p,13.1,14.3))
    const breath=sin(t*1.62),turn=glance+.035*sin(t*.72)
    torso.rotation.set(.011*breath,.11*turn,.011*sin(.51*t))
    torso.position.copy(waist).applyQuaternion(torso.quaternion).negate().add(waist)
    torso.position.y+=.003*breath
    torso.updateMatrix()
    for(const pose of arms)pose(bones)
    skull.rotation.set(.026+.025*sin(.89*t)+.13*Math.abs(glance),turn,.019*sin(.59*t))
    skull.position.copy(neck).applyQuaternion(skull.quaternion).negate().add(neck.clone().applyMatrix4(torso.matrix))
    if(face)blink(t)
  }
  update(0)
  const ready=portrait(late,compact).then(model=>{
    face=model
    face.position.copy(neck)
    skull.add(face)
    group.add(body,contact())
    blink(lastTime)
    redraw()
  }).catch(error=>console.warn('Gate attendant unavailable',error))
  return {group,update,ready}
}
