import assert from 'node:assert/strict'
import {createSheet} from './cloth.js'
import {clothContact} from './cloth-contact.js'

// A folded strip. The loose lip lies over the interiors of the first row
// of triangles, several centimetres from the nearest control vertices.
// Vertex-to-vertex repulsion alone would miss these contacts.
const cols=6,rows=9,stride=cols*3
function fold(depth){
  const p=new Float32Array(stride*rows)
  const path=[[1,0],[.9,0],[.8,0],[.7,0],[.65,.05],[.67,.11],[.76,.075],[.85,.04],[.958,depth]]
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const [y,z]=path[row]
    p.set([.1*col+(row<4?0:.047),y,z],row*stride+3*col)
  }
  return p
}

// Cast vertically in the test's depth coordinate. Measure the signed
// separation at the moving tip against the actual deformed lower layer.
function clearance(p){
  let nearest=Infinity
  for(let i=8*stride;i<9*stride-3;i+=3){
    let hit=false
    for(let row=0;row<3;row++)for(let col=0;col<cols-1;col++){
      const a=row*stride+3*col,b=a+3,c=a+stride,d=c+3
      for(const [o,l,m] of [[a,b,c],[d,c,b]]){
        const x=p[l]-p[o],y=p[l+1]-p[o+1],z=p[l+2]-p[o+2]
        const X=p[m]-p[o],Y=p[m+1]-p[o+1],Z=p[m+2]-p[o+2]
        const dx=p[i]-p[o],dy=p[i+1]-p[o+1]
        const det=x*Y-y*X,u=(dx*Y-dy*X)/det,v=(dy*x-dx*y)/det
        if(u>=0&&v>=0&&u+v<=1){
          nearest=Math.min(nearest,p[i+2]-p[o+2]-u*z-v*Z)
          hit=true
        }
      }
    }
    assert(hit,'tip left the test patch')
  }
  return nearest
}

// Move across the underlying sheet in one step, farther than the contact
// thickness on either side. The previous position determines the exit side.
const crossing=fold(-.016),approach=fold(.014)
clothContact(cols,rows,false,.008,crossing.length)(crossing,approach)
assert(clearance(crossing)>.0079)
assert.deepEqual(crossing.subarray(0,stride),approach.subarray(0,stride))

const rest=fold(.001)
function flutter(rate,options){
  const sheet=createSheet(cols,rows,false,rest,options)
  sheet.update(0,rest,[])
  const initial=sheet.positions.slice()
  let minimum=clearance(initial)
  for(let frame=1;frame<=4*rate;frame++){
    sheet.update(frame/rate,rest,[])
    minimum=Math.min(minimum,clearance(sheet.positions))
    assert.deepEqual(sheet.positions.subarray(0,stride),rest.subarray(0,stride))
  }
  const result=sheet.positions.slice()
  assert(!sheet.update(4,rest,[]))
  assert.deepEqual(sheet.positions,result)
  sheet.update(0,rest,[])
  assert.deepEqual(sheet.positions,initial)
  return {minimum,result}
}
const untreated=flutter(60,{thickness:0})
const protectedFold=flutter(60)
assert(untreated.minimum<-.03)
assert(protectedFold.minimum>.007)
for(const rate of [30,120]){
  const {result,minimum}=flutter(rate)
  assert(minimum>.007)
  assert.deepEqual(result,protectedFold.result)
}

// The same two edges are neighbours on a wrapped cut and independent
// on an open slit. Only the latter must separate at the rounded border.
const width=8,height=6,tube=new Float32Array(3*width*height)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const a=(Math.PI*2-.02)*x/(width-1)
  tube.set([.1*Math.sin(a),-.01-.04*y,.1*Math.cos(a)],3*(y*width+x))
}
const wrap=tube.slice(),slit=tube.slice()
clothContact(width,height,true,.008,tube.length)(wrap,tube)
clothContact(width,height,false,.008,tube.length)(slit,tube)
assert.deepEqual(wrap,tube)
assert(slit.at(-3*width)-slit.at(-3)>.0079)

// Sleeve in local coordinates. Test an animated cuff and seat projection
// together. Neither projection may loosen a bound end.
let calls=0
const sleeve=createSheet(width,height,true,tube,{
  pinEnd:true,floor:-.22,exposure:0,travel:.018,
  project(p){
    calls++
    for(let i=1;i<p.length;i+=3)p[i]=Math.max(-.17,p[i])
  }
})
const target=tube.slice(),last=tube.length-3*width
for(let frame=0;frame<=60;frame++){
  for(let i=last;i<tube.length;i+=3)target[i]=tube[i]+.012*Math.sin(frame/15)
  sleeve.update(frame/60,target,[])
  assert.deepEqual(sleeve.positions.subarray(last),target.subarray(last))
  assert.deepEqual(sleeve.positions.subarray(0,3*width),tube.subarray(0,3*width))
  for(let i=3*width;i<last;i+=3)assert(sleeve.positions[i+1]>=-.170001)
}
assert.equal(calls,61*3)

// Exercise the largest standard skirt grid without GPU or asset loads.
// Log timing for local comparison. Shared CI runners vary in throughput.
const skirt=new Float32Array(16*8*3)
for(let row=0;row<8;row++)for(let col=0;col<16;col++){
  const a=Math.PI*col/8
  skirt.set([.18*Math.sin(a),1-.6*row/7,.18*Math.cos(a)],3*(16*row+col))
}
const check=clothContact(16,8,true,.008,skirt.length),still=skirt.slice()
for(let frame=0;frame<100;frame++)check(still,skirt)
const start=performance.now()
for(let frame=0;frame<1000;frame++)check(still,skirt)
const contactMs=(performance.now()-start)/1000
assert.deepEqual(still,skirt)
console.log({withoutContact:untreated.minimum,withContact:protectedFold.minimum,contactMs})
