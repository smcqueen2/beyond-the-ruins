import {residentLook} from '@og/resident-look.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {household,delivery} from '@og/household.js'
import {standIns} from '@og/stand-ins.js'
import {portraitLayer} from '@og/portrait-light.js'
import {fitGuard,dress,skin} from '@og/watchman.js'
import {fitCarrier} from '@og/carrier.js'
import {fitResident} from '@og/residents.js'
import {progress} from '@og/patrols.js'
import {practice} from '@og/drill.js'
import {partner} from '@og/partner.js'
import {scene,V} from '@og/model.js'
import {contacts,deck,yardLevel} from './footing.js'
import {walkEye,watchEye} from './resident-views.mjs'

// Choose open, level ground in the yard. Exclude paths used by the walker,
// building envelopes, cisterns and standing props from the rehearsal area.
function locate(site,height,distance,avoid){
  const [a,b,c,d]=site.paths[0],mid=[(a+c)/2,(b+d)/2]
  const boxes=[...site.halls,...site.gates,...site.towers.map(t=>t.slice(1))]
  for(const [x,y,u,v,h,w] of site.walls){
    boxes.push([(x+u)/2,(y+v)/2,Math.hypot(u-x,v-y),w,h,Math.atan2(v-y,u-x)*180/Math.PI])
  }
  for(const [points,z,top] of site.solids||[]){
    if(top<.1||z>2)continue
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    boxes.push([(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,
      Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)])
  }
  for(const [p,z] of site.courts||[]){
    if(z<=0)continue
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1])
    boxes.push([(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,
      Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)])
  }
  boxes.push([...mid,Math.hypot(c-a,d-b),1.45,1,Math.atan2(d-b,c-a)*180/Math.PI])
  for(const [type,x,y] of site.details||[])boxes.push([x,y,type==='cart'?5:3,type==='cart'?5:3])
  for(let i=2;i<17;i++)for(let j=0;j<24;j++){
    const x=mid[0]+i*Math.cos(j*Math.PI/12),y=mid[1]+i*Math.sin(j*Math.PI/12)
    if(site.views.some(([key,,[u,v,h]])=>h<3&&Math.hypot(x-u,y-v)<distance+1.24))continue
    if(avoid&&Math.hypot(x-avoid[0],y-avoid[1])<4.7)continue
    if(boxes.some(([u,v,w,d,h,angle=0])=>{
      const cos=Math.cos(angle*Math.PI/180),sin=Math.sin(angle*Math.PI/180)
      return Math.abs((x-u)*cos+(y-v)*sin)<w/2+distance&&Math.abs((x-u)*sin-(y-v)*cos)<d/2+distance
    }))continue
    if([[0,0],[0,1],[0,-1],[1,0],[-1,0]].every(([u,v])=>Math.abs(height(x+u*distance,y+v*distance))<.06))return [x,y]
  }
}
export function population(site,terrain,redraw,passage){
  const loader=new GLTFLoader(),cache=new Map(),companies=[]
  const mode=new URLSearchParams(location.search).get('residents')
  const lite=mode==='lite'
  const shade=lite?null:contacts(scene,terrain.height)
  const roles=[],centre=new T.Vector3()
  let doubles,rehearsal
  function company(plan,position,route,floor){
    const group=new T.Group()
    group.position.copy(position)
    scene.add(group)
    for(const [id,role] of Object.entries(route))roles.push(role||id)
    // Boots and basket follow the actual triangles, in the local frame
    // of the performance. Keep the paired sword contacts on one plane.
    const ground=plan.walker||plan.delivery?
      (x,y)=>terrain.height(x+position.x,y-position.z)-position.y:undefined
    const update=household(group,[],ground),rigs=new Map()
    const stamp=shade?.route(position,floor)
    let close=false,requested=false,eye,pixels,subject
    function place(id,frame){
      // Use the moving location, not the midpoint of a long patrol.
      // Keep the gate detail on the approach, and avoid alternating
      // models each time the view moves across a single distance limit.
      if(id!=='partner'){
        centre.copy(frame.position).add(position)
        centre.y+=.93*frame.scale.y
        if(plan.practice)centre.set(7.47,1,-2.69).add(position)
        const limit=route.guard?Math.max(34,passage.distance+2):19
        const range=eye.distanceTo(centre)
        close=!lite&&(mode==='full'||range<limit+(close?2:0)||pixels*frame.scale.y>range*(close?46:64))
        if(close&&!requested){requested=true;load()}
      }
      const part=rigs.get(id)
      if(!part)return null
      const {mesh,pose}=part
      if(mesh.visible!==close){
        mesh.visible=close
        document.body.dataset[id]=close?'full':'ready'
      }
      if(!close)return null
      // The close portrait pass replaces the coarse sun silhouette.
      const local=subject===id||subject==='drill'&&id==='partner'
      if(mesh.userData.localLight!==local){
        mesh.userData.localLight=local
        mesh.traverse(o=>{if(o.isMesh)o.castShadow=!local})
      }
      mesh.position.copy(frame.position)
      mesh.quaternion.copy(frame.quaternion)
      mesh.scale.copy(frame.scale)
      mesh.updateMatrix()
      return pose
    }
    async function load(){
      for(const [id,role] of Object.entries(route)){
        const model=role?'watchman':id
        if(!cache.has(model))cache.set(model,loader.loadAsync(window.WARD_ARCHIVE?.media[model]||WARD_MEDIA[model]))
        try{
          const mesh=clone((await cache.get(model)).scene)
          const pose=role?fitGuard(mesh,role,residentLook):fitResident(mesh,id,residentLook)
          if(id==='carrier')fitCarrier(mesh,pose)
          mesh.visible=false
          mesh.traverse(o=>{
            if(o.isMesh){o.castShadow=o.receiveShadow=true;o.layers.enable(portraitLayer)
              if(o.name==='Face')skin(o,!!role,residentLook)
              else dress(o,residentLook)
            }
          })
          group.add(mesh)
          rigs.set(id,{mesh,pose})
          redraw()
        }catch(error){
          document.body.dataset[id]='lite'
          console.warn('Lightweight resident in use',id,error)
        }
      }
    }
    let resolve
    companies.push((camera,t,visible,open,featured)=>{
      group.visible=visible&&(!route.guard||open===1)
      if(!group.visible)return
      subject=featured
      eye=camera.position
      pixels=.92*innerHeight*camera.projectionMatrix.elements[5]
      plan.signal=(1-open)*Math.PI*.5
      resolve??=doubles.replace(place,position)
      update.perform(t,plan,resolve,stamp)
    })
  }
  const [x,y,u,v,,base=0,end=0]=site.paths[0]
  const length=Math.hypot(u-x,v-y),f=Math.min(.22,1/length),dx=(u-x)*(1-2*f),dy=(v-y)*(1-2*f)
  const X=(x+u)/2,Y=(y+v)/2
  const tracks=new Map()
  const add=(id,name,eye,look,note)=>site.views.push([id,name,eye,look,note])
  if(length>2&&Math.abs(base-end)<.04){
    company({walker:[-dx/2,-dy/2,dx,dy,Math.hypot(dx,dy)*1.27]},V(X,Y,base),{walker:null})
    tracks.set('household-walk',t=>{
      const p=progress(t,Math.hypot(dx,dy)*1.27,2.9)-.5
      return V(dx*p,dy*p,0)
    })
    add('household-walk','Crossing the ward',walkEye(site.id,site.paths[0]),[X,Y,base+1.04],
      'Play the scene to follow a member of the household. The figures give a sense of scale. Their routes and clothing are illustrative.')
  }
  const yard=locate(site,terrain.height,3.12)
  if(yard){
    const [x,y]=yard
    rehearsal=V(x-7.47,y-2.69,yardLevel(terrain.height,x,y))
    company({practice:true},rehearsal,{drill:practice,partner})
    add('practice-yard','Sword practice',[x+3.96,y-.62,1.53],[x,y,1.05],
      'Two soldiers rehearse a sequence of attacks and parries. Watch how each one turns the shield to cover the sword arm. The exchange is illustrative.')
  }
  const stall=locate(site,terrain.height,1.61,yard)
  if(stall){
    const [x,y]=stall
    company({delivery:true},V(x-delivery.x,y-delivery.y,terrain.height(x,y)),{carrier:null})
    add('provisions','Bringing provisions',[x+1.84,y-2.49,1.36],[x,y,1.01],
      'Fresh produce arrives in a woven basket. This small scene imagines the everyday work of provisioning the household.')
  }
  // Stand just inside the mouth of the gate, clear of the visitor and
  // of the leaves folded against the jambs. The manor has no gatehouse.
  if(site.gates.length){
    const {at,width,z,d,front}=passage
    const side=site.id.charCodeAt(0)%2?1:-1
    const point=f=>{
      const [x,y]=at(side*(width*.5-.61),front+f,0)
      return {x,y}
    }
    const route={id:'guard',frame:point(Math.min(1.19,d-.32)),end:point(.39),
      floor:z+.024,seconds:1.46,rest:16,offset:2.6,scale:.98,coat:side===1?0x873d32:0x425962}
    company({posts:[route]},V(0,0,0),{guard:route},deck(passage.gate,true))
  }
  const g=site.watch??site.gates.find(([x,y,w,d,h])=>w>3.8&&d>3.5&&h>=6)
  if(g){
    const [x,y,w,d,h,angle=0,z=0]=g,a=angle*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a)
    const at=s=>({x:x+ux*s,y:y+uy*s})
    const route={id:'lookout',frame:at(-w*.28),end:at(w*.28),floor:h+z,
      scale:.985,coat:0x435f74,offset:3.4,seconds:w*.86,rest:4.8,outward:-1}
    company({posts:[route]},V(0,0,0),{lookout:route},deck(g))
    tracks.set('watch',t=>{
      const along=w*.56*(progress(t+route.offset,route.seconds,route.rest)-.5)
      return V(ux*along,uy*along,0)
    })
    add('watch','On watch',watchEye(site.id,g),[x,y,h+z+1.15],
      'A sentry paces above the entrance. Look past the parapet to see how much of the approach the watch could command.')
  }
  doubles=standIns(scene,roles)
  return {rehearsal,tick:(camera,...args)=>{
    doubles.begin()
    shade?.start(camera)
    for(const tick of companies)tick(camera,...args)
    doubles.finish()
    shade?.finish()
  },tracks}
}
