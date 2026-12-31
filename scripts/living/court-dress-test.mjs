// Check the actual triangles below each fastening, including the coarse
// cut. Apply the shoulder offsets in the chest frame, in metres.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {cast} from './cast.mjs'
import {courtCut,courtMantle} from './court-dress.mjs'
const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const {Triangle,Vector3}=require('three')
const v=(...a)=>new Vector3(...a)
const cuts=new Set(),fasteners=new Set()
let pins=0,piping=0,longest=0,gap=0
const totals=[0,0]
for(const [portrait,data] of Object.entries(cast)){
  const [,a,b]=data.find(r=>Array.isArray(r)&&r[0].startsWith('talk:'))[0].split(':')
  for(const role of [a,b]){
    const look={role,rich:['lady','noble'].includes(role),lady:role==='lady',partner:{portrait},trim:data[2]}
    const cut=courtCut(look)
    if(!look.rich){assert.equal(cut,undefined);continue}
    assert(cut,portrait+' '+role)
    for(const other of [{partner:{}},{armour:true},{seat:{}},{road:{}},{mounted:true}])
      assert.equal(courtCut({...look,...other}),undefined)
    cuts.add(cut.join(','))
    fasteners.add(cut[6])
    for(const close of [false,true])for(const phase of [0,.25,.5,.75,1])for(const raised of [0,10,11]){
      const wide=close?48:14,panels=[]
      let count=0
      function strip(joint,dye,kind,n,rows,sample){
        assert.equal(joint,1)
        assert(Number.isInteger(dye)&&[0,1,3].includes(kind))
        const points=[],faces=[]
        for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
          const p=sample(2*Math.PI*i/n,j,i/n,i)
          assert(p.every(Number.isFinite)&&p[3]>0)
          assert((p[4]===10||p[4]===11)&&p[5]>=0&&p[5]<=1)
          if(kind===0&&rows===8&&j===7)assert.equal(p[5],0,portrait+' unpinned neck')
          if(kind===0)assert(p[1]>.19&&p[1]<.48)
          const point=v(...p)
          if(p[4]===raised)point.addScaledVector(v(raised===10?.0035:-.0035,.019,.023),p[5])
          points.push(point)
        }
        for(let j=1;j<rows;j++)for(let i=0;i<n;i++){
          const k=n*j+i,l=n*j+(i+1)%n
          for(const [r,s,t] of [[k-n,l-n,l],[k-n,l,k]]){
            const tri=new Triangle(points[r],points[s],points[t])
            if(kind===0)assert(tri.getArea()>1e-7)
            faces.push(tri)
          }
        }
        count+=faces.length
        panels.push({points,faces,n,rows})
      }
      courtMantle({strip,wide,close},{...look,cut:phase,broad:look.lady?.94:.965+.082*phase},cut)
      totals[Number(close)]=Math.max(totals[Number(close)],count)
      const [binding,body]=panels
      for(let i=0;i<wide;i++)assert(binding.points[wide+i].equals(body.points[i]))
      const point=v()
      function distance(p){
        let result=Infinity
        for(const t of body.faces)result=Math.min(result,t.closestPointToPoint(p,point).distanceTo(p))
        return result
      }
      for(const {points,n,rows} of panels.slice(close?3:2)){
        if(n===6&&rows>4){
          let last
          for(let j=0;j<rows;j++){
            const centre=points[n*j].clone().lerp(points[n*j+3],.5)
            const d=distance(centre)
            longest=Math.max(longest,last?last.distanceTo(centre):0)
            gap=Math.max(gap,d)
            assert(d>.0015&&d<.006,portrait+' cord offset '+d)
            last=centre
            piping++
          }
        }else if((close&&rows===5)||(!close&&rows===4)){
          const foot=points[0].clone().lerp(points[n/2],.5)
          const neck=points[n].clone().lerp(points[n+n/2],.5)
          const d=distance(foot.lerp(neck,close?.3/.48:.2/.47))
          assert(d<1e-7,portrait+' unseated pin '+d)
          pins++
        }
      }
    }
  }
}
assert.equal(cuts.size,11)
assert.equal(fasteners.size,5)
assert(pins>110&&piping>0&&longest<.023)
// The old padded mantle used 288 triangles at distance and 2,308 close.
assert(totals[0]<=288&&totals[1]<=2308)
console.log({cuts:cuts.size,pins,piping,totals,maxCordOffsetMm:+(gap*1000).toFixed(2)})
