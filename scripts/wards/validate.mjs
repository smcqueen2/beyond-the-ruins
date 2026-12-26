import assert from 'node:assert/strict'

export function validate(id,site){
  const check=(ok,field)=>assert.ok(ok,id+' • '+field)
  const numbers=(a,n,field)=>check(a.length>=n&&a.slice(0,n).every(Number.isFinite),field+' '+JSON.stringify(a))
  check(site.period&&/^#[0-9a-f]{6}$/i.test(site.stone),'period and stone')
  numbers(site.radius,2,'radius')
  if(site.water)numbers(site.water,4,'water')
  if(site.pool){
    check(site.pool[0].length>=3&&Number.isFinite(site.pool[1]),'pool')
    for(const p of site.pool[0])numbers(p,2,'pool edge')
  }
  for(const [key,n] of Object.entries({walls:6,halls:5,gates:5,paths:5,ditches:6})){
    for(const row of site[key]||[]){
      numbers(row,n,key)
      check(row[4]>0,key+' dimension')
      if(['walls','paths','ditches'].includes(key))check(row[0]!==row[2]||row[1]!==row[3],key+' length')
      if(key==='paths'&&row[8]!==undefined){
        const length=Math.hypot(row[2]-row[0],row[3]-row[1])
        check(row[7]==='bridge'&&Number.isFinite(row[8])&&Math.abs(row[8])<=length+.02&&Math.abs(row[8])>.5,'drawbridge span')
      }
      if(key==='gates')check(row[2]>(row[7]??3),key+' passage')
    }
  }
  for(const [type,...row] of site.towers){
    check(['round','polygon','D','square','apse'].includes(type),type)
    numbers(row,5,'tower')
  }
  for(const [poly,z] of [...site.solids||[],...site.courts||[]]){
    check(poly.length>=3&&Number.isFinite(z),'prism')
    for(const p of poly)numbers(p,2,'point')
  }
  check(site.paths?.length,'household route')
  const hashes=new Set()
  for(const [key,title,eye,look,note] of site.views){
    check(/^[a-z0-9-]+$/.test(key)&&!hashes.has(key)&&title&&note,key)
    hashes.add(key)
    if(site.history)check(typeof site.history[key]==='string'&&site.history[key].trim().split(/\s+/).length>=42,key+' history')
    numbers(eye,3,key)
    numbers(look,3,key)
    check(eye.some((x,i)=>x!==look[i]),key+' camera')
  }
  if(site.history)check(Object.keys(site.history).length===hashes.size,'orphan history')
  check(hashes.size>=6,'views')
}
