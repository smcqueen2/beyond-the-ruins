// Optional one-time public DTM extract for the Welsh landscapes.
// DataMapWales Welsh Government 2020–23 DTM. OGL v3, see README.md.
// Use explicit partial responses only. The source COG is over 48 GB.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {inflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'

const url='https://dmwproductionblob.blob.core.windows.net/cogs/lidar/wales_dtm_32bit_cog.tif'
const version='0x8DCE488A5BF1B2C'
function range(start,count) {
  assert(Number.isSafeInteger(start) && start>=0 && Number.isSafeInteger(count) && count>0 && count<=1048576)
  const buf=execFileSync('curl',['--disable','--fail','--silent','--show-error','--retry','2','--max-time','25',
    '--max-filesize',String(count),'--range',start+'-'+(start+count-1),'--header','If-Match: '+version,
    '--write-out','%{http_code}',url],{maxBuffer:count+32,windowsHide:true})
  assert.equal(buf.length,count+3)
  assert.equal(buf.toString('ascii',count),'206')
  return buf.subarray(0,count)
}
const sites={conwy:[278376,377455],caernarfon:[247787,362663],beaumaris:[260712,376238],oystermouth:[261325,188367],dolbadarn:[258603,359793]}
const site=process.argv[2]
assert(Object.hasOwn(sites,site),'Choose a castle: '+Object.keys(sites).join(', '))
const head=range(0,16384)
assert.equal(head.toString('hex',0,8),'49492b0008000000')
const long=(b,p)=>Number(b.readBigUInt64LE(p))
function directory(p) {
  const n=long(head,p), fields={}
  for(let i=0;i<n;i++){
    const t=p+8+i*20
    fields[head.readUInt16LE(t)] = long(head,t+12)
  }
  return {fields,next:long(head,p+8+n*20)}
}
let {fields,next}=directory(long(head,8))
const west=head.readDoubleLE(fields[33922]+24),north=head.readDoubleLE(fields[33922]+32)
assert.deepEqual([west,north,head.readDoubleLE(fields[33550])],[164993,397000,1])
const spacing=8
for(let s=1;s<spacing;s*=2) ({fields,next}=directory(next))
assert.deepEqual([256,257,258,259,277,317,322,323,339].map(k=>fields[k]),[23876,29125,32,8,1,1,256,256,3])
const across=Math.ceil(fields[256]/256)

function extract(id,e,n,span) {
  const size=span*2/spacing+1
  const left=Math.floor((e-span-west)/spacing),top=Math.floor((north-n-span)/spacing)
  const start=across*(top>>8)+(left>>8)
  const end=across*((top+size-1)>>8)+((left+size-1)>>8)
  const off=range(fields[324]+8*start,8*(end-start+1))
  const len=range(fields[325]+4*start,4*(end-start+1))
  const tiles=new Map(), heights=[]
  for(let y=top;y<top+size;y++)for(let x=left;x<left+size;x++){
    const idx=(y>>8)*across+(x>>8)-start
    if(!tiles.has(idx)){
      const bytes=len.readUInt32LE(idx*4)
      const data=inflateSync(range(long(off,idx*8),bytes),{maxOutputLength:256*256*4})
      assert.equal(data.length,256*256*4)
      tiles.set(idx,data)
    }
    const level=tiles.get(idx).readFloatLE(((y%256)*256+x%256)*4)
    assert(Number.isFinite(level) && (level===-9999 || (level>=-10 && level<1000)))
    heights.push(level===-9999?null:Math.round(level*10))
  }
  console.log(id,size,tiles.size,heights.filter(h=>h===null).length)
  writeFileSync(new URL('./'+id+'-dtm.json',import.meta.url),JSON.stringify({url,version,
    licence:'Contains public sector information licensed under the Open Government Licence v3.0. Welsh Government and Natural Resources Wales via DataMapWales.',
    firstEast:west+(left+.5)*spacing,firstNorth:north-(top+.5)*spacing,spacing,size,decimetres:heights})+'\n')
}
extract(site,...sites[site],1200)
