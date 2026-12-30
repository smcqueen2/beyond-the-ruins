// Coity, in the level basket frame used by the porter's hands.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {hash} from './errands.mjs'

const require=createRequire(new URL('../../castles/ogmore/threejs/package.json',import.meta.url))
const T=require('three')
const source=await readFile(new URL('people.js',import.meta.url),'utf8')
const file=require('esbuild').buildSync({
  stdin:{contents:source+'\nexport {identity,costume}',resolveDir:fileURLToPath(new URL('./',import.meta.url))},
  platform:'node',bundle:true,write:false,format:'cjs',external:['three']
})
const lib={}
new Function('module','require',file.outputFiles[0].text)(lib,require)
const {identity,costume}=lib.exports

for(const close of [false,true]){
  const look=identity('porter',hash('coity/route/0'))
  const {body,bones}=costume(T,{...look,walking:true,duty:{site:'coity',kind:'roots'}},close)
  bones[5].position.set(-.226,0,0)
  bones[5].rotation.x=-.31
  body.updateMatrixWorld(true)
  const g=body.geometry,{skinIndex,_surface,position}=g.attributes
  let start=position.count
  while(start&&skinIndex.getX(start-1)===5)start--
  const at=i=>body.getVertexPosition(i,new T.Vector3())
  const items=[]
  let triangles=0
  for(let j=0;j<g.index.count;j+=3){
    const a=g.index.getX(j)
    if(a<start)continue
    triangles++
    if(_surface.getX(a)!==1)continue
    const b=g.index.getX(j+1),c=g.index.getX(j+2)
    if(!items.length||a>items.at(-1).end+1)items.push({end:a,faces:[]})
    const part=items.at(-1)
    part.end=Math.max(part.end,a,b,c)
    const face=new T.Triangle(at(a),at(b),at(c))
    if(face.getArea()>1e-10)part.faces.push(face)
  }
  assert.equal(items.length,7)
  assert.ok(triangles<(close?6500:1800))
  // Six roots seat on the lining. At least three support the seventh.
  const top=items.pop(),tmp=new T.Vector3()
  let supports=0
  for(const item of items){
    const sole=Math.min(...item.faces.map(f=>Math.min(f.a.y,f.b.y,f.c.y)))
    assert.ok(Math.abs(sole-.026)<.001)
    let gap=Infinity
    for(const f of item.faces)for(const q of top.faces){
      gap=Math.min(gap,f.closestPointToPoint(q.a,tmp).distanceTo(q.a),
        q.closestPointToPoint(f.a,tmp).distanceTo(f.a))
    }
    if(gap<.002)supports++
  }
  assert.ok(supports>=3)
  console.log(close?'full':'compact',triangles,'basket triangles,',supports,'supports within 2 mm')
}
