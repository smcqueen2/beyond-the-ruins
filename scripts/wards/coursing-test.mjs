import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {profile,storeys,lightsFor,towerFace} from './tower.mjs'
import {coursing} from './coursing.mjs'

const root=new URL('../../',import.meta.url)
const {BufferGeometry,Float32BufferAttribute}=createRequire(new URL('castles/ogmore/threejs/package.json',root))('three')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+';catalogue',{})
const scale=2.98
let count=0,checks=0,steps=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import(new URL('castles/'+id+'/scene.mjs',root))).default
  for(const tower of site.towers){
    const [shape,x,y,w,d,h,degrees=0,z=0,,portal]=tower
    const poly=profile(shape,w,d),top=z+h
    const {ratio,levels}=storeys(w,d,z,top)
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const ring=k=>poly.map(([u,v])=>[x+k*(c*u-s*v),y+k*(u*s+c*v)])
    const outer=ring(1),inner=ring(ratio),positions=[],uv=[],index=[]
    let faces=0
    for(let i=0;i<poly.length;i++){
      const next=(i+1)%poly.length,A=outer[i],B=outer[next]
      const length=Math.hypot(A[0]-B[0],A[1]-B[1])
      const lights=lightsFor(i,length,w,top,levels)
      if(site.arrowTowers)for(const light of lights)Object.assign(light,{h:.95,r:Math.min(.08,length*.35)})
      towerFace(A,B,inner[i],inner[next],Math.min(z+1.32,top-.33),top-.31,lights,(points,tone,coords)=>{
        if(!coords)return // Sills, jambs and heads have a separate mapping.
        faces++
        const j=positions.length/3
        for(const [x,y,z] of points)positions.push(x,z,-y)
        for(const [u,v] of coords)uv.push(u/scale,v/scale)
        index.push(j,j+1,j+2,j,j+2,j+3)
      },portal?.face===i?portal.opening:undefined)
    }
    // fabric.solid supplies cumulative perimeter coordinates, including
    // on the closing facet. Exercise both expanded steps and the top band.
    const body=positions.length/3,toe=Math.min(z+1.32,top-.33),plinth=1+Math.min(.18,.64/w)
    const runs=[]
    for(const [radius,lo,hi] of [[plinth,Math.min(z-1,-3),toe-.26],
      [(1+plinth)/2,toe-.26,toe],[1,top-.154,top]]){
      const belt=ring(radius),first=positions.length/3
      let run=0
      for(const [k,[u,v]] of belt.entries()){
        const [p,q]=belt[(k+1)%belt.length],length=Math.hypot(p-u,q-v),i=positions.length/3
        positions.push(u,lo,-v,p,lo,-q,p,hi,-q,u,hi,-v)
        for(const [s,t] of [[run,lo],[run+length,lo],[run+length,hi],[run,hi]])uv.push(s/scale,t/scale)
        index.push(i,i+1,i+2,i,i+2,i+3)
        faces++
        steps++
        run+=length
      }
      runs.push({first,last:positions.length/3,run,lo,hi})
    }
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(index)
    const {weather,wrapped}=coursing({towers:[tower]},g,scale)
    assert.equal(wrapped,faces,id+' missing facet')
    const seen=new Map()
    for(let i=0;i<positions.length/3;i++){
      const key=positions.slice(3*i,3*i+3).map(x=>Math.round(1e4*x)).join('/')
      const u=g.attributes.uv.getX(i)
      if(seen.has(key)){
        const delta=seen.get(key)-u
        assert.ok(Math.abs(delta-Math.round(delta))<.00001,id+' open joint at '+key)
        checks++
      }
      seen.set(key,u)
      assert.equal(g.attributes.uv.getY(i),Math.fround(uv[2*i+1]))
      if(i<body)assert.ok(Math.abs(weather[2*i]-(top-positions[3*i+1]))<.0001)
    }
    for(const {first,last,run,lo,hi} of runs){
      const repeats=Math.max(1,Math.round(run/scale))
      for(let i=first;i<last;i++){
        const expected=x*.138+y*.071+uv[2*i]*scale*repeats/run
        assert.ok(Math.abs(g.attributes.uv.getX(i)-expected)<.00001,id+' plinth stretched')
        const height=positions[3*i+1]
        assert.ok(Math.abs(weather[2*i]-(lo<.35&&hi>4.5?hi-height:10))<.0001)
        assert.equal(weather[2*i+1],Math.fround(height))
      }
    }
    assert.deepEqual(g.attributes.position.array,new Float32Array(positions))
    assert.deepEqual(Array.from(g.index.array),index)
    count++
  }
}
assert.ok(checks>0)
console.log(count,'towers,',steps,'solid facets and',checks,'shared corners retain continuous courses.')
