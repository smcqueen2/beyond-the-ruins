import * as T from 'three'

// Both swordsmen need one level frame for the entire exchange. Seat the
// pair near the median but keep the boots within 4 mm of the high point.
export function yardLevel(height,x,y){
  const readings=[]
  for(const dx of [-.36,0,.36])for(const dy of [-1.12,0,1.12])
    readings.push(height(x+dx,y+dy))
  readings.sort((a,b)=>a-b)
  return T.MathUtils.clamp(Math.max(readings[4],readings[8]-.004),-.026,.026)
}

// Work in the actual gate or wall frame. The passage gravel in fabric.js
// sits 16 mm above the gate datum. Never project a high post onto the yard.
export function deck([x,y,w,d,h,degrees=0,z=0,width=3],entrance=false){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const r=(entrance?width:w)/2
  return {height:entrance?z+.016:z+h,margin(u,v){
    return Math.min(r-Math.abs((u-x)*c+(v-y)*s),d/2-Math.abs((v-y)*c-(u-x)*s))
  }}
}

// One transparent draw for all nearby soles and the basket. Follow the
// contact points already solved by the animation, including its foot lifts.
export function contacts(scene,height){
  const edge=5,count=edge*edge*13,indices=[]
  const geometry=new T.BufferGeometry()
  const dynamic=n=>new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage)
  const xyz=dynamic(3),mask=dynamic(4)
  for(let i=0;i<count;i++)if(i%edge&&Math.floor(i/edge)%edge)
    indices.push(i-edge-1,i-1,i,i-edge-1,i,i-edge)
  geometry.setIndex(indices)
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('contact',mask)
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 contact; varying vec4 shade;
      void main(){
        shade=contact;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec4 shade;
      void main(){
        float r=dot(shade.xy,shade.xy);
        float shadow=.39*exp(-2.6*r)+.39*(1.-smoothstep(.03,.34,r));
        float inside=smoothstep(.0,.045,shade.w);
        gl_FragColor=vec4(.002,.001,.001,shadow*shade.z*inside*(1.-smoothstep(.54,1.,r)));
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='Household contacts'
  mesh.frustumCulled=mesh.visible=false
  scene.add(mesh)
  const point=new T.Vector3()
  let used=0,eye
  function stamp(actor,sole,pivot,floor,basket=false,origin=actor.parent.position){
    if(!eye||used>=count)return
    // A company adds only a translation to the actor's local frame.
    point.copy(sole).applyMatrix4(actor.matrix).add(origin)
    const distance=point.distanceToSquared(eye)
    if(distance>=169)return
    const ground=floor?.height??height(point.x,-point.z)
    const rise=point.y-ground-(basket?0:.083*actor.scale.y)
    if(eye.y<=ground||rise<-.055||!Number.isFinite(rise))return
    const strength=(1-T.MathUtils.smoothstep(rise,0,basket?.25:.13))*
      (1-T.MathUtils.smoothstep(distance,64,169))
    if(strength<=0)return
    const c=Math.cos(pivot),s=Math.sin(pivot)
    for(let i=0;i<edge;i++)for(let j=0;j<edge;j++){
      const u=j*.5-1,v=i*.5-1
      const x=u*(basket?.43:.204),z=basket?v*.42:.055+v*.318
      point.set(sole.x+c*x+s*z,0,sole.z+c*z-s*x).applyMatrix4(actor.matrix).add(origin)
      const y=floor?.height??height(point.x,-point.z)
      xyz.setXYZ(used,point.x,y+.005,point.z)
      mask.setXYZW(used++,u,v,strength,floor?floor.margin(point.x,-point.z):1)
    }
  }
  return {
    start(camera){used=0;eye=camera.position;mesh.visible=false},
    // The shared route supplies the animated frame before it is assigned
    // to a particular model. Both levels of detail use the same contacts.
    route:(origin,floor)=>(frame,sole,pivot,_,basket)=>stamp(frame,sole,pivot,floor,basket,origin),
    fit(actor,pose,floor){
      const side=pose.side
      pose.side=function(sign,hip,knee,ankle,shoulder,elbow,hand,pivot=0){
        side.apply(pose,arguments)
        stamp(actor,ankle,pivot,floor)
      }
    },
    basket(actor,pose){stamp(actor,pose.basket.position,0,null,true)},
    finish(){
      if(!used)return
      mesh.visible=true
      geometry.setDrawRange(0,used/(edge*edge)*(edge-1)**2*6)
      xyz.needsUpdate=mask.needsUpdate=true
    }
  }
}
