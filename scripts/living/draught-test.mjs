// Sample the drawn leather itself, including its weighted spans. A pose
// check alone misses a rein cut short where it meets the bit ring.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {cast} from './cast.mjs'
import {tug} from './draught-cues.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const build=require('esbuild').buildSync({
  stdin:{contents:"export {makeHorse} from './stud.js'",resolveDir:fileURLToPath(new URL('.',import.meta.url))},
  platform:'node',bundle:true,format:'cjs',write:false
})
const lib={}
new Function('module',build.outputFiles[0].text)(lib)
const {makeHorse}=lib.exports
const {min,max,abs}=Math
const vec=()=>new T.Vector3(),a=vec(),b=vec(),c=vec(),d=vec(),hit=vec()
const ray=new T.Ray()
function locate(mesh,n,x,y,z){
  const attr=mesh.geometry.attributes.position
  c.set(x,y,z)
  for(let i=0;i<attr.count-n;i++){
    a.fromBufferAttribute(attr,i).lerp(b.fromBufferAttribute(attr,i+n/2),.5)
    if(a.distanceToSquared(c)<1e-12)return i
  }
  assert.fail('Missing ring '+c.toArray())
}

function crossing(mesh,i,s,n,j,t,m){
  const {index,attributes}=mesh.geometry
  function faces(base,rows,cols){
    const result=[],end=base+rows*(cols+1)
    for(let k=0;k<index.count;k+=3){
      const u=index.getX(k),v=index.getX(k+1),w=index.getX(k+2)
      if(min(u,v,w)<base||max(u,v,w)>=end)continue
      result.push([k,k+1,k+2].map(id=>vec().fromBufferAttribute(attributes.position,index.getX(id))))
    }
    assert.equal(result.length,2*(rows-1)*cols)
    return result
  }
  const one=faces(i,s,n),two=faces(j,t,m)
  function cuts(edge,face){
    for(let i=0;i<3;i++){
      const start=edge[i],end=edge[(i+1)%3]
      ray.set(start,d.subVectors(end,start).normalize())
      if(ray.intersectTriangle(...face,false,hit)&&hit.distanceToSquared(start)<=start.distanceToSquared(end))return true
    }
    return false
  }
  return one.some(x=>two.some(y=>cuts(x,y)||cuts(y,x)))
}

// Check horizontal clearance from the leather to the moving shoulders
// and barrel. Skip the muzzle and ring hardware at the front.
function skin(mesh,lite){
  const n=lite?16:36,index=mesh.geometry.index.array
  const vertices=Array.from({length:29*(n+1)},vec)
  return (points,side)=>{
    for(let i=8*(n+1);i<vertices.length;i++)mesh.getVertexPosition(i,vertices[i])
    let least=1
    for(const p of points){
      if(p.z>1.02||p.z<-.2)continue
      ray.origin.copy(p)
      ray.origin.x=.8*side
      ray.direction.set(-side,0,0)
      for(let j=8*n*6;j<28*n*6;j+=3){
        const x=vertices[index[j]],y=vertices[index[j+1]],z=vertices[index[j+2]]
        if(p.z<min(x.z,y.z,z.z)||p.z>max(x.z,y.z,z.z))continue
        if(ray.intersectTriangle(x,y,z,false,hit))least=min(least,side*(p.x-hit.x))
      }
    }
    return least
  }
}

let count=0,samples=0,maxDrift=0,travel=0,margin=1,gap=1,keeperTravel=0
assert.equal(tug(0),0)
assert.equal(tug(4.48),1)
assert.equal(tug(10.8),1)
for(const [site,entries] of Object.entries(cast))for(const [j,[key]] of entries.slice(4).entries()){
  const mode=key.split(':')[0]
  if(mode!=='cart'&&mode!=='carriage')continue
  let seed=2166136261
  for(const ch of site+'/'+key+'/'+j)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0
  for(const lite of [true,false]){
    const {root,update,keeper}=makeHorse(T,{site,mode,seed,lite,ground:(x,z)=>.04*x+.022*z})
    assert.equal(!!keeper,site==='skenfrith')
    root.rotation.y=-1.11
    root.position.set(-1.336,.028,.662)
    const mesh=root.getObjectByName('Horse and tack'),n=lite?4:6,run=lite?7:14
    const frame=root.getObjectByName('Frame'),inv=new T.Matrix4()
    const shoulder=skin(mesh,lite)
    const girth=root.getObjectByName('Barrel')
    let loY=Infinity,hiY=-Infinity
    const handle=keeper&&locate(mesh,6,.56,1.102,-.211)
    function centre(i,s,out){
      mesh.getVertexPosition(i,out)
      return out.lerp(mesh.getVertexPosition(i+s/2,b),.5)
    }
    for(const sign of [-1,1]){
      const lead=locate(mesh,n,.1*sign,1.414,1.207)
      const eye=locate(mesh,4,.457*sign,1.122,-.356)
      const bit=locate(mesh,n,.094*sign,1.444,1.239)
      const guide=locate(mesh,4,.326*sign,1.269,.088)
      const strap=locate(mesh,6,.235*sign,1.343,.084)
      assert(crossing(mesh,guide,lite?8:11,4,strap,3,6),site+' detached guide')
      assert(crossing(mesh,lead,2,n,bit,lite?9:15,n),site+' detached bit')
      assert(crossing(mesh,lead+(run-1)*(n+1),3,n,eye,7,4),site+' detached keeper')
      const path=Array.from({length:run+10},vec)
      let lo=4,hi=0,shortest=4,longest=0,first
      for(let i=0;i<=160;i++){
        const t=i===160?0:i*.21
        update(t)
        root.updateMatrixWorld(true)
        for(let k=0;k<path.length;k++)centre(lead+k*(n+1),n,path[k])
        // The fifth station passes through the centre of the terret.
        const target=a.set(.326*sign,1.30-1.062,.088).applyMatrix4(girth.matrix)
        assert(path[lite?5:10].distanceTo(target)<1e-6,site+' outside the guide')
        if(!i)first=path.map(v=>v.clone())
        if(i===160)assert.deepEqual(path,first,site+' seek')
        let length=0
        for(let k=1;k<path.length;k++){
          length+=path[k].distanceTo(path[k-1])
          if(k===run){shortest=min(shortest,length);longest=max(longest,length)}
        }
        lo=min(lo,length)
        hi=max(hi,length)
        if(i%8===0)margin=min(margin,shoulder(path,sign))
        inv.copy(frame.matrix).invert()
        for(let k=run+1;k<=run+7;k++){
          const point=a.copy(path[k]).applyMatrix4(inv)
          gap=min(gap,sign*point.x-.474)
        }
        if(keeper){
          const palm=keeper(a)
          loY=min(loY,palm.y);hiY=max(hiY,palm.y)
          centre(handle,6,c)
          c.lerp(centre(handle+7,6,d),.5).applyMatrix4(root.matrix)
          assert(c.distanceTo(palm)<1e-6,'Skenfrith moving keeper')
        }
        samples++
      }
      maxDrift=max(maxDrift,hi-lo)
      travel=max(travel,longest-shortest)
      assert(longest-shortest>.09,site+' insufficient head travel')
    }
    if(keeper){
      assert(hiY-loY>.006&&hiY-loY<.019)
      keeperTravel=max(keeperTravel,hiY-loY)
    }
    count++
  }
}

const mm=v=>Math.round(10000*v)/10
console.log({count,samples,paidMm:mm(travel),wholeReinChangeMm:mm(maxDrift),
  sampledShoulderMarginMm:mm(margin),loopToShaftMm:mm(gap),keeperChangeMm:mm(keeperTravel)})
assert.equal(count,24)
assert(maxDrift<.009)
assert(margin>.012&&gap>.035)
