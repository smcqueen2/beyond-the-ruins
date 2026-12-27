// The highest coif and the basket on the ground over the 14 second
// carrier loop, projected in units of frame height at unit zoom.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
const viewer=await readFile(new URL('./viewer.js',import.meta.url),'utf8')
const optics=viewer.slice(viewer.indexOf('  function optics('),viewer.indexOf('  let wheel='))
const frames=[[320,541,166,296],[320,568,166,318],[375,667,166,399],[360,681,189,335],
 [390,844,189,458],[430,932,189,538],[768,1024,189,630],[844,390,107,340],[1280,800,150,715]]
const site={landmarks:1},views=[['court','',[1,2,3],[1,2,1]],['provisions','',[1.84,-2.49,1.36],[0,0,1.01]]]
for(const [w,h,top,bottom] of frames){
 const view=runInNewContext(optics+'\n;optics(1)',{
   site,views,innerWidth:w,innerHeight:h,camera:{aspect:w/h},fly:false,entrance:false,
   document:{body:{classList:{contains:()=>false}}},T:{MathUtils:{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))}},
   sheet:{classList:{contains:()=>false},getBoundingClientRect:()=>({top:bottom})},
   $:selector=>({getBoundingClientRect:()=>selector==='#timeline'?{bottom:top}:{top:bottom}})
 })
 const [zoom,x,y]=view
 const crown=(.5-y-.29*zoom)*h,feet=(.5-y+.48*zoom)*h
 assert.ok(crown>=top+7&&feet<=bottom-7,[w,h,crown,top,feet,bottom].join(','))
 assert.ok(zoom>.2&&zoom<=1)
 if(h>540&&w<=900)assert.equal(x,0)
}
console.log('Delivery visible between the era and controls at '+frames.length+' viewports.')
