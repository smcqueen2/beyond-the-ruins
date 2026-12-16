import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const read=p=>fs.readFileSync(p)
const hash=p=>createHash('sha256').update(read(p)).digest('hex')
const json=p=>JSON.parse(read(p))
const data=json('bake/manifest.json')
const packed=json('bake/charts.json')
assert.equal(hash('work/scene.json'),data.scene)
for(const [k,v] of Object.entries(data.sources))assert.equal(hash(k),v,k)
for(const name of ['keep','gate','hall','curtain','bridge','lodging','wings','outer','kitchen','yard','probe'])assert.ok(data.zones[name]>20)
assert.equal(data.zones.probe,47*6)
assert.equal(packed.positions.length,47)
const steps=packed.probes.map(row=>row.reduce((a,c)=>a+c[0]*.2126+c[1]*.7152+c[2]*.0722,0)/6)
assert.ok(steps.every(x=>Number.isFinite(x)&&x>0&&x<2))
let jumps=0
for(let i=1;i<steps.length;i++)jumps=Math.max(jumps,Math.abs(steps[i]-steps[i-1]))
const summary={probes:steps.length,meanIrradiance:steps,maxStep:jumps,chartCount:Object.keys(packed.coords).length,geometry:data.scene,atlas:[packed.w,packed.h]}
console.log('Probes',summary.probes,'charts',summary.chartCount,'range',Math.min(...steps),Math.max(...steps))
fs.writeFileSync('reports/lighting.json',JSON.stringify(summary,null,2))
