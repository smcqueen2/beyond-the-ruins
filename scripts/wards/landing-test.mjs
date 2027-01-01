import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {entranceFor} from './entrances.mjs'
import {passage} from './passage.mjs'
import {profile} from './tower.mjs'
import {relief} from './relief.mjs'
import scene from '../../castles/castell-y-bere/scene.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),og=join(dir,'../../castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:`
    export {landing} from './landing.js'
    export {towerBanks} from './tower-banks.js'
    export {greenstone} from './greenstone.js'
    export {sweepWalls} from '../orbit-clearance.js'
    export {flightGround} from './outcrops.js'
    export {landscape} from './landscape.js'
    export {tex} from '@og/model.js'`},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'landing',setup(api){
    api.onLoad({filter:/[\\/]habitat\.js$/},()=>({contents:'export function habitat(){}'}))
  }}]
})
const lib={}
new Function('module','require',bundle.outputFiles[0].text)(lib,require)
const {landing,towerBanks,greenstone,landscape,flightGround,tex}=lib.exports
for(const name of ['leafy_grass-Diffuse','leafy_grass-nor_gl','stony_dirt_path-nor_gl'])tex[name]=new T.Texture()

const id='castell-y-bere',site={...scene,id,entrance:entranceFor(id)},walk=passage(site)
const [x,y,X,Y,w,z,,,leaf]=site.paths.find(p=>p[7]==='bridge')
const L=Math.hypot(X-x,Y-y)
assert.equal(landing({id:'white-castle'}),undefined)
assert.equal(greenstone(site),undefined)
for(const modest of [false,true]){
  const {land,height}=landscape(site,modest)
  const lip=landing(site,land),floor=flightGround(height,lip)
  assert.equal(lip.material,land.material)
  const pos=lip.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=((pos.getX(i)-x)*(X-x)+(-pos.getZ(i)-y)*(Y-y))/L
    assert.ok(t<L+leaf-1,'Keep clear of the lifting leaf')
    if(t>=0)assert.ok(pos.getY(i)<z)
  }
  // Front faces from props.js and approach.js, allowing for board gaps.
  function check(a,b,c,d,width,offset,bottom,top){
    const length=Math.hypot(c-a,d-b),u=(c-a)/length,v=(d-b)/length
    const samples=Array.from({length:101},(_,i)=>{
      const side=(i/100-.5)*width
      return floor(a+u*offset-v*side,b+v*offset+u*side)
    })
    assert.ok(samples.every(h=>h>=bottom&&h<top-.005),'Continuous contact across sill, deck face clear')
  }
  check(x,y,X,Y,w,.004,z-.173,z)
  const [a,b,h,c,d,,width]=site.entrance.bridge[0]
  check(a,b,c,d,width,.003,h-.038,h+.06)
  let gap=Infinity
  for(let i=0;i<=200;i++){
    const {eye:[e,n,level]}=walk.pose(i/200)
    if(floor(e,n)>height(e,n))gap=Math.min(gap,level-floor(e,n))
  }
  assert.ok(gap>1&&Number.isFinite(gap),'Entrance walk clears the landing')
}


console.log("Castell y Bere bridge landing verified on both terrain grids")

// Compare with the entrance-end plank, separately from the generator's
// road match. Only Harlech has a moving leaf all the way to this bank.
// The other lifting spans hinge at the far end behind a fixed section.
const sites=['harlech','flint','kenfig','pennard','white-castle','kidwelly',
  'cilgerran','laugharne','grosmont','skenfrith','dolforwyn','montgomery','dolwyddelan']
for(const id of sites){
  const entrance=entranceFor(id),[e,n,eye]=entrance.eye
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance}
  const distance=([x,y,,,,z])=>Math.hypot(x-e,y-n,z-eye)
  const ends=site.paths.filter(p=>p[7]==='bridge').flatMap(([x,y,u,v,w,z=0,h=0,,l=0])=>
    [[x,y,u,v,w,z,h,l],[u,v,x,y,w,h,z,-l]])
  const [x,y,u,v,w,z,h,leaf]=ends.sort((a,b)=>distance(a)-distance(b))[0]
  const span=Math.hypot(u-x,v-y),c=(u-x)/span,s=(v-y)/span
  assert.ok(leaf<=0)
  assert.ok(id==='harlech'||span+leaf>1)
  for(const modest of [true,false]){
    const {land,height}=landscape(site,modest)
    const bank=landing(site,land)
    assert.ok(bank&&bank.material===land.material,id)
    const slope=towerBanks(site,land)
    if(id==='kidwelly')checkFootings(site,land,height,slope,[10,12])
    else assert.equal(slope,undefined)
    const floor=flightGround(height,bank,slope)
    const label=id+(modest?' compact':' desktop')
    const pos=bank.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=(pos.getX(i)-x)*c+(-pos.getZ(i)-y)*s
      assert.ok(t<=.701&&t>=-2.801,label+' reach')
      if(t>0)assert.ok(pos.getY(i)<z,label+' proud of deck')
    }
    for(let i=0;i<=100;i++){
      const side=w*(i/100-.5)
      const at=t=>floor(x+t*c-side*s,y+t*s+side*c)
      const front=at(.004)
      assert.ok(front>=z-.173&&front<=z+.001,label+' timber contact '+front)
      if(id==='harlech')for(let a=0;a<=90;a++){
        const t=span-(span-.004)*Math.cos(a*Math.PI/180)
        const top=h+(span-.004)*Math.sin(a*Math.PI/180)
        if(t<.701)assert.ok(at(t)<top,label+' raising deck')
      }
    }
    for(const [a,b,k,A,B,,width] of entrance.bridge){
      if(Math.hypot(a-x,b-y)>.55)continue
      const length=Math.hypot(A-a,B-b),dx=(A-a)/length,dy=(B-b)/length
      for(let i=0;i<=40;i++){
        const q=width*(i/40-.5)
        const ground=floor(a+dx*.003-dy*q,b+dy*.003+dx*q)
        assert.ok(ground>=k-.038&&ground<k+.055,label+' modern board '+ground)
      }
    }
    console.log(label,'outer landing seated')
  }
}

// The outer slope at Carreg Cennen runs into the measured ground.
// Include the fallback as well as both resolutions of the survey.
for(const [id,which] of [['dinefwr',[1,3]],['carreg-cennen',[8]],['montgomery']]){
  const site={...(await import('../../castles/'+id+'/scene.mjs')).default,id,entrance:entranceFor(id)}
  const folder=join(dir,'../../castles',id,'evidence/terrain')
  const metadata=JSON.parse(await readFile(join(folder,'grid.json'),'utf8'))
  const data=await readFile(join(folder,'context.bin'))
  const survey=relief(metadata,Uint8Array.from(data).buffer)
  for(const sample of [survey,null])for(const modest of [true,false]){
    const ground=landscape(site,modest,sample),{land,height}=ground
    const attr=land.geometry.attributes
    const original=Object.values(attr).map(a=>a.array.slice())
    if(id==='montgomery')checkGreenstone(site,ground,modest)
    else checkFootings(site,land,height,towerBanks(site,land),which)
    assert.deepEqual(Object.values(attr).map(a=>a.array),original)
  }
}

function checkGreenstone(site,ground,compact){
  const cover=greenstone(site,ground,compact)
  assert.equal(cover.material,ground.land.material)
  const floor=flightGround(ground.height,cover)
  // Turning right at the bridge used to put the camera under the bank
  // in three short steps, before it reached the masonry behind it.
  const sweep=lib.exports.sweepWalls([cover])
  const world=([x,y,h])=>new T.Vector3(x,h,-y)
  const eye=world(site.entrance.eye),target=world(site.entrance.look),up=new T.Vector3(0,1,0)
  for(let i=1;i<=3;i++){
    const goal=eye.clone().sub(target).applyAxisAngle(up,-2*Math.PI*7/600).add(target)
    assert.equal(sweep(eye,goal),i===3)
    assert(goal.y>floor(goal.x,-goal.z),'Orbit passed through the approach')
    eye.copy(goal)
  }
  const route=passage(site)
  for(let i=0;i<10;i++)assert(!sweep(world(route.pose(i/10).eye),world(route.pose((i+1)/10).eye)))
  const {index,attributes:{position:p,normal,color}}=cover.geometry
  assert.ok(index.count/3<(compact?7800:16000))
  const slope=new T.Vector3()
  for(let i=0;i<p.count;i++){
    slope.fromBufferAttribute(normal,i)
    assert.ok(slope.y>0&&Math.abs(slope.lengthSq()-1)<1e-5,'Invalid crag normal')
  }
  // Pair reversed edges. Every remaining edge must meet or enter the
  // existing terrain, including the very bottom of the west face.
  const rim=new Set()
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1)
    if(!rim.delete(b*p.count+a))rim.add(a*p.count+b)
  }
  assert.ok(rim.size>0)
  for(const e of rim){
    const a=Math.floor(e/p.count),b=e%p.count
    // With no tree shade injected here, the edge should have the same
    // untinted grass as the rest of the hill on both resolutions.
    for(let c=0;c<3;c++)assert.equal(color.getComponent(a,c),1)
    for(const t of [0,.25,.5,.75]){
      const at=k=>T.MathUtils.lerp(p.getComponent(a,k),p.getComponent(b,k),t)
      assert.ok(at(1)<=ground.height(at(0),-at(2))+.001,'Exposed edge of rock')
    }
  }
  const well=site.solids.slice(0,8)
  const approach=site.solids.filter(([poly,,,kind])=>kind==='rock'&&poly.every(([,y])=>y<0))
  assert.equal(approach.length,7)
  let depth=Infinity
  for(const [poly,,top,kind] of [...well,...approach]){
    assert.equal(kind,'rock')
    for(const [i,[x,y]] of poly.entries()){
      const [u,v]=poly[(i+1)%poly.length]
      for(let j=0;j<60;j++){
        const h=floor(x+(u-x)*j/60,y+(v-y)*j/60)-top
        assert.ok(h>(y<0?.06:.08),'An original shelf protrudes above the stone')
        depth=Math.min(depth,h)
      }
    }
  }
  // The final stakes meet the boss at the north end. Check the lower
  // rail along the straight run and support all the way to its end.
  for(const s of [-1,1])for(let i=0;i<76;i++){
    const x=3.5+s*6.45,y=-80.73+i*.338
    assert.ok(floor(x,y)>1.37,'Floating palisade')
    if(y< -58)assert.ok(floor(x-s*.19,y)<1.69,'Buried lower rail')
  }
  for(const [x,y,u,v,width] of site.paths){
    for(let j=0;j<=100;j++)for(const side of [-.5,0,.5]){
      const w=side*width/Math.hypot(u-x,v-y)
      const a=x+(u-x)*j/100+w*(v-y),b=y+(v-y)*j/100-w*(u-x)
      assert.equal(floor(a,b),ground.height(a,b),'Approach or court path raised')
    }
  }
  console.log('Montgomery well and approach',index.count/3,'triangles, minimum cover',depth.toFixed(3))
}

// Probe the triangles the camera actually collides with. Follow every
// segment around each batter and check the whole span of every bridge.
function checkFootings(site,land,ground,bank,which){
  assert.equal(bank.material,land.material)
  assert.ok(bank.geometry.index.count<3000)
  const floor=flightGround(ground,bank)
  for(const t of which){
    const [shape,x,y,w,d,,degrees=0]=site.towers[t],outline=profile(shape,w,d)
    const k=1+Math.min(.18,.64/w)
    const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle)
    let gap=0,low=Infinity
    for(const [i,[a,b]] of outline.entries()){
      const [c,d]=outline[(i+1)%outline.length]
      const count=Math.ceil(k*Math.hypot(c-a,d-b)*40)
      for(let j=0;j<count;j++){
        const px=k*(a+(c-a)*j/count),py=k*(b+(d-b)*j/count)
        const u=x+px*cos-py*sin,v=y+py*cos+px*sin
        gap=Math.max(gap,-3-ground(u,v))
        low=Math.min(low,floor(u,v))
      }
    }
    console.log(site.id,'Tower',t,'prior gap',gap.toFixed(3),'cover',(low+3).toFixed(3))
    assert.ok(gap>(site.id==='kidwelly'?3:.7)&&low> -2.98)
  }
  for(const [a,b,c,d,w] of site.paths.filter(p=>p[7]==='bridge')){
    const span=Math.hypot(c-a,d-b)
    for(let j=0;j<=100;j++)for(let i=-6;i<=6;i++){
      const s=i*(w+.6)/(12*span)
      const x=a+j*.01*(c-a)-s*(d-b),y=b+j*.01*(d-b)+s*(c-a)
      assert.equal(floor(x,y),ground(x,y))
    }
  }
}
