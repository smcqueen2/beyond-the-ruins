import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const require=createRequire(new URL('package.json',root)),T=require('three'),sharp=require('sharp')
const src=new URL('src/',root)
const bundle=await require('esbuild').build({
  stdin:{resolveDir:fileURLToPath(src),contents:await readFile(new URL('surfaces.js',src),'utf8')+'\nexport {mineralRelief}'},
  define:{GROUND:JSON.stringify((await readFile(new URL('assets/ground.bin',root))).toString('base64'))},
  platform:'node',format:'cjs',external:['three'],bundle:true,write:false
})
let image
const ctx={drawImage(){},getImageData:()=>image,putImageData(){}}
const mod={}
new Function('module','require','document',bundle.outputFiles[0].text)(mod,require,{createElement:()=>({getContext:()=>ctx})})
const {mineralRelief}=mod.exports
const disabled=new T.Texture({width:32,height:32})
ctx.getImageData=()=>{throw Error('Canvas readback blocked')}
mineralRelief(disabled)
assert.equal(disabled.version,0)
assert.equal(disabled.userData.coityRelief,undefined)
ctx.getImageData=()=>image
function pack(bytes,width,height){
  image={data:new Uint8ClampedArray(bytes)}
  const texture=new T.Texture({width,height})
  mineralRelief(texture)
  assert.ok(texture.userData.coityRelief)
  mineralRelief(texture)
  assert.equal(texture.version,1)
  const out=image.data
  for(let i=0;i<bytes.length;i+=4){
    assert.equal(out[i],bytes[i])
    assert.equal(out[i+3],bytes[i+3])
  }
  return out
}
// A raised seam should have opposite slopes on its two sides, wrapping
// both coordinates. TextureLoader reverses the image's vertical axis.
const w=32,bytes=new Uint8Array(w*w*4).fill(160)
bytes[0]=198
const p=pack(bytes,w,w)
for(const d of [1,5]){
  assert.ok(p[4*d+1]>188&&p[4*(w-d)+1]<188)
  assert.ok(p[4*w*d+2]<188&&p[4*w*(w-d)+2]>188)
}
assert.equal(p[4*w*10+1],188)
const file=new URL('../../ogmore/threejs/assets/rock_pitted_mossy-Diffuse.jpg',root)
const webp=await sharp(await readFile(file)).resize({width:768,withoutEnlargement:true}).greyscale().webp({quality:78}).toBuffer()
const {data,info:{width,height}}=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const packed=pack(data,width,height)
const linear=Array.from({length:256},(_,i)=>T.ColorManagement.colorSpaceToWorking(new T.Color(i/255,0,0),T.SRGBColorSpace).r)
for(const axis of [1,2]){
  let sum=0,square=0
  for(let i=axis;i<packed.length;i+=4){
    const slope=linear[packed[i]]-.5
    sum+=slope
    square+=slope*slope
  }
  const mean=sum/(width*height),rms=Math.sqrt(square/(width*height))
  assert.ok(Math.abs(mean)<.005&&rms>.08&&rms<.16)
  console.log('Slope',axis,'mean',mean.toFixed(4),'RMS',rms.toFixed(4))
}
