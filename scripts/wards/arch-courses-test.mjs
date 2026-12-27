import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {archCourses} from './arch-courses.mjs'
import {coursing} from './coursing.mjs'

const root=new URL('../../',import.meta.url)
const {BufferGeometry,Float32BufferAttribute}=createRequire(new URL('castles/ogmore/threejs/package.json',root))('three')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+';catalogue',{})
const scale=2.98
let gates=0,joints=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import(new URL('castles/'+id+'/scene.mjs',root))).default
  const positions=[],index=[],checks=[]
  for(const [x,y,w,d,h,a=0,z=0,width=3] of site.gates){
    const angle=a*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
    const r=width/2,spring=z+Math.min(2.9,h-r-.7),base=Math.min(-4,z-1)
    // Reproduce the two box sides and the underside of each extruded
    // polygon, including a near miss with only three matching corners.
    function face([u,lo],[v,hi],depth=d/2,miss=0){
      const i=positions.length/3
      for(const [l,k,t] of [[u,-depth,lo],[u,depth,lo],[v,depth,hi],[v,-depth,hi+miss]])
        positions.push(x+l*c-k*s,t,-(y+l*s+k*c))
      index.push(i,i+1,i+2,i,i+2,i+3)
      return i
    }
    const left=face([-r,base],[-r,z+h])
    const right=face([r,base],[r,z+h],-d/2)
    const arc=j=>[r*Math.cos(j*Math.PI/24),spring+r*Math.sin(j*Math.PI/24)]
    const vault=Array.from({length:24},(_,i)=>face(arc(i+1),arc(i)))
    const miss=face(arc(1),arc(0),d/2,.02)
    checks.push({left,right,miss,vault,d,z,r,spring,f:(spring-base)/(z+h-base)})
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(positions.length/3*2).fill(-99),2))
  g.setIndex(index)
  const {weather}=coursing(site,g,scale)
  assert.equal(archCourses(site,g,scale,weather),checks.length,id)
  assert.deepEqual(g.attributes.position.array,new Float32Array(positions))
  assert.deepEqual(Array.from(g.index.array),index)
  const {uv}=g.attributes
  const read=i=>[uv.getX(i)*scale,uv.getY(i)*scale,weather[i*2],weather[i*2+1]]
  const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,id+' '+a+' vs '+b)
  for(const {left,right,miss,vault,d,z,r,spring,f} of checks){
    const at=(i,j)=>read(i).map((x,k)=>x+(read(j)[k]-x)*f)
    let edge=[at(left,left+3),at(left+1,left+2)]
    function joint(pair){
      for(const side of [0,1])edge[side].forEach((x,k)=>close(x,pair[side][k]))
      joints++
    }
    close(edge[0][1],spring)
    close(edge[0][2],10)
    close(edge[0][3],spring-z)
    for(const i of vault.reverse()){
      joint([read(i),read(i+1)])
      const next=[read(i+3),read(i+2)]
      close(next[1][0]-next[0][0],d)
      close(next[0][1]-edge[0][1],2*r*Math.sin(Math.PI/48))
      edge=next
    }
    joint([at(right+1,right+2),at(right,right+3)])
    for(let j=miss;j<miss+4;j++)assert.deepEqual(read(j).slice(0,2),[-99*scale,-99*scale])
    gates++
  }
}
assert.ok(gates>0)
console.log(gates,'arches and',joints,'joints continuous through both springs.')
