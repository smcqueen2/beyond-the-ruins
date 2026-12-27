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
let count=0,checks=0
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
      assert.ok(Math.abs(weather[2*i]-(top-positions[3*i+1]))<.0001)
    }
    assert.deepEqual(g.attributes.position.array,new Float32Array(positions))
    count++
  }
}
assert.ok(checks>0)
console.log(count,'towers and',checks,'shared corners retain continuous courses.')
