import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {profile,towerFace,storeys,lightsFor} from './tower.mjs'

const root=new URL('../../',import.meta.url)
const require=createRequire(new URL('castles/ogmore/threejs/package.json',root))
const {Ray,Vector3:V}=require('three')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+'\n;catalogue',{})
let towers=0,openings=0,facets=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import(new URL('castles/'+id+'/scene.mjs',root))).default
  for(const [kind,,,w,d,h,,z=0,,portal] of site.towers){
    const p=profile(kind,w,d),top=z+h
    const {ratio,levels}=storeys(w,d,z,top)
    const inset=p.map(([x,y])=>[x*ratio,y*ratio])
    towers++
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length,a=p[i],b=p[j],l=Math.hypot(a[0]-b[0],a[1]-b[1])
      assert.ok(l>.01,id+' '+kind+' has a degenerate facet')
      const lights=lightsFor(i,l,w,top,levels)
      if(site.arrowTowers)for(const t of lights)Object.assign(t,{home:false,r:Math.min(.08,t.r),h:.95})
      const triangles=[]
      towerFace(a,b,inset[i],inset[j],Math.min(z+1.32,top-.33),top-.31,lights,points=>{
        const [A,B,C,D]=points.map(q=>new V(...q))
        triangles.push([A,B,C],[A,C,D])
      },portal?.face===i?portal.opening:undefined)
      facets++
      function clear(t,height){
        const mid=new V(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),height)
        const ray=new Ray(new V(0,0,height),new V(mid.x,mid.y,0).normalize())
        return !triangles.some(tri=>ray.intersectTriangle(...tri,false,new V()))
      }
      for(const {z,h,n,r} of lights)for(let k=0;k<n;k++){
        const t=(k+.5)/n,ref=[id,kind,i,k,z].join(' ')
        assert.ok(clear(t,z),ref+' masonry across light')
        for(const sign of [-1,1]){
          assert.ok(!clear(t+sign*r*1.08/l,z),ref+' missing jamb')
          assert.ok(!clear(t,z+sign*(h/2+.04)),ref+' missing sill or head')
        }
        openings++
      }
    }
  }
}
assert.ok(openings>0)
console.log('Tower shell checks passed for',towers,'towers,',facets,'facets and',openings,'openings.')
