import assert from 'node:assert/strict'
const builds=Number(process.argv[2])
assert(Number.isSafeInteger(builds)&&builds>=0,'Supply the current monthly Pages build count')
const pct=builds/5
console.log(builds+'/500 monthly builds ('+pct+'%).',pct>=100?'Stop. Wait for the reset.':pct>=90?'Defer nonessential releases.':pct>=85?'Batch upcoming changes.':pct>=70?'Review usage before releasing.':'Within the usual release budget.')
if(pct>=90) process.exitCode=1
