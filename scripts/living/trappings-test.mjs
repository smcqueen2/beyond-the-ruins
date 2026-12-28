// Compare every mounted study with the generic animal of the same build.
// Clothing is appended last to the existing draw by stud-tack.js.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {makeHorse} from './stud.js'
import {cast} from './cast.mjs'
import {errands,journey} from './errands.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const coats=['bay','chestnut','grey','black','dun','roan','flaxen','seal']
const fronts=['criccieth','flint','grosmont','harlech','rhuddlan','white-castle']
function hash(text){
  let h=2166136261
  for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}

// The stationary scene and circuit have different seeds, just as in
// company.js. Two grooms have a loose lead alongside the riding reins.
function* cases(){
  for(const [site,[,cloth,,, ...plans]] of Object.entries(cast)){
    for(const [i,[line]] of plans.entries()){
      const [kind,role]=line.split(':')
      if(kind!=='mount')continue
      const seed=hash(site+'/'+line+'/'+i)
      yield {site,cloth,seed,coat:coats[(seed>>>9)%coats.length],turn:0,leadSide:role==='groom'?-1:0}
    }
    for(const [i,route] of errands[site].entries()){
      if(route[0]!=='rider')continue
      const seed=hash(site+'/route/'+i),turn=(seed%2?1:-1)/route[3]
      const coat=site==='kidwelly'?'grey':site==='harlech'?'seal':coats[seed%coats.length]
      yield {site,cloth,seed,coat,turn,route}
    }
  }
}

const point=new T.Vector3()
const ground=(x,z)=>.014*x-.009*z
const budget=[]
let checked=0,poses=0,gap=Infinity
for(const lite of [false,true]){
  let peak=0
  const signatures=new Set()
  for(const {site,route,...args} of cases()){
    const options={...args,lite,ground,mode:'mount'}
    const plain=makeHorse(T,options)
    const model=makeHorse(T,{...options,site})
    const [horse]=model.root.children,mesh=horse.geometry
    const original=plain.root.children[0].geometry
    const {position,skinIndex,skinWeight}=mesh.attributes
    const start=original.attributes.position.count
    const extra=(mesh.index.count-original.index.count)/3
    const label=site+(route?' circuit':' halt')
    assert.equal(model.root.children.length,2,label+' draws')
    assert.equal(mesh.groups.length,0)
    assert.ok(extra>0&&extra<=(lite?600:1800),label+' added '+extra)
    peak=Math.max(peak,extra)
    for(const [name,a] of Object.entries(mesh.attributes)){
      const base=original.attributes[name].array
      assert.deepEqual(a.array.subarray(0,base.length),base,label+' changed '+name)
      assert.ok(a.array.subarray(base.length).every(Number.isFinite),label+' invalid '+name)
    }
    assert.ok(original.index.array.every((v,i)=>mesh.index.array[i]===v),label+' changed triangle')
    assert.ok(mesh.index.array.subarray(original.index.count).every(i=>i>=start&&i<position.count))
    signatures.add(position.array.subarray(start*3).join(','))
    const chest=[],rein=[],sides=new Set()
    const front=!route&&fronts.includes(site)
    for(let i=0;i<position.count;i++){
      const first=horse.skeleton.bones[skinIndex.getX(i)].name
      if(i<start){
        if(first.includes(' rein ')&&position.getZ(i)>.48)rein.push(i)
        continue
      }
      assert.equal(first,'Barrel',label)
      assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      assert.ok(Math.abs(x)<.49&&y>.92&&y<1.62&&z>-.51&&z<.935,label+' bounds '+[x,y,z])
      if(z>.35){
        assert.ok(front&&y<1.33,label+' chest height')
        chest.push(i)
      }else if(z<-.22&&Math.abs(x)>.30)sides.add(Math.sign(x))
    }
    assert.equal(sides.size,2,label+' both edges')
    assert.equal(chest.length>0,front,label+' breast strap')
    assert.ok(rein.length>12)
    const samples=rein.map(()=>new T.Vector3())
    function pose(t){
      const {speed,distance}=route?journey(route,t,args.seed):{}
      model.update(t,speed,distance)
      model.root.updateMatrixWorld(true)
    }
    pose(0)
    const rest=horse.skeleton.bones.map(b=>b.matrixWorld.clone())
    for(let frame=0;frame<18;frame++){
      pose(1.87*frame)
      if(front){
        rein.forEach((i,j)=>horse.getVertexPosition(i,samples[j]))
        for(const i of chest){
          horse.getVertexPosition(i,point)
          for(const p of samples)gap=Math.min(gap,point.distanceToSquared(p))
        }
        assert.ok(gap>.015**2,label+' band too close to rein '+Math.sqrt(gap))
      }
      poses++
    }
    pose(0)
    rest.forEach((a,i)=>assert.ok(a.equals(horse.skeleton.bones[i].matrixWorld),label+' reset'))
    checked++
  }
  assert.equal(signatures.size,22,'distinct designs')
  budget.push(peak)
}
console.log(checked+' fittings, '+poses+' poses. Peak additions '+budget[0]+' full and '+budget[1]+' light. Sampled rein-to-strap vertex gap at least '+Math.floor(Math.sqrt(gap)*1000)+' mm.')
