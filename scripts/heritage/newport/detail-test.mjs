import assert from 'node:assert/strict'
import {detail} from './detail.mjs'
import {dock} from './dock.js'

const full = {mobile:false,cores:8,memory:8,limit:8192}
for (const mobile of [false,true]) {
  const q = detail({...full,mobile})
  const start = mobile ? 1 : 2
  const run = (n,dt)=>{let tier; for (let i=0;i<n;i++) tier = q.sample(dt); return tier}
  assert.equal(q.sample(0),start)
  const pixels = q.pixels(false)
  assert(q.pixels(true)<pixels)
  assert.equal(run(15,.05),start,'Allow for shader warm-up')
  assert.equal(q.sample(0),start,'Ignore a background tab')
  assert.equal(run(16,.055),start-1)
  assert(q.pixels(false)<pixels)
  assert.equal(run(45,.06),0)
  for (let i=0;i<500;i++) assert.equal(q.sample(.016,true),0,'Do not promote in flight')
  assert.equal(run(120,.016),0,'Short bursts must not raise quality')
  assert.equal(run(1500,.016),2,'Recover when frame delivery stabilises')
  assert(q.pixels(true)<q.pixels(false))
}
const stalled = detail(full)
for (let i=0;i<50;i++) stalled.sample(.7)
assert.equal(stalled.sample(.7),0,'Very slow devices still need to scale down')
for (const hint of [{memory:2},{cores:2},{limit:2048}]) {
  const q = detail({...full,...hint})
  assert.equal(q.sample(0),0)
  for (let i=0;i<1000;i++) assert(q.sample(.017)<2)
}

// A tour stop can be revisited after any tide or docking demonstration.
for (const aspect of [16/9,390/844]) {
  let trip, last, reset
  const tide = {}, boat = {}, follow = {}
  const demo = dock(tide,boat,{matches:true},()=>{},follow,{
    camera:{aspect},pose:v=>{last=v},set:k=>{reset=k}
  },j=>{trip=j})
  demo.show('dock',true)
  assert(!follow.hidden)
  tide.onclick()
  demo.update(performance.now())
  assert.equal(demo.state.waterLevel,0)
  follow.onclick()
  trip.tick(0)
  assert.equal(demo.state.berth,0)
  assert(Math.abs(last.fov-(aspect>1 ? 48 : 80))<1)
  trip.tick(.3)
  assert(demo.state.hullSpeed<0)
  trip.tick(1)
  demo.show('dock',true)
  assert.deepEqual(demo.state,{waterLevel:0,berth:1,hullSpeed:0})
  assert(boat.hidden && tide.hidden)
  assert.equal(follow.textContent,'Back to dock')
  follow.onclick()
  assert.equal(reset,'dock')
  assert.equal(boat.textContent,'Cast off')
  assert(!boat.hidden && !tide.hidden)
  demo.show('dock',false)
  assert(follow.hidden)
  demo.show('vault',true)
  assert(follow.hidden)
}
console.log('PASS Newport hardware hints, slow frames, recovery and return from the courtyard')
