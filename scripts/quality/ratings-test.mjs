import assert from 'node:assert/strict'
import {assess,validateRun} from './ratings.mjs'
const label=(s,id='example',blocker=false)=>assess(id,[s,'Observation','Action'],blocker).priority
assert.equal(label('AAAAA','ogmore'),'Reference')
assert.equal(label('AAAAA'),'Low')
assert.equal(label('AAAAB'),'Low')
assert.equal(label('AAABB'),'Medium')
assert.equal(label('CAAAA'),'Medium')
assert.equal(label('CABBC'),'High')
assert.equal(label('AAAAA','example',true),'High')
assert.equal(label('A?ACC'),'Review')
assert.throws(()=>label('AAAXA'))
assert.throws(()=>assess('x',['AAAAA','','']))
const site={id:'example',stops:['ruins','restored'],family:'ward'}
const data={id:'example',mode:'phone',width:618,height:1144,reduced:true,complete:true,
  checks:6,rows:[{key:'restored',inside:25,ruin:{calls:2},castle:{calls:1},delta:2}],past:{},return:{}}
validateRun(site,data,'phone')
for(const change of [{rows:[]},{checks:3},{complete:false},{mode:'desktop'},{reduced:false},
  {rows:[{...data.rows[0],ruin:null}]},{rows:[{...data.rows[0],inside:undefined}],checks:5}]){
  assert.throws(()=>validateRun(site,{...data,...change},'phone'))
}
console.log('Priority boundaries, missing notes and incomplete capture checks passed')
