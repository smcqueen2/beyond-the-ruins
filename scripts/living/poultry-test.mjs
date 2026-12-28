import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const built=await require('esbuild').build({
  entryPoints:[fileURLToPath(new URL('poultry.js',import.meta.url))],
  bundle:true,write:false,format:'esm'
})
const {poultry}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const v=new T.Vector3()
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const slope=(x,z)=>.056*x-.029*z+.004*Math.sin(3*x+2*z)
let radius=0,bottom=1,frames=0,pecks=0,longestSlide=0,largestStep=0,miss=0

for(let count=1;count<=6;count++){
  const seed=137*count+2
  const ground=count<3?()=>0:slope
  let poses,triangles
  for(const lite of [false,true]){
    const {root,update}=poultry(T,{seed,count,lite,ground})
    assert.equal(root.children.length,2)
    const mesh=root.getObjectByName('Barley').parent
    const shadow=root.getObjectByName('Flock contacts')
    assert.ok(mesh.isSkinnedMesh&&mesh.castShadow&&mesh.receiveShadow)
    assert.ok(shadow.material.transparent&&!shadow.material.depthWrite)
    const {geometry:g,skeleton:{bones}}=mesh
    const {skinIndex,skinWeight,position}=g.attributes
    assert.equal(!!mesh.material.normalMap,!lite)
    for(const attr of Object.values(g.attributes)){
      assert.ok(attr.array.every(Number.isFinite))
      assert.equal(attr.count,position.count)
    }
    assert.ok(skinIndex.array.every(i=>i<bones.length))
    assert.ok(g.index.array.every(i=>i<position.count))
    for(let i=0;i<position.count;i++)close(skinWeight.getX(i)+skinWeight.getY(i),1)
    if(lite)assert.ok(g.index.count<triangles*.52)
    else triangles=g.index.count
    const grains=[]
    for(let n=0;n<position.count;n++){
      if(bones[skinIndex.getX(n)].name==='Barley')grains.push(new T.Vector3().fromBufferAttribute(position,n))
    }
    assert.ok(grains.length)
    const birds=bones.filter(b=>b.name==='Cockerel'||b.name.startsWith('Hen '))
    assert.equal(birds.length,count)
    assert.equal(birds.filter(b=>b.name==='Cockerel').length,1)
    const body=birds.map(b=>({
      feet:b.children.filter(n=>n.name==='Foot'),last:[null,null],
      head:b.getObjectByName('Head'),wing:b.getObjectByName('Wing'),tail:b.getObjectByName('Tail'),
      peck:false,lift:false,turn:false,flap:false,swish:false
    }))
    update(0);root.updateMatrixWorld(true)
    if(lite)bones.forEach((b,i)=>assert.ok(b.matrixWorld.equals(poses[i]),b.name))
    else poses=bones.map(b=>b.matrixWorld.clone())
    const marks=shadow.geometry.attributes.position
    // Include one complete cycle, with regular samples of skinned
    // geometry as well as the feet and the beak at each pose.
    for(let i=0;i<=753;i++){
      const time=i*.05
      update(time);root.updateMatrixWorld(true)
      frames++
      for(const [j,b] of body.entries()){
        let planted=0
        assert.equal(b.feet.length,2)
        for(const [k,foot] of b.feet.entries()){
          const p=v.set(0,-.008,0).applyMatrix4(foot.matrixWorld)
          const above=p.y-ground(p.x,p.z)
          assert.ok(above>-.0031)
          if(above<.00035){
            planted++
            if(b.last[k])longestSlide=Math.max(longestSlide,p.distanceTo(b.last[k]))
            b.last[k]=p.clone()
          }else b.last[k]=null
          if(above>.02)b.lift=true
          if(Math.abs(foot.rotation.y)>.19)b.turn=true
          largestStep=Math.max(largestStep,above)
        }
        assert.ok(planted>0,'Both feet off the ground')
        const p=v.set(0,-.014,.081).applyMatrix4(b.head.matrixWorld)
        const gap=p.y-ground(p.x,p.z)
        assert.ok(gap>-.001,'Buried beak '+gap)
        if(gap<.003){
          b.peck=true;pecks++
          let nearest=Infinity
          for(const kernel of grains)nearest=Math.min(nearest,kernel.distanceToSquared(p))
          miss=Math.max(miss,Math.sqrt(nearest))
        }
        if(Math.abs(b.wing.rotation.y)>.21)b.flap=true
        if(Math.abs(b.tail.rotation.y)>.15)b.swish=true
        const q=birds[j].position
        close(q.y,ground(q.x,q.z))
        assert.ok(Math.hypot(q.x,q.z)<.94)
      }
      if(i%101===0){
        assert.ok(marks.array.every(Number.isFinite))
        for(let n=0;n<marks.count;n++){
          v.fromBufferAttribute(marks,n)
          close(v.y,ground(v.x,v.z)+.003,.0017)
        }
        for(let n=0;n<position.count;n++){
          mesh.getVertexPosition(n,v)
          radius=Math.max(radius,Math.hypot(v.x,v.z))
          bottom=Math.min(bottom,v.y-ground(v.x,v.z))
        }
      }
    }
    for(const b of body)assert.ok(b.peck&&b.lift&&b.turn&&b.flap&&b.swish)
    update(0);root.updateMatrixWorld(true)
    bones.forEach((b,i)=>assert.ok(b.matrixWorld.equals(poses[i]),b.name))
  }
}
assert.ok(radius<=1.35)
assert.ok(miss<.007,'Grain out of reach '+miss)
assert.ok(longestSlide<.0015,'Stance drift '+longestSlide)
assert.ok(bottom>-.0025,'Buried geometry '+bottom)
console.log('12 flock builds, '+frames+' poses, '+pecks+' peck samples. Maximum radius '+radius.toFixed(3)+' m. '+
  'Minimum ground clearance '+(bottom*1000).toFixed(2)+' mm. Stance drift '+(longestSlide*1000).toFixed(2)+
  ' mm. Highest step '+(largestStep*1000).toFixed(1)+' mm. Maximum tip-to-grain distance '+(miss*1000).toFixed(1)+' mm.')
