// A transparent review order. No weighted technical or aesthetic score.
import assert from 'node:assert/strict'

export const criteria=['Framing','Silhouette','Masonry','Ground','Lighting']
export function assess(id,record,blocked=false) {
  assert(Array.isArray(record)&&record.length===3,id+' needs ratings, observation and action')
  const [ratings,observations,action]=record
  assert(/^[ABC?]{5}$/.test(ratings),id+' needs five A/B/C/? ratings')
  assert([observations,action].every(s=>typeof s==='string'&&s.trim()),id+' needs observation and action')
  const flags=criteria.filter((_,i)=>ratings[i]!=='A')
  const count=letter=>ratings.split(letter).length-1
  const priority=blocked?'High':count('?')?'Review':id==='ogmore'?'Reference':
    count('C')>=2?'High':count('C')||count('B')>=2?'Medium':'Low'
  if(blocked)flags.push('Blocker')
  return {ratings,observations,action,flags,priority}
}

export function validateRun(site,result,mode) {
  const {id,stops}=site
  const key=id+' '+mode
  assert(result.id===id&&result.mode===mode,key+' mismatched capture')
  assert(result.complete,key+' did not finish. Inspect the log and repeat this case.')
  assert(result.width>0&&result.height>0&&result.reduced,key+' invalid buffer or motion preference')
  assert(result.past&&result.return&&result.checks>=3,key+' missing comparison')
  const expected=mode==='lite'?[]:stops.slice(1)
  assert.deepEqual(result.rows.map(r=>r.key),expected,key+' missing guided pair')
  for(const row of result.rows){
    assert(row.ruin&&row.castle&&Number.isFinite(row.delta),key+' incomplete '+row.key)
    assert(row.ruin.calls>0&&row.castle.calls>0,key+' no draw at '+row.key)
  }
  assert.equal(result.checks,3+expected.length*2+result.rows.filter(row=>row.inside!==undefined).length,key+' sample count')
  if(mode!=='lite'&&site.family==='ward')assert(Number.isFinite(result.rows[0].inside),key+' missing inside landing')
}
