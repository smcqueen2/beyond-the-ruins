import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {runInNewContext} from 'node:vm'
import {gunzipSync} from 'node:zlib'
import {key,hash} from './bake-key.mjs'
import {validate} from './validate.mjs'

const root=new URL('../../',import.meta.url)
const sharp=createRequire(new URL('castles/ogmore/threejs/package.json',root))('sharp')
const {ruins}=runInNewContext(await readFile(new URL('assets/ruins.js',root),'utf8')+'\n;catalogue',{})
const seen=new Set()
let sites=0,stops=0,charts=0,area=0
for(const {id,preview,status,destination} of ruins){
  if(!preview?.endsWith('/Explore.html')||status!=='ready')continue
  const dir=new URL('castles/'+id+'/',root)
  const site=(await import(new URL('scene.mjs',dir))).default
  validate(id,site)
  assert.equal(destination,preview+'?tour=1')
  assert.deepEqual(Object.keys(site.history).sort(),site.views.map(v=>v[0]).sort(),id)
  const file=name=>readFile(new URL('threejs/bake/'+name,dir))
  const b=JSON.parse(await file('bounce.json'))
  assert.equal(b.id,id)
  assert.equal(b.engine,'Cycles')
  assert.equal(b.source,await key(id),id+' stale bake')
  assert.ok(b.bounces>=2&&b.samples>=64&&b.receivers>0&&b.charts>0,id)
  assert.ok(b.coverage>0&&b.coverage<=1&&b.ground.bound>0,id)
  const vertices=b.ranges.reduce((n,[,v])=>n+v,0)
  for(const name of ['charts.gz','sky.png','sun.png']){
    const data=await file(name)
    const digest=hash(data)
    assert.equal(b.resources[name].sha256,digest,id+' '+name)
    assert.equal(data.length,b.resources[name].bytes)
    assert.ok(!seen.has(digest),id+' duplicate lighting resource')
    seen.add(digest)
    if(name==='charts.gz'){
      const packed=gunzipSync(data)
      assert.equal(packed.length,4*vertices,id+' chart length')
      let mapped=0
      for(let k=0;k<packed.length;k+=4){
        const u=packed.readUInt16LE(k),v=packed.readUInt16LE(k+2)
        if(!u&&!v)continue
        if(!u||!v||u===65535||v===65535)assert.fail(id+' chart outside atlas')
        mapped++
      }
      assert.ok(mapped>0,id+' empty charts')
    }else{
      const image=sharp(data),info=await image.metadata()
      const scale=name==='sun.png'?2:1
      assert.deepEqual([info.width,info.height,info.channels],[b.width/scale,b.height/scale,3],id)
      const {channels}=await image.stats()
      assert.ok(channels.every(c=>c.stdev>1),id+' empty channel in '+name)
    }
  }
  sites++
  stops+=site.views.length
  charts+=b.charts
  area+=b.coverage
}
assert.ok(sites>0)
console.log(sites,'distinct Cycles bakes,',charts,'charts,',stops,'narrated historical stops, mean chart coverage estimate',+(100*area/sites).toFixed(1)+'%')
