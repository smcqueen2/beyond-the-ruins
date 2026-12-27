import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import {profile} from './tower.mjs'
import {entranceFor} from './entrances.mjs'

const dir=fileURLToPath(new URL('./',import.meta.url)),root=join(dir,'../..')
const og=join(root,'castles/ogmore/threejs')
const require=createRequire(join(og,'package.json')),T=require('three')
// Use the displayed mesh and both actual cut shaders. No image loads.
const bundle=await require('esbuild').build({
  stdin:{resolveDir:dir,contents:"export {construct} from './fabric.js';export {scene} from '@og/model.js';export {plinths} from './plinths.js';export {reveal,skyline} from './restoration.js'"},
  alias:{'@og':join(og,'src')},platform:'node',format:'cjs',write:false,bundle:true,external:['three'],
  plugins:[{name:'plinths',setup(api){
    api.onResolve({filter:/^\.\/land\.js$/},()=>({path:join(dir,'level.js')}))
    api.onLoad({filter:/[\\/]architecture\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {wall,quoins,course}'}))
    api.onLoad({filter:/[\\/]restoration\.js$/},async({path})=>({contents:await readFile(path,'utf8')+'\nexport {reveal,skyline}'}))
    api.onLoad({filter:/[\\/]surfaces\.js$/},()=>({contents:'export function surfaces(){}'}))
  }}]
})
const {ruins}=runInNewContext(await readFile(join(root,'assets/ruins.js'),'utf8')+';catalogue',{})

// The inner bridge at White Castle used to have a 14 cm stone sill
// through its walkway. Check the actual triangles in the baked model.
function bridgeSeat(site,geometry){
  const deck=site.paths.find(([x,y,,,w])=>x===0&&y===25.85&&w===3.12)
  assert.equal(deck[7],'bridge')
  assert.equal(deck[5],0)
  assert.equal(deck[6],0)
  assert.ok(deck[8]<0&&deck[3]-deck[8]<21,'moving leaf reaches the fixed seat')
  const p=geometry.attributes.position,I=geometry.index.array
  const zone=new T.Box3(new T.Vector3(-1.56,-.2,-23.2),new T.Vector3(1.56,.2,-21.9))
  const faces=[],triangle=new T.Triangle(),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
  const hit=new T.Vector3()
  for(let j=0;j<I.length;j+=3){
    triangle.setFromAttributeAndIndices(p,I[j],I[j+1],I[j+2])
    if(zone.intersectsTriangle(triangle))faces.push(triangle.clone())
  }
  for(let i=-156;i<=156;i++)for(const offset of [-.3,0,.3]){
    ray.origin.set(i/100,.2,-22.6+.001*Math.abs(i)+offset)
    let h=-Infinity
    for(const f of faces)if(ray.intersectTriangle(f.a,f.b,f.c,false,hit))h=Math.max(h,hit.y)
    assert.ok(h>=-.173&&h<-.168,'revetted bank meets underside at '+i+' cm')
  }
}
let towers=0,faces=0,nose=0
for(const {id,preview} of ruins){
  if(!preview?.endsWith('/Explore.html'))continue
  const site=(await import('../../castles/'+id+'/scene.mjs')).default
  const lib={}
  new Function('module','require',bundle.outputFiles[0].text)(lib,require)
  const {construct,scene,plinths,reveal,skyline}=lib.exports
  construct(site)
  const model=scene.children.filter(m=>m.isMesh)
  const rock=model.find(m=>!m.userData.option&&m.material.surfaceId===0)
  if(id==='white-castle')bridgeSeat(site,rock.geometry)
  const g=rock.geometry,{position:p,uv}=g.attributes,I=g.index.array
  const original=[p.array.slice(),uv.array.slice(),I.slice()]
  rock.customDepthMaterial=new T.MeshDepthMaterial()
  const passes=[rock.material,rock.customDepthMaterial]
  for(const m of passes)reveal(m,true,{})
  plinths(site,model)
  assert.deepEqual([p.array,uv.array,I],original)
  const {shaft}=g.attributes
  if(!site.towers.length){assert.equal(shaft,undefined);continue}
  assert.equal(shaft.count,p.count)
  for(const m of passes){
    const s={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>',uniforms:{}}
    m.onBeforeCompile(s)
    assert.deepEqual(m.defaultAttributeValues.shaft,[0,0,0])
    assert.match(s.vertexShader,/footing=shaft/)
    assert.match(s.fragmentShader,/support>=footing.z&&support>crest[\s\S]*?p=wall; crest=support;[\s\S]*?if\(ruinPoint.y>mix/)
  }
  const targets=site.towers.flatMap(([kind,x,y,w,d,h,degrees=0,z=0],tower)=>{
    const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    return profile(kind,w,d).map(([u,v])=>({x:x+c*u-s*v,y:y+s*u+c*v,tower,toe:Math.min(z+1.32,z+h-.33)}))
  })
  const seen=new Set(),active=i=>shaft.getX(i)!==0||shaft.getY(i)!==0
  const extent=Math.max(...site.radius)+20
  const {data,width:n}=skyline(entranceFor(id),extent).image
  const crest=(x,y)=>{
    const u=x*n/(2*extent)+(n-1)*.5,v=y*n/(2*extent)+(n-1)*.5
    const i=Math.floor(u),j=Math.floor(v),k=i+j*n
    const a=data[k]+(u-i)*(data[k+1]-data[k]),b=data[k+n]+(u-i)*(data[k+n+1]-data[k+n])
    return (a+(v-j)*(b-a))/6-10
  }
  for(let i=0;i<I.length;){
    const first=I[i]
    do{i+=3}while(i<I.length&&I[i]===first)
    const last=I[i-1]
    if(!active(first))continue
    const corners=[]
    for(let j=first;j<=last;j++){
      assert.ok(active(j),'partially remapped face')
      const x=p.getX(j),y=-p.getZ(j),z=p.getY(j),toe=shaft.getZ(j)/256
      corners.push([x,y])
      const a=x+shaft.getX(j)/4096,b=y+shaft.getY(j)/4096
      const goal=targets.find(t=>Math.abs(t.x-a)<.0002&&Math.abs(t.y-b)<.0002&&Math.abs(t.toe-toe)<.002)
      assert.ok(goal&&z<=goal.toe+.0001,id+' altered the chamber, reveal or upper wall')
      seen.add(goal.tower)
      if(id==='pennard'&&x>20.45&&Math.abs(y+3.64)<.001){
        assert.ok(crest(x,y)<toe&&crest(a,b)>4.8,'Pennard unsupported nose')
        nose++
      }
    }
    for(const [x,y,,d,,degrees=0,,width=3] of site.gates){
      const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
      const local=corners.map(([u,v])=>[(u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s])
      assert.ok([-1,1].some(k=>local.every(([u])=>k*u>width/2)||local.every(([,v])=>k*v>d/2)),id+' passage')
    }
    faces++
  }
  assert.equal(seen.size,site.towers.length,id+' missing plinth')
  towers+=seen.size
}
assert.ok(nose>0)
console.log(towers,'towers and',faces,'plinth faces checked, including Pennard, gates, chamber heights and both shaders.')
