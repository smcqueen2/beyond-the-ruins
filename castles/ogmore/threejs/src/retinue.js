import * as T from 'three'
import {sentry,ramparts} from './patrols.js'
import {practice} from './drill.js'
import {partner} from './partner.js'
import {cue} from './gestures.js'

// The gate and practice can fill the screen before their detailed models
// arrive. Reuse the exact same pose callbacks, including wrists and weapons.
// All nine small figures share one skinned draw and one shadow pass.
export function retinue(scene,activity,pasture){
 const pos=[],indices=[],colours=[],weights=[],joints=[],bones=[],actors=new Map()
 const ink=new T.Color(),up=new T.Vector3(0,1,0)
 const mail=0x696561,steel=0x919492,leather=0x472d21,brass=0xc09a58,skin=0xb47b57
 let joint,root,used=0,submitted=-1
 const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),r=new T.Euler(),scale=new T.Vector3(1,1,1)
 function bone(){
  joint=bones.length
  const b=new T.Bone()
  bones.push(b)
  return b
 }
 // Sections in mm around Y, with half-width, depth, Z, shade and X. Recess the seams and vary the hem tint
 // around the pleats. The remaining shading comes from the castle lights.
 function profile(dye,rows,n=8,pleat=0){
  let last=-1,prior
  for(const [y,w,d,z=0,shade=1,x=0] of rows){
   const start=pos.length/3,count=(w||d)?n:1
   for(let i=0;i<count;i++){
    const a=2*Math.PI*i/n,c=Math.cos(a),s=Math.sin(a)
    const ripple=pleat*Math.cos(i*2.6-.38+.3*Math.sin(y*.013))*Math.min(1,w/200)
    pos.push((x+(w+ripple)*s)*.001,y*.001,(z+(d+ripple)*c)*.001)
    ink.setHex(dye).multiplyScalar(shade*(1+ripple*.032))
    colours.push(Math.round(255*ink.r),Math.round(255*ink.g),Math.round(255*ink.b))
    joints.push(joint,0,0,0)
    weights.push(255,0,0,0)
   }
   if(last>=0)for(let i=0;i<n;i++){
    const a=last+i%prior,b=last+(i+1)%prior,c=start+i%count,next=start+(i+1)%count
    if(a!==b)indices.push(a,b,c)
    if(c!==next)indices.push(b,next,c)
   }
   last=start;prior=count
  }
 }
 function oval(dye,x,y,z,w,h,d,n=6){
  profile(dye,[[y-h,0,0,z,.6,x],[y-h*.4,w,d,z,.83,x],[y+h*.43,w,d,z,1,x],[y+h,0,0,z,1.18,x]],n)
 }
 function costume({id,coat,bow,hood}){
  const start=indices.length,civilian=!!hood,blue=id==='drill',red=id==='partner',lesson=blue||red
  const walker=id==='walker',cowl=hood||mail,edge=civilian?0xb88d56:brass,hands=lesson?leather:skin
  const skirt=bone(),hemStart=pos.length/3
  profile(coat,[[-436,201,172,0,.25],[-430,261,217,0,.76],[-391,255,214],[-206,219,183],[-51,164,138,0,.6],[4,154,123,0,.33]],20,11)
  profile(edge,[[-431,263,220,0,.74],[-418,261,219,0,1.2],[-413,260,218,0,.55]],20,11)
  // The two halves follow their own rising knee. Blend across the
  // centreline so the hem stays continuous in a deep lunge.
  for(let i=hemStart;i<pos.length/3;i++){
   const reach=Math.max(0,Math.round(-pos[i*3+1]*484)),right=Math.round(reach*T.MathUtils.smoothstep(pos[i*3],-.084,.084))
   joints[4*i+1]=joint+1;joints[4*i+2]=joint+2
   weights[4*i]=255-reach;weights[4*i+1]=reach-right;weights[4*i+2]=right
  }
  profile(leather,[[-49,154,128,0,.48],[-42,188,154,0,.77],[4,186,153],[12,158,123,0,.5]],16)
  oval(brass,0,-12,151,37,21,8)
  oval(leather,0,-12,159,24,13,6)
  oval(0x67402d,-172,-106,89,57,88,52,8)
  oval(leather,-161,-53,123,58,30,28)
  const hems=[bone(),bone()],chest=bone(),waist=pos.length/3
  profile(coat,[[-23,161,131,0,.39],[22,162,135,0,.6],[50,183,149,0,.95],[156,195,142],[251,208,157,7],[334,204,146,6,.4],[412,172,126,0,.38]],16,5)
  for(let i=waist;i<waist+32;i++){
   const top=i-waist<16?0:115
   joints[i*4+1]=joint-3;weights[i*4]=top;weights[i*4+1]=255-top
  }
  // An uneven lip falls to the breastbone and down the spine. Leave
  // the sides high over the moving arms and roll the neck opening out.
  const cape=pos.length,panels=24
  profile(cowl,[[278,183,153,0,.24],[289,310,215,0,.63],[300,308,214],[359,287,197],[413,259,171],[448,174,148,0,.83],[456,137,132,0,.48],[469,139,133],[477,158,147],[493,134,127,0,.63],[518,115,109,0,.61],[526,0,0,0,.29]],panels,10)
  for(let i=cape;i<pos.length;i+=3){
   const a=(i-cape)*Math.PI*2/(3*panels),y=pos[i+1]
   const drop=Math.max(0,(.446-y)/.15)
   pos[i+1]+=drop*(.036-.085*Math.cos(a)**2+.014*Math.sin(5*a+.3))
    +Math.max(0,(y-.4)/.1)*(.011*Math.sin(3*a)-.052*Math.max(0,Math.cos(a)))
  }
  if(civilian)oval(brass,27,347,191,17,20,9)
  const head=bone()
  // Sweep the hood away from the jaw, close in at the nape and
  // let the wool trail back off the crown. The walker's cap is lined.
  const throat=pos.length
  profile(walker?0xcdb896:cowl,[[-88,97,96,1,.42],[-39,103,108,-4,.69],[-11,107,115,-4,.73],[21,101,113,-5,.81],[57,103,117,-6],[116,113,132,-11],[162,117,145,-17],[211,111,139,-14,.61],[233,71,101,-11,.43]],16,5)
  for(let i=throat;i<pos.length;i+=3){
   const a=Math.atan2(pos[i],pos[i+2]),y=pos[i+1]
   const lip=Math.max(0,Math.cos(a))
   pos[i+1]+=lip*lip*.018*Math.max(0,1-y*9)
   pos[i+2]-=.025*Math.max(0,1-Math.abs(y-.11)*8)*lip
  }
  if(blue){
   // Dark, staggered breaths and small hammered rivets on the plates.
   profile(0x737474,[[20,123,145,4,.4],[33,130,152,6,.76],[149,141,169,6],[188,142,169,6,.69],[243,138,165,0,.86],[333,123,143],[346,113,139,0,1.25],[350,0,0]],24,2)
   for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const a=.235+i*.185+(j%2)*.084
    oval(0x1e1c19,s*(132+j*3)*Math.sin(a),66+j*26,6+(156+j*4)*Math.cos(a),6,8,6,5)
   }
   for(let j=0;j<16;j++){
    const a=(j+.5)*Math.PI/8
    oval(0xae925e,145*Math.sin(a),217,176*Math.cos(a),5,6,5,5)
   }
   oval(0x221c19,0,171,162,101,15,21)
   profile(0x987343,[[37,12,14,159],[170,18,9,181],[257,13,8,164]],6)
   profile(0x585651,[[213,145,176],[222,145,176]],16)
   profile(0x585651,[[321,127,149],[330,127,149]],16)
  }else{
   profile(skin,[[8,37,45,88,.56],[28,59,61,83,.84],[65,75,67,81],[99,82,69,77,1.1],[125,82,64,75,.56],[151,83,70,75,.83],[203,79,66,65,.4],[223,54,44,55,.32]],16)
   for(const s of [-1,1]){
    oval(0x3e291e,s*32,115,134,14,5,6)
    oval(0x543726,s*34,135,132,25,5,10)
   }
   oval(0x783a29,0,51,145,26,4,5)
   profile(skin,[[76,13,6,146,.6],[84,14,13,153],[132,7,7,139]],6)
   if(!civilian){
    profile(0x513724,[[-2,35,41,98,.5],[18,62,63,86,.76],[40,69,65,81]],12)
   }
   const w=bow?136:201,d=bow?158:225
   if(!civilian){
    profile(steel,[[204,115,136,0,.33],[183,w,d,0,.5],[190,w+2,d+1,0,1.35],[218,131,155,0,.83],[255,122,144],[299,84,98],[317,45,56],[321,0,0]],16)
    profile(0x4a4540,[[215,145,169,0,.58],[225,133,158],[237,132,156],[244,123,146,0,.57]],16)
   }
   else if(walker){
    profile(0x713821,[[205,111,141,0,.34],[219,128,165],[252,131,167],[264,122,155,0,.41],[304,115,147,-14,1,-11],[342,72,109,-41,1,-21],[356,0,0,-70]],16,4)
   }else profile(cowl,[[160,111,144,-7,.49],[193,121,161,-3],[249,121,162,-16],[288,106,157,-36],[319,76,118,-58],[332,40,54,-91],[332,0,0,-137]],16,6)
  }
  const sides=[-1,1].map(s=>{
   const thigh=bone()
   profile(0x584638,[[-34,53,55],[11,72,76],[127,73,71],[228,64,56],[300,44,39]],7)
   const shin=bone()
   profile(0x534336,[[35,47,51],[96,50,55],[150,54,59],[202,72,74],[295,63,65,0,.8],[327,46,51]],8)
   if(lesson){
    profile(red?leather:steel,[[108,67,66],[134,68,66],[218,78,78],[248,72,75,0,.74]],8)
    oval(steel,0,297,29,76,77,58,8)
   }
   const shoe=bone()
   profile(leather,[[-82,0,0,57,.45],[-80,67,137,54,.56],[-58,69,135,52],[-9,67,122,45],[29,62,69,6],[96,75,72]],10)
   profile(0x613d28,[[49,67,68],[65,78,78],[73,81,80,0,.82],[89,64,64,0,.33],[89,0,0,0,.29]],8)
   const upper=bone()
   profile(civilian?coat:mail,[[-62,0,0,0,.51],[-40,55,51,0,.67],[0,73,74],[89,71,71],[215,78,74],[277,71,66,0,.7],[311,42,43,0,.54],[328,0,0]],8)
   const sleeve=bone()
   profile(civilian?coat:leather,[[12,0,0,0,.25],[24,51,51,0,.71],[57,49,52],[185,66,67],[225,65,64],[283,52,52,0,.67],[306,0,0,0,.48]],8)
   profile(edge,[[36,53,54,0,.63],[49,54,56]],8)
   const hand=bone()
   if(lesson||s>0&&!civilian){
    profile(hands,[[-55,0,0,4,.65],[-48,27,23,5],[-17,42,37],[25,42,39],[52,31,29,0,.66],[56,0,0]],8)
    oval(hands,-s*29,7,22,18,31,21)
    if(s>0)for(const y of [-28,-9,10,29])oval(hands,0,y,29,39,12,16)
   }else{
    profile(skin,[[-35,32,17,11,.7],[-13,41,28,7],[31,36,28],[62,32,28,0,.6]],8)
    oval(skin,-s*37,-9,21,16,32,18)
    for(let i=0;i<4;i++)oval(skin,-27+18*i,-47+5*Math.abs(i-1),25,10,34,13,5)
   }
   if(lesson&&s>0){
    profile(steel,[[61,21,7,0,.7],[84,22,8],[731,13,5],[854,4,3]],6)
    oval(brass,0,72,0,112,15,19,8)
    oval(brass,0,-109,0,27,30,26)
    profile(leather,[[-105,15,16],[71,15,16]],6)
   }else if(s>0&&!civilian){
    if(bow){
     const curve=[]
     for(let j=-5;j<=5;j++)curve.push([j*168,13,15,-5.76*j*j,1,4.4*j*j])
     profile(0x945c2e,curve,6)
     profile(0xbca581,[[-840,3,3,-144,1,110],[840,3,3,-144,1,110]],4)
    }else profile(steel,[[877,16,16,0,.51],[917,20,20],[950,37,23],[998,24,12],[1097,0,0]],8)
   }
   let board
   if(lesson&&s<0){
    board=bone()
    // Their common hand position is 82 mm behind the shield centre.
    profile(leather,[[-106,14,14,-21],[-65,16,15,-82],[68,16,15,-82],[102,14,14,-22]],6)
    if(red){
     profile(0x893528,[[-407,9,16,-14],[-354,162,19,-14],[-237,266,20,-14],[-128,315,23,-14],[0,336,24,-14],[395,336,24,-14],[410,0,0,-14]],12)
     profile(0xdfbc72,[[-375,14,6,8],[394,19,6,8]],6)
    }else{
     // A circular buckler and its raised central boss face outwards.
     const first=pos.length
     profile(steel,[[-56,0,0],[-18,175,175],[0,183,183],[20,181,181],[22,164,164]],16)
     profile(0x315168,[[19,171,171],[24,84,84],[24,0,0]],16)
     profile(steel,[[21,79,79],[60,51,51],[70,0,0]],12)
     for(let i=first;i<pos.length;i+=3){const z=pos[i+2];pos[i+2]=pos[i+1];pos[i+1]=-z}
    }
   }
   return {thigh,shin,shoe,upper,sleeve,hand,board}
  })
  const offset=indices.length
  const bit=1<<actors.size
  const waistline=new T.Vector3(),neck=new T.Vector3()
  const turnPalm=new T.Quaternion(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  let gesture
  actors.set(id,{
   bit,start,offset,
   drape(){},
   body(lift,lean,turn,dip,seat,time,twist,nod,carry,sway,tilt,raise,roll=0,bank=0,yawHip=0){
    if(civilian)gesture=walker?cue(time%25.4,18.38,19.32,19.9,20.92):cue(time%25,8.07,8.91,10.12,10.83)
    waistline.set(sway,1+lift,0)
    put(skirt,waistline,q.setFromEuler(r.set(0,yawHip*.58,bank*.51)))
    put(chest,waistline,q.setFromEuler(r.set(lean,twist,roll+.49*sway,'XYZ')))
    neck.set(0,.51,0).applyQuaternion(q).add(waistline)
    put(head,neck,q.setFromEuler(r.set(nod+(civilian?.56*lean:0),turn,roll*.36,'XYZ')))
   },
   side(s,hip,knee,ankle,shoulder,elbow,hand,pivot,arc,lift,pitch,arm,slope){
    const part=sides[s>0?1:0]
    v.set(knee.x-hip.x,.65*(knee.y-waistline.y+.56),knee.z).add(waistline)
    put(hems[s>0?1:0],v,q.identity())
    segment(part.thigh,knee,hip)
    segment(part.shin,ankle,knee)
    const ground=civilian?arm:slope
    put(part.shoe,ankle,q.setFromEuler(r.set(pitch+(ground?.pitch||0),pivot,ground?.bank||0,'YXZ')))
    segment(part.upper,elbow,shoulder)
    segment(part.sleeve,hand,elbow)
    if(civilian){
     // Carry the forearm bend through the wrist as it rolls towards
     // the crown of the ewe or the edge of the cap.
     const reach=s>0?gesture:0
     y.subVectors(elbow,hand).normalize()
     x.crossVectors(y,z.subVectors(shoulder,elbow)).normalize()
     q.setFromRotationMatrix(m.makeBasis(x,y,z.crossVectors(x,y)))
     q.multiply(turnPalm.setFromAxisAngle(up,-s*1.11+(walker?1.56:-1.93)*reach))
     put(part.hand,hand,q)
    }else put(part.hand,hand,arm.rotation||arm.lower||q)
    if(part.board)put(part.board,arm.boss,q.setFromUnitVectors(forward,arm.normal))
   }
  })
 }
 function put(bone,point,turn,length=.3){
  bone.matrixWorld.multiplyMatrices(root,m.compose(point,turn,scale.set(1,length/.3,1)))
 }
 function segment(bone,a,b){
  const length=v.subVectors(b,a).length()
  put(bone,a,q.setFromUnitVectors(up,v.normalize()),length)
 }
 const forward=new T.Vector3(0,0,1)
 for(const role of [sentry,...ramparts,practice,partner,
   {id:'walker',coat:0x854534,hood:0x435563},{id:'shepherd',coat:0x906a3b,hood:0x4e4a3c}])costume(role)
 // Give the three grazing animals one optional range in this draw.
 const first=indices.length,flock=1<<actors.size
 const grazing=pasture?.({bone,profile,oval,pos,colours})
 if(grazing)actors.set('flock',{bit:flock,start:first,offset:indices.length})
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(colours,3,true))
 g.setAttribute('skinIndex',new T.Uint8BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true))
 g.setIndex(indices)
 g.computeVertexNormals()
 g.setAttribute('normal',new T.Int8BufferAttribute(g.attributes.normal.array.map(x=>Math.round(x*127)),3,true))
 const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.69}))
 grazing?.coat(mesh)
 mesh.name='Household'
 mesh.userData.option='household'
 mesh.castShadow=mesh.receiveShadow=true
 mesh.frustumCulled=false
 mesh.bind(new T.Skeleton(bones))
 scene.add(mesh)
 const all=g.index.array.slice()
 // A loaded actor replaces its stand-in atomically. Only update the
 // index buffer on a change of cast, including when a figure recedes.
 function replace(fn){
  const resolve=(id,actor)=>{
   const detailed=fn&&fn(id,actor)
   if(detailed)return detailed
   const rig=actors.get(id)
   if(rig){root=actor.matrix;used|=rig.bit}
   return rig
  }
  resolve.observers=fn?.observers
  return resolve
 }
 function update(time,angle,guard,resident,graze,stamp){
  used=0
  if(!graze&&grazing){used|=flock;graze=grazing.pose}
  activity(time,angle,replace(guard),replace(resident),graze,stamp)
  if(used===submitted)return
  submitted=used
  let count=0
  for(const {bit,start,offset} of actors.values())if(used&bit){
   g.index.array.set(all.subarray(start,offset),count)
   count+=offset-start
  }
  g.setDrawRange(0,count)
  g.index.needsUpdate=true
 }
 update.layer=activity.layer
 return update
}
